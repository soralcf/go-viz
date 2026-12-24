import { MONO, SANS, SvgDefs } from '../components/SvgHelpers';
import type { ModuleDef } from '../types';

function GmpScheduleStage({ step }: { step: number }) {
  // step 0: GMP core architecture (G 2KB, M OS thread + g0, P 256 local runq + runnext + mcache)
  // step 1: go func() -> newproc -> runqput puts new G9 into P0.runnext, evicting old G8 into local runq!
  // step 2: Local runq full (256) -> runqputslow moves half (128) + overflow G into Global Run Queue!
  // step 3: P1 idle -> findRunnable priority: 1/61 global -> runnext/local -> global batch -> netpoll -> Work Stealing (steal half from P0)!
  const putRunnext = step === 1;
  const overflowGlobal = step === 2;
  const stealing = step === 3;

  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="Go GMP 调度器 runnext、溢出与 Work Stealing">
      <SvgDefs idPrefix="m41-gmp" />

      {/* Top: Global Run Queue */}
      <rect
        x="22"
        y="16"
        width="736"
        height="68"
        rx="11"
        fill={overflowGlobal ? '#FFFBEB' : '#F8FAFC'}
        stroke={overflowGlobal ? '#D97706' : '#CBD5E1'}
        strokeWidth={overflowGlobal ? 2.2 : 1.4}
        className="viz-anim"
      />
      <text x="38" y="39" fontFamily={MONO} fontSize="12" fontWeight="700" fill={overflowGlobal ? '#92400E' : '#334155'}>
        Global Run Queue（全局运行队列 · sched.lock 保护 · 每 61 次调度优先查 1 次防饥饿）
      </text>
      {['G10', 'G11', 'G12', overflowGlobal ? '前128个+溢出G' : 'G13'].map((g, i) => (
        <g key={g}>
          <rect
            x={38 + i * 168}
            y="48"
            width={i === 3 ? 190 : 152}
            height="26"
            rx="6"
            fill={overflowGlobal && i === 3 ? '#D97706' : '#E2E8F0'}
          />
          <text
            x={38 + i * 168 + (i === 3 ? 95 : 76)}
            y="65"
            textAnchor="middle"
            fontFamily={MONO}
            fontSize="11"
            fontWeight="700"
            fill={overflowGlobal && i === 3 ? '#FFFFFF' : '#334155'}
          >
            {g}
          </text>
        </g>
      ))}

      {/* Left: P0 + M0 */}
      <rect x="22" y="106" width="352" height="266" rx="12" fill="#F0F9FF" stroke="#00ADD8" strokeWidth="1.8" />
      <text x="38" y="130" fontFamily={MONO} fontSize="12.5" fontWeight="700" fill="#007D9C">
        P0（逻辑处理器 · 独占 mcache）
      </text>

      {/* runnext */}
      <rect
        x="38"
        y="142"
        width="320"
        height="42"
        rx="8"
        fill={putRunnext ? '#D1FAE5' : '#FFFFFF'}
        stroke={putRunnext ? '#059669' : '#00ADD8'}
        strokeWidth={putRunnext ? 2.2 : 1.4}
        className="viz-anim"
      />
      <text x="52" y="168" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#047857">
        runnext (单槽最高优): {putRunnext ? '新 G9 (挤出旧 G8!)' : 'G8'}
      </text>

      {/* Local Queue */}
      <text x="38" y="206" fontFamily={MONO} fontSize="11" fontWeight="700" fill="#334155">
        本地环形队列 runq（上限 256 · 无锁访问）
      </text>
      {[
        { lbl: 'G2', stolen: false },
        { lbl: 'G3', stolen: false },
        { lbl: stealing ? '被偷→' : 'G4', stolen: stealing },
        { lbl: stealing ? '被偷→' : putRunnext ? 'G8' : 'G5', stolen: stealing },
      ].map((slot, idx) => (
        <g key={idx}>
          <rect
            x={38 + idx * 81}
            y="216"
            width="75"
            height="42"
            rx="7"
            fill={slot.stolen ? '#EEF2FF' : '#FFFFFF'}
            stroke={slot.stolen ? '#4F46E5' : '#00ADD8'}
            strokeDasharray={slot.stolen ? '4 3' : undefined}
          />
          <text x={38 + idx * 81 + 37} y="241" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill={slot.stolen ? '#4F46E5' : '#0F172A'}>
            {slot.lbl}
          </text>
        </g>
      ))}

      {/* M0 */}
      <rect x="38" y="276" width="320" height="80" rx="10" fill="#FFFFFF" stroke="#007D9C" strokeWidth="1.6" />
      <text x="52" y="299" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#0F172A">
        M0（内核线程 · 绑定 g0 调度栈 8KB）
      </text>
      <text x="52" y="321" fontFamily={MONO} fontSize="11" fill="#007D9C">
        正在执行：G1（用户栈初始 2KB，动态连续扩缩）
      </text>
      <text x="52" y="342" fontFamily={SANS} fontSize="10.5" fill="#475569">
        {putRunnext ? 'go func() 切 g0 复用 gFree → 写入 runnext' : 'Go 1.25+ P 数量默认感知容器 cgroup CPU 配额'}
      </text>

      {/* Overflow arrow P0 -> Global */}
      {overflowGlobal && (
        <path d="M 198 106 L 198 88" fill="none" stroke="#D97706" strokeWidth="2.4" markerEnd="url(#m41-gmp-arrow-amber)" />
      )}

      {/* Right: P1 + M1 (Work Stealing) */}
      <rect
        x="406"
        y="106"
        width="352"
        height="266"
        rx="12"
        fill={stealing ? '#EEF2FF' : '#F8FAFC'}
        stroke={stealing ? '#4F46E5' : '#CBD5E1'}
        strokeWidth={stealing ? 2.2 : 1.5}
        className="viz-anim"
      />
      <text x="422" y="130" fontFamily={MONO} fontSize="12.5" fontWeight="700" fill={stealing ? '#3730A3' : '#475569'}>
        P1（空闲 P · findRunnable 逐级觅食）
      </text>

      <rect x="422" y="142" width="320" height="42" rx="8" fill="#FFFFFF" stroke={stealing ? '#4F46E5' : '#CBD5E1'} />
      <text x="436" y="168" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill={stealing ? '#4F46E5' : '#64748B'}>
        {stealing ? 'Work Stealing：从 P0 偷走一半本地队列！' : 'runnext: (空) · 本地队列: (空)'}
      </text>

      <rect x="422" y="198" width="320" height="64" rx="8" fill="#FFFFFF" stroke="#E2E8F0" />
      <text x="436" y="218" fontFamily={SANS} fontSize="11" fontWeight="700" fill="#334155">
        findRunnable 局部性查找顺序：
      </text>
      <text x="436" y="236" fontFamily={MONO} fontSize="10.2" fill="#475569">
        ① 1/61 全局 → ② runnext/本地 → ③ 全局批量拉取
      </text>
      <text x="436" y="253" fontFamily={MONO} fontSize="10.2" fill="#4F46E5" fontWeight="700">
        ④ 非阻塞 netpoll → ⑤ 随机偷他 P 一半(最多4轮)
      </text>

      <rect x="422" y="276" width="320" height="80" rx="10" fill="#FFFFFF" stroke={stealing ? '#4F46E5' : '#CBD5E1'} strokeWidth="1.6" />
      <text x="436" y="299" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#0F172A">
        M1（Spinning 自旋线程 · 平衡唤醒与 CPU）
      </text>
      <text x="436" y="321" fontFamily={MONO} fontSize="11" fill={stealing ? '#059669' : '#64748B'}>
        {stealing ? '偷得 G4、G5 → 立刻执行 G4，零休眠唤醒!' : '若全空 → 阻塞 netpoll 或 releasep+stopm 休眠'}
      </text>
      <text x="436" y="342" fontFamily={SANS} fontSize="10.5" fill="#475569">
        自旋节流公式：2 * nmspinning &lt; gomaxprocs - npidle
      </text>

      {/* Steal arrow P0 -> P1 */}
      {stealing && (
        <path
          d="M 358 236 L 418 236"
          fill="none"
          stroke="#4F46E5"
          strokeWidth="2.6"
          markerEnd="url(#m41-gmp-arrow-indigo)"
        />
      )}
    </svg>
  );
}

