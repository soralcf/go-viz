import { MONO, SANS, SvgDefs } from '../components/SvgHelpers';
import type { ModuleDef } from '../types';

function HashTrie124Stage({ step }: { step: number }) {
  // Go 1.24+ sync.Map -> internal/sync.HashTrieMap[any, any]
  // step 0: Hash key -> 4-bit chunks routing through 16-way indirect nodes (lock-free atomic reads!)
  // step 1: Concurrent writes to different subtrees lock ONLY local indirect.mu (zero global contention!)
  // step 2: Delete prunes empty indirect nodes automatically -> memory shrinks cleanly!
  const writeStep = step >= 1;
  const pruneStep = step === 2;

  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="Go 1.24+ sync.Map HashTrieMap 16路前缀树">
      <SvgDefs idPrefix="m35-ht" />

      {/* Top hash routing */}
      <rect x="20" y="16" width="740" height="58" rx="10" fill="#F0F9FF" stroke="#00ADD8" strokeWidth="1.6" />
      <text x="38" y="39" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#007D9C">
        Go 1.24+ sync.Map 底层重构：internal/sync.HashTrieMap[any, any]（16 路并发哈希前缀树）
      </text>
      <text x="38" y="61" fontFamily={MONO} fontSize="11" fill="#334155">
        64-bit hash 每次切 4 bit（0x0 ~ 0xF）逐层下潜路由 · 全程无锁原子读 · 彻底告别旧版 O(N) dirtyLocked 重建尖刺!
      </text>

      {/* Root indirect node */}
      <rect x="230" y="92" width="320" height="58" rx="10" fill="#FFFFFF" stroke="#00ADD8" strokeWidth="1.8" />
      <text x="390" y="114" textAnchor="middle" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#0F172A">
        Root indirect（16 槽 atomic.Pointer）
      </text>
      <text x="390" y="136" textAnchor="middle" fontFamily={MONO} fontSize="10.8" fill="#007D9C">
        [0x0] ... [0x3] ↙   ...   ↘ [0xA] ... [0xF]
      </text>

      {/* Branches */}
      <line x1="316" y1="150" x2="196" y2="194" stroke="#059669" strokeWidth="2" markerEnd="url(#m35-ht-arrow-emerald)" />
      <line x1="464" y1="150" x2="584" y2="194" stroke="#4F46E5" strokeWidth="2" markerEnd="url(#m35-ht-arrow-indigo)" />

      {/* Left Subtree: indirect A */}
      <rect
        x="24"
        y="198"
        width="344"
        height="112"
        rx="11"
        fill={writeStep ? '#ECFDF5' : '#FFFFFF'}
        stroke="#059669"
        strokeWidth={writeStep ? 2.2 : 1.5}
        className="viz-anim"
      />
      <rect x="40" y="210" width="122" height="20" rx="5" fill="#059669" />
      <text x="101" y="224" textAnchor="middle" fontFamily={MONO} fontSize="10" fontWeight="700" fill="#FFFFFF">
        仅锁子树 A.mu
      </text>
      <text x="172" y="224" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#065F46">
        indirect (前缀 0x3*)
      </text>
      <text x="40" y="252" fontFamily={MONO} fontSize="11" fill="#0F172A">
        G1 Store("user:1", v1) → 命中槽 [0x7]
      </text>
      <text x="40" y="274" fontFamily={SANS} fontSize="11" fill="#475569">
        仅锁当前叶父节点 A.mu，写入不可变 entry；
      </text>
      <text x="40" y="294" fontFamily={SANS} fontSize="11" fill="#047857" fontWeight="600">
        极罕见 64 位全碰撞用不可变 entry.overflow 链表！
      </text>

      {/* Right Subtree: indirect B */}
      <rect
        x="412"
        y="198"
        width="344"
        height="112"
        rx="11"
        fill={pruneStep ? '#FFFBEB' : writeStep ? '#EEF2FF' : '#FFFFFF'}
        stroke={pruneStep ? '#D97706' : '#4F46E5'}
        strokeWidth={writeStep || pruneStep ? 2.2 : 1.5}
        strokeDasharray={pruneStep ? '6 4' : undefined}
        className="viz-anim"
      />
      <rect x="428" y="210" width="128" height="20" rx="5" fill={pruneStep ? '#D97706' : '#4F46E5'} />
      <text x="492" y="224" textAnchor="middle" fontFamily={MONO} fontSize="10" fontWeight="700" fill="#FFFFFF">
        {pruneStep ? '空节点即时剪枝' : '并行锁子树 B.mu'}
      </text>
      <text x="566" y="224" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill={pruneStep ? '#92400E' : '#3730A3'}>
        indirect (前缀 0xA*)
      </text>
      <text x="428" y="252" fontFamily={MONO} fontSize="11" fill="#0F172A">
        {pruneStep ? 'Delete("order:9") 后 16 槽全空!' : 'G2 Store("order:9", v2) → 并行无干扰!'}
      </text>
      <text x="428" y="274" fontFamily={SANS} fontSize="11" fill="#475569">
        {pruneStep ? '自动设 dead=true 并向上级联剪枝回收空分支，' : 'G1 与 G2 落入不同分支，完全并行零锁冲突，'}
      </text>
      <text x="428" y="294" fontFamily={SANS} fontSize="11" fill={pruneStep ? '#B45309' : '#4338CA'} fontWeight="600">
        {pruneStep ? '彻底解决旧版大量删除后空壳内存滞留！' : '高并发混合读写下性能远超旧版双 Map！'}
      </text>

      {/* Bottom selection bar */}
      <rect x="20" y="324" width="740" height="50" rx="10" fill="#F8FAFC" stroke="#CBD5E1" />
      <text x="38" y="354" fontFamily={SANS} fontSize="11.8" fill="#334155">
        选型指南：Go 1.24+ 通用高并发首选 sync.Map；需强类型 / O(1) Len() / 多 Key 事务锁 → 分段锁（Sharded Map）或 RWMutex+map。
      </text>
    </svg>
  );
}

