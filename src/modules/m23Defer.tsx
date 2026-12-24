import { MONO, SANS, SvgDefs } from '../components/SvgHelpers';
import type { ModuleDef } from '../types';

function ReturnThreeStepsStage({ step }: { step: number }) {
  // Compare f1() int (anonymous return) vs f2() (r int) (named return) + eager arg evaluation
  // step 0: register defer (args evaluated IMMEDIATELY, closure captures ref) -> LIFO stack
  // step 1: return Step 1 — assign return slot (f1: ret=x=1; f2: r=1)
  // step 2: return Step 2 — run defers in LIFO order (f1: x++ -> ret still 1! f2: r++ -> r becomes 2!)
  // step 3: return Step 3 — RET returns slot value (f1 -> 1, f2 -> 2)
  const s1 = step >= 1;
  const s2 = step >= 2;
  const s3 = step >= 3;

  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="defer LIFO 与 return 三步法对比">
      <SvgDefs idPrefix="m23-ret" />

      {/* Top 3-step pipeline */}
      {[
        { n: '注册阶段', sub: '实参即刻求值 · LIFO 压栈', active: step === 0, done: step > 0 },
        { n: 'return ① 赋值', sub: '写入函数返回值槽位', active: step === 1, done: step > 1 },
        { n: 'return ② 弹栈', sub: 'LIFO 逆序执行 defer', active: step === 2, done: step > 2 },
        { n: 'return ③ RET', sub: '携返回值槽退出函数', active: step === 3, done: false },
      ].map((p, i) => {
        const x = 22 + i * 188;
        return (
          <g key={p.n}>
            <rect
              x={x}
              y="16"
              width="174"
              height="48"
              rx="9"
              fill={p.active ? '#00ADD8' : p.done ? '#ECFDF5' : '#F8FAFC'}
              stroke={p.active ? '#007D9C' : p.done ? '#059669' : '#CBD5E1'}
              strokeWidth={p.active ? 2 : 1.2}
            />
            <text x={x + 87} y="36" textAnchor="middle" fontFamily={SANS} fontSize="11.5" fontWeight="700" fill={p.active ? '#FFFFFF' : p.done ? '#065F46' : '#334155'}>
              {p.n}
            </text>
            <text x={x + 87} y="53" textAnchor="middle" fontFamily={SANS} fontSize="10" fill={p.active ? '#E0F7FC' : '#64748B'}>
              {p.sub}
            </text>
          </g>
        );
      })}

      {/* Left: Anonymous return f1() int */}
      <rect x="22" y="80" width="356" height="292" rx="12" fill="#FFFBEB" stroke="#FDE68A" strokeWidth="1.6" />
      <text x="38" y="106" fontFamily={MONO} fontSize="12.5" fontWeight="700" fill="#92400E">
        匿名返回值：func f1() int
      </text>

      <rect x="38" y="120" width="152" height="62" rx="8" fill="#FFFFFF" stroke="#F59E0B" />
      <text x="114" y="140" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fill="#64748B">局部变量 x</text>
      <text x="114" y="166" textAnchor="middle" fontFamily={MONO} fontSize="18" fontWeight="800" fill="#B45309">
        {s2 ? '2 (x++)' : '1'}
      </text>

      <rect x="206" y="120" width="156" height="62" rx="8" fill={s1 ? '#FEF3C7' : '#FFFFFF'} stroke={s1 ? '#D97706' : '#CBD5E1'} strokeWidth={s1 ? 2 : 1.2} />
      <text x="284" y="140" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fill="#92400E">隐藏返回值槽 ~r0</text>
      <text x="284" y="166" textAnchor="middle" fontFamily={MONO} fontSize="18" fontWeight="800" fill="#0F172A">
        {s1 ? '1 (已拷贝!)' : '0'}
      </text>

      {s1 && (
        <line x1="190" y1="151" x2="204" y2="151" stroke="#D97706" strokeWidth="2" markerEnd="url(#m23-ret-arrow-amber)" />
      )}

      <rect x="38" y="198" width="324" height="72" rx="8" fill="#FFFFFF" stroke="#FDE68A" />
      <text x="52" y="220" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#0F172A">
        defer func() {`{ x++ }`}()
      </text>
      <text x="52" y="242" fontFamily={SANS} fontSize="11.5" fill="#475569">
        {s2 ? '修改的是局部变量 x（1 → 2），但 ~r0 早已固定为 1！' : '闭包捕获 x 的引用，等待 return ① 之后才执行'}
      </text>
      <text x="52" y="260" fontFamily={SANS} fontSize="11" fill="#B45309">
        若为 defer fmt.Println(x)，实参 x=1 在注册瞬间就已拷贝！
      </text>

      <rect x="38" y="286" width="324" height="68" rx="9" fill={s3 ? '#FEF3C7' : '#FFFFFF'} stroke={s3 ? '#D97706' : '#E2E8F0'} strokeWidth={s3 ? 2 : 1.2} />
      <text x="200" y="314" textAnchor="middle" fontFamily={MONO} fontSize="15" fontWeight="800" fill="#B45309">
        {s3 ? '最终 RET 返回：1' : '等待 RET ...'}
      </text>
      <text x="200" y="338" textAnchor="middle" fontFamily={SANS} fontSize="11" fill="#78350F">
        匿名返回值无法被 defer 闭包改写
      </text>

      {/* Right: Named return f2() (r int) */}
      <rect x="402" y="80" width="356" height="292" rx="12" fill="#ECFDF5" stroke="#6EE7B7" strokeWidth="1.6" />
      <text x="418" y="106" fontFamily={MONO} fontSize="12.5" fontWeight="700" fill="#047857">
        命名返回值：func f2() (r int)
      </text>

      <rect x="418" y="120" width="324" height="62" rx="8" fill={s2 ? '#D1FAE5' : '#FFFFFF'} stroke="#059669" strokeWidth={s2 ? 2.2 : 1.5} />
      <text x="580" y="140" textAnchor="middle" fontFamily={MONO} fontSize="11" fill="#047857">
        唯一共享槽位：命名返回值 r（即返回值本身！）
      </text>
      <text x="580" y="166" textAnchor="middle" fontFamily={MONO} fontSize="18" fontWeight="800" fill="#064E3B">
        {s2 ? 'r = 2  (defer 直接改写返回值!)' : s1 ? 'r = 1  (return 1 赋值 r)' : 'r = 0'}
      </text>

      <rect x="418" y="198" width="324" height="72" rx="8" fill="#FFFFFF" stroke="#A7F3D0" />
      <text x="432" y="220" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#064E3B">
        defer func() {`{ r++ }`}()
      </text>
      <text x="432" y="242" fontFamily={SANS} fontSize="11.5" fill="#475569">
        {s2 ? '闭包直接操作返回值槽 r（1 → 2），生效于 RET 之前！' : '经典用途：在 defer 中统一包装 error 或 recover 赋值 err'}
      </text>
      <text x="432" y="260" fontFamily={MONO} fontSize="10.5" fill="#059669">
        defer func() {`{ if err != nil { err = fmt.Errorf(...) } }`}()
      </text>

      <rect x="418" y="286" width="324" height="68" rx="9" fill={s3 ? '#D1FAE5' : '#FFFFFF'} stroke={s3 ? '#059669' : '#E2E8F0'} strokeWidth={s3 ? 2 : 1.2} />
      <text x="580" y="314" textAnchor="middle" fontFamily={MONO} fontSize="15" fontWeight="800" fill="#047857">
        {s3 ? '最终 RET 返回：2' : '等待 RET ...'}
      </text>
      <text x="580" y="338" textAnchor="middle" fontFamily={SANS} fontSize="11" fill="#065F46">
        命名返回值允许 defer 在退出前拦截改写
      </text>
    </svg>
  );
}