function BlockingPreemptStage({ step }: { step: number }) {
  // step 0: 3 Blocking categories: User-space (gopark) / Netpoller (epoll/kqueue) / Sync Syscall (Hand-off!)
  // step 1: sysmon (no P, 20us~10ms) -> Hand-off after 10ms syscall + Go 1.14+ SIGURG async preemption!
  const isPreempt = step === 1;

  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="GMP 三类阻塞 Hand-off 与 SIGURG 异步抢占">
      <SvgDefs idPrefix="m41-bp" />

      {/* Top: 3 Blocking Types */}
      <text x="24" y="32" fontFamily={SANS} fontSize="13" fontWeight="700" fill="#0F172A">
        三类阻塞处理策略对比（为什么 Go 高并发网络 I/O 不需要开一万个 OS 线程？）
      </text>

      {[
        {
          x: 22,
          title: '① 用户态阻塞',
          sub: 'Channel / Mutex / Sleep',
          body1: 'gopark() 切 g0 置 _Gwaiting',
          body2: 'M 紧抱原 P 继续跑其他 G，',
          body3: '零内核线程切换！就绪时 goready',
          col: '#059669',
          bg: '#ECFDF5',
        },
        {
          x: 274,
          title: '② 网络 I/O 阻塞',
          sub: 'Socket / HTTP / gRPC',
          body1: '底层设非阻塞托管至 Netpoller',
          body2: '（Linux epoll / macOS kqueue）',
          body3: 'M 不阻塞！事件就绪后捞回就绪队列',
          col: '#00ADD8',
          bg: '#F0F9FF',
        },
        {
          x: 526,
          title: '③ 同步 Syscall / cgo',
          sub: '文件 I/O / 慢系统调用',
          body1: 'entersyscall 软解绑并记 m.oldp',
          body2: '快返优先抢回原 P；超 10ms 由',
          body3: 'sysmon 触发 handoffp 移交 P！',
          col: '#D97706',
          bg: '#FFFBEB',
        },
      ].map((c) => (
        <g key={c.title} opacity={isPreempt ? 0.45 : 1} className="viz-anim">
          <rect x={c.x} y="46" width="232" height="142" rx="11" fill={c.bg} stroke={c.col} strokeWidth={!isPreempt ? 1.8 : 1.2} />
          <text x={c.x + 14} y="70" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill={c.col}>{c.title}</text>
          <text x={c.x + 14} y="90" fontFamily={MONO} fontSize="10.5" fill="#475569">{c.sub}</text>
          <text x={c.x + 14} y="118" fontFamily={SANS} fontSize="11.2" fill="#0F172A">{c.body1}</text>
          <text x={c.x + 14} y="139" fontFamily={SANS} fontSize="11.2" fill="#0F172A">{c.body2}</text>
          <text x={c.x + 14} y="160" fontFamily={SANS} fontSize="11.2" fontWeight="700" fill={c.col}>{c.body3}</text>
        </g>
      ))}

      {/* Bottom: sysmon + SIGURG Async Preemption */}
      <rect
        x="22"
        y="206"
        width="736"
        height="166"
        rx="12"
        fill={isPreempt ? '#FFF1F2' : '#F8FAFC'}
        stroke={isPreempt ? '#E11D48' : '#CBD5E1'}
        strokeWidth={isPreempt ? 2.2 : 1.4}
        className="viz-anim"
      />
      <rect x="38" y="220" width="174" height="22" rx="6" fill="#E11D48" />
      <text x="125" y="235" textAnchor="middle" fontFamily={SANS} fontSize="11" fontWeight="700" fill="#FFFFFF">
        Go 1.14+ SIGURG 异步抢占
      </text>
      <text x="224" y="235" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#9F1239">
        sysmon 独立监控线程（不绑 P · 20µs ~ 10ms 退避巡检）
      </text>

      <rect x="38" y="254" width="340" height="102" rx="9" fill="#FFFFFF" stroke="#FECDD3" />
      <text x="52" y="276" fontFamily={SANS} fontSize="11.5" fontWeight="700" fill="#BE123C">Go ≤ 1.13 协作式抢占痛点</text>
      <text x="52" y="298" fontFamily={SANS} fontSize="11" fill="#475569">仅在函数调用序言检查 stackguard0 == stackPreempt</text>
      <text x="52" y="318" fontFamily={MONO} fontSize="11" fill="#E11D48">for {`{ i++ }`} // 纯死循环无函数调用</text>
      <text x="52" y="338" fontFamily={SANS} fontSize="11" fill="#881337">会永久霸占 P，甚至把 GC STW 卡死！</text>

      <rect x="398" y="254" width="344" height="102" rx="9" fill="#FFFFFF" stroke="#A7F3D0" />
      <text x="412" y="276" fontFamily={SANS} fontSize="11.5" fontWeight="700" fill="#047857">Go 1.14+ 基于信号的异步强抢占</text>
      <text x="412" y="298" fontFamily={SANS} fontSize="11" fill="#334155">① sysmon 发现 G 连续运行 &gt; 10ms → 发 SIGURG 给 M</text>
      <text x="412" y="318" fontFamily={SANS} fontSize="11" fill="#334155">② 信号处理校验安全点（避开写屏障 / runtime 锁）</text>
      <text x="412" y="338" fontFamily={SANS} fontSize="11" fontWeight="700" fill="#059669">③ 修改 PC 注入 asyncPreempt，强制让出 CPU！</text>
    </svg>
  );
}

