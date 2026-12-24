import { MONO, SANS, SvgDefs } from '../components/SvgHelpers';
import type { ModuleDef } from '../types';

function TokenRingStage({ step }: { step: number }) {
  // Classic Go concurrency coding interview universal template:
  // 3 goroutines printing cat -> dog -> fish via token-ring channels ch1 -> ch2 -> ch3 -> ch1
  // step 0: Token injected into ch1 -> G1(cat) wakes up, prints "cat", passes token to ch2
  // step 1: G2(dog) wakes up, prints "dog", passes token to ch3
  // step 2: G3(fish) wakes up, prints "fish", passes token back to ch1 (next round!)
  // step 3: Six Memory Leaks & 4-Layer Performance Optimization Checklist
  if (step === 3) {
    return (
      <svg viewBox="0 0 780 390" role="img" aria-label="Go 六大内存泄漏根因与性能调优闭环">
        <SvgDefs idPrefix="m61-leak" />
        <text x="24" y="34" fontFamily={SANS} fontSize="13.5" fontWeight="700" fill="#0F172A">
          Go 线上六大内存泄漏根因与数据驱动调优闭环
        </text>
        {[
          { x: 22, y: 52, t: '1. Goroutine 阻塞泄漏', s: 'Go 1.27 goroutineleak 零误报定位', col: '#E11D48' },
          { x: 274, y: 52, t: '2. 大切片/大串子视图滞留', s: 'slices.Clone / strings.Clone 断链', col: '#D97706' },
          { x: 526, y: 52, t: '3. 全局大 Map 只增不缩容', s: '重建 Map 或 clear(m) 复用容量', col: '#4F46E5' },
          { x: 22, y: 138, t: '4. 未关 resp.Body / FD', s: '判 err 后立即 defer Close()', col: '#00ADD8' },
          { x: 274, y: 138, t: '5. 未 Stop 定时器(≤1.22)', s: '升级 Go 1.23+ GC 自动回收 + Stop', col: '#059669' },
          { x: 526, y: 138, t: '6. SetFinalizer 循环引用', s: '改用 Go 1.24+ AddCleanup + weak', col: '#7C3AED' },
        ].map((c) => (
          <g key={c.t}>
            <rect x={c.x} y={c.y} width="232" height="72" rx="10" fill="#FFFFFF" stroke={c.col} strokeWidth="1.6" />
            <text x={c.x + 12} y={c.y + 27} fontFamily={SANS} fontSize="12" fontWeight="700" fill={c.col}>{c.t}</text>
            <text x={c.x + 12} y={c.y + 52} fontFamily={SANS} fontSize="11" fill="#334155">{c.s}</text>
          </g>
        ))}

        {/* Bottom 4-Layer Perf Workflow */}
        <rect x="22" y="232" width="736" height="140" rx="12" fill="#ECFDF5" stroke="#059669" strokeWidth="1.6" />
        <text x="40" y="258" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill="#065F46">
          四层性能优化方法论（先量测后优化：benchstat + pprof + FlightRecorder）
        </text>
        {[
          { x: 40, n: '① 减分配/逃逸', v: '预分配 / sync.Pool / noscan' },
          { x: 220, n: '② 降锁竞争', v: '缩小临界区 / 分片 / atomic' },
          { x: 400, n: '③ 编译器与 PGO', v: '线上 profile 开 PGO 去虚化内联' },
          { x: 580, n: '④ 运行时旋钮', v: 'GOGC + GOMEMLIMIT 容器调优' },
        ].map((p) => (
          <g key={p.n}>
            <rect x={p.x} y="274" width="166" height="62" rx="8" fill="#FFFFFF" stroke="#6EE7B7" />
            <text x={p.x + 83} y="297" textAnchor="middle" fontFamily={SANS} fontSize="11.5" fontWeight="700" fill="#047857">{p.n}</text>
            <text x={p.x + 83} y="320" textAnchor="middle" fontFamily={SANS} fontSize="10.2" fill="#475569">{p.v}</text>
          </g>
        ))}
        <text x="40" y="358" fontFamily={MONO} fontSize="10.8" fill="#065F46">
          补缺要点：struct{`{}`} 作非空结构体末字段会触发 1B 防越界填充 · uintptr 不受 GC 追踪，指针算术优先 unsafe.Add！
        </text>
      </svg>
    );
  }

  const active = step; // 0=cat, 1=dog, 2=fish
  const nodes = [
    { idx: 0, name: 'G1 · cat', ch: '← ch1', nextCh: 'ch2 →', x: 64, col: '#00ADD8' },
    { idx: 1, name: 'G2 · dog', ch: '← ch2', nextCh: 'ch3 →', x: 304, col: '#4F46E5' },
    { idx: 2, name: 'G3 · fish', ch: '← ch3', nextCh: 'ch1 →', x: 544, col: '#059669' },
  ];
  const outputs = ['cat', 'cat → dog', 'cat → dog → fish'];

  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="令牌环 Channel 接力打印 cat dog fish">
      <SvgDefs idPrefix="m61-ring" />

      <text x="24" y="34" fontFamily={SANS} fontSize="13.5" fontWeight="700" fill="#0F172A">
        高频手写并发题通解：无缓冲/缓冲=1 令牌环（Token Ring）Channel 接力
      </text>
      <text x="24" y="54" fontFamily={SANS} fontSize="11.5" fill="#475569">
        一套骨架秒杀：交替打印奇偶数 / A1B2..Z26 / 三协程 cat-dog-fish / N 协程按尾号打 1~10000
      </text>

      {/* 3 Goroutine nodes */}
      {nodes.map((n) => {
        const isOn = active === n.idx;
        return (
          <g key={n.name} className="viz-anim">
            <rect
              x={n.x}
              y="88"
              width="172"
              height="128"
              rx="12"
              fill={isOn ? '#ECFDF5' : '#FFFFFF'}
              stroke={isOn ? n.col : '#CBD5E1'}
              strokeWidth={isOn ? 2.6 : 1.4}
            />
            <rect x={n.x + 16} y="102" width="140" height="24" rx="6" fill={isOn ? n.col : '#E2E8F0'} />
            <text x={n.x + 86} y="118" textAnchor="middle" fontFamily={MONO} fontSize="12" fontWeight="700" fill={isOn ? '#FFFFFF' : '#475569'}>
              {n.name}
            </text>
            <text x={n.x + 86} y="152" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fill="#334155">
              {isOn ? `收到令牌 ${n.ch}` : `阻塞等待 ${n.ch}`}
            </text>
            <text x={n.x + 86} y="176" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill={isOn ? n.col : '#94A3B8'}>
              {isOn ? `打印并传 ${n.nextCh}` : 'gopark 挂起中'}
            </text>
            <text x={n.x + 86} y="200" textAnchor="middle" fontFamily={SANS} fontSize="10" fill="#64748B">
              {isOn ? '当前唯一持有令牌' : '零忙等空转'}
            </text>
          </g>
        );
      })}

      {/* Ring arrows */}
      <line x1="236" y1="152" x2="298" y2="152" stroke={active === 0 ? '#00ADD8' : '#94A3B8'} strokeWidth={active === 0 ? 2.6 : 1.6} markerEnd={active === 0 ? 'url(#m61-ring-arrow-cyan)' : 'url(#m61-ring-arrow-slate)'} />
      <line x1="476" y1="152" x2="538" y2="152" stroke={active === 1 ? '#4F46E5' : '#94A3B8'} strokeWidth={active === 1 ? 2.6 : 1.6} markerEnd={active === 1 ? 'url(#m61-ring-arrow-indigo)' : 'url(#m61-ring-arrow-slate)'} />
      <path
        d="M 630 216 L 630 258 L 150 258 L 150 220"
        fill="none"
        stroke={active === 2 ? '#059669' : '#94A3B8'}
        strokeWidth={active === 2 ? 2.6 : 1.6}
        strokeLinejoin="round"
        markerEnd={active === 2 ? 'url(#m61-ring-arrow-emerald)' : 'url(#m61-ring-arrow-slate)'}
      />
      <rect x="318" y="246" width="144" height="22" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
      <text x="390" y="261" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fontWeight="700" fill="#059669">
        ch1 闭环接力下一轮
      </text>

      {/* Output terminal */}
      <rect x="24" y="286" width="732" height="84" rx="11" fill="#0F172A" />
      <text x="42" y="314" fontFamily={MONO} fontSize="11.5" fill="#94A3B8">
        stdout 严格有序输出（零锁、无死锁、最后一轮用缓冲=1 或判末轮防最后一次发送阻塞）：
      </text>
      <text x="42" y="346" fontFamily={MONO} fontSize="15" fontWeight="800" fill="#34D399">
        &gt; {outputs[active]}
      </text>
    </svg>
  );
}

