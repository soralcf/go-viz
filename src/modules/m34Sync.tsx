import { MONO, SANS, SvgDefs } from '../components/SvgHelpers';
import type { ModuleDef } from '../types';

function MutexModesStage({ step }: { step: number }) {
  // step 0: 8-byte Mutex { state int32 (29b waiter | starving | woken | locked), sema uint32 } + Fast path CAS inline
  // step 1: Normal Mode: spinning (4 rounds × 30 PAUSE) + new arrival barges in ahead of woken waiter (throughput first)
  // step 2: Starvation Mode (>1ms wait): starving=1 -> strict FIFO direct handoff, newcomers MUST enqueue at tail!
  // step 3: Exit starvation (<1ms wait or last waiter) + non-reentrant rule
  const normal = step === 1;
  const starving = step === 2;
  const exitStarv = step === 3;

  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="sync.Mutex 8字节 state 位图与正常/饥饿双模式">
      <SvgDefs idPrefix="m34-mu" />

      {/* Top: 32-bit state bit layout */}
      <rect x="20" y="16" width="740" height="106" rx="12" fill="#F8FAFC" stroke="#CBD5E1" />
      <text x="36" y="39" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#0F172A">
        sync.Mutex（仅 8 字节：4B state 位图 + 4B sema 信号量 · 严禁值拷贝 noCopy）
      </text>

      <rect x="36" y="52" width="320" height="54" rx="8" fill="#E0F7FC" stroke="#00ADD8" strokeWidth="1.5" />
      <text x="196" y="74" textAnchor="middle" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#007D9C">
        waiterCount（高 29 位）= {step === 0 ? '0' : '2'}
      </text>
      <text x="196" y="94" textAnchor="middle" fontFamily={SANS} fontSize="10.2" fill="#475569">
        当前阻塞在信号量队列中的等待协程数
      </text>

      <rect
        x="366"
        y="52"
        width="126"
        height="54"
        rx="8"
        fill={starving ? '#FFE4E6' : '#FFFFFF'}
        stroke={starving ? '#E11D48' : '#CBD5E1'}
        strokeWidth={starving ? 2.2 : 1.3}
      />
      <text x="429" y="74" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="800" fill={starving ? '#BE123C' : '#334155'}>
        starving={starving ? '1' : '0'}
      </text>
      <text x="429" y="94" textAnchor="middle" fontFamily={SANS} fontSize="10" fill="#64748B">bit 2 · 饥饿位</text>

      <rect
        x="502"
        y="52"
        width="114"
        height="54"
        rx="8"
        fill={normal ? '#EEF2FF' : '#FFFFFF'}
        stroke={normal ? '#4F46E5' : '#CBD5E1'}
        strokeWidth={normal ? 2 : 1.3}
      />
      <text x="559" y="74" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="800" fill={normal ? '#3730A3' : '#334155'}>
        woken={normal ? '1' : '0'}
      </text>
      <text x="559" y="94" textAnchor="middle" fontFamily={SANS} fontSize="10" fill="#64748B">bit 1 · 唤醒位</text>

      <rect x="626" y="52" width="118" height="54" rx="8" fill="#ECFDF5" stroke="#059669" strokeWidth="1.6" />
      <text x="685" y="74" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="800" fill="#047857">
        locked=1
      </text>
      <text x="685" y="94" textAnchor="middle" fontFamily={SANS} fontSize="10" fill="#065F46">bit 0 · 持锁位</text>

      {/* Left: Normal Mode */}
      <rect
        x="20"
        y="138"
        width="360"
        height="234"
        rx="12"
        fill={normal ? '#EEF2FF' : '#FFFFFF'}
        stroke={normal ? '#4F46E5' : '#CBD5E1'}
        strokeWidth={normal ? 2.2 : 1.3}
        opacity={starving ? 0.4 : 1}
        className="viz-anim"
      />
      <rect x="36" y="152" width="144" height="22" rx="6" fill="#4F46E5" />
      <text x="108" y="167" textAnchor="middle" fontFamily={SANS} fontSize="11" fontWeight="700" fill="#FFFFFF">
        正常模式（吞吐量优先）
      </text>
      <text x="36" y="198" fontFamily={SANS} fontSize="11.8" fill="#0F172A">
        • 快路径：单条 CAS(0→1) 可直接内联，无竞争极快
      </text>
      <text x="36" y="222" fontFamily={SANS} fontSize="11.8" fill="#0F172A">
        • 自旋条件：多核 + 未超 4 轮 + P 本地队列空
      </text>
      <text x="36" y="244" fontFamily={MONO} fontSize="11" fill="#4338CA">
          每轮执行 30 次 CPU PAUSE，省去协程挂起切换
      </text>
      <rect x="36" y="262" width="328" height="94" rx="9" fill="#FFFFFF" stroke="#C7D2FE" />
      <text x="50" y="284" fontFamily={SANS} fontSize="11.5" fontWeight="700" fill="#3730A3">
        新协程（正在 CPU 上跑）vs 刚唤醒的老协程：
      </text>
      <text x="50" y="306" fontFamily={SANS} fontSize="11.2" fill="#334155">
        新协程拥有天然缓存热优势，往往能抢先 CAS 拿锁！
      </text>
      <text x="50" y="326" fontFamily={SANS} fontSize="11.2" fill="#334155">
        老协程抢失败则重回队首，并记录总等待时长。
      </text>
      <text x="50" y="346" fontFamily={MONO} fontSize="10.8" fontWeight="700" fill="#E11D48">
        一旦某老协程等待 &gt; 1ms → 切换饥饿模式!
      </text>

      {/* Right: Starvation Mode */}
      <rect
        x="400"
        y="138"
        width="360"
        height="234"
        rx="12"
        fill={starving || exitStarv ? '#FFF1F2' : '#FFFFFF'}
        stroke={starving || exitStarv ? '#E11D48' : '#CBD5E1'}
        strokeWidth={starving || exitStarv ? 2.2 : 1.3}
        opacity={normal ? 0.4 : 1}
        className="viz-anim"
      />
      <rect x="416" y="152" width="154" height="22" rx="6" fill="#E11D48" />
      <text x="493" y="167" textAnchor="middle" fontFamily={SANS} fontSize="11" fontWeight="700" fill="#FFFFFF">
        饥饿模式（公平性优先）
      </text>
      <text x="416" y="198" fontFamily={SANS} fontSize="11.8" fill="#0F172A">
        • 解锁时直接 Handoff 移交锁给队列最前端协程
      </text>
      <text x="416" y="222" fontFamily={SANS} fontSize="11.8" fill="#0F172A">
        • 新到协程禁止自旋、禁止插队，老实排到队尾！
      </text>
      <text x="416" y="246" fontFamily={SANS} fontSize="11.8" fill="#047857" fontWeight="600">
        • 退出条件（满足任一即恢复正常模式）：
      </text>
      <text x="416" y="268" fontFamily={MONO} fontSize="11" fill="#065F46">
          ① 当前唤醒者等待 &lt; 1ms   ② 它是队列最后 1 个
      </text>
      <rect x="416" y="284" width="328" height="72" rx="9" fill="#FFFFFF" stroke="#FECDD3" />
      <text x="430" y="307" fontFamily={SANS} fontSize="11.5" fontWeight="700" fill="#BE123C">
        为什么 Go Mutex 刻意设计为不可重入？
      </text>
      <text x="430" y="328" fontFamily={SANS} fontSize="11" fill="#475569">
        锁保护的是“不变式（Invariant）”。重入调用往往意味
      </text>
      <text x="430" y="346" fontFamily={SANS} fontSize="11" fill="#475569">
        着外层不变式尚未恢复，不可重入直接暴露架构缺陷。
      </text>
    </svg>
  );
}