function DualMapStatesStage({ step }: { step: number }) {
  // Classic sync.Map (Go <= 1.23): read (atomic readOnly) + dirty (mu protected) + 3-state entry pointer
  // step 0: read vs dirty dual architecture + misses promotion
  // step 1: 3-state entry state machine: &val -> nil (soft delete, lock-free revive!) -> expunged (hard delete sentinel)
  const showStates = step === 1;
  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="经典 sync.Map 双表与 entry 三态状态机">
      <SvgDefs idPrefix="m35-dm" />

      {/* Top: Dual Map */}
      <rect x="20" y="16" width="740" height="156" rx="12" fill={!showStates ? '#F0F9FF' : '#F8FAFC'} stroke={!showStates ? '#00ADD8' : '#CBD5E1'} strokeWidth={!showStates ? 2 : 1.3} className="viz-anim" />
      <text x="38" y="40" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill="#007D9C">
        经典双 Map 架构（Go 1.9 ~ 1.23）：空间换时间，读写分离
      </text>
      <rect x="38" y="54" width="320" height="98" rx="9" fill="#FFFFFF" stroke="#059669" strokeWidth="1.6" />
      <text x="52" y="76" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#047857">read (atomic.Pointer[readOnly])</text>
      <text x="52" y="98" fontFamily={SANS} fontSize="11" fill="#334155">• 无锁快路径读 / 原子改已有 Key</text>
      <text x="52" y="118" fontFamily={SANS} fontSize="11" fill="#334155">• amended=true 表示 dirty 含新 Key</text>
      <text x="52" y="138" fontFamily={SANS} fontSize="10.8" fill="#059669">• misses ≥ len(dirty) → O(1) 整体晋升</text>

      <line x1="360" y1="103" x2="416" y2="103" stroke="#4F46E5" strokeWidth="2" markerEnd="url(#m35-dm-arrow-indigo)" />
      <text x="388" y="94" textAnchor="middle" fontFamily={SANS} fontSize="10" fontWeight="700" fill="#4F46E5">共享 *entry</text>

      <rect x="422" y="54" width="320" height="98" rx="9" fill="#FFFFFF" stroke="#D97706" strokeWidth="1.6" />
      <text x="436" y="76" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#B45309">dirty (mu.Lock 保护全量兜底)</text>
      <text x="436" y="98" fontFamily={SANS} fontSize="11" fill="#334155">• 承载新 Key 插入与 read 未命中兜底</text>
      <text x="436" y="118" fontFamily={SANS} fontSize="11" fill="#BE123C" fontWeight="600">• 痛点：首次新写触发 dirtyLocked()</text>
      <text x="436" y="138" fontFamily={SANS} fontSize="10.8" fill="#BE123C">  需持全局锁 O(N) 拷贝全量存活项！</text>

      {/* Bottom: 3-state entry machine */}
      <rect x="20" y="188" width="740" height="184" rx="12" fill={showStates ? '#EEF2FF' : '#F8FAFC'} stroke={showStates ? '#4F46E5' : '#CBD5E1'} strokeWidth={showStates ? 2 : 1.3} className="viz-anim" />
      <text x="38" y="214" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill="#3730A3">
        高频面试核心：entry.p 指针三态状态机（为何不能只有 nil 一种删除态？）
      </text>

      {[
        {
          x: 38,
          title: '① 存活态 (&val)',
          desc1: '同时被 read 与 dirty 共享指针',
          desc2: '更新值直接 CAS 原子改写，免锁！',
          col: '#059669',
          bg: '#ECFDF5',
        },
        {
          x: 280,
          title: '② 软删除态 (nil)',
          desc1: 'Delete 仅 CAS 置 nil，物理仍在表',
          desc2: '同 Key 再次写入可无锁直接复活！',
          col: '#D97706',
          bg: '#FFFBEB',
        },
        {
          x: 522,
          title: '③ 硬删除态 (expunged)',
          desc1: 'dirtyLocked 重建时跳过并置哨兵',
          desc2: '标志 dirty 已无此 Key，再写须加锁补回!',
          col: '#E11D48',
          bg: '#FFF1F2',
        },
      ].map((st, idx) => (
        <g key={st.title}>
          <rect x={st.x} y="232" width="220" height="92" rx="9" fill={st.bg} stroke={st.col} strokeWidth="1.8" />
          <text x={st.x + 12} y="256" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill={st.col}>{st.title}</text>
          <text x={st.x + 12} y="280" fontFamily={SANS} fontSize="11" fill="#334155">{st.desc1}</text>
          <text x={st.x + 12} y="304" fontFamily={SANS} fontSize="10.8" fontWeight="600" fill="#0F172A">{st.desc2}</text>
          {idx < 2 && (
            <line x1={st.x + 222} y1="278" x2={st.x + 238} y2="278" stroke="#4F46E5" strokeWidth="2" markerEnd="url(#m35-dm-arrow-indigo)" />
          )}
        </g>
      ))}
      <text x="38" y="352" fontFamily={SANS} fontSize="11.5" fill="#3730A3" fontWeight="600">
        核心价值：expunged 精准区分“dirty 中还有这个指针”与“dirty 中已剥离”，防止后续新写丢失数据！
      </text>
    </svg>
  );
}

