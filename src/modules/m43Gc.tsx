import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { MONO, SANS, SvgDefs } from '../components/SvgHelpers';
import type { ModuleDef } from '../types';

function GogcMemlimitSandbox() {
  const [liveMb, setLiveMb] = useState(400);
  const [gogc, setGogc] = useState(100);
  const [limitMb, setLimitMb] = useState(1024);

  const gogcGoal = gogc === 0 ? Infinity : Math.round(liveMb * (1 + gogc / 100));
  const softLimit = Math.round(limitMb * 0.9); // typical overhead margin
  const finalGoal = Math.min(gogcGoal, softLimit);
  const ratio = liveMb / Math.max(limitMb, 1);
  const risk =
    liveMb >= softLimit
      ? '高危：存活堆逼近 GOMEMLIMIT，易触发 50% GC CPU 软熔断与颠簸！'
      : finalGoal === softLimit
        ? 'GOMEMLIMIT 生效接管：提前触发 GC 防容器 OOM'
        : 'GOGC 主导：按活堆比例稳步触发，留有充裕安全余量';

  return (
    <div>
      <div className="sandbox-title">
        <SlidersHorizontal size={15} color="#007D9C" />
        <span>交互实验室：GOGC + GOMEMLIMIT 双旋钮 GC 触发目标模拟器</span>
      </div>
      <div className="sandbox-row">
        <label className="sandbox-input-group">
          <span>活堆 Live(MB)</span>
          <input
            type="range"
            min={100}
            max={1200}
            step={50}
            value={liveMb}
            onChange={(e) => setLiveMb(Number(e.target.value))}
          />
          <strong style={{ fontFamily: MONO }}>{liveMb}MB</strong>
        </label>
        <label className="sandbox-input-group">
          <span>GOGC</span>
          <select
            className="sandbox-select"
            value={gogc}
            onChange={(e) => setGogc(Number(e.target.value))}
          >
            <option value={50}>50 (激进省内存)</option>
            <option value={100}>100 (默认翻倍)</option>
            <option value={200}>200 (降频省CPU)</option>
            <option value={0}>off (纯靠 GOMEMLIMIT)</option>
          </select>
        </label>
        <label className="sandbox-input-group">
          <span>GOMEMLIMIT(MB)</span>
          <input
            type="number"
            min={256}
            max={4096}
            step={128}
            className="sandbox-input"
            value={limitMb}
            onChange={(e) => setLimitMb(Math.max(256, Number(e.target.value) || 1024))}
          />
        </label>
        <div className="sandbox-result">
          <span style={{ color: '#4F46E5' }}>
            GOGC目标={gogc === 0 ? '∞' : `${gogcGoal}MB`}
          </span>
          <span>|</span>
          <span style={{ color: '#059669', fontWeight: 700 }}>
            {liveMb >= softLimit
              ? `已超堆软上限(${softLimit}MB，扣10%非堆开销)`
              : `实际下轮触发 ≈ ${finalGoal}MB`}
          </span>
          <span style={{ color: ratio > 0.8 ? '#E11D48' : '#64748B', fontWeight: 600 }}>
            ({risk})
          </span>
        </div>
      </div>
    </div>
  );
}