function RwMutexPoolStage({ step }: { step: number }) {
  // step 0: RWMutex readerCount minus 1<<30 anti-writer-starvation
  // step 1: sync.Pool Per-P (private + lock-free poolChain) + 2-gen victim cache
  const isPool = step === 1;
  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="RWMutex 防写饥饿与 sync.Pool 两代缓存">
      <SvgDefs idPrefix="m34-rp" />

      {/* Top: RWMutex */}
      <rect x="20" y="18" width="740" height="168" rx="12" fill={!isPool ? '#F0F9FF' : '#F8FAFC'} stroke={!isPool ? '#00ADD8' : '#CBD5E1'} strokeWidth={!isPool ? 2 : 1.3} className="viz-anim" />
      <text x="38" y="44" fontFamily={SANS} fontSize="13" fontWeight="700" fill="#007D9C">
        sync.RWMutex 防写饥饿机制：readerCount 减去 rwmutexMaxReaders (1 &lt;&lt; 30) 变负！
      </text>
      {[
        { x: 38, t: 'RLock() 无写者', s: 'atomic.Add(+1) 零锁开销', col: '#059669' },
        { x: 222, t: 'Lock() 写者到达', s: 'readerCount -= 1<<30 变负!', col: '#E11D48' },
        { x: 406, t: '拦截后续新读者', s: '发现负值 → 阻塞排队等写完', col: '#D97706' },
        { x: 590, t: 'Unlock() 先唤醒读者', s: '加回 1<<30 批唤读者防读饥饿', col: '#4F46E5' },
      ].map((b, i) => (
        <g key={b.t}>
          <rect x={b.x} y="60" width="154" height="68" rx="9" fill="#FFFFFF" stroke={b.col} strokeWidth="1.6" />
          <text x={b.x + 77} y="85" textAnchor="middle" fontFamily={MONO} fontSize="11" fontWeight="700" fill={b.col}>{b.t}</text>
          <text x={b.x + 77} y="108" textAnchor="middle" fontFamily={SANS} fontSize="10.2" fill="#475569">{b.s}</text>
          {i < 3 && <line x1={b.x + 156} y1="94" x2={b.x + 178} y2="94" stroke="#64748B" strokeWidth="1.8" markerEnd="url(#m34-rp-arrow-slate)" />}
        </g>
      ))}
      <text x="38" y="158" fontFamily={SANS} fontSize="11.5" fill="#BE123C" fontWeight="600">
        死锁禁区：严禁读锁递归嵌套（中间若有写锁到来将把 readerCount 置负直接死锁）、禁读升写、禁写内嵌读！
      </text>

      {/* Bottom: sync.Pool */}
      <rect x="20" y="204" width="740" height="168" rx="12" fill={isPool ? '#ECFDF5' : '#F8FAFC'} stroke={isPool ? '#059669' : '#CBD5E1'} strokeWidth={isPool ? 2 : 1.3} className="viz-anim" />
      <text x="38" y="230" fontFamily={SANS} fontSize="13" fontWeight="700" fill="#065F46">
        sync.Pool 极致无锁分层：Per-P 分片 + 128B 防伪共享 + Victim 两代缓冲
      </text>
      {[
        { x: 38, t: '① P.private (单槽)', s: '完全无锁 O(1) 直取直放', col: '#059669' },
        { x: 222, t: '② P.shared (poolChain)', s: 'SPMC 环形链：本地头取 / 他P尾偷', col: '#00ADD8' },
        { x: 406, t: '③ victim 上代缓存', s: 'GC 先挪入 victim 平滑抖动', col: '#4F46E5' },
        { x: 590, t: '④ p.New() 兜底', s: '全未命中才分配新对象', col: '#D97706' },
      ].map((b, i) => (
        <g key={b.t}>
          <rect x={b.x} y="246" width="154" height="68" rx="9" fill="#FFFFFF" stroke={b.col} strokeWidth="1.6" />
          <text x={b.x + 77} y="271" textAnchor="middle" fontFamily={MONO} fontSize="10.8" fontWeight="700" fill={b.col}>{b.t}</text>
          <text x={b.x + 77} y="294" textAnchor="middle" fontFamily={SANS} fontSize="10" fill="#475569">{b.s}</text>
          {i < 3 && <line x1={b.x + 156} y1="280" x2={b.x + 178} y2="280" stroke="#64748B" strokeWidth="1.8" markerEnd="url(#m34-rp-arrow-slate)" />}
        </g>
      ))}
      <text x="38" y="344" fontFamily={SANS} fontSize="11.5" fill="#065F46">
        工程规范：Put 回池前务必 Reset() 清空脏数据并限制超大 Buffer（防长驻大内存）；绝不可把 sync.Pool 当数据库连接池！
      </text>
    </svg>
  );
}