function DeferThreeGensStage({ step }: { step: number }) {
  // step 0: Gen 1 Heap (<=1.12 or inside for loop!)
  // step 1: Gen 2 Stack (1.13 deferprocStack, +30% faster)
  // step 2: Gen 3 Open-Coded (1.14+ inline + 1-byte deferBits bitmask, ~0 overhead!)
  // step 3: Go 1.23 rangefunc cross-frame defer + panic(nil) -> *runtime.PanicNilError (1.21+)
  const gens = [
    {
      gen: '第一代 · 堆分配',
      ver: 'Go ≤ 1.12 / 循环内回退',
      fn: 'runtime.deferproc',
      desc1: '从 P/全局 deferpool 分配 _defer 挂 g._defer 链表',
      desc2: '有池锁与 GC 扫描开销；严禁在 for 循环内直接 defer！',
      col: '#E11D48',
      bg: '#FFF1F2',
    },
    {
      gen: '第二代 · 栈分配',
      ver: 'Go 1.13（loopdepth == 1）',
      fn: 'runtime.deferprocStack',
      desc1: '直接在当前函数栈帧分配 _defer 节点再链入 g._defer',
      desc2: '函数返回随栈帧自动释放，零堆分配，性能提升 ~30%',
      col: '#D97706',
      bg: '#FFFBEB',
    },
    {
      gen: '第三代 · 开放编码（首选）',
      ver: 'Go 1.14+（≤8 个且无循环）',
      fn: '1B deferBits 位图内联展开',
      desc1: '编译期把 defer 直接内联到每个 return 之前，零链表操作',
      desc2: '仅靠 1 字节位图记录哪些分支已执行；panic 时借 funcdata 补扫',
      col: '#059669',
      bg: '#ECFDF5',
    },
  ];

  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="Go Defer 三代性能优化演进与 Go 1.23 rangefunc">
      <SvgDefs idPrefix="m23-gen" />

      {gens.map((g, idx) => {
        const y = 18 + idx * 88;
        const active = step === idx;
        return (
          <g key={g.gen} opacity={step === 3 ? 0.55 : active ? 1 : 0.35} className="viz-anim">
            <rect x="22" y={y} width="736" height="76" rx="11" fill={g.bg} stroke={g.col} strokeWidth={active ? 2.4 : 1.3} />
            <rect x="38" y={y + 13} width="154" height="24" rx="6" fill={g.col} />
            <text x="115" y={y + 29} textAnchor="middle" fontFamily={SANS} fontSize="11.5" fontWeight="700" fill="#FFFFFF">
              {g.gen}
            </text>
            <text x="204" y={y + 29} fontFamily={MONO} fontSize="12" fontWeight="700" fill="#0F172A">
              {g.ver}  ·  {g.fn}
            </text>
            <text x="38" y={y + 52} fontFamily={SANS} fontSize="11.5" fill="#334155">
              {g.desc1}
            </text>
            <text x="38" y={y + 68} fontFamily={SANS} fontSize="11" fontWeight="600" fill={g.col}>
              {g.desc2}
            </text>
          </g>
        );
      })}

      {/* Bottom: Go 1.21+ PanicNilError & Go 1.23 Range-over-Func deferrangefunc */}
      <g opacity={step === 3 ? 1 : 0.3} className="viz-anim">
        <rect x="22" y="286" width="736" height="86" rx="11" fill="#EEF2FF" stroke="#4F46E5" strokeWidth={step === 3 ? 2.4 : 1.3} />
        <rect x="38" y="299" width="166" height="22" rx="6" fill="#4F46E5" />
        <text x="121" y="314" textAnchor="middle" fontFamily={SANS} fontSize="10.5" fontWeight="700" fill="#FFFFFF">
          Go 1.21 ~ 1.23+ 现代特性
        </text>
        <text x="216" y="314" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#3730A3">
          deferrangefunc 跨帧挂载 &amp; panic(nil) 包装
        </text>
        <text x="38" y="340" fontFamily={SANS} fontSize="11.5" fill="#334155">
          • Go 1.23 Range-over-Func：循环体被编为 yield 闭包，循环内 defer 经 deferprocat 原子挂入外层函数帧按 LIFO 执行。
        </text>
        <text x="38" y="360" fontFamily={SANS} fontSize="11.5" fill="#334155">
          • Go 1.21+：panic(nil) 自动包装为 *runtime.PanicNilError 消除 recover()==nil 歧义；诊断策略用 -gcflags="-d=defer"。
        </text>
      </g>
    </svg>
  );
}