function TricolorWbStage({ step }: { step: number }) {
  // step 0: Tricolor basics (White=unvisited, Gray=in queue, Black=scanned) + 4 GC phases
  // step 1: Danger without Write Barrier: Black A -> White C created, AND Gray B -> White C deleted -> C lost!
  // step 2: Go 1.8+ Hybrid Write Barrier: heap pointer overwrite shades BOTH old & new targets Gray -> zero stack rescan STW!
  // step 3: 4-phase lifecycle (STW1 -> Concurrent Mark + Mark Assist -> STW2 sub-ms -> Concurrent Sweep) + GOGC & GOMEMLIMIT
  const danger = step === 1;
  const hybrid = step === 2;
  const phases = step === 3;

  if (phases) {
    return (
      <svg viewBox="0 0 780 390" role="img" aria-label="Go GC 四阶段生命周期与 GOGC+GOMEMLIMIT 调优">
        <SvgDefs idPrefix="m43-ph" />
        <text x="24" y="34" fontFamily={SANS} fontSize="13.5" fontWeight="700" fill="#0F172A">
          Go 并发三色标记-清除四阶段周期（两轮亚毫秒 STW + 协同辅助标记）
        </text>

        {[
          { x: 22, w: 146, t: '① Mark Setup', tag: 'STW 1 (极短)', s1: '清扫残留 Span', s2: '开启混合写屏障', col: '#E11D48', bg: '#FFF1F2' },
          { x: 180, w: 220, t: '② Concurrent Mark', tag: '并发 25% CPU', s1: '后台 Worker 并发三色扫描', s2: '分配过快触发 Mark Assist 背压', col: '#00ADD8', bg: '#F0F9FF' },
          { x: 412, w: 152, t: '③ Mark Term', tag: 'STW 2 (亚毫秒)', s1: '刷 wbBuf & mcache', s2: '关写屏障定 heapGoal', col: '#D97706', bg: '#FFFBEB' },
          { x: 576, w: 182, t: '④ Concurrent Sweep', tag: '并发懒清扫', s1: '后台清扫 + 分配辅助清扫', s2: 'Scavenger 归还 OS 物理页', col: '#059669', bg: '#ECFDF5' },
        ].map((p, idx) => (
          <g key={p.t}>
            <rect x={p.x} y="54" width={p.w} height="138" rx="11" fill={p.bg} stroke={p.col} strokeWidth="1.8" />
            <text x={p.x + p.w / 2} y="80" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="800" fill={p.col}>{p.t}</text>
            <rect x={p.x + 16} y="90" width={p.w - 32} height="22" rx="6" fill={p.col} />
            <text x={p.x + p.w / 2} y="105" textAnchor="middle" fontFamily={SANS} fontSize="10.2" fontWeight="700" fill="#FFFFFF">{p.tag}</text>
            <text x={p.x + p.w / 2} y="138" textAnchor="middle" fontFamily={SANS} fontSize="10.8" fill="#0F172A">{p.s1}</text>
            <text x={p.x + p.w / 2} y="160" textAnchor="middle" fontFamily={SANS} fontSize="10.5" fill="#475569">{p.s2}</text>
            {idx < 3 && <line x1={p.x + p.w + 1} y1="122" x2={p.x + p.w + 10} y2="122" stroke="#64748B" strokeWidth="1.8" />}
          </g>
        ))}

        {/* Bottom: Dual Knobs GOGC + GOMEMLIMIT & Go 1.24 AddCleanup */}
        <rect x="22" y="212" width="736" height="160" rx="12" fill="#EEF2FF" stroke="#C7D2FE" strokeWidth="1.6" />
        <text x="40" y="240" fontFamily={SANS} fontSize="13" fontWeight="700" fill="#3730A3">
          现代调优双旋钮（GOGC + GOMEMLIMIT）与 Go 1.24 清理原语
        </text>
        <text x="40" y="268" fontFamily={SANS} fontSize="11.8" fill="#0F172A">
          • 触发时机：堆达步调目标（默认 GOGC=100 活堆翻倍） / 2 分钟 forcegc 兜底 / runtime.GC()。
        </text>
        <text x="40" y="294" fontFamily={SANS} fontSize="11.8" fill="#0F172A">
          • Go 1.19+ GOMEMLIMIT：容器环境设为内存上限 80%~90% 防 OOM（内置 50% GC CPU 软熔断防死循环颠簸）。
        </text>
        <text x="40" y="320" fontFamily={SANS} fontSize="11.8" fill="#047857" fontWeight="600">
          • Go 1.24+ runtime.AddCleanup + weak.Pointer[T]：彻底替代 SetFinalizer 消除循环引用泄漏，构建自清理弱引用缓存。
        </text>
        <text x="40" y="348" fontFamily={MONO} fontSize="11" fill="#4338CA">
          降 GC 黄金法则：减逃逸 + sync.Pool 复用 + 预分配容量 + 降指针密度（noscan 免扫）
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="三色标记对象丢失与混合写屏障原理">
      <SvgDefs idPrefix="m43-tri" />

      {/* Top Legend */}
      <rect x="22" y="16" width="736" height="48" rx="10" fill="#F8FAFC" stroke="#CBD5E1" />
      <circle cx="52" cy="40" r="9" fill="#0F172A" />
      <text x="68" y="44" fontFamily={SANS} fontSize="11.5" fontWeight="700" fill="#0F172A">黑色：已扫描存活</text>
      <circle cx="204" cy="40" r="9" fill="#94A3B8" stroke="#475569" strokeWidth="1.5" />
      <text x="220" y="44" fontFamily={SANS} fontSize="11.5" fontWeight="700" fill="#475569">灰色：在标记队列待扫</text>
      <circle cx="386" cy="40" r="9" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.8" />
      <text x="402" y="44" fontFamily={SANS} fontSize="11.5" fontWeight="700" fill="#64748B">白色：未访问（最终回收）</text>
      <text x="580" y="44" fontFamily={MONO} fontSize="11" fontWeight="700" fill="#007D9C">per-P wbBuf 批量置灰</text>

      {/* Main Graph Area */}
      <rect x="22" y="78" width="440" height="294" rx="12" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
      <text x="38" y="103" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill="#0F172A">
        {danger
          ? '无写屏障并发修改 → 存活对象 C 被误判白色回收！'
          : hybrid
            ? 'Go 1.8+ 混合写屏障生效 → 强制把 C 标灰，零对象丢失！'
            : '从 GC Roots（栈 / 全局区）推进三色标记'}
      </text>

      {/* Node A (Black) */}
      <circle cx="110" cy="186" r="34" fill="#0F172A" />
      <text x="110" y="183" textAnchor="middle" fontFamily={MONO} fontSize="13" fontWeight="800" fill="#FFFFFF">Obj A</text>
      <text x="110" y="200" textAnchor="middle" fontFamily={SANS} fontSize="10" fill="#94A3B8">黑色 (已扫)</text>

      {/* Node B (Gray) */}
      <circle cx="242" cy="186" r="34" fill="#94A3B8" stroke="#475569" strokeWidth="2" />
      <text x="242" y="183" textAnchor="middle" fontFamily={MONO} fontSize="13" fontWeight="800" fill="#FFFFFF">Obj B</text>
      <text x="242" y="200" textAnchor="middle" fontFamily={SANS} fontSize="10" fill="#F1F5F9">灰色 (待扫)</text>

      {/* Node C (White -> Lost OR Gray saved by hybrid WB!) */}
      <circle
        cx="378"
        cy="274"
        r="36"
        fill={hybrid ? '#64748B' : danger ? '#FFF1F2' : '#FFFFFF'}
        stroke={hybrid ? '#059669' : danger ? '#E11D48' : '#94A3B8'}
        strokeWidth={hybrid || danger ? 3 : 2}
        className="viz-anim"
      />
      <text x="378" y="271" textAnchor="middle" fontFamily={MONO} fontSize="13" fontWeight="800" fill={hybrid ? '#FFFFFF' : danger ? '#BE123C' : '#0F172A'}>
        Obj C
      </text>
      <text x="378" y="289" textAnchor="middle" fontFamily={SANS} fontSize="10" fontWeight="700" fill={hybrid ? '#D1FAE5' : danger ? '#E11D48' : '#64748B'}>
        {hybrid ? '写屏障标灰!' : danger ? '误删风险!' : '白色 (未扫)'}
      </text>

      {/* Edge A -> B */}
      <line x1="144" y1="186" x2="204" y2="186" stroke="#475569" strokeWidth="2" markerEnd="url(#m43-tri-arrow-slate)" />

      {/* Edge B -> C (broken in step 1 & 2) */}
      <line
        x1="270"
        y1="206"
        x2="344"
        y2="252"
        stroke={danger || hybrid ? '#E11D48' : '#64748B'}
        strokeWidth="2"
        strokeDasharray={danger || hybrid ? '6 4' : undefined}
        markerEnd={danger || hybrid ? 'url(#m43-tri-arrow-rose)' : 'url(#m43-tri-arrow-slate)'}
      />
      {(danger || hybrid) && (
        <text x="322" y="218" fontFamily={SANS} fontSize="10.5" fontWeight="700" fill="#E11D48">② 断开 B→C</text>
      )}

      {/* New Edge A -> C */}
      {(danger || hybrid) && (
        <g>
          <path
            d="M 134 212 Q 210 296, 338 278"
            fill="none"
            stroke={hybrid ? '#059669' : '#E11D48'}
            strokeWidth="2.4"
            markerEnd={hybrid ? 'url(#m43-tri-arrow-emerald)' : 'url(#m43-tri-arrow-rose)'}
          />
          <text x="218" y="294" textAnchor="middle" fontFamily={SANS} fontSize="11" fontWeight="700" fill={hybrid ? '#059669' : '#BE123C'}>
            {hybrid ? '① 新建 A→C（混合写屏障立即将 C 置灰!）' : '① 并发新建黑→白 A→C'}
          </text>
        </g>
      )}

      {/* Right Column: Rules & Hybrid Write Barrier 4 clauses */}
      <rect x="480" y="78" width="278" height="294" rx="12" fill={hybrid ? '#ECFDF5' : '#FFFBEB'} stroke={hybrid ? '#059669' : '#FDE68A'} strokeWidth="1.6" />
      <text x="496" y="104" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill={hybrid ? '#065F46' : '#92400E'}>
        {hybrid ? 'Go 1.8+ 混合写屏障四大规则' : '对象丢失的充要双条件'}
      </text>
      {hybrid ? (
        <g>
          <text x="496" y="136" fontFamily={SANS} fontSize="11.3" fill="#064E3B">① GC 扫栈将单 G 栈上可达对象标黑</text>
          <text x="496" y="160" fontFamily={SANS} fontSize="11.3" fill="#064E3B">② GC 期间栈上新创建对象直接标黑</text>
          <text x="496" y="184" fontFamily={SANS} fontSize="11.3" fontWeight="700" fill="#047857">③ 堆上被覆盖的旧指针目标标灰(删除)</text>
          <text x="496" y="208" fontFamily={SANS} fontSize="11.3" fontWeight="700" fill="#047857">④ 堆上新写入的指针目标标灰(插入)</text>
          <rect x="496" y="230" width="246" height="122" rx="9" fill="#FFFFFF" stroke="#A7F3D0" />
          <text x="510" y="254" fontFamily={MONO} fontSize="11" fontWeight="700" fill="#059669">为什么栈上不开启写屏障？</text>
          <text x="510" y="278" fontFamily={SANS} fontSize="11" fill="#334155">栈指针赋值极高频，加屏障会拖慢</text>
          <text x="510" y="298" fontFamily={SANS} fontSize="11" fill="#334155">所有普通代码；混合写屏障彻底消</text>
          <text x="510" y="318" fontFamily={SANS} fontSize="11" fontWeight="700" fill="#047857">除了标记结束时的全栈 STW 重扫！</text>
        </g>
      ) : (
        <g>
          <text x="496" y="138" fontFamily={SANS} fontSize="11.5" fontWeight="700" fill="#BE123C">条件 1：黑色对象指向了白色对象</text>
          <text x="496" y="164" fontFamily={SANS} fontSize="11.5" fontWeight="700" fill="#BE123C">条件 2：灰色到该白色的所有路径断开</text>
          <rect x="496" y="188" width="246" height="164" rx="9" fill="#FFFFFF" stroke="#FDE68A" />
          <text x="510" y="214" fontFamily={SANS} fontSize="11.5" fontWeight="700" fill="#92400E">破坏其一即可保证正确性：</text>
          <text x="510" y="242" fontFamily={SANS} fontSize="11" fill="#334155">• 强三色不变式（Dijkstra 插入屏障）</text>
          <text x="510" y="262" fontFamily={SANS} fontSize="10.5" fill="#64748B">  禁止黑→白（Go 1.5~1.7，结束须重扫栈）</text>
          <text x="510" y="292" fontFamily={SANS} fontSize="11" fill="#334155">• 弱三色不变式（Yuasa 删除屏障）</text>
          <text x="510" y="312" fontFamily={SANS} fontSize="10.5" fill="#64748B">  白对象仍受灰链保护（浮动垃圾稍多）</text>
          <text x="510" y="340" fontFamily={SANS} fontSize="11" fontWeight="700" fill="#059669">→ Go 1.8+ 集大成：混合写屏障！</text>
        </g>
      )}
    </svg>
  );
}

function GreenTeaGcStage({ step }: { step: number }) {
  // Go 1.25 exp -> Go 1.26 default -> Go 1.27 mature: Green Tea GC
  // step 0: Traditional object-level LIFO DFS pointer chasing -> random DRAM jumps -> L1/L2 Cache Miss wall!
  // step 1: Green Tea GC: 8 KiB mspan page-level FIFO queue + inline seen/scanned bitmaps + AVX-512 / ARM64 NEON vector scan -> -10%~40% GC CPU!
  const isGreenTea = step === 1;
  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="Go 1.26+ Green Tea GC 页级 FIFO 批扫 vs 传统对象随机跳转">
      <SvgDefs idPrefix="m43-gt" />

      {/* Left: Traditional Object-Level GC */}
      <rect x="20" y="20" width="356" height="350" rx="12" fill="#FFF1F2" stroke="#FDA4AF" strokeWidth={!isGreenTea ? 2.2 : 1.3} opacity={isGreenTea ? 0.45 : 1} className="viz-anim" />
      <rect x="36" y="34" width="174" height="22" rx="6" fill="#E11D48" />
      <text x="123" y="49" textAnchor="middle" fontFamily={SANS} fontSize="11" fontWeight="700" fill="#FFFFFF">传统对象级 LIFO 扫描</text>
      <text x="36" y="78" fontFamily={SANS} fontSize="12" fontWeight="700" fill="#9F1239">
        撞上现代 CPU“内存墙”：~35% GC 时间死等 DRAM!
      </text>

      {/* Random jumping across 3 spans */}
      {[
        { y: 98, lbl: 'Span #102 (8 KiB)', obj: 'Obj A → 跳 Span #887' },
        { y: 162, lbl: 'Span #887 (8 KiB)', obj: 'Obj B → 跳 Span #041' },
        { y: 226, lbl: 'Span #041 (8 KiB)', obj: 'Obj C → 又跳回 #102!' },
      ].map((s) => (
        <g key={s.lbl}>
          <rect x="36" y={s.y} width="324" height="48" rx="8" fill="#FFFFFF" stroke="#FDA4AF" />
          <text x="50" y={s.y + 20} fontFamily={MONO} fontSize="11" fontWeight="700" fill="#881337">{s.lbl}</text>
          <text x="50" y={s.y + 39} fontFamily={MONO} fontSize="10.8" fill="#E11D48">{s.obj}</text>
        </g>
      ))}
      <path d="M 338 122 C 368 136, 368 172, 338 186" fill="none" stroke="#E11D48" strokeWidth="2" markerEnd="url(#m43-gt-arrow-rose)" />
      <path d="M 338 186 C 368 200, 368 236, 338 250" fill="none" stroke="#E11D48" strokeWidth="2" markerEnd="url(#m43-gt-arrow-rose)" />

      <rect x="36" y="292" width="324" height="62" rx="8" fill="#FFFFFF" stroke="#FECDD3" />
      <text x="50" y="316" fontFamily={SANS} fontSize="11.5" fontWeight="700" fill="#BE123C">痛点根源：按单个对象指针深度随机追逐</text>
      <text x="50" y="338" fontFamily={SANS} fontSize="11" fill="#475569">每次跳转极易触发 L1/L2 Cache Miss 与 TLB 抖动</text>

      {/* Right: Go 1.26+ Green Tea GC */}
      <rect x="404" y="20" width="356" height="350" rx="12" fill="#ECFDF5" stroke="#059669" strokeWidth={isGreenTea ? 2.4 : 1.4} opacity={!isGreenTea ? 0.45 : 1} className="viz-anim" />
      <rect x="420" y="34" width="194" height="22" rx="6" fill="#059669" />
      <text x="517" y="49" textAnchor="middle" fontFamily={SANS} fontSize="11" fontWeight="700" fill="#FFFFFF">Go 1.26+ Green Tea GC（默认）</text>
      <text x="420" y="78" fontFamily={SANS} fontSize="12" fontWeight="700" fill="#065F46">
        以 8 KiB mspan 页为单元 + FIFO 蓄热顺序批扫!
      </text>

      {/* FIFO Span queue */}
      <rect x="420" y="96" width="324" height="52" rx="8" fill="#FFFFFF" stroke="#059669" strokeWidth="1.6" />
      <text x="434" y="116" fontFamily={MONO} fontSize="11" fontWeight="700" fill="#047857">FIFO Span 页队列（蓄积同页多个待扫对象）</text>
      <text x="434" y="136" fontFamily={MONO} fontSize="10.8" fill="#059669">[Span #102] → [Span #887] → [Span #041]</text>

      {/* Single Span Sequential Batch Scan */}
      <rect x="420" y="164" width="324" height="114" rx="9" fill="#FFFFFF" stroke="#059669" strokeWidth="1.8" />
      <text x="434" y="186" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#064E3B">出队 Span #102：整页顺序线性扫完!</text>
      <text x="434" y="207" fontFamily={MONO} fontSize="10.5" fill="#475569">内联双位图：seen(已发现) XOR scanned(已扫描)</text>
      <g>
        {['Obj 1', 'Obj 3', 'Obj 4', 'Obj 7'].map((o, i) => (
          <g key={o}>
            <rect x={434 + i * 74} y="220" width="66" height="28" rx="6" fill="#D1FAE5" stroke="#059669" />
            <text x={434 + i * 74 + 33} y="238" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fontWeight="700" fill="#065F46">{o}</text>
          </g>
        ))}
      </g>
      <text x="434" y="268" fontFamily={SANS} fontSize="10.5" fontWeight="700" fill="#059669">
        + amd64 AVX-512 &amp; Go 1.27 arm64 NEON/SVE 向量核加速!
      </text>

      <rect x="420" y="292" width="324" height="62" rx="8" fill="#FFFFFF" stroke="#A7F3D0" />
      <text x="434" y="316" fontFamily={SANS} fontSize="11.5" fontWeight="700" fill="#047857">实测收益：高分配负载降 10% ~ 40% GC CPU</text>
      <text x="434" y="338" fontFamily={MONO} fontSize="9.8" fill="#475569">1.25实验 → 1.26默认 → 1.27成熟 (可 nogreenteagc)</text>
    </svg>
  );
}

export const module43Gc: ModuleDef = {
  id: '4.3-gc',
  chapter: '第四章 · Go 运行时三大支柱',
  code: '4.3',
  title: 'Go 垃圾回收（GC）底层原理',
  shortTitle: 'GC 垃圾回收',
  summary: '深度演示三色标记对象丢失反例、Go 1.8+ 混合写屏障、四阶段周期与 Go 1.26+ Green Tea GC 页级批扫革新。',
  googleDocUrl:
    'https://docs.google.com/document/d/1J4UkP6ho62sE569KakcYZFlpmu4i5qb8lzQIrXdywoc/edit',
  presets: [
    {
      id: 'tricolor-wb',
      label: '三色标记、混合写屏障与四阶段周期',
      shortLabel: '三色与混合写屏障',
      subtitle: '为什么并发标记可能误删存活对象，以及混合写屏障如何消除全栈 STW 重扫',
      codeTitle: 'runtime/mgc.go',
      code: [
        '// Go 1.8+ 混合写屏障伪代码（仅作用于堆指针赋值，栈无屏障）',
        'func writePointer(slot *unsafe.Pointer, ptr unsafe.Pointer) {',
        '    shade(*slot) // 删除写屏障：旧引用目标标灰',
        '    shade(ptr)   // 插入写屏障：新引用目标标灰',
        '    *slot = ptr',
        '}',
        '// 容器生产推荐：GOGC=100 + GOMEMLIMIT=容器上限85%',
        '// Go 1.24+: runtime.AddCleanup + weak.Pointer[T]',
      ],
      steps: [
        {
          id: 'tricolor',
          title: '并发三色标记模型：白 / 灰 / 黑三态推进',
          badge: '非分代非移动',
          badgeTone: 'cyan',
          description:
            'Go 选择并发、非分代、非移动三色标记-清除：逃逸分析已把短命对象拦在栈上，TCMalloc 分级 Span 缓解碎片且免对象移动/读屏障，优先保亚毫秒 STW。',
          highlightLines: [1],
          keyInsight: '三色由位图与标记队列表示：白(gcmarkBits=0)、灰(位=1且在队列)、黑(位=1且已出队)。',
        },
        {
          id: 'lost-obj',
          title: '并发标记危机：同时满足「黑→白」与「灰→白断开」即误删！',
          badge: '对象丢失反例',
          badgeTone: 'rose',
          description:
            '若无写屏障，用户协程并发将黑对象 A 指向白对象 C，同时断开灰对象 B→C，则扫描器再也找不到 C，导致存活的 C 保持白色被错误回收！',
          highlightLines: [2, 5],
          keyInsight: '写屏障只在堆指针赋值处由编译器条件插桩，Go 1.10+ 借助每 P 私有 wbBuf 攒批刷入降开销。',
        },
        {
          id: 'hybrid-wb',
          title: 'Go 1.8+ 混合写屏障：堆上新旧指针均标灰，零全栈重扫 STW',
          badge: 'Go 1.8+ 里程碑',
          badgeTone: 'emerald',
          description:
            '混合写屏障在单 G 扫栈时将栈上可达对象标黑、新对象标黑，堆上指针改写同时将旧目标与新目标置灰，彻底消除标记结束时的全栈 STW 重扫！',
          highlightLines: [2, 3, 4, 5],
          keyInsight: '正因混合写屏障 + Go 1.14 异步抢占，现代 Go GC 的两轮 STW 通常仅数十到数百微秒。',
        },
        {
          id: 'phases',
          title: '四阶段生命周期、Mark Assist 背压与双旋钮调优',
          badge: 'GOGC + GOMEMLIMIT',
          badgeTone: 'indigo',
          description:
            'Mark Setup(STW1) → 25% 并发标记（分配过快触发 Mark Assist 辅助标记施加背压）→ Mark Termination(STW2) → 并发懒清扫。',
          highlightLines: [7, 8],
          keyInsight: '配置 GOMEMLIMIT 时须预留 10%~20% 缓冲，并监控 GC CPU 是否触及 50% 软熔断阈值。',
        },
      ],
      renderStage: (step) => <TricolorWbStage step={step} />,
      renderInteractiveFooter: () => <GogcMemlimitSandbox />,
    },
    {
      id: 'greentea-gc',
      label: 'Go 1.26+ Green Tea GC 页级批扫革新',
      shortLabel: 'Green Tea GC (1.26+)',
      subtitle: 'Go GC 近十年最大底层升级：如何打破 CPU 内存墙、削减 10%~40% GC CPU',
      codeTitle: 'greentea_gc.go',
      code: [
        '// Go 1.25 实验 → Go 1.26 默认启用 → Go 1.27 成熟',
        '// 传统 GC: 对象级 LIFO 随机跳 DRAM → 严重 L1/L2 Cache Miss',
        '// Green Tea GC:',
        '//   1. 以 8 KiB mspan 页为队列单元（FIFO 蓄积同页热点）',
        '//   2. 页内内联 seen / scanned 双位图顺序批扫整页对象',
        '//   3. amd64 AVX-512 & Go 1.27 arm64 NEON/SVE 向量核加速',
        '// 如遇极特殊负载可回退：GOEXPERIMENT=nogreenteagc',
      ],
      steps: [
        {
          id: 'mem-wall',
          title: '传统对象级 GC 的瓶颈：随机指针跳转撞上 CPU 内存墙',
          badge: 'Cache Miss 瓶颈',
          badgeTone: 'rose',
          description:
            '传统三色标记按单个对象 LIFO 深度优先追逐指针，频繁在不同 8 KiB Span 之间随机跳跃，大量 CPU 周期空等 DRAM 访存延迟。',
          highlightLines: [2],
          keyInsight: '在现代多核服务器上，内存访存延迟已成为传统图遍历式 GC 最大的性能天花板。',
        },
        {
          id: 'greentea',
          title: 'Green Tea GC：8 KiB Span 页级 FIFO 队列 + SIMD 顺序批扫',
          badge: 'Go 1.26 默认 · -40% CPU',
          badgeTone: 'emerald',
          description:
            'Green Tea GC 改以 8 KiB mspan 为队列单元，利用 FIFO 延迟蓄积同页待扫对象，出队时借助内联双位图与 AVX-512/NEON 向量核一次性顺序扫完！',
          highlightLines: [1, 3, 4, 5, 6, 7],
          keyInsight: '这正是面试加分项：不仅会背 Go 1.8 混合写屏障，还懂 Go 1.26~1.27 Green Tea GC 的空间局部性革命！',
        },
      ],
      renderStage: (step) => <GreenTeaGcStage step={step} />,
    },
  ],
};
