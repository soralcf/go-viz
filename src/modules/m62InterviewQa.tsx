import { MONO, SANS, SvgDefs } from '../components/SvgHelpers';
import type { ModuleDef } from '../types';

function QaRoadmapStage({ step }: { step: number }) {
  // step 0: Classic interview deduction: GOMAXPROCS(1) + loop spawning G0..G9 -> WHY does G9 print FIRST, then 0,1,2...8?
  // step 1: Full 6-stage 48-question mastery heatmap & review checklist
  if (step === 1) {
    return (
      <svg viewBox="0 0 780 390" role="img" aria-label="Golang 6阶段48题高频面试全景图">
        <SvgDefs idPrefix="m62-map" />
        <text x="24" y="34" fontFamily={SANS} fontSize="13.5" fontWeight="700" fill="#0F172A">
          Golang 6 阶段 48 道高频面试题总验收全景（结论先行 + 底层机制 + Go 1.24~1.27 演进）
        </text>
        {[
          { x: 22, y: 54, s: '阶段 1 · Q1 ~ Q18', t: '基础、逃逸与核心容器', d: 'for range 1.22 · 逃逸 · String 零拷贝 · Slice 对齐 · Swiss Tables', col: '#00ADD8', bg: '#F0F9FF' },
          { x: 274, y: 54, s: '阶段 2 · Q19 ~ Q24', t: '接口、反射与 Defer', d: 'eface/iface · Typed nil · CanSet/TypeAssert · return 三步与开放编码', col: '#4F46E5', bg: '#EEF2FF' },
          { x: 526, y: 54, s: '阶段 3 · Q25 ~ Q34', t: '并发、同步与并发容器', d: 'hchan/selectgo · Context 剪枝 · Mutex 双模式 · HashTrieMap', col: '#059669', bg: '#ECFDF5' },
          { x: 22, y: 184, s: '阶段 4 · Q35 ~ Q39', t: '运行时三大支柱（必考！）', d: 'GMP/Work Stealing/SIGURG · TCMalloc 四级 · 混合写屏障 & Green Tea GC', col: '#E11D48', bg: '#FFF1F2' },
          { x: 274, y: 184, s: '阶段 5 · Q40 ~ Q45', t: '工程实践、Web 与微服务', d: 'error 包装 · synctest · Options · Gin Radix Tree · go-zero/Kratos SRE', col: '#D97706', bg: '#FFFBEB' },
          { x: 526, y: 184, s: '阶段 6 · Q46 ~ Q48', t: '排障调优与 10 道手写题', d: '六大泄漏定位 · pprof/FlightRecorder · 令牌环/优雅池/分治汇聚', col: '#7C3AED', bg: '#F5F3FF' },
        ].map((c) => (
          <g key={c.s}>
            <rect x={c.x} y={c.y} width="232" height="114" rx="11" fill={c.bg} stroke={c.col} strokeWidth="1.6" />
            <rect x={c.x + 12} y={c.y + 12} width="124" height="20" rx="5" fill={c.col} />
            <text x={c.x + 74} y={c.y + 26} textAnchor="middle" fontFamily={MONO} fontSize="10" fontWeight="700" fill="#FFFFFF">{c.s}</text>
            <text x={c.x + 12} y={c.y + 54} fontFamily={SANS} fontSize="12.5" fontWeight="700" fill="#0F172A">{c.t}</text>
            <text x={c.x + 12} y={c.y + 78} fontFamily={SANS} fontSize="10.5" fill="#475569">{c.d.slice(0, 22)}</text>
            <text x={c.x + 12} y={c.y + 97} fontFamily={SANS} fontSize="10.5" fill="#475569">{c.d.slice(22)}</text>
          </g>
        ))}

        <rect x="22" y="316" width="736" height="56" rx="10" fill="#0F172A" />
        <text x="42" y="349" fontFamily={SANS} fontSize="12" fontWeight="600" fill="#38BDF8">
          面试高分答题模板：① 一句话给结论 → ② 讲清数据结构/源码路径 → ③ 补一句 Go 1.24~1.27 最新演进与线上踩坑实证！
        </text>
      </svg>
    );
  }

  // Step 0: Classic GOMAXPROCS(1) runnext deduction
  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="面试必考推演：GOMAXPROCS=1 为何先打印 9 再打印 0..8">
      <SvgDefs idPrefix="m62-rn" />

      <text x="24" y="34" fontFamily={SANS} fontSize="13.5" fontWeight="700" fill="#0F172A">
        面试高频压轴推演题：GOMAXPROCS(1) 循环起 10 个协程，为何总是先打 9，再打 0 ~ 8？
      </text>

      {/* Single P0 */}
      <rect x="24" y="54" width="732" height="196" rx="12" fill="#F0F9FF" stroke="#00ADD8" strokeWidth="1.8" />
      <text x="42" y="80" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#007D9C">
        唯一逻辑处理器 P0（GOMAXPROCS = 1）在 wg.Wait() 触发调度前的队列快照：
      </text>

      {/* runnext */}
      <rect x="42" y="96" width="214" height="72" rx="10" fill="#D1FAE5" stroke="#059669" strokeWidth="2.4" />
      <text x="149" y="118" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#047857">
        P0.runnext（第 ① 优先执行!）
      </text>
      <text x="149" y="150" textAnchor="middle" fontFamily={MONO} fontSize="20" fontWeight="800" fill="#064E3B">
        G9 (i = 9)
      </text>

      {/* FIFO local queue */}
      <rect x="278" y="96" width="460" height="72" rx="10" fill="#FFFFFF" stroke="#00ADD8" strokeWidth="1.6" />
      <text x="294" y="116" fontFamily={MONO} fontSize="11" fontWeight="700" fill="#334155">
        P0 本地 FIFO 队列 runq（被依次挤入，按先进先出顺序执行）：
      </text>
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
        <g key={n}>
          <rect x={294 + n * 48} y="128" width="42" height="30" rx="6" fill="#EEF2FF" stroke="#4F46E5" />
          <text x={294 + n * 48 + 21} y="148" textAnchor="middle" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#3730A3">
            G{n}
          </text>
        </g>
      ))}

      <text x="42" y="198" fontFamily={SANS} fontSize="11.8" fill="#0F172A">
        • 循环 i=0..8 时，每个新 G 都先占住 runnext 并把上一个挤进本地队列尾部；直到最后一个 G9 留在 runnext！
      </text>
      <text x="42" y="224" fontFamily={SANS} fontSize="11.8" fontWeight="700" fill="#047857">
        • main 协程在 wg.Wait() 让出 P0 → 调度器先取 runnext (G9)，再依次从 FIFO 队列头取 G0 → G1 → ... → G8！
      </text>

      {/* Output terminal */}
      <rect x="24" y="270" width="732" height="100" rx="11" fill="#0F172A" />
      <text x="42" y="298" fontFamily={MONO} fontSize="11.5" fill="#94A3B8">
        确定性输出（Go 1.22+ 循环变量独立，不再全是 10；仅在 GOMAXPROCS=1 单 P 下确定）：
      </text>
      <text x="42" y="334" fontFamily={MONO} fontSize="18" fontWeight="800" fill="#38BDF8">
        &gt; 9  0  1  2  3  4  5  6  7  8
      </text>
      <text x="42" y="358" fontFamily={SANS} fontSize="11" fill="#94A3B8">
        一道题同时串起「1.1 for range 1.22 闭包语义」与「4.1 GMP runnext 调度优先」两大高频考点！
      </text>
    </svg>
  );
}

