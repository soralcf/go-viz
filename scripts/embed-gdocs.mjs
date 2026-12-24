import { execFileSync } from 'node:child_process';

const BASE_URL = 'https://soralcf.github.io/go-viz';

// Complete 23-doc, 37-animation manifest aligned with maps/00_Golang思维导图.md
const DOC_MANIFEST = [
  {
    moduleId: '1.1-basics',
    docId: '17YxpBt4AwOdQ2DXrVCWSk_oNtKnKpLUXwnEhobMtCfg',
    items: [
      {
        presetId: 'range-closure',
        anchor: '4. 控制流与现代 for range',
        label: 'for range 闭包捕获（Go 1.21 vs 1.22+）',
      },
      {
        presetId: 'value-passing',
        anchor: '5. 函数、指针与泛型基础',
        label: 'Go 纯值传递全景 & Go 1.26 new(expr) / make',
      },
    ],
  },
  {
    moduleId: '1.2-init-escape',
    docId: '1hTv0HpWWMxdnueHXHuqzUeZUEHnValkikrjGrkqat5Q',
    items: [
      {
        presetId: 'pkg-init',
        anchor: '2. 包级初始化顺序规则与 init() 特性',
        label: '跨包依赖拓扑与 init() 执行链',
      },
      {
        presetId: 'escape-analysis',
        anchor: '3. 栈内存 vs 堆内存与逃逸分析核心原理',
        label: '栈堆判定与逃逸分析（含 Go 1.25~1.27 优化）',
      },
    ],
  },
  {
    moduleId: '1.3-string',
    docId: '1Vor1ZIqWWPfugWaKD_98M2D-1nQ-Z1lh-0GjitgLKh4',
    items: [
      {
        presetId: 'utf8-layout',
        anchor: '1. 字符串本质与底层数据结构',
        label: 'stringStruct(16B) & UTF-8 字节 vs Rune',
      },
      {
        presetId: 'subslice-clone',
        anchor: '3. string 与 []byte 的转换机制与零拷贝实践',
        label: '10MB 子串泄漏、strings.Clone 与 unsafe 零拷贝',
      },
    ],
  },
  {
    moduleId: '1.4-slice',
    docId: '1yhaVi40cS0FzSuBfrfxCtWg4RFVpfdmr8CgsJ-V3igg',
    items: [
      {
        presetId: 'nil-vs-empty',
        anchor: '2. 底层数据结构、nil 切片与空切片',
        label: 'nil 切片 vs 空切片（runtime.zerobase 与 JSON 差异）',
      },
      {
        presetId: 'shared-append',
        anchor: '3. 创建、截取、重切片与三索引表达式',
        label: '共享底层数组覆写陷阱 & 三索引限容 s[1:3:3]',
      },
      {
        presetId: 'grow-align',
        anchor: '4. 扩容机制演进与内存对齐源码剖析',
        label: 'Go 1.18+ 平滑扩容与 Size Class 对齐（内置实时计算器）',
      },
    ],
  },
  {
    moduleId: '1.5-map',
    docId: '1uw90myucc3vGk7dtfPHxPbQxpqBJVtHc5Omf1zi7VWc',
    items: [
      {
        presetId: 'classic-hmap',
        anchor: '2. 经典架构深度剖析',
        label: '经典 hmap/bmap 分离布局与 growWork 渐进搬迁',
      },
      {
        presetId: 'swiss-tables',
        anchor: '3. 现代架构深度剖析',
        label: 'Go 1.24+ Swiss Tables 8 槽并行探测与局部裂变（内置实时探测台）',
      },
    ],
  },
  {
    moduleId: '2.1-interface',
    docId: '1EPEO9-cnEY22Z1jzNdDy8uMaMBsKDvkMrMZ3TG4-XL8',
    items: [
      {
        presetId: 'eface-iface',
        anchor: '2. 底层双数据结构：eface 与 iface',
        label: 'eface / iface(16B) 布局与全局 itabTable 缓存',
      },
      {
        presetId: 'typed-nil',
        anchor: '6. 经典陷阱：nil 接口语义与相等性比较规则',
        label: 'Typed nil ≠ nil 陷阱与接口比较 Panic 规则',
      },
    ],
  },
  {
    moduleId: '2.2-reflect',
    docId: '164YqG7rWkosebhgpW0ytLyykh4hwWz5X8LP1giaqaII',
    items: [
      {
        presetId: 'three-laws',
        anchor: '3. 修改值、可寻址性与 Elem() 解引用',
        label: 'reflect.Value 布局、CanSet 寻址链与 Go 1.25 TypeAssert[T]',
      },
    ],
  },
  {
    moduleId: '2.3-defer',
    docId: '1ddyfiml4zlNKm_9kl2eUS2ZEkNNsUyWKhyWshSFLBCc',
    items: [
      {
        presetId: 'return-three-steps',
        anchor: '2. return 非原子三步模型与经典案例推演',
        label: 'Defer LIFO 与 return 三步法（匿名 vs 命名返回值）',
      },
      {
        presetId: 'three-generations',
        anchor: '4. 三代性能优化演进',
        label: 'Defer 三代演进（堆→栈→开放编码）与 Go 1.23 rangefunc',
      },
    ],
  },
  {
    moduleId: '3.1-concurrency',
    docId: '1fOjahBwsmpqU4RTJVc2fqpJ8vUfZ2P7aaUZlyxIQ6TU',
    items: [
      {
        presetId: 'worker-pool',
        anchor: '7. 协程池（Worker Pool）设计与限流并发',
        label: '优雅 Worker Pool、Timer 1.23+ 重构与 Go 1.27 泄漏画像',
      },
    ],
  },
  {
    moduleId: '3.2-channel',
    docId: '1N32r-pv8YTcAEkqv-MMQnXSdGdYL0Ff5LUCajtC6N2c',
    items: [
      {
        presetId: 'hchan-ring',
        anchor: '2. 底层数据结构：hchan、waitq 与 sudog',
        label: 'hchan 环形缓冲、sendDirect 与 sudog 阻塞唤醒（内置实时操作台）',
      },
      {
        presetId: 'close-select',
        anchor: '5. select 多路复用与现代定时器 Channel',
        label: 'closechan 广播解锁 & selectgo 排序防死锁',
      },
    ],
  },
  {
    moduleId: '3.3-context',
    docId: '1JjVrTMY16LS0YmhW_SpDb_ZtsawM3FSuhXArBbF9laI',
    items: [
      {
        presetId: 'cancel-tree',
        anchor: '2. 根 Context 与派生树模型',
        label: 'Context 派生树、timerCtx 剪枝与级联取消广播',
      },
    ],
  },
  {
    moduleId: '3.4-sync',
    docId: '1NRMcP73OD97LIVK9YBrRD1eoHXt5r7XoCz3KgQiEcwg',
    items: [
      {
        presetId: 'mutex-modes',
        anchor: '2. sync.Mutex 源码剖析与双模式演进',
        label: 'sync.Mutex 8B 状态位图与正常/饥饿双模式切换',
      },
      {
        presetId: 'rwmutex-pool',
        anchor: '3. sync.RWMutex 读写锁与防写饥饿机制',
        label: 'RWMutex 负值防写饥饿 & sync.Pool 两代 Victim 缓存',
      },
    ],
  },
  {
    moduleId: '3.5-sync-map',
    docId: '1Fqhvd-S9rjeFi2Hbg2HLsm3i5-Dq9zymsY5pme61t8g',
    items: [
      {
        presetId: 'dual-map-states',
        anchor: '2. 经典架构剖析',
        label: '经典双 Map（≤1.23）与 entry 三态状态机',
      },
      {
        presetId: 'hashtrie-124',
        anchor: '3. 现代架构革新',
        label: 'Go 1.24+ HashTrieMap 16 路并发前缀树与自动剪枝',
      },
    ],
  },
  {
    moduleId: '4.1-gmp',
    docId: '11UrzNR23b9Vj-OmVgMN0x9czYZdQNMUgI67naoCKk_c',
    items: [
      {
        presetId: 'gmp-schedule',
        anchor: '4. 核心调度循环 schedule() 与 Work Stealing',
        label: 'GMP runnext、本地溢出与 Work Stealing 调度循环',
      },
      {
        presetId: 'blocking-preempt',
        anchor: '5. 阻塞处理、Hand-off 机制与 sysmon 监控线程',
        label: '三类阻塞 Hand-off 与 Go 1.14+ SIGURG 异步抢占',
      },
    ],
  },
  {
    moduleId: '4.2-memory',
    docId: '1vv9Ifh14kMh35ycf4U1bd2za-TpIHUMTpjZpW5AhgnA',
    items: [
      {
        presetId: 'tcmalloc-tiers',
        anchor: '3. 四大核心管理组件深度解析',
        label: 'TCMalloc 四级内存架构与 Size Class（内置实时分配路径模拟器）',
      },
    ],
  },
  {
    moduleId: '4.3-gc',
    docId: '1J4UkP6ho62sE569KakcYZFlpmu4i5qb8lzQIrXdywoc',
    items: [
      {
        presetId: 'tricolor-wb',
        anchor: '2. 三色标记法、三色不变式与写屏障演进',
        label: '三色标记、混合写屏障与四阶段周期（内置 GOGC+GOMEMLIMIT 模拟器）',
      },
      {
        presetId: 'greentea-gc',
        anchor: '4. Go 1.25 ~ Go 1.27 重大革新：Green Tea GC',
        label: 'Go 1.26+ Green Tea GC 8 KiB 页级 FIFO 批扫革新',
      },
    ],
  },
  {
    moduleId: '5.1-style-guide',
    docId: '1dNNTAiGRE5qTBLo6oG75wFl9rBBc39G2yeCc_GNtLpU',
    items: [
      {
        presetId: 'error-panic-flow',
        anchor: '3. 错误处理、panic 与 recover 工程铁律',
        label: '错误包装解包链 & Go 1.27 静态检查工具链流水线',
      },
    ],
  },
  {
    moduleId: '5.2-testing',
    docId: '1d5tSJV7XmNJ-HDWvoAPvKXkD7HWTffg5oREmq8Oc2AY',
    items: [
      {
        presetId: 'synctest-mock',
        anchor: '2. Go 原生 testing 核心范式与现代特性',
        label: 'Go 1.25+ testing/synctest 虚拟时钟气泡 & Mock 分层选型',
      },
    ],
  },
  {
    moduleId: '5.3-design-patterns',
    docId: '19TaYQWTu91vxeXYpjocMX45-apmFIAjopCU-FS-Asao',
    items: [
      {
        presetId: 'options-once',
        anchor: '2. 创建型模式',
        label: 'Functional Options 函数式选项 & sync.OnceValue 单例范式',
      },
    ],
  },
  {
    moduleId: '5.4-web-storage',
    docId: '1463t774utHNdQ7-wOuBZk1q53WYxRpxSk6fSqAQKynA',
    items: [
      {
        presetId: 'gin-onion',
        anchor: '3. Gin 框架与 httprouter 路由底层原理',
        label: 'Gin 洋葱中间件模型（c.Next vs c.Abort 熔断轨迹）',
      },
      {
        presetId: 'radix-tree',
        anchor: '3. Gin 框架与 httprouter 路由底层原理',
        label: 'httprouter 压缩前缀树 Radix Tree 0-alloc 路由引擎',
      },
    ],
  },
  {
    moduleId: '5.5-microservices',
    docId: '1iKcY2fI4fEyr0GZhvVDWIlWqsFcOSCWyXllx8a5CEKI',
    items: [
      {
        presetId: 'sre-breaker',
        anchor: '2. go-zero 核心架构与工程实践',
        label: 'Google SRE 自适应熔断器 & go-zero / Kratos v3 选型全景',
      },
    ],
  },
  {
    moduleId: '6.1-quiz-review',
    docId: '1xyCvGBD_1b0EnV8gL2fCIZVa_1S-UCk2SpTgpWUJrMM',
    items: [
      {
        presetId: 'token-ring',
        anchor: '3. 经典并发编排与原理推演编码实战',
        label: '令牌环并发编码通解 & 六大内存泄漏定位矩阵',
      },
    ],
  },
  {
    moduleId: '6.2-interview-qa',
    docId: '1Z1_RH4EyDVEZdhaloidfska1Ef7UoGwUczTfq_kEtTo',
    items: [
      {
        presetId: 'qa-roadmap',
        anchor: '第一阶段：基础语法、逃逸分析与核心容器',
        label: 'GOMAXPROCS(1) runnext 压轴推演 & 6 阶段 48 题验收全景',
      },
    ],
  },
];