export const module23Defer: ModuleDef = {
  id: '2.3-defer',
  chapter: '第二章 · 接口、反射与控制流底层',
  code: '2.3',
  title: 'Go Defer 底层原理',
  shortTitle: 'Defer 底层',
  summary: '直观演练 return 三步模型（匿名 vs 命名返回值）、Defer 三代性能优化演进与 Go 1.23 rangefunc 跨帧挂载。',
  googleDocUrl:
    'https://docs.google.com/document/d/1ddyfiml4zlNKm_9kl2eUS2ZEkNNsUyWKhyWshSFLBCc/edit',
  presets: [
    {
      id: 'return-three-steps',
      label: 'LIFO 与 return 三步法（匿名 vs 命名返回值）',
      shortLabel: 'return 三步法',
      subtitle: '为什么 f1() 返回 1 而 f2() 返回 2？拆解 return 的三条原子步骤',
      codeTitle: 'defer_return.go',
      code: [
        'func f1() int { // 匿名返回值：隐藏槽位 ~r0',
        '    x := 1',
        '    defer func() { x++ }() // 改的是局部 x',
        '    return x               // ① ~r0=x(1) → ② defer → ③ RET',
        '} // 返回 1',
        '',
        'func f2() (r int) { // 命名返回值：r 即返回槽',
        '    defer func() { r++ }() // 直接改写返回槽 r!',
        '    return 1               // ① r=1 → ② r++(2) → ③ RET',
        '} // 返回 2',
      ],
      steps: [
        {
          id: 'reg',
          title: '注册 defer：实参即刻求值，闭包按引用捕获',
          badge: 'LIFO 逆序',
          badgeTone: 'cyan',
          description:
            '遇到 defer 语句时，显式实参与函数值立即求值拷贝；闭包内引用的外层变量则按引用绑定，等到函数退出前才读取最新值。',
          highlightLines: [2, 3, 8],
          keyInsight: '作用域为函数级而非代码块级：os.Exit/throw 会跳过 defer，runtime.Goexit 会正常执行。',
        },
        {
          id: 'assign',
          title: 'return 第 ① 步：先给返回值槽赋值',
          badge: 'Step 1: 赋值',
          badgeTone: 'amber',
          description:
            'return 语句不是原子指令！第一步先把结果写入返回值槽：f1 把 x(1) 拷贝进隐藏槽 ~r0；f2 则直接把 1 赋值给命名返回值 r。',
          highlightLines: [4, 9],
          keyInsight: '理解了“return 不是原子操作”，99% 的 defer 面试输出推演题都能一秒看穿。',
        },
        {
          id: 'exec-defer',
          title: 'return 第 ② 步：按 LIFO 逆序执行已注册的 defer',
          badge: 'Step 2: 弹栈',
          badgeTone: 'indigo',
          description:
            '此时 f1 的 defer 把局部 x 改成了 2，但隐藏槽 ~r0 早已固定为 1；而 f2 的 defer 直接把返回值槽 r 从 1 改成了 2！',
          highlightLines: [3, 8],
          keyInsight: '工程中常用命名返回值 (err error) 在 defer 中统一补充错误上下文或捕获 recover()。',
        },
        {
          id: 'ret',
          title: 'return 第 ③ 步：执行 RET 携返回值槽退出函数',
          badge: 'f1→1 · f2→2',
          badgeTone: 'emerald',
          description:
            '最后 CPU 执行 RET 指令将返回值槽交回调用方：f1 返回 1，f2 返回 2。',
          highlightLines: [5, 10],
          keyInsight: 'recover 必须在 defer 函数内直接调用才生效，且无法跨 Goroutine 捕获 panic。',
        },
      ],
      renderStage: (step) => <ReturnThreeStepsStage step={step} />,
    },
    {
      id: 'three-generations',
      label: '三代性能优化演进 & Go 1.23 rangefunc',
      shortLabel: '三代演进',
      subtitle: '从堆池分配 → 栈帧分配 → 开放编码位图近零开销，以及为什么禁循环内 defer',
      codeTitle: 'defer_evolution.go',
      code: [
        '// 排查 defer 落盘策略：go build -gcflags="-d=defer"',
        'func fastOpenCoded(f *os.File) {',
        '    defer f.Close() // ≤8个且无循环 → 开放编码内联展开!',
        '}',
        'func slowLoop(files []string) {',
        '    for _, name := range files {',
        '        f, _ := os.Open(name)',
        '        defer f.Close() // ❌ 退化堆分配 + FD 堆积到函数结束!',
        '    }',
        '}',
      ],
      steps: [
        {
          id: 'gen1',
          title: '第一代（≤1.12 / 循环内）：堆分配 + deferpool',
          badge: '最慢 · 需避坑',
          badgeTone: 'rose',
          description:
            '早期所有 defer 都在堆上通过 runtime.deferproc 分配节点并挂入 g._defer 链表。至今在 for 循环内直接写 defer 仍会退化回堆分配！',
          highlightLines: [5, 6, 7, 8, 9],
          keyInsight: '循环内释放资源应抽离独立匿名函数或子函数，避免 FD 泄漏与堆分配退化。',
        },
        {
          id: 'gen2',
          title: '第二代（Go 1.13）：栈分配 deferprocStack',
          badge: '提速 ~30%',
          badgeTone: 'amber',
          description:
            '当每个 defer 最多执行一次（loopdepth == 1）时，编译器直接在当前函数栈帧分配 _defer 结构体再挂链，省去堆分配与 GC 压力。',
          highlightLines: [1, 2],
          keyInsight: 'g._defer 链表通过 d.sp == getcallersp() 精准界定当前函数栈帧的 defer 边界。',
        },
        {
          id: 'gen3',
          title: '第三代（Go 1.14+ 首选）：开放编码 + 1B deferBits 位图',
          badge: '近零开销',
          badgeTone: 'emerald',
          description:
            '满足 ≤8 个 defer、无循环、未禁优化且 NumReturns×NumDefers≤15 时，编译器直接把 defer 内联展开到 return 前，靠 1 字节位图判断分支是否注册。',
          highlightLines: [2, 3, 4],
          keyInsight: '若中途发生 panic，运行时借助 funcdata 栈扫描表补全执行所有活跃的开放编码 defer。',
        },
        {
          id: 'modern',
          title: 'Go 1.21~1.23+：Range-over-Func 跨帧挂载与 PanicNilError',
          badge: 'Go 1.23 演进',
          badgeTone: 'indigo',
          description:
            'Go 1.23 迭代器循环体会被编为 yield 闭包，运行时用 deferrangefunc 哨兵节点 + deferprocat 保证循环内 defer 仍随外层函数按 LIFO 释放。',
          highlightLines: [1],
          keyInsight: '检查代码是否走开放编码须用 go build -gcflags="-d=defer"（而非逃逸分析的 -m）。',
        },
      ],
      renderStage: (step) => <DeferThreeGensStage step={step} />,
    },
  ],
};