export const module62InterviewQa: ModuleDef = {
  id: '6.2-interview-qa',
  chapter: '第六章 · 实战调优与高频面试验收',
  code: '6.2',
  title: 'Go 高频面试题全集（48 题验收）',
  shortTitle: '高频面试全集',
  summary: '串讲经典压轴推演题（GOMAXPROCS=1 为何先打 9 再打 0~8），并汇总全库 6 阶段 48 道高频面试题的答题框架。',
  googleDocUrl:
    'https://docs.google.com/document/d/1Z1_RH4EyDVEZdhaloidfska1Ef7UoGwUczTfq_kEtTo/edit',
  presets: [
    {
      id: 'qa-roadmap',
      label: '经典 runnext 压轴推演 & 6 阶段 48 题验收全景',
      shortLabel: '压轴推演与全景',
      subtitle: '把全库核心知识点串成线，用“结论 + 底层 + 最新版本”拿下高分面试',
      codeTitle: 'gomaxprocs_quiz.go',
      code: [
        'runtime.GOMAXPROCS(1)',
        'var wg sync.WaitGroup',
        'for i := range 10 { // Go 1.22+ 每次迭代独立 i',
        '    wg.Go(func() { fmt.Printf("%d ", i) })',
        '}',
        'wg.Wait()',
        '// 输出：9 0 1 2 3 4 5 6 7 8',
        '// 原因：最后一个 G9 留在 P0.runnext，优先于 FIFO 队列执行!',
      ],
      steps: [
        {
          id: 'runnext-quiz',
          title: '压轴推演：为何 GOMAXPROCS(1) 总是先打印 9 再打印 0~8？',
          badge: '双考点串联',
          badgeTone: 'cyan',
          description:
            '单 P 模式下，循环创建的 G0~G8 依次被新协程从 runnext 挤入 FIFO 本地队列，最后一个 G9 留在高优槽 runnext 中，故 wg.Wait() 让出 CPU 后最先执行 G9！',
          highlightLines: [1, 2, 3, 4, 5, 6, 7, 8],
          keyInsight: '追问：若开启 -race 或多核 GOMAXPROCS>1，runnext/多 P 并发执行，输出顺序将不再确定。',
        },
        {
          id: 'heatmap',
          title: '全库 6 阶段 48 题知识全景与高分答题三段式',
          badge: '48 题总验收',
          badgeTone: 'emerald',
          description:
            '所有 23 篇深度笔记与对应交互动画均按 1.1 → 6.2 认知顺序编排。复习冲刺期先过一遍思维导图与每篇动画，再对照 6.2 题库逐题口述底层与 Go 1.24~1.27 演进。',
          highlightLines: [7, 8],
          keyInsight: '顶部章节栏可随时一键跳回任意底层动画进行单步复盘，祝面试顺利拿 Offer！',
        },
      ],
      renderStage: (step) => <QaRoadmapStage step={step} />,
    },
  ],
};