export const module35SyncMap: ModuleDef = {
  id: '3.5-sync-map',
  chapter: '第三章 · 并发编程、同步原语与并发容器',
  code: '3.5',
  title: 'Go sync.Map 两代底层原理',
  shortTitle: 'sync.Map',
  summary: '对比 Go 1.24+ HashTrieMap 16 路并发前缀树（无锁读 + 局部锁 + 自动剪枝）与经典双 Map 的 entry 三态状态机。',
  googleDocUrl:
    'https://docs.google.com/document/d/1Fqhvd-S9rjeFi2Hbg2HLsm3i5-Dq9zymsY5pme61t8g/edit',
  presets: [
    {
      id: 'hashtrie-124',
      label: 'Go 1.24+ HashTrieMap 16 路前缀树与剪枝',
      shortLabel: 'HashTrieMap (1.24+)',
      subtitle: 'sync.Map 现代架构如何彻底消灭全局锁竞争与 O(N) 拷贝尖峰',
      codeTitle: 'internal/sync/hashtriemap.go',
      code: [
        '// Go 1.24+ sync.Map 底层全面切换为 HashTrieMap',
        'var m sync.Map // 零值可用，严禁值拷贝 (noCopy)',
        'm.Store("user:1", v1)        // 仅锁 0x3* 局部 indirect.mu',
        'm.Store("order:9", v2)       // 并行锁 0xA*，互不阻塞!',
        'val, ok := m.Load("user:1")  // 全程无锁原子读',
        'm.Delete("order:9")          // 16 槽全空 → 自动向上剪枝!',
        'm.Clear()                    // Go 1.23+ 一键清空',
      ],
      steps: [
        {
          id: 'routing',
          title: '每 4 bit 路由 16 路分支，全程无锁原子读',
          badge: 'Go 1.24+ 重构',
          badgeTone: 'cyan',
          description:
            'HashTrieMap 将 64 位哈希值每 4 bit 切分为一级索引（0~15），在 16 路 indirect 节点树中逐层下潜，读路径完全基于 atomic.Pointer 零锁开销。',
          highlightLines: [1, 2, 5],
          keyInsight: 'sync.Map 刻意不提供 Len() 方法，避免全局原子计数器在多核并发写入时引发缓存行伪共享！',
        },
        {
          id: 'local-lock',
          title: '局部节点锁：不同前缀的并发写完全并行零冲突',
          badge: '告别全局锁',
          badgeTone: 'emerald',
          description:
            '写入仅锁定目标叶父节点自身的 indirect.mu，不同哈希分支的写入彻底并行，消除旧版 dirtyLocked() 持全局锁 O(N) 重建造成的尾延迟尖刺。',
          highlightLines: [3, 4],
          keyInsight: 'Go 1.20+ 还提供了 Swap / CompareAndSwap / CompareAndDelete（要求 old 可比较）与 Go 1.23 Clear()。',
        },
        {
          id: 'prune',
          title: '删除空子树自动向上剪枝，内存即时收缩',
          badge: '自动回收空分支',
          badgeTone: 'amber',
          description:
            '当某个 indirect 节点的 16 个子槽全部被删除为空时，运行时置 dead=true 并向上级联剪枝释放，避免大量删除后的内存滞留。',
          highlightLines: [6, 7],
          keyInsight: '工程选型：Go 1.24+ 通用高并发直接用 sync.Map；需要强类型、O(1) Len 或多 Key 事务锁选分段锁。',
        },
      ],
      renderStage: (step) => <HashTrie124Stage step={step} />,
    },
    {
      id: 'dual-map-states',
      label: '经典双 Map（≤1.23）与 entry 三态状态机',
      shortLabel: '双 Map 三态',
      subtitle: '理解经典面试高频点：read/dirty 晋升与正常 / nil / expunged 三态流转',
      codeTitle: 'sync_map_classic.go',
      code: [
        '// Go 1.9 ~ 1.23 经典双 Map 结构',
        'type Map struct {',
        '    mu     Mutex',
        '    read   atomic.Pointer[readOnly] // 无锁快路径',
        '    dirty  map[any]*entry           // 持锁全量兜底',
        '    misses int                      // >=len(dirty) 触发晋升',
        '}',
        '// entry.p 三态：&val(存活) | nil(软删可复活) | expunged(硬删哨兵)',
      ],
      steps: [
        {
          id: 'dual',
          title: 'read 无锁快路径 + dirty 兜底与 O(1) 晋升',
          badge: '读多写少场景',
          badgeTone: 'cyan',
          description:
            'read 与 dirty 共享 *entry 指针。当 read 未命中次数 misses >= len(dirty) 时，将 dirty 整体 O(1) 晋升为新 read 并置空 dirty。',
          highlightLines: [2, 3, 4, 5, 6],
          keyInsight: '高并发频繁写入新 Key 时，dirty 反复被置空再 O(N) 重建，这是旧版 sync.Map 最大的性能短板。',
        },
        {
          id: 'three-states',
          title: 'entry.p 三态流转：为什么需要 expunged 哨兵？',
          badge: '三态状态机',
          badgeTone: 'indigo',
          description:
            'Delete 时先把 entry.p 原子置 nil（软删，允许同 Key 无锁复活）；dirtyLocked 重建跳过 nil 项并将其置为 expunged，提示后续写入必须加锁补回 dirty。',
          highlightLines: [8],
          keyInsight: '面试答法：先讲经典双 Map + 三态防漏写，再点出 Go 1.24 已重构为 HashTrieMap 16 路并发树，立刻拉开差距！',
        },
      ],
      renderStage: (step) => <DualMapStatesStage step={step} />,
    },
  ],
};
