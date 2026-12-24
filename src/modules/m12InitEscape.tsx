import { MONO, SANS, SvgDefs } from '../components/SvgHelpers';
import type { ModuleDef } from '../types';

function PkgInitStage({ step }: { step: number }) {
  // Nodes: main -> pkgA, pkgB; pkgA -> pkgC; pkgB -> pkgC (DAG, pkgC initialized ONLY ONCE!)
  // step 0: DAG overview & runtime.main starts doInit
  // step 1: deepest dependency pkgC (const -> var -> init)
  // step 2: pkgA (const -> var -> init)
  // step 3: pkgB (pkgC already done! skipped -> pkgB init)
  // step 4: main (const -> topo vars -> init -> main.main)
  const doneC = step >= 1;
  const activeC = step === 1;
  const doneA = step >= 2;
  const activeA = step === 2;
  const doneB = step >= 3;
  const activeB = step === 3;
  const doneMain = step >= 4;
  const activeMain = step === 4;

  const nodeStyle = (active: boolean, done: boolean) => ({
    fill: active ? '#E0F7FC' : done ? '#ECFDF5' : '#FFFFFF',
    stroke: active ? '#00ADD8' : done ? '#059669' : '#CBD5E1',
    strokeWidth: active ? 2.5 : 1.5,
  });

  const timeline = [
    { label: '1. pkgC', sub: 'const→var→init', active: activeC, done: doneC },
    { label: '2. pkgA', sub: 'const→var→init', active: activeA, done: doneA },
    { label: '3. pkgB', sub: '跳过pkgC→init', active: activeB, done: doneB },
    { label: '4. main', sub: 'var→init→main()', active: activeMain, done: doneMain },
  ];

  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="Go 跨包依赖拓扑与 init 初始化顺序">
      <SvgDefs idPrefix="m12-init" />

      {/* Left: Dependency Graph */}
      <rect x="18" y="16" width="420" height="278" rx="12" fill="#F8FAFC" stroke="#E2E8F0" />
      <text x="34" y="39" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill="#334155">
        包依赖有向无环图（DFS 深度优先 · 全局仅初始化一次）
      </text>

      {/* Edges */}
      <line x1="205" y1="96" x2="128" y2="146" stroke="#64748B" strokeWidth="1.6" markerEnd="url(#m12-init-arrow-slate)" />
      <line x1="250" y1="96" x2="326" y2="146" stroke="#64748B" strokeWidth="1.6" markerEnd="url(#m12-init-arrow-slate)" />
      <line x1="128" y1="196" x2="205" y2="230" stroke={activeC ? '#00ADD8' : '#64748B'} strokeWidth="1.7" markerEnd="url(#m12-init-arrow-slate)" />
      <line
        x1="326"
        y1="196"
        x2="250"
        y2="230"
        stroke={activeB ? '#059669' : '#64748B'}
        strokeWidth="1.7"
        strokeDasharray={activeB ? '5 3' : undefined}
        markerEnd="url(#m12-init-arrow-slate)"
      />
      {activeB && (
        <text x="322" y="226" fontFamily={SANS} fontSize="10.5" fontWeight="700" fill="#059669">
          已初始化，跳过!
        </text>
      )}

      {/* Node: main */}
      <g className="viz-anim">
        <rect x="168" y="52" width="120" height="44" rx="10" {...nodeStyle(activeMain, doneMain)} />
        <text x="228" y="72" textAnchor="middle" fontFamily={MONO} fontSize="13" fontWeight="700" fill="#0F172A">
          package main
        </text>
        <text x="228" y="88" textAnchor="middle" fontFamily={MONO} fontSize="10" fill="#64748B">
          {doneMain ? '✓ init + main()' : '等待依赖完成'}
        </text>
      </g>

      {/* Node: pkgA */}
      <g className="viz-anim">
        <rect x="52" y="148" width="136" height="46" rx="10" {...nodeStyle(activeA, doneA)} />
        <text x="120" y="168" textAnchor="middle" fontFamily={MONO} fontSize="13" fontWeight="700" fill="#0F172A">
          pkgA
        </text>
        <text x="120" y="185" textAnchor="middle" fontFamily={MONO} fontSize="10" fill="#64748B">
          {doneA ? '✓ 已完成 (#2)' : 'import pkgC'}
        </text>
      </g>

      {/* Node: pkgB */}
      <g className="viz-anim">
        <rect x="268" y="148" width="136" height="46" rx="10" {...nodeStyle(activeB, doneB)} />
        <text x="336" y="168" textAnchor="middle" fontFamily={MONO} fontSize="13" fontWeight="700" fill="#0F172A">
          pkgB
        </text>
        <text x="336" y="185" textAnchor="middle" fontFamily={MONO} fontSize="10" fill="#64748B">
          {doneB ? '✓ 已完成 (#3)' : 'import _ "pkgC"'}
        </text>
      </g>

      {/* Node: pkgC */}
      <g className="viz-anim">
        <rect x="158" y="232" width="140" height="46" rx="10" {...nodeStyle(activeC, doneC)} />
        <text x="228" y="252" textAnchor="middle" fontFamily={MONO} fontSize="13" fontWeight="700" fill="#0F172A">
          pkgC (最底层)
        </text>
        <text x="228" y="269" textAnchor="middle" fontFamily={MONO} fontSize="10" fill="#64748B">
          {doneC ? '✓ 仅执行 1 次 (#1)' : '无外部依赖'}
        </text>
      </g>

      {/* Right: Single-Package Internal Order */}
      <rect x="454" y="16" width="308" height="278" rx="12" fill="#FFFFFF" stroke="#CBD5E1" />
      <text x="470" y="39" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill="#0F172A">
        同包内部严格顺序（单 Goroutine 串行）
      </text>

      {[
        { num: '1', title: '包级常量 const', detail: '编译期求值，不依赖运行时', hi: step >= 1 },
        { num: '2', title: '包级变量 var（按依赖拓扑！）', detail: 'var a = b + 1; var b = 2 → 先算 b 再算 a', hi: step >= 1 },
        { num: '3', title: '包内 init() 函数', detail: '多文件按文件名字典序；同文件自上而下', hi: step >= 2 },
        { num: '4', title: 'main.main() 入口', detail: '全部依赖 init 完毕后执行；返回即 exit(0)', hi: step === 4 },
      ].map((item, idx) => {
        const y = 54 + idx * 57;
        return (
          <g key={item.num}>
            <rect
              x="468"
              y={y}
              width="280"
              height="48"
              rx="8"
              fill={item.hi ? '#F0F9FF' : '#F8FAFC'}
              stroke={item.hi ? '#00ADD8' : '#E2E8F0'}
              strokeWidth={idx === 3 && step === 4 ? 2 : 1.2}
              className="viz-anim"
            />
            <circle cx="488" cy={y + 24} r="11" fill={item.hi ? '#00ADD8' : '#CBD5E1'} />
            <text x="488" y={y + 28} textAnchor="middle" fontFamily={MONO} fontSize="11" fontWeight="700" fill="#FFFFFF">
              {item.num}
            </text>
            <text x="508" y={y + 20} fontFamily={SANS} fontSize="12" fontWeight="700" fill="#0F172A">
              {item.title}
            </text>
            <text x="508" y={y + 38} fontFamily={SANS} fontSize="10.5" fill="#475569">
              {item.detail}
            </text>
          </g>
        );
      })}

      {/* Bottom Execution Timeline */}
      <rect x="18" y="308" width="744" height="68" rx="12" fill="#FFFFFF" stroke="#E2E8F0" />
      <text x="34" y="328" fontFamily={SANS} fontSize="11.5" fontWeight="700" fill="#64748B">
        runtime.main → doInit() 串行执行时间轴
      </text>
      {timeline.map((t, idx) => {
        const x = 30 + idx * 182;
        return (
          <g key={t.label} className="viz-anim">
            <rect
              x={x}
              y="336"
              width="174"
              height="30"
              rx="7"
              fill={t.active ? '#00ADD8' : t.done ? '#D1FAE5' : '#F1F5F9'}
              stroke={t.active ? '#007D9C' : t.done ? '#6EE7B7' : '#E2E8F0'}
            />
            <text
              x={x + 87}
              y="355"
              textAnchor="middle"
              fontFamily={MONO}
              fontSize="10.2"
              fontWeight="700"
              fill={t.active ? '#FFFFFF' : t.done ? '#065F46' : '#64748B'}
            >
              {t.label} · {t.sub}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function EscapeAnalysisStage({ step }: { step: number }) {
  // step 0: Stack (Goroutine private, SP O(1), 0 GC) vs Heap (global mallocgc + GC)
  // step 1: Case A - No escape (local var stays on stack, freed on return)
  // step 2: Case B - Pointer escape (return &s -> moved to heap to preserve 2 invariants)
  // step 3: Case C - Interface any boxing (fmt.Println(x) -> escapes to heap)
  // step 4: Case D - Go 1.25~1.27 optimizations (variable-size small slice on stack + <80B specialized malloc)
  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="Go 栈堆对比与编译期逃逸分析">
      <SvgDefs idPrefix="m12-esc" />

      {/* Left: Goroutine Stack */}
      <rect x="18" y="16" width="346" height="358" rx="12" fill="#ECFDF5" stroke="#A7F3D0" />
      <text x="34" y="40" fontFamily={SANS} fontSize="13.5" fontWeight="700" fill="#065F46">
        栈内存 Stack（单 G 私有 · 初始 2KB）
      </text>
      <text x="34" y="58" fontFamily={SANS} fontSize="11" fill="#047857">
        SP 移动 O(1) 分配/释放 · 零 GC 开销 · 极佳缓存局部性
      </text>

      {/* main frame */}
      <rect x="34" y="76" width="314" height="72" rx="8" fill="#FFFFFF" stroke="#6EE7B7" strokeWidth="1.5" />
      <text x="48" y="96" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#065F46">
        main() 栈帧
      </text>
      <text x="48" y="118" fontFamily={MONO} fontSize="11.5" fill="#334155">
        {step >= 2 ? 'ptr := StudentRegister()  // 0xc000104000' : '等待调用子函数...'}
      </text>
      <text x="48" y="137" fontFamily={MONO} fontSize="10.5" fill="#64748B">
        {step === 4 ? 'buf := make([]byte, n)   // n≤64B 未逃逸直接落栈!' : '栈指针 SP 向下线性增长'}
      </text>

      {/* child frame */}
      <rect
        x="34"
        y="164"
        width="314"
        height="128"
        rx="8"
        fill={step === 1 || step === 4 ? '#FFFFFF' : '#F8FAFC'}
        stroke={step === 1 || step === 4 ? '#059669' : '#94A3B8'}
        strokeWidth={step === 1 || step === 4 ? 2.2 : 1.3}
        strokeDasharray={step === 2 ? '5 3' : undefined}
        className="viz-anim"
      />
      <text x="48" y="186" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#0F172A">
        {step === 1
          ? 'calcSum() 栈帧（不逃逸）'
          : step === 2
            ? 'StudentRegister() 栈帧（返回即销毁!）'
            : step === 3
              ? 'logValue() 栈帧（传参给 any 接口）'
              : step === 4
                ? 'parseSmall(n) 栈帧（Go 1.25+ 变长小切片）'
                : '子函数栈帧（SP - size）'}
      </text>

      {step === 0 && (
        <g>
          <rect x="48" y="200" width="286" height="48" rx="6" fill="#F8FAFC" stroke="#CBD5E1" strokeDasharray="4 3" />
          <text x="62" y="220" fontFamily={SANS} fontSize="11.5" fontWeight="700" fill="#334155">
            编译期静态追踪数据流（EscNone vs Heap）
          </text>
          <text x="62" y="238" fontFamily={SANS} fontSize="11" fill="#64748B">
            能严格证明不逸出栈帧 → 留栈；否则保守提升到堆
          </text>
        </g>
      )}

      {step === 1 && (
        <g>
          <rect x="48" y="200" width="286" height="44" rx="6" fill="#D1FAE5" stroke="#059669" />
          <text x="62" y="219" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#064E3B">
            local := Student{`{"Jim", 18}`} (EscNone)
          </text>
          <text x="62" y="236" fontFamily={SANS} fontSize="11" fill="#047857">
            未逸出当前帧 → 函数返回时 SP 回收，零 GC 压力
          </text>
        </g>
      )}

      {step === 2 && (
        <g>
          <rect x="48" y="200" width="286" height="44" rx="6" fill="#FFE4E6" stroke="#E11D48" strokeDasharray="4 3" />
          <text x="62" y="219" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#9F1239">
            s := new(Student) // return s 逸出栈帧!
          </text>
          <text x="62" y="236" fontFamily={SANS} fontSize="11" fill="#BE123C">
            若留在栈上，返回后变成悬垂野指针 → 强制逃逸到堆
          </text>
        </g>
      )}

      {step === 3 && (
        <g>
          <rect x="48" y="200" width="286" height="44" rx="6" fill="#FEF3C7" stroke="#D97706" />
          <text x="62" y="219" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#92400E">
            fmt.Println(x) // 实参装箱为 any(eface)
          </text>
          <text x="62" y="236" fontFamily={SANS} fontSize="11" fill="#B45309">
            动态类型/方法派发无法静态证明安全 → 保守逃逸
          </text>
        </g>
      )}

      {step === 4 && (
        <g>
          <rect x="48" y="200" width="286" height="48" rx="6" fill="#D1FAE5" stroke="#059669" strokeWidth="1.8" />
          <text x="62" y="219" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#064E3B">
            Go 1.25~1.26: make([]byte, n) → 栈上小缓冲
          </text>
          <text x="62" y="238" fontFamily={SANS} fontSize="11" fill="#047857">
            编译期未逃逸变长切片优先落栈，超阈值再回退堆
          </text>
        </g>
      )}

      {/* Two Invariants box */}
      <rect x="34" y="304" width="314" height="58" rx="8" fill="#FFFFFF" stroke="#A7F3D0" />
      <text x="46" y="324" fontFamily={SANS} fontSize="11.5" fontWeight="700" fill="#065F46">
        编译器逃逸分析两大铁律：
      </text>
      <text x="46" y="341" fontFamily={SANS} fontSize="11" fill="#334155">
        ① 指向栈对象的指针绝不能存入堆
      </text>
      <text x="46" y="356" fontFamily={SANS} fontSize="11" fill="#334155">
        ② 栈指针生命周期不可长于该栈帧
      </text>

      {/* Right: Global Heap */}
      <rect x="416" y="16" width="346" height="358" rx="12" fill="#FFFBEB" stroke="#FDE68A" />
      <text x="432" y="40" fontFamily={SANS} fontSize="13.5" fontWeight="700" fill="#92400E">
        堆内存 Heap（全局共享 · mallocgc + GC）
      </text>
      <text x="432" y="58" fontFamily={SANS} fontSize="11" fill="#B45309">
        跨函数共享 · 需并发 GC 标记清扫 · 热点逃逸拖慢吞吐
      </text>

      {/* Escaped Student object */}
      <g opacity={step >= 2 ? 1 : 0.22} className="viz-anim">
        <rect
          x="434"
          y="80"
          width="310"
          height="74"
          rx="9"
          fill="#FFFFFF"
          stroke={step === 2 ? '#E11D48' : '#F59E0B'}
          strokeWidth={step === 2 ? 2.2 : 1.5}
        />
        <text x="448" y="102" fontFamily={MONO} fontSize="10.8" fontWeight="700" fill="#9F1239">
          0xc0..4000 · Student{`{Name:"Jim", Age:18}`}
        </text>
        <text x="448" y="122" fontFamily={MONO} fontSize="10.5" fill="#E11D48">
          -gcflags="-m": new(Student) escapes to heap
        </text>
        <text x="448" y="141" fontFamily={SANS} fontSize="11" fill="#475569">
          生命周期跟随返回值延续，由 GC 回收
        </text>
      </g>

      {/* Escaped eface boxed int */}
      <g opacity={step >= 3 ? 1 : 0.22} className="viz-anim">
        <rect
          x="434"
          y="170"
          width="310"
          height="74"
          rx="9"
          fill="#FFFFFF"
          stroke={step === 3 ? '#D97706' : '#FCD34D'}
          strokeWidth={step === 3 ? 2.2 : 1.5}
        />
        <text x="448" y="192" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#92400E">
          0xc000104040 · eface.data → int(42)
        </text>
        <text x="448" y="212" fontFamily={MONO} fontSize="10.5" fill="#D97706">
          -gcflags="-m": x escapes to heap (any 装箱)
        </text>
        <text x="448" y="231" fontFamily={SANS} fontSize="11" fill="#475569">
          另外：闭包捕获、chan 传指针、切片存指针也会逃逸
        </text>
      </g>

      {/* Go 1.27 size-specialized malloc */}
      <g opacity={step === 4 ? 1 : 0.3} className="viz-anim">
        <rect
          x="434"
          y="260"
          width="310"
          height="100"
          rx="9"
          fill={step === 4 ? '#EEF2FF' : '#FFFFFF'}
          stroke={step === 4 ? '#4F46E5' : '#FDE68A'}
          strokeWidth={step === 4 ? 2.2 : 1.4}
        />
        <text x="448" y="284" fontFamily={SANS} fontSize="12" fontWeight="700" fill="#3730A3">
          Go 1.27 协同优化：小对象特化堆分配
        </text>
        <text x="448" y="305" fontFamily={MONO} fontSize="11" fill="#4338CA">
          size &lt; 80B → runtime.mallocgcSmall*
        </text>
        <text x="448" y="326" fontFamily={SANS} fontSize="11" fill="#475569">
          跳过通用尺寸计算与查表分支，不可避免的小对象
        </text>
        <text x="448" y="344" fontFamily={SANS} fontSize="11" fill="#475569">
          堆分配成本最高再降约 30%
        </text>
      </g>

      {/* Escape Arrows across boundary */}
      {step === 2 && (
        <path
          d="M 334 222 C 380 222, 380 116, 430 116"
          fill="none"
          stroke="#E11D48"
          strokeWidth="2.4"
          markerEnd="url(#m12-esc-arrow-rose)"
        />
      )}
      {step === 3 && (
        <path
          d="M 334 222 C 378 222, 384 206, 430 206"
          fill="none"
          stroke="#D97706"
          strokeWidth="2.4"
          markerEnd="url(#m12-esc-arrow-amber)"
        />
      )}
    </svg>
  );
}

export const module12InitEscape: ModuleDef = {
  id: '1.2-init-escape',
  chapter: '第一章 · 基础语法与核心容器',
  code: '1.2',
  title: '程序初始化与逃逸分析',
  shortTitle: '初始化与逃逸',
  summary: '拆解跨包依赖图 init() 执行顺序，以及编译器如何在栈与堆之间判定变量逃逸（含 Go 1.25~1.27 最新优化）。',
  googleDocUrl:
    'https://docs.google.com/document/d/1hTv0HpWWMxdnueHXHuqzUeZUEHnValkikrjGrkqat5Q/edit',
  presets: [
    {
      id: 'pkg-init',
      label: '跨包依赖拓扑与 init() 执行链',
      shortLabel: '包初始化顺序',
      subtitle: '深度优先、全局仅一次、同包 const → 拓扑 var → init() → main()',
      codeTitle: 'init_order.go',
      code: [
        '// main.go',
        'import (',
        '    "app/pkgA"  // 依赖 pkgC',
        '    "app/pkgB"  // 也匿名导入 _ "app/pkgC"',
        ')',
        'const Ver = "1.27"        // ① 常量',
        'var a = b + 1             // ② 按拓扑先算 b 再算 a',
        'var b = 2',
        'func init() { /* ... */ } // ③ init()',
        'func main() { /* ... */ } // ④ 主入口，返回即 exit(0)',
      ],
      steps: [
        {
          id: 'dag',
          title: 'runtime.main 启动，构建包依赖图',
          badge: 'DFS 拓扑序',
          badgeTone: 'cyan',
          description:
            '程序经 _rt0 → schedinit → runtime.main 后，在单一主 Goroutine 内按依赖图深度优先串行初始化全部导入包（Go 编译期严格禁止循环导入）。',
          highlightLines: [2, 3, 4],
        },
        {
          id: 'pkgc',
          title: '最深层依赖 pkgC 率先初始化',
          badge: '最先执行',
          badgeTone: 'indigo',
          description:
            'pkgA 依赖 pkgC，因此先下潜至最底层 pkgC，按「包级常量 → 拓扑变量 → init()」完成初始化，并标记为已初始化。',
          highlightLines: [3, 6, 7, 8, 9],
        },
        {
          id: 'pkga',
          title: '回溯初始化 pkgA',
          badge: '第 2 顺位',
          badgeTone: 'indigo',
          description:
            'pkgC 完成后回到 pkgA，依次执行 pkgA 内部的变量初始化与所有 init()（多文件按文件名字典序，同文件自上而下）。',
          highlightLines: [3, 9],
        },
        {
          id: 'pkgb',
          title: '初始化 pkgB（跳过已初始化的 pkgC）',
          badge: '全局仅一次',
          badgeTone: 'emerald',
          description:
            'pkgB 也通过 import _ "app/pkgC" 导入了 pkgC，但每个包在进程生命周期内保证全局仅初始化一次，直接跳过 pkgC，执行 pkgB 自身 init()。',
          highlightLines: [4, 9],
          keyInsight: '匿名导入 _ "pkg" 常用于数据库驱动（mysql）或 pprof 的无侵入副作用注册。',
        },
        {
          id: 'main',
          title: '初始化 main 包并进入 main.main()',
          badge: '启动完成',
          badgeTone: 'emerald',
          description:
            '所有依赖包就绪后，初始化 main 包：先解析变量依赖拓扑（先 b=2 再 a=3），执行 main 的 init()，最后调用 main.main()。',
          highlightLines: [6, 7, 8, 9, 10],
          keyInsight: '避免在 init() 中做网络/DB 等易失败 I/O——init() 无法返回 error 且会拖慢单元测试。',
        },
      ],
      renderStage: (step) => <PkgInitStage step={step} />,
    },
    {
      id: 'escape-analysis',
      label: '栈堆判定与逃逸分析（含 Go 1.25~1.27）',
      shortLabel: '逃逸分析',
      subtitle: '为什么 Go 不靠 new 决定堆/栈，以及指针、any 装箱与变长切片如何触发逃逸',
      codeTitle: 'escape_demo.go',
      code: [
        'func calcSum() int {',
        '    local := Student{"Jim", 18} // 未逃逸 → 栈帧分配',
        '    return local.Age',
        '}',
        'func StudentRegister() *Student {',
        '    s := new(Student) // 返回局部指针 → 逃逸到堆!',
        '    return s',
        '}',
        'func logVal(x int) { fmt.Println(x) } // any 装箱逃逸',
        'func parseSmall(n int) { b := make([]byte, n); _ = b }',
      ],
      steps: [
        {
          id: 'overview',
          title: '栈内存 vs 堆内存的核心代价差异',
          badge: '编译期静态决策',
          badgeTone: 'cyan',
          description:
            'Go 没有强制放栈或放堆的关键字。编译器在编译期追踪指针数据流，只要能证明变量不逸出栈帧且尺寸可控，就放栈上享 O(1) 分配与零 GC。',
          highlightLines: [1, 2],
        },
        {
          id: 'no-escape',
          title: '场景 1：未逃逸局部变量（EscNone）',
          badge: '零 GC 开销',
          badgeTone: 'emerald',
          description:
            'local 仅在 calcSum() 内读取字段并返回 int 值副本，其地址从未暴露给外部。函数结束 SP 向上弹回即刻销毁。',
          highlightLines: [1, 2, 3],
        },
        {
          id: 'ptr-escape',
          title: '场景 2：指针逃逸（return &local）',
          badge: 'moved to heap',
          badgeTone: 'rose',
          description:
            'StudentRegister() 返回了局部对象指针。若放栈上，函数返回栈帧销毁会造成悬垂指针（违反铁律 ②），编译器将其提升至堆上由 GC 托管。',
          highlightLines: [5, 6, 7],
          keyInsight: '小结构体直接传值在栈上拷贝往往比传指针更快——盲目传指针会诱发逃逸与缓存失效！',
        },
        {
          id: 'iface-escape',
          title: '场景 3：any / interface{} 装箱与动态派发',
          badge: '动态类型逃逸',
          badgeTone: 'amber',
          description:
            'fmt.Println 接收 ...any，编译期无法静态追踪接口内部动态派发是否会留存指针，保守将装箱值分配到堆上。',
          highlightLines: [9],
        },
        {
          id: 'modern-opt',
          title: 'Go 1.25 ~ 1.27 现代逃逸与分配优化',
          badge: 'Go 1.25–1.27',
          badgeTone: 'indigo',
          description:
            '老教材常说“变长切片 make([]byte, n) 必逃逸”；Go 1.25~1.26 已优化未逃逸变长小切片优先落栈！同时 Go 1.27 对 <80B 堆分配生成特化调用降本约 30%。',
          highlightLines: [10],
          keyInsight: '实测务必用 go build -gcflags="-m"（不关内联）结合 benchmem 与 pprof 数据驱动调优。',
        },
      ],
      renderStage: (step) => <EscapeAnalysisStage step={step} />,
    },
  ],
};
