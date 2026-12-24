import { MONO, SANS, SvgDefs } from '../components/SvgHelpers';
import type { ModuleDef } from '../types';

function WorkerPoolStage({ step }: { step: number }) {
  // step 0: Producer -> buffered jobs chan -> N Workers (Fan-Out) -> results chan (Fan-In)
  // step 1: select priority check ctx.Done() before reading jobs
  // step 2: Graceful shutdown: producer closes jobs -> workers drain -> wg.Wait() -> close results
  // step 3: Go 1.27 goroutineleak profile + Go 1.23+ Timer sync chan evolution
  const draining = step === 2;
  const showTimer = step === 3;

  if (showTimer) {
    return (
      <svg viewBox="0 0 780 390" role="img" aria-label="Timer Go 1.23+ 重构与 Go 1.27 泄漏画像">
        <SvgDefs idPrefix="m31-tm" />
        <text x="24" y="34" fontFamily={SANS} fontSize="13.5" fontWeight="700" fill="#0F172A">
          定时器重构（Go 1.23 ~ 1.27）与 Goroutine 泄漏零误报定位
        </text>

        {/* Left: Go <= 1.22 */}
        <rect x="24" y="54" width="354" height="196" rx="12" fill="#FFF1F2" stroke="#FDA4AF" strokeWidth="1.6" />
        <rect x="40" y="68" width="134" height="22" rx="6" fill="#E11D48" />
        <text x="107" y="83" textAnchor="middle" fontFamily={SANS} fontSize="11" fontWeight="700" fill="#FFFFFF">Go ≤ 1.22 历史痛点</text>
        <text x="40" y="114" fontFamily={SANS} fontSize="12" fill="#881337">• t.C 是容量为 1 的有缓冲通道</text>
        <text x="40" y="138" fontFamily={SANS} fontSize="12" fill="#881337">• Stop()/Reset() 可能残留陈旧信号需手工排空</text>
        <text x="40" y="162" fontFamily={SANS} fontSize="12" fill="#881337">• 未调用 Stop() 的 Ticker 被运行时四叉堆强引用</text>
        <text x="40" y="186" fontFamily={SANS} fontSize="12" fill="#881337">  导致 GC 永远无法回收（内存泄漏高发源）</text>
        <text x="40" y="218" fontFamily={MONO} fontSize="11" fill="#BE123C">旧式防呆：if !t.Stop() {`{ <-t.C }`} // 现已过时!</text>

        {/* Right: Go 1.23+ */}
        <rect x="402" y="54" width="354" height="196" rx="12" fill="#ECFDF5" stroke="#6EE7B7" strokeWidth="1.6" />
        <rect x="418" y="68" width="166" height="22" rx="6" fill="#059669" />
        <text x="501" y="83" textAnchor="middle" fontFamily={SANS} fontSize="11" fontWeight="700" fill="#FFFFFF">Go 1.23 ~ 1.27 彻底革新</text>
        <text x="418" y="114" fontFamily={SANS} fontSize="12" fill="#064E3B">• t.C 改为无缓冲同步通道（hchan 内嵌 timer）</text>
        <text x="418" y="138" fontFamily={SANS} fontSize="12" fill="#064E3B">• Stop()/Reset() 立即生效，绝无陈旧信号残留</text>
        <text x="418" y="162" fontFamily={SANS} fontSize="12" fill="#064E3B">• 不可达的未 Stop 定时器可被 GC 自动回收!</text>
        <text x="418" y="186" fontFamily={SANS} fontSize="12" fill="#064E3B">• Go 1.27 正式移除 asynctimerchan 回退开关</text>
        <text x="418" y="218" fontFamily={MONO} fontSize="11" fill="#047857">新写法：直接 t.Reset(d)，严禁再手工排空!</text>

        {/* Bottom: Go 1.27 goroutineleak */}
        <rect x="24" y="268" width="732" height="102" rx="12" fill="#EEF2FF" stroke="#4F46E5" strokeWidth="1.8" />
        <rect x="42" y="282" width="160" height="22" rx="6" fill="#4F46E5" />
        <text x="122" y="297" textAnchor="middle" fontFamily={SANS} fontSize="11" fontWeight="700" fill="#FFFFFF">Go 1.27 GA 诊断神器</text>
        <text x="214" y="297" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#3730A3">
          pprof.Lookup("goroutineleak")
        </text>
        <text x="42" y="325" fontFamily={SANS} fontSize="12" fill="#334155">
          原理：基于 GC 可达性图分析——如果某 Goroutine 永久阻塞在一个任何活跃协程都已不可达的 Channel / Mutex 上，
        </text>
        <text x="42" y="347" fontFamily={SANS} fontSize="12" fill="#334155">
          运行时 100% 确定其为“必死泄漏协程”并精准上报调用栈，彻底消除人工翻几万条 goroutine dump 的痛苦！
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="Go 优雅 Worker Pool 与 Fan-Out/Fan-In 编排">
      <SvgDefs idPrefix="m31-wp" />

      {/* Top Context broadcast bar */}
      <rect
        x="22"
        y="16"
        width="736"
        height="46"
        rx="10"
        fill={step === 1 ? '#FFF1F2' : '#F0F9FF'}
        stroke={step === 1 ? '#E11D48' : '#00ADD8'}
        strokeWidth={step === 1 ? 2 : 1.4}
      />
      <text x="40" y="44" fontFamily={MONO} fontSize="12" fontWeight="700" fill={step === 1 ? '#BE123C' : '#007D9C'}>
        {step === 1
          ? 'select 优先检查 ctx.Done() → 取消信号下达，所有 Worker 立即停止接新任务！'
          : 'ctx, cancel := context.WithCancel(parent)  ·  全链路取消与超时控制总线'}
      </text>

      {/* Col 1: Producer */}
      <rect x="22" y="88" width="136" height="194" rx="12" fill="#EEF2FF" stroke="#4F46E5" strokeWidth="1.8" />
      <text x="90" y="114" textAnchor="middle" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill="#3730A3">Producer</text>
      <text x="90" y="136" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fill="#4338CA">唯一写端</text>
      <rect x="34" y="154" width="112" height="52" rx="7" fill="#FFFFFF" stroke="#C7D2FE" />
      <text x="90" y="176" textAnchor="middle" fontFamily={MONO} fontSize="11" fontWeight="700" fill="#0F172A">jobs &lt;- task</text>
      <text x="90" y="194" textAnchor="middle" fontFamily={SANS} fontSize="10" fill="#64748B">带 ctx.Done 防阻塞</text>
      <rect x="34" y="218" width="112" height="48" rx="7" fill={draining ? '#D1FAE5' : '#F8FAFC'} stroke={draining ? '#059669' : '#CBD5E1'} />
      <text x="90" y="240" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fontWeight="700" fill={draining ? '#047857' : '#64748B'}>
        close(jobs)
      </text>
      <text x="90" y="256" textAnchor="middle" fontFamily={SANS} fontSize="9.8" fill="#475569">
        {draining ? '① 生产完立即关' : '谁生产谁关闭'}
      </text>

      {/* Arrow Producer -> jobs chan */}
      <line x1="158" y1="184" x2="188" y2="184" stroke="#4F46E5" strokeWidth="2" markerEnd="url(#m31-wp-arrow-indigo)" />

      {/* Col 2: Buffered jobs channel */}
      <rect x="194" y="106" width="120" height="156" rx="11" fill="#F0F9FF" stroke="#00ADD8" strokeWidth="1.8" />
      <text x="254" y="128" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#007D9C">jobs chan</text>
      <text x="254" y="144" textAnchor="middle" fontFamily={MONO} fontSize="10" fill="#64748B">cap=N 削峰</text>
      {['Job #1', 'Job #2', 'Job #3'].map((j, i) => (
        <g key={j}>
          <rect
            x="208"
            y={156 + i * 32}
            width="92"
            height="25"
            rx="5"
            fill={draining ? '#E2E8F0' : '#00ADD8'}
          />
          <text x="254" y={173 + i * 32} textAnchor="middle" fontFamily={MONO} fontSize="11" fontWeight="700" fill={draining ? '#64748B' : '#FFFFFF'}>
            {draining ? '已排空' : j}
          </text>
        </g>
      ))}

      {/* Fan-out arrows to 3 Workers */}
      {[124, 184, 244].map((wy) => (
        <line key={wy} x1="314" y1="184" x2="362" y2={wy} stroke="#00ADD8" strokeWidth="1.8" markerEnd="url(#m31-wp-arrow-cyan)" />
      ))}

      {/* Col 3: Fixed N Workers (Fan-Out) */}
      {[0, 1, 2].map((w) => {
        const y = 96 + w * 62;
        return (
          <g key={w}>
            <rect
              x="368"
              y={y}
              width="172"
              height="52"
              rx="9"
              fill={step === 1 ? '#FFFBEB' : '#ECFDF5'}
              stroke={step === 1 ? '#D97706' : '#059669'}
              strokeWidth="1.6"
            />
            <text x="382" y={y + 22} fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#064E3B">
              Worker #{w + 1} (wg.Go)
            </text>
            <text x="382" y={y + 40} fontFamily={SANS} fontSize="10.2" fill="#475569">
              {draining ? '② 读尽 jobs 自然退出' : 'defer recover() 防单点崩'}
            </text>
            <line x1="540" y1={y + 26} x2="588" y2="184" stroke="#059669" strokeWidth="1.7" markerEnd="url(#m31-wp-arrow-emerald)" />
          </g>
        );
      })}

      {/* Col 4: Fan-In results chan */}
      <rect x="594" y="106" width="164" height="156" rx="11" fill="#ECFDF5" stroke="#059669" strokeWidth="1.8" />
      <text x="676" y="130" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#047857">results (Fan-In)</text>
      <rect x="610" y="146" width="132" height="44" rx="7" fill="#FFFFFF" stroke="#6EE7B7" />
      <text x="676" y="166" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fontWeight="700" fill="#0F172A">③ wg.Wait()</text>
      <text x="676" y="182" textAnchor="middle" fontFamily={SANS} fontSize="9.8" fill="#059669">全 Worker 结束后</text>
      <rect x="610" y="202" width="132" height="44" rx="7" fill={draining ? '#059669' : '#FFFFFF'} stroke="#059669" />
      <text x="676" y="222" textAnchor="middle" fontFamily={MONO} fontSize="11" fontWeight="700" fill={draining ? '#FFFFFF' : '#047857'}>
        ④ close(results)
      </text>
      <text x="676" y="238" textAnchor="middle" fontFamily={SANS} fontSize="9.8" fill={draining ? '#D1FAE5' : '#64748B'}>
        下游安全结束 range
      </text>

      {/* Bottom Rule Bar */}
      <rect x="22" y="302" width="736" height="70" rx="10" fill="#F8FAFC" stroke="#CBD5E1" />
      <text x="40" y="328" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill="#0F172A">
        并发限流选型阶梯：简单并发上限 → errgroup.SetLimit(N) ｜ 常驻队列 → Worker Pool ｜ 超高弹性 → ants
      </text>
      <text x="40" y="352" fontFamily={SANS} fontSize="11.5" fill="#475569">
        Go 1.25+ 标配 wg.Go(func() {`{...}`}) 自动托管 Add(1)/Done()，并原生感知 Linux cgroup CPU 配额自动调整 GOMAXPROCS。
      </text>
    </svg>
  );
}

export const module31Concurrency: ModuleDef = {
  id: '3.1-concurrency',
  chapter: '第三章 · 并发编程、同步原语与并发容器',
  code: '3.1',
  title: 'Go 并发编程实战与定时器演进',
  shortTitle: '并发实战',
  summary: '演示优雅停机 Worker Pool（Fan-Out/Fan-In + ctx 优先退出）、Go 1.23+ Timer 同步重构与 Go 1.27 协程泄漏画像。',
  googleDocUrl:
    'https://docs.google.com/document/d/1fOjahBwsmpqU4RTJVc2fqpJ8vUfZ2P7aaUZlyxIQ6TU/edit',
  presets: [
    {
      id: 'worker-pool',
      label: '优雅 Worker Pool、Timer 1.23+ 与泄漏画像',
      shortLabel: 'Worker Pool & Timer',
      subtitle: '固定并发度削峰、无死锁关闭四步链以及 Go 1.23~1.27 并发新特性',
      codeTitle: 'worker_pool.go',
      code: [
        'var wg sync.WaitGroup',
        'for range workers {',
        '    wg.Go(func() { // Go 1.25+ 自动 Add/Done',
        '        defer recoverPanic()',
        '        for job := range jobs {',
        '            select { case <-ctx.Done(): return; default: }',
        '            results <- handle(ctx, job)',
        '        }',
        '    })',
        '}',
        'go func() { wg.Wait(); close(results) }()',
      ],
      steps: [
        {
          id: 'fanout',
          title: 'Fan-Out / Fan-In 固定并发度拓扑',
          badge: '并发削峰',
          badgeTone: 'cyan',
          description:
            '由唯一生产者向有缓冲 jobs 通道投递任务，固定 N 个 Worker 消费并经 Fan-In 汇聚至 results，避免无节制开协程打爆内存与下游。',
          highlightLines: [1, 2, 3, 4, 5],
          keyInsight: '单向通道（chan<- / <-chan）能在编译期锁死读写权限，杜绝消费者误关 Channel 引发 panic。',
        },
        {
          id: 'ctx-priority',
          title: 'select 前置非阻塞 ctx.Done() 保障退出优先',
          badge: '取消优先',
          badgeTone: 'rose',
          description:
            'select 多路同时就绪时会伪随机挑选分支；先做一次带 default 的非阻塞 <-ctx.Done() 检查，确保取消信号下达后立刻止损退出。',
          highlightLines: [6, 7],
          keyInsight: '已关闭的 Channel 会持续返回零值，在多路 select 中将其置为 nil 可动态禁用该分支防 CPU 空转。',
        },
        {
          id: 'shutdown',
          title: '无死锁优雅关闭四步链（谁生产谁关闭）',
          badge: '优雅停机',
          badgeTone: 'emerald',
          description:
            '① 生产者发完 close(jobs) → ② 所有 Worker 排空退出 → ③ 后台协程 wg.Wait() 确认全部完工 → ④ close(results) 通知下游结束。',
          highlightLines: [8, 9, 10, 11],
          keyInsight: 'main() 返回会直接 exit(0) 强杀所有未完成子协程，生产服务务必用 WaitGroup 协调收尾。',
        },
        {
          id: 'timer-leak',
          title: 'Go 1.23+ Timer 重构与 Go 1.27 goroutineleak GA',
          badge: 'Go 1.23–1.27',
          badgeTone: 'indigo',
          description:
            'Go 1.23 起 Timer.C 改为无缓冲同步通道，Stop/Reset 绝无陈旧信号且 GC 可自动回收；Go 1.27 GA 的 goroutineleak 基于 GC 可达性零误报定位必死协程。',
          highlightLines: [3, 6],
          keyInsight: '可取消的 Ticker 依然严禁裸用 for range ticker.C（Stop 刻意不关闭 C 防误读零值）。',
        },
      ],
      renderStage: (step) => <WorkerPoolStage step={step} />,
    },
  ],
};
