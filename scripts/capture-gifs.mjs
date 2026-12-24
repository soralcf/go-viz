import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');
const TMP_DIR = path.join(ROOT, '.capture-tmp');
const OUT_DIR = path.join(ROOT, 'public', 'gifs');

const CHROME_BIN =
  process.env.CHROME_BIN ||
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// Full 6-chapter Go visualization manifest (23 modules, 35 presets)
const TARGETS = [
  // Chapter 1
  { moduleId: '1.1-basics', presetId: 'range-closure', steps: 5 },
  { moduleId: '1.1-basics', presetId: 'value-passing', steps: 4 },
  { moduleId: '1.2-init-escape', presetId: 'pkg-init', steps: 5 },
  { moduleId: '1.2-init-escape', presetId: 'escape-analysis', steps: 5 },
  { moduleId: '1.3-string', presetId: 'utf8-layout', steps: 4 },
  { moduleId: '1.3-string', presetId: 'subslice-clone', steps: 4 },
  { moduleId: '1.4-slice', presetId: 'shared-append', steps: 5 },
  { moduleId: '1.4-slice', presetId: 'grow-align', steps: 4 },
  { moduleId: '1.4-slice', presetId: 'nil-vs-empty', steps: 2 },
  { moduleId: '1.5-map', presetId: 'swiss-tables', steps: 4 },
  { moduleId: '1.5-map', presetId: 'classic-hmap', steps: 3 },
  // Chapter 2
  { moduleId: '2.1-interface', presetId: 'eface-iface', steps: 4 },
  { moduleId: '2.1-interface', presetId: 'typed-nil', steps: 4 },
  { moduleId: '2.2-reflect', presetId: 'three-laws', steps: 4 },
  { moduleId: '2.3-defer', presetId: 'return-three-steps', steps: 4 },
  { moduleId: '2.3-defer', presetId: 'three-generations', steps: 4 },
  // Chapter 3
  { moduleId: '3.1-concurrency', presetId: 'worker-pool', steps: 4 },
  { moduleId: '3.2-channel', presetId: 'hchan-ring', steps: 4 },
  { moduleId: '3.2-channel', presetId: 'close-select', steps: 2 },
  { moduleId: '3.3-context', presetId: 'cancel-tree', steps: 4 },
  { moduleId: '3.4-sync', presetId: 'mutex-modes', steps: 4 },
  { moduleId: '3.4-sync', presetId: 'rwmutex-pool', steps: 2 },
  { moduleId: '3.5-sync-map', presetId: 'hashtrie-124', steps: 3 },
  { moduleId: '3.5-sync-map', presetId: 'dual-map-states', steps: 2 },
  // Chapter 4
  { moduleId: '4.1-gmp', presetId: 'gmp-schedule', steps: 4 },
  { moduleId: '4.1-gmp', presetId: 'blocking-preempt', steps: 2 },
  { moduleId: '4.2-memory', presetId: 'tcmalloc-tiers', steps: 3 },
  { moduleId: '4.3-gc', presetId: 'tricolor-wb', steps: 4 },
  { moduleId: '4.3-gc', presetId: 'greentea-gc', steps: 2 },
  // Chapter 5
  { moduleId: '5.1-style-guide', presetId: 'error-panic-flow', steps: 2 },
  { moduleId: '5.2-testing', presetId: 'synctest-mock', steps: 2 },
  { moduleId: '5.3-design-patterns', presetId: 'options-once', steps: 2 },
  { moduleId: '5.4-web-storage', presetId: 'gin-onion', steps: 3 },
  { moduleId: '5.4-web-storage', presetId: 'radix-tree', steps: 2 },
  { moduleId: '5.5-microservices', presetId: 'sre-breaker', steps: 3 },
  // Chapter 6
  { moduleId: '6.1-quiz-review', presetId: 'token-ring', steps: 4 },
  { moduleId: '6.2-interview-qa', presetId: 'qa-roadmap', steps: 2 },
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.json': 'application/json',
};

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanPath = (req.url || '/').split('?')[0];
      const relPath = cleanPath.replace(/^\/go-viz\/?/, '/') || '/';
      let filePath = path.join(DIST_DIR, relPath === '/' ? 'index.html' : relPath);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(DIST_DIR, 'index.html');
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, port: server.address().port });
    });
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function launchChromeCdp(userDataDir) {
  const proc = spawn(
    CHROME_BIN,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      '--window-size=920,660',
      'about:blank',
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] }
  );

  const wsUrl = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Chrome CDP startup timed out')), 15000);
    let buf = '';
    const onData = (chunk) => {
      buf += chunk.toString();
      const match = buf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) {
        clearTimeout(timer);
        resolve(match[1]);
      }
    };
    proc.stderr.on('data', onData);
    proc.stdout.on('data', onData);
    proc.on('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited early with code ${code}: ${buf}`));
    });
  });

  const cdpPort = wsUrl.match(/:(\d+)\//)[1];
  const targetsRes = await fetch(`http://127.0.0.1:${cdpPort}/json/list`);
  const targets = await targetsRes.json();
  const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
  const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  let nextId = 1;
  const pending = new Map();
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(String(ev.data));
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    }
  });

  function send(method, params = {}) {
    const id = nextId++;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 900,
    height: 640,
    deviceScaleFactor: 1.5,
    mobile: false,
  });

  return {
    send,
    close: async () => {
      try {
        ws.close();
      } catch {
        // ignore
      }
      proc.kill('SIGTERM');
    },
  };
}