export const module61QuizReview: ModuleDef = {
  id: '6.1-quiz-review',
  chapter: '第六章 · 实战调优与高频面试验收',
  code: '6.1',
  title: '查漏补缺、性能调优与并发编码实战',
  shortTitle: '实战与调优',
  summary: '掌握高频手写并发题万能“令牌环 Channel 接力”骨架，并系统排查六大线上内存泄漏与四层调优闭环。',
  googleDocUrl:
    'https://docs.google.com/document/d/1xyCvGBD_1b0EnV8gL2fCIZVa_1S-UCk2SpTgpWUJrMM/edit',
  presets: [
    {
      id: 'token-ring',
      label: '令牌环并发编码通解 & 六大内存泄漏定位矩阵',
      shortLabel: '令牌环与排障',
      subtitle: '一套令牌环通解搞定全部交替打印题，顺手收齐线上内存泄漏排查矩阵',
      codeTitle: 'token_ring.go',
      code: [
        'chs := []chan struct{}{make(chan struct{}, 1), make(chan struct{}), make(chan struct{})}',
        'words := []string{"cat", "dog", "fish"}',
        'var wg sync.WaitGroup',
        'for i := range 3 {',
        '    wg.Go(func() {',
        '        for range N {',
        '            <-chs[i]; fmt.Println(words[i])',
        '            chs[(i+1)%3] <- struct{}{}',
        '        }',
        '    })',
        '}',
        'chs[0] <- struct{}{}; wg.Wait()',
      ],
      steps: [
        {
          id: 'cat',
          title: '注入首枚令牌 → G1 打印 "cat" 并传递至 ch2',
          badge: 'Token → G1',
          badgeTone: 'cyan',
          description:
            '主协程向 chs[0]（缓冲=1 防止最后一轮 G3 写回 chs[0] 时死锁！）放入首枚空结构体令牌，G1 立即醒来打印 "cat" 并将令牌交给 chs[1]。',
          highlightLines: [1, 7, 8, 12],
          keyInsight: '使用 struct{} 作为信号令牌占用 0 字节，语义清晰表达“只传递控制权不传数据”。',
        },
        {
          id: 'dog',
          title: 'G2 收到 ch2 令牌 → 打印 "dog" 并传递至 ch3',
          badge: 'Token → G2',
          badgeTone: 'indigo',
          description:
            '同一时刻全系统只有唯一一枚令牌在环上流转，严格保证三个协程互斥且按确定顺序交替推进，完全不需要额外 Mutex 或条件变量。',
          highlightLines: [7, 8],
          keyInsight: '扩展到 N 协程按尾号打印 1~10000 或 A1B2..Z26，只需把令牌类型从 struct{} 改为当前序号 int 即可！',
        },
        {
          id: 'fish',
          title: 'G3 收到 ch3 令牌 → 打印 "fish" 闭环交回 ch1',
          badge: '闭环接力',
          badgeTone: 'emerald',
          description:
            'G3 打印完 "fish" 将令牌送回 chs[0] 开启下一轮；第 N 轮结束时因 chs[0] 容量为 1，G3 写入不阻塞直接优雅退出，wg.Wait() 顺利返回。',
          highlightLines: [1, 8, 12],
          keyInsight: '手写并发题最易踩的坑就是“最后一轮传令牌无人接收导致死锁”——给首通道设缓冲 1 一行化解！',
        },
        {
          id: 'leaks',
          title: '六大线上内存泄漏根因与四层数据驱动调优闭环',
          badge: '调优总览',
          badgeTone: 'amber',
          description:
            '线上排障牢记六大高频泄漏源（协程阻塞、大视图滞留、大 Map 不缩容、未关 FD/Body、旧版定时器、Finalizer 循环），调优一律以 benchstat + pprof 为基线。',
          highlightLines: [3, 5],
          keyInsight: '生产服务开启 PGO 编译优化并合理配置 GOMEMLIMIT，通常能白嫖 5%~15% 吞吐提升。',
        },
      ],
      renderStage: (step) => <TokenRingStage step={step} />,
    },
  ],
};
