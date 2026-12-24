import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Search } from 'lucide-react';
import { CommandPalette } from './components/CommandPalette';
import { PlayerShell } from './components/PlayerShell';
import {
  CHAPTERS,
  findChapterByModuleId,
  findModule,
  MODULES,
  TOTAL_PRESETS,
} from './registry';

const STORAGE_KEY = 'go-viz-mastered-v1';

interface RouteState {
  moduleId: string;
  presetId: string | null;
  step: number;
  embed: boolean;
  capture: boolean;
  autoplay: boolean;
}

function parseRoute(): RouteState {
  const rawHash = window.location.hash.replace(/^#\/?/, '');
  const [pathPart, hashQuery = ''] = rawHash.split('?');
  const searchParams = new URLSearchParams(
    hashQuery || window.location.search.replace(/^\?/, '')
  );

  const moduleId = pathPart || MODULES[0].id;
  const presetId = searchParams.get('preset');
  const stepNum = Number(searchParams.get('step') ?? '0');

  return {
    moduleId,
    presetId,
    step: Number.isFinite(stepNum) && stepNum >= 0 ? stepNum : 0,
    embed: searchParams.get('embed') === '1',
    capture: searchParams.get('capture') === '1',
    autoplay: searchParams.get('autoplay') === '1',
  };
}

function buildHash(moduleId: string, presetId: string, embed: boolean): string {
  const params = new URLSearchParams();
  params.set('preset', presetId);
  if (embed) params.set('embed', '1');
  return `#/${moduleId}?${params.toString()}`;
}

function loadMastered(): Set<string> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.filter((x) => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

export function App() {
  const [route, setRoute] = useState<RouteState>(parseRoute);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [mastered, setMastered] = useState<Set<string>>(loadMastered);

  useEffect(() => {
    const onHashChange = () => setRoute(parseRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (route.capture) return;
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [route.capture]);

  const activeModule = useMemo(
    () => findModule(route.moduleId),
    [route.moduleId]
  );

  const activeChapter = useMemo(
    () => findChapterByModuleId(activeModule.id),
    [activeModule.id]
  );

  const activePreset = useMemo(() => {
    return (
      activeModule.presets.find((p) => p.id === route.presetId) ??
      activeModule.presets[0]
    );
  }, [activeModule, route.presetId]);

  const currentKey = `${activeModule.id}__${activePreset.id}`;

  const toggleMastered = () => {
    setMastered((prev) => {
      const next = new Set(prev);
      if (next.has(currentKey)) next.delete(currentKey);
      else next.add(currentKey);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const navigate = (moduleId: string, presetId?: string) => {
    const targetMod = findModule(moduleId);
    const targetPreset = presetId ?? targetMod.presets[0].id;
    window.location.hash = buildHash(targetMod.id, targetPreset, route.embed);
  };

  const shellClass = [
    'app-shell',
    route.embed ? 'mode-embed' : '',
    route.capture ? 'mode-capture' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={shellClass}>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-badge">Go</div>
            <div>
              <div className="brand-title">Go 底层原理交互动画实验室</div>
              <div className="brand-sub">
                soralcf/go-viz · {MODULES.length} 专题 · {TOTAL_PRESETS} 场景
              </div>
            </div>
          </div>

          <nav className="chapter-nav" aria-label="章节切换">
            {CHAPTERS.map((ch) => (
              <button
                key={ch.id}
                type="button"
                className={`chapter-tab ${ch.id === activeChapter.id ? 'active' : ''}`}
                onClick={() => navigate(ch.modules[0].id)}
              >
                {ch.shortLabel}
              </button>
            ))}
          </nav>

          <div className="topbar-tools">
            <span className="mastery-pill" title="已标记掌握的交互场景进度">
              <CheckCircle2 size={13} color="#059669" />
              <span>{mastered.size}/{TOTAL_PRESETS}</span>
            </span>
            <button
              type="button"
              className="search-trigger"
              onClick={() => setCmdOpen(true)}
            >
              <Search size={13} />
              <span>搜索</span>
              <kbd>⌘K</kbd>
            </button>
          </div>
        </div>

        <div className="subbar">
          <div className="subbar-inner">
            <span className="subbar-label">{activeChapter.title}</span>
            <nav className="module-nav" aria-label="专题导航">
              {activeChapter.modules.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`module-pill ${m.id === activeModule.id ? 'active' : ''}`}
                  onClick={() => navigate(m.id)}
                >
                  <span className="module-pill-code">{m.code}</span>
                  <span>{m.shortTitle}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>
      </header>

      <main className="main-container">
        <PlayerShell
          module={activeModule}
          preset={activePreset}
          onSelectPreset={(presetId) => navigate(activeModule.id, presetId)}
          initialStep={route.step}
          autoplay={route.autoplay}
          isCapture={route.capture}
          isMastered={mastered.has(currentKey)}
          onToggleMastered={toggleMastered}
        />
      </main>

      {!route.embed && !route.capture && (
        <footer className="site-footer">
          <span>快捷键：⌘K 全局搜索 · ← 上一步 · → 下一步 · Space 播放/暂停（手机端支持左右滑动）</span>
          <span>内置 5 个实时交互实验台：Slice 扩容 / Swiss Table / Channel / 内存路由 / GC 调优</span>
        </footer>
      )}

      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        onSelect={(modId, presetId) => navigate(modId, presetId)}
        mastered={mastered}
      />
    </div>
  );
}