function runGdocs(args) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const out = execFileSync('gdocs', args, {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      return out.trim();
    } catch (err) {
      const msg = String(err.stderr || err.message || '');
      if (attempt < 3 && /429|RATE_LIMIT|quota|RESOURCE_EXHAUSTED/i.test(msg)) {
        const waitSec = attempt * 25;
        console.warn(`  ⏳ Rate limit hit, waiting ${waitSec}s before retry #${attempt + 1}...`);
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, waitSec * 1000);
        continue;
      }
      throw err;
    }
  }
  return '';
}

function runGdocsJson(args) {
  const out = runGdocs([...args, '--json']);
  return JSON.parse(out);
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function embedOneDoc(docEntry) {
  const { moduleId, docId, items } = docEntry;
  console.log(`\n=== [${moduleId}] Doc ${docId} (${items.length} animations) ===`);

  const linksData = runGdocsJson(['readonly', 'extract-links', docId]);
  const existingLinks = Array.isArray(linksData)
    ? linksData
    : linksData.links || linksData.items || [];
  const existingUrls = new Set(existingLinks.map((l) => l.url || l.URL || ''));

  // Process in reverse order when sharing the same anchor so visual order matches manifest order
  for (const item of [...items].reverse()) {
    const key = `${moduleId}__${item.presetId}`;
    const gifUrl = `${BASE_URL}/gifs/${key}.gif`;
    const interactiveUrl = `${BASE_URL}/#/${moduleId}?preset=${item.presetId}`;
    const captionText = `▶ 交互动画单步推演：${item.label}（点击在浏览器打开）`;

    if (existingUrls.has(interactiveUrl)) {
      console.log(`  ✓ Already embedded: ${key}, skipping`);
      continue;
    }

    const offsetInfo = runGdocsJson(['readonly', 'find-offset', docId, item.anchor]);
    const insertIdx = offsetInfo.paragraphEndIndex;
    if (!insertIdx) {
      throw new Error(`Anchor not found in ${moduleId}: "${item.anchor}"`);
    }

    // 1. Insert 2 paragraphs at insertIdx: [GIF line] + [caption link line]
    runGdocs(['mutate', 'insert', docId, `\n${captionText}\n`, '--index', String(insertIdx)]);
    await sleep(350);

    // 2. Ensure BOTH newly created paragraphs are NORMAL_TEXT (never inherit HEADING_3 if next para is heading)
    runGdocs([
      'mutate',
      'format-paragraph',
      docId,
      '--index',
      String(insertIdx),
      '--level',
      'normal',
      '--space-above',
      '4',
      '--space-below',
      '2',
    ]);
    runGdocs([
      'mutate',
      'format-paragraph',
      docId,
      '--index',
      String(insertIdx + 1),
      '--level',
      'normal',
      '--space-above',
      '0',
      '--space-below',
      '8',
    ]);
    await sleep(350);

    // 3. Turn caption text into bold clickable hyperlink
    runGdocs([
      'mutate',
      'format-text',
      docId,
      '--text',
      captionText,
      '--url',
      interactiveUrl,
      '--bold',
      '--font-size',
      '10.5',
    ]);
    await sleep(350);

    // 4. Insert animated GIF right at insertIdx
    runGdocs([
      'mutate',
      'insert-image',
      docId,
      gifUrl,
      '--index',
      String(insertIdx),
    ]);
    console.log(`  ✓ Embedded ${key} after "${item.anchor}" (idx=${insertIdx})`);
    await sleep(800);
  }
}

async function main() {
  const onlyDoc = process.argv.find((a) => a.startsWith('--doc='))?.split('=')[1];
  const fromDoc = process.argv.find((a) => a.startsWith('--from='))?.split('=')[1];

  let list = DOC_MANIFEST;
  if (onlyDoc) {
    list = DOC_MANIFEST.filter((d) => d.moduleId === onlyDoc || d.moduleId.startsWith(onlyDoc));
  } else if (fromDoc) {
    const idx = DOC_MANIFEST.findIndex((d) => d.moduleId.startsWith(fromDoc));
    if (idx >= 0) list = DOC_MANIFEST.slice(idx);
  }

  for (const doc of list) {
    await embedOneDoc(doc);
    await sleep(600);
  }
  console.log(`\nDone! Processed ${list.length} Google Docs.`);
}

main().catch((err) => {
  console.error(err.stderr || err.message || err);
  process.exit(1);
});