function buildGif(framePattern, outGif) {
  const filter =
    'scale=820:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=128:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3';
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-framerate',
      '0.5',
      '-i',
      framePattern,
      '-vf',
      filter,
      '-loop',
      '0',
      outGif,
    ],
    { stdio: 'ignore' }
  );
}

async function main() {
  if (!fs.existsSync(DIST_DIR)) {
    throw new Error('dist/ not found. Run `npm run build` first.');
  }
  const onlyMissing = process.argv.includes('--only-missing');
  const filterPrefix = process.argv.find((a) => a.startsWith('--prefix='))?.split('=')[1];

  fs.rmSync(TMP_DIR, { recursive: true, force: true });
  fs.mkdirSync(TMP_DIR, { recursive: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const workList = TARGETS.filter((t) => {
    if (filterPrefix && !t.moduleId.startsWith(filterPrefix)) return false;
    const outGif = path.join(OUT_DIR, `${t.moduleId}__${t.presetId}.gif`);
    if (onlyMissing && fs.existsSync(outGif)) return false;
    return true;
  });

  if (workList.length === 0) {
    console.log('All GIFs up to date.');
    return;
  }

  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'go-viz-chrome-'));
  const { server, port } = await startStaticServer();
  const cdp = await launchChromeCdp(userDataDir);

  try {
    await cdp.send('Page.navigate', {
      url: `http://127.0.0.1:${port}/go-viz/#/1.1-basics?preset=range-closure&capture=1&step=0`,
    });
    await sleep(500);

    for (const t of workList) {
      const key = `${t.moduleId}__${t.presetId}`;
      const subDir = path.join(TMP_DIR, key);
      fs.mkdirSync(subDir, { recursive: true });

      const CLIP_H = 634;
      for (let s = 0; s < t.steps; s++) {
        const hash = `#/${t.moduleId}?preset=${t.presetId}&capture=1&step=${s}`;
        await cdp.send('Runtime.evaluate', {
          expression: `window.location.hash = ${JSON.stringify(hash)};`,
        });
        await sleep(130);
        const shot = await cdp.send('Page.captureScreenshot', {
          format: 'png',
          clip: { x: 0, y: 0, width: 900, height: CLIP_H, scale: 1 },
        });
        const pngPath = path.join(subDir, `frame_${String(s).padStart(2, '0')}.png`);
        fs.writeFileSync(pngPath, Buffer.from(shot.data, 'base64'));
      }

      const outGif = path.join(OUT_DIR, `${key}.gif`);
      buildGif(path.join(subDir, 'frame_%02d.png'), outGif);
      const kb = (fs.statSync(outGif).size / 1024).toFixed(1);
      console.log(`✓ ${path.relative(ROOT, outGif)} (${kb} KB, ${t.steps} steps, 900x${CLIP_H})`);
    }
  } finally {
    await cdp.close();
    server.close();
    fs.rmSync(TMP_DIR, { recursive: true, force: true });
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    } catch {
      // ignore macOS Chrome delayed profile flush
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