export const module41Gmp: ModuleDef = {
  id: '4.1-gmp',
  chapter: '第四章 · Go 运行时三大支柱',
  code: '4.1',
  title: 'Go 协程调度（GMP）底层原理',
  shortTitle: 'GMP 调度',
  summary: '全景演绎 G/M/P 结构、runnext 优先槽、溢出半搬全局队列、Work Stealing、三类阻塞 Hand-off 与 SIGURG 异步抢占。',
  googleDocUrl:
    'https://docs.google.com/document/d/11UrzNR23b9Vj-OmVgMN0x9czYZdQNMUgI67naoCKk_c/edit',
  presets: [
    {
      id: 'gmp-schedule',
      label: 'runnext、全局溢出与 Work Stealing 调度循环',
      shortLabel: 'GMP 调度与窃取',
      subtitle: '为什么不能去掉 P？新协程如何落入 runnext，空闲 P 如何偷任务',
      codeTitle: 'runtime/proc.go',
      code: [
        '// go func() → runtime.newproc → runqput(p, newg, true)',
        '// 1. 优先写入 P.runnext（挤出旧值进本地 256 队列）',
        '// 2. 本地满 256 → runqputslow 搬前 128 个 + 溢出 G 到全局队列',
        '// 3. schedule() → findRunnable() 查找优先级：',
        '//    ① 每 61 次先查全局队列 1 次（防饥饿）',
        '//    ② P.runnext → P 本地 runq',
        '//    ③ 全局队列批量拉取 → ④ 非阻塞 netpoll',
        '//    ⑤ Work Stealing：随机挑其他 P 偷一半本地队列!',
      ],
      steps: [
        {
          id: 'arch',
          title: 'GMP 三元解耦：为何引入 P 替代早期 GM 模型？',
          badge: 'M:N 混合调度',
          badgeTone: 'cyan',
          description:
            'P（数量由 GOMAXPROCS 决定）解耦了内核线程 M 与调度资源：每 P 独占 256 槽无锁本地队列与 mcache，彻底消除早期 GM 的全局大锁竞争与缓存失效。',
          highlightLines: [1],
          keyInsight: 'Go 1.25+ Linux 默认自动感知容器 cgroup CPU Limit 调整 GOMAXPROCS（最低 2 核且定期动态更新）。',
        },
        {
          id: 'runnext',
          title: 'go func() 创建协程：优先落入 P.runnext 最高优单槽',
          badge: '局部性优先',
          badgeTone: 'emerald',
          description:
            'newproc 切至 g0 从 gFree 复用或分配 2KB 栈，runqput 优先将新 G9 放入 P.runnext，把原先的 G8 挤入本地队列尾部（这也是 GOMAXPROCS=1 末协程先跑的原因）。',
          highlightLines: [1, 2],
          keyInsight: '父协程刚派生的子协程往往与父协程共享热缓存数据，放 runnext 立即执行缓存命中率最高！',
        },
        {
          id: 'overflow',
          title: '本地队列满 256：批量搬迁一半（128 个）到全局队列',
          badge: 'runqputslow',
          badgeTone: 'amber',
          description:
            '当本地队列满载时，runqputslow 将本地前 128 个 G 连同溢出的新 G 一次性打包挂入全局队列（仅加锁一次），让其他空闲 P 可以分担负载。',
          highlightLines: [3],
          keyInsight: '满足 npidle > 0 且 nmspinning == 0 时触发 wakep() 唤醒空闲 P/M 来干活。',
        },
        {
          id: 'steal',
          title: '空闲 P1 执行 findRunnable 与 Work Stealing 窃取',
          badge: '负载均衡',
          badgeTone: 'indigo',
          description:
            'P1 先按 1/61 全局防饥饿 → 本地 → 全局 → 非阻塞 netpoll 顺序觅食；若仍为空则随机遍历其他 P（最多 4 轮）直接偷走对方一半本地队列！',
          highlightLines: [4, 5, 6, 7, 8],
          keyInsight: '生产排障利器：GODEBUG=schedtrace=1000、go tool trace 及 Go 1.25+ 轻量环形黑匣子 trace.FlightRecorder。',
        },
      ],
      renderStage: (step) => <GmpScheduleStage step={step} />,
    },
    {
      id: 'blocking-preempt',
      label: '三类阻塞、Hand-off 与 SIGURG 异步抢占',
      shortLabel: '阻塞与异步抢占',
      subtitle: '网络 I/O 走 Netpoller、同步 Syscall 走 Hand-off、死循环靠 SIGURG 10ms 强抢占',
      codeTitle: 'sysmon_preempt.go',
      code: [
        '// 用户态阻塞(chan/mutex): gopark → M 留守 P 零线程切换',
        '// 网络 I/O: 托管 epoll/kqueue Netpoller → M 不阻塞',
        '// 同步 Syscall: entersyscall 软解绑, >10ms sysmon handoffp',
        '',
        '// Go 1.14+ 异步抢占破解纯死循环：',
        'for {',
        '    i++ // 无函数调用 → sysmon >10ms 发 SIGURG 强制抢占!',
        '}',
      ],
      steps: [
        {
          id: 'blocking',
          title: '三类阻塞分流：用户态 gopark / Netpoller / Syscall Hand-off',
          badge: '解绑不浪费核',
          badgeTone: 'cyan',
          description:
            'Channel/Mutex 阻塞仅挂起 G，M 紧抱原 P 继续执行；网络 I/O 托管非阻塞 Netpoller；只有同步系统调用/cgo 会阻塞 M，超时 10ms 由 sysmon 把 P 移交给新/空闲 M。',
          highlightLines: [1, 2, 3],
          keyInsight: 'Go 1.26 进一步将 cgo 线程追踪原子开销削减了 20%~30%；仍须警惕大量阻塞 cgo 撑爆 10000 线程上限。',
        },
        {
          id: 'preempt',
          title: 'Go 1.14+ SIGURG 异步抢占：终结死循环卡死 GC STW',
          badge: '10ms 强抢占',
          badgeTone: 'rose',
          description:
            '独立监控线程 sysmon 发现某 G 连续占用 CPU 超过 10ms，即向其所在 M 发送 SIGURG 信号；校验安全点后注入 asyncPreempt 强制切换调度。',
          highlightLines: [5, 6, 7, 8],
          keyInsight: '连续栈初始 2KB（上限 1GB）：不足触发 morestack 2 倍拷贝重定位指针，GC 期间利用率 <1/4 自动收缩减半。',
        },
      ],
      renderStage: (step) => <BlockingPreemptStage step={step} />,
    },
  ],
};