export const module34Sync: ModuleDef = {
  id: '3.4-sync',
  chapter: '第三章 · 并发编程、同步原语与并发容器',
  code: '3.4',
  title: 'Go Sync 同步原语与锁底层',
  shortTitle: 'Sync 同步原语',
  summary: '解剖 sync.Mutex 8B 状态位图与双模式切换、RWMutex 负值防写饥饿，以及 sync.Pool Per-P 无锁分层与两代 Victim 缓存。',
  googleDocUrl:
    'https://docs.google.com/document/d/1NRMcP73OD97LIVK9YBrRD1eoHXt5r7XoCz3KgQiEcwg/edit',
  presets: [
    {
      id: 'mutex-modes',
      label: 'sync.Mutex state 位图与正常/饥饿双模式',
      shortLabel: 'Mutex 双模式',
      subtitle: 'Go 如何在高吞吐（自旋插队）与尾延迟公平（饥饿 FIFO Handoff）之间取得平衡',
      codeTitle: 'internal/sync/mutex.go',
      code: [
        'type Mutex struct {',
        '    state int32  // [29b waiters | starving | woken | locked]',
        '    sema  uint32 // 阻塞队列信号量',
        '}',
        'func (m *Mutex) Lock() {',
        '    if atomic.CompareAndSwapInt32(&m.state, 0, mutexLocked) {',
        '        return // 快路径：可内联，无竞争纳秒级完成',
        '    }',
        '    m.lockSlow() // 慢路径：自旋(≤4轮) / 饥饿模式(>1ms)',
        '}',
      ],
      steps: [
        {
          id: 'layout',
          title: '8 字节紧凑布局与内联快路径（Go 1.24 下沉 internal/sync）',
          badge: 'noCopy 禁拷贝',
          badgeTone: 'cyan',
          description:
            'Mutex 仅占 8 字节，高 29 位记录等待协程数，低 3 位分别为 starving、woken、locked。无竞争时单条 CAS 指令直接内联拿锁。',
          highlightLines: [1, 2, 3, 5, 6, 7],
          keyInsight: '所有 sync 原语首次使用后严禁值拷贝（go vet copylocks 静态检查），函数传参一律传指针！',
        },
        {
          id: 'normal',
          title: '正常模式：自旋抢锁 + 新协程插队优先保吞吐',
          badge: '吞吐量优先',
          badgeTone: 'indigo',
          description:
            '多核、未超 4 轮且当前 P 本地队列为空时，执行 30 次 CPU PAUSE 自旋等锁释放；刚唤醒的老协程须与新到达的协程竞争，新协程因缓存热更容易抢赢。',
          highlightLines: [9],
          keyInsight: '重复 Unlock 未锁定的 Mutex 会直接触发不可 recover 的 fatal error。',
        },
        {
          id: 'starvation',
          title: '饥饿模式（等待 > 1ms）：严格 FIFO 直接 Handoff',
          badge: 'starving = 1',
          badgeTone: 'rose',
          description:
            '若老协程累计等待超过 1ms，置位 starving=1 进入饥饿模式：解锁直接把锁移交给队首协程，新到达协程禁止自旋与插队，必须排到队尾。',
          highlightLines: [2, 9],
          keyInsight: '饥饿模式专门解决极端高并发下某些等待协程永远抢不过新协程的“长尾饿死”问题。',
        },
        {
          id: 'exit',
          title: '退出饥饿恢复吞吐 & 刻意不可重入的哲学',
          badge: '设计哲学',
          badgeTone: 'emerald',
          description:
            '当拿到锁的协程发现自身等待不足 1ms 或已是队列最后一位时，清除 starving 位切回正常模式；Go Mutex 刻意不支持重入以守住数据结构不变式。',
          highlightLines: [5, 9],
          keyInsight: '配对推荐：sync.OnceValue（1.21+）、atomic.Int64/Pointer[T]（1.19+）与 x/sync singleflight/errgroup。',
        },
      ],
      renderStage: (step) => <MutexModesStage step={step} />,
    },
    {
      id: 'rwmutex-pool',
      label: 'RWMutex 防写饥饿 & sync.Pool 两代缓存',
      shortLabel: 'RWMutex & Pool',
      subtitle: '读读无锁、写锁置负拦截新读者，以及 sync.Pool 如何对抗 GC 抖动',
      codeTitle: 'rwmutex_pool.go',
      code: [
        '// RWMutex 写锁将 readerCount 减去 1<<30 变负拦截新读者',
        'rw.Lock(); defer rw.Unlock()',
        '',
        '// sync.Pool 对象复用（Put 前必 Reset，限制大缓冲）',
        'buf := bufPool.Get().(*bytes.Buffer)',
        'defer func() {',
        '    buf.Reset()',
        '    if buf.Cap() <= 64<<10 { bufPool.Put(buf) }',
        '}()',
      ],
      steps: [
        {
          id: 'rwmutex',
          title: 'RWMutex：写锁把 readerCount 置负拦截后续新读者',
          badge: '防写饥饿 + 防读饥饿',
          badgeTone: 'cyan',
          description:
            '无写者时 RLock 只需一次原子加完全无锁；写者到达后将 readerCount 减去 1<<30 变负，新读者见负即挂起，等存量 readerWait 归零唤醒写者。',
          highlightLines: [1, 2],
          keyInsight: 'Unlock 写锁时先恢复 readerCount 并批量唤醒等待读者再释放写互斥锁，兼顾防读饥饿。',
        },
        {
          id: 'pool',
          title: 'sync.Pool：Per-P private/shared + 两代 Victim 缓存',
          badge: '高并发降 GC 利器',
          badgeTone: 'emerald',
          description:
            '每个 P 独享 private 单槽与 SPMC 无锁 poolChain（128B 填充消伪共享）；GC 触发时不立即清空，而是将旧池降级为 victim 缓冲一轮平滑抖动。',
          highlightLines: [4, 5, 6, 7, 8, 9],
          keyInsight: 'Put 回池务必 Reset 且过滤超大缓冲区（如 >64KB），否则一次异常大请求会把大内存长期滞留在池中。',
        },
      ],
      renderStage: (step) => <RwMutexPoolStage step={step} />,
    },
  ],
};
