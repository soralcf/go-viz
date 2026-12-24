import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { MONO, SANS, SvgDefs } from '../components/SvgHelpers';
import type { ModuleDef } from '../types';

function AllocPathSimulator() {
  const [size, setSize] = useState(48);
  const [hasPtr, setHasPtr] = useState(false);

  const safeSize = Math.max(0, Math.min(size, 100000));
  let tier = '';
  let route = '';
  let note = '';

  if (safeSize === 0) {
    tier = 'Zero-Size';
    route = '直接返回 &runtime.zerobase';
    note = '0 字节分配零堆占用';
  } else if (safeSize < 16 && !hasPtr) {
    tier = 'Tiny 微对象 (<16B & noscan)';
    route = 'mcache.tiny 16B 块内对齐拼接 (无锁)';
    note = '同块全不可达时一起回收';
  } else if (safeSize <= 32768) {
    const spec = safeSize <= 80 ? 'Go 1.27 尺寸特化快路径 (-30%耗时) → ' : safeSize <= 512 ? 'Go 1.26 尺寸特化路径 → ' : '';
    tier = `Small 小对象 (${hasPtr ? 'scan 需GC扫' : 'noscan 免GC扫'})`;
    route = `${spec}mcache(每P无锁) → mcentral(双spanSet) → mheap`;
    note = '命中 67 种 Size Class 之一';
  } else {
    const pages = Math.ceil(safeSize / 8192);
    tier = 'Large 大对象 (>32KB)';
    route = `绕过 mcache/mcentral → 直走 mheap 分配 ${pages} 个 8KB Go Page`;
    note = '走 5 级基数树 pageAlloc';
  }

  return (
    <div>
      <div className="sandbox-title">
        <SlidersHorizontal size={15} color="#007D9C" />
        <span>交互实验室：mallocgc 堆分配路径与 Size Class 实时路由模拟器</span>
      </div>
      <div className="sandbox-row">
        <label className="sandbox-input-group">
          <span>对象大小 (Bytes) =</span>
          <input
            type="number"
            min={0}
            max={100000}
            className="sandbox-input"
            value={size}
            onChange={(e) => setSize(Number(e.target.value) || 0)}
          />
        </label>
        <label className="sandbox-input-group" style={{ cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={hasPtr}
            onChange={(e) => setHasPtr(e.target.checked)}
          />
          <span>包含指针字段（scan vs noscan）</span>
        </label>
        <div className="sandbox-result">
          <span style={{ color: '#4F46E5', fontWeight: 700 }}>{tier}</span>
          <span>⇒</span>
          <span style={{ color: '#059669', fontWeight: 700 }}>{route}</span>
          <span style={{ color: '#64748B' }}>({note})</span>
        </div>
      </div>
    </div>
  );
}

function TcmallocTiersStage({ step }: { step: number }) {
  // step 0: Virtual Memory & Sparse heapArena (64MB = 8192 × 8KB Go Page) + 136 spanClasses
  // step 1: 3-tier Allocation: Tiny (<16B noscan) / Small (<=32KB: mcache -> mcentral -> mheap) / Large (>32KB: mheap)
  // step 2: Go 1.26~1.27 size-specialized malloc (<=80B compiler, <=512B runtime) + Scavenger MADV_DONTNEED
  const hiTier = step === 1;
  const hiOpt = step === 2;

  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="Go 内存管理 TCMalloc 四级架构">
      <SvgDefs idPrefix="m42-mem" />

      {/* Top Row: 3 Allocation Sizes */}
      {[
        { x: 22, t: 'Tiny 微对象', sub: '< 16B 且 noscan', desc: '拼入 mcache.tiny 16B 块', col: '#059669', bg: '#ECFDF5' },
        { x: 274, t: 'Small 小对象（主力）', sub: '16B ~ 32KB · 67 档', desc: 'mcache → mcentral → mheap', col: '#00ADD8', bg: '#F0F9FF' },
        { x: 526, t: 'Large 大对象', sub: '> 32KB（0 号类）', desc: '跳过两级缓存直走 mheap', col: '#D97706', bg: '#FFFBEB' },
      ].map((b) => (
        <g key={b.t}>
          <rect x={b.x} y="16" width="232" height="72" rx="10" fill={b.bg} stroke={b.col} strokeWidth={hiTier ? 2.2 : 1.5} className="viz-anim" />
          <text x={b.x + 14} y="39" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill={b.col}>{b.t}</text>
          <text x={b.x + 14} y="58" fontFamily={MONO} fontSize="10.5" fill="#475569">{b.sub}</text>
          <text x={b.x + 14} y="76" fontFamily={SANS} fontSize="10.8" fontWeight="600" fill="#0F172A">{b.desc}</text>
        </g>
      ))}

      {/* Middle: 4 Core Components Pipeline */}
      <rect x="22" y="106" width="736" height="156" rx="12" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
      <text x="38" y="130" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill="#0F172A">
        TCMalloc 改造四级组件（每 P 独占无锁 mcache + 67×2=136 spanClass 区分 scan / noscan）
      </text>

      {[
        { x: 38, name: 'mcache', tag: '绑 P · 完全无锁', info1: '缓存 136 个 mspan', info2: 'allocCache 位图 O(1) 取槽', col: '#059669' },
        { x: 218, name: 'mcentral', tag: '按类分桶加锁', info1: '136 个中心缓存', info2: 'swept/unswept 双 spanSet', col: '#00ADD8' },
        { x: 398, name: 'mheap', tag: '全局页堆', info1: '5 级基数树 pageAlloc', info2: '管理 64MB 稀疏 heapArena', col: '#4F46E5' },
        { x: 578, name: 'OS 虚拟内存', tag: 'mmap / madvise', info1: 'Go Page 固定 8KB', info2: 'Scavenger 归还闲置物理页', col: '#64748B' },
      ].map((c, i) => (
        <g key={c.name}>
          <rect x={c.x} y="144" width="164" height="102" rx="9" fill="#F8FAFC" stroke={c.col} strokeWidth={hiTier || step === 0 ? 1.8 : 1.3} />
          <text x={c.x + 82} y="167" textAnchor="middle" fontFamily={MONO} fontSize="13" fontWeight="800" fill={c.col}>{c.name}</text>
          <rect x={c.x + 20} y="175" width="124" height="19" rx="5" fill={c.col} />
          <text x={c.x + 82} y="188" textAnchor="middle" fontFamily={SANS} fontSize="9.8" fontWeight="700" fill="#FFFFFF">{c.tag}</text>
          <text x={c.x + 82} y="213" textAnchor="middle" fontFamily={SANS} fontSize="10.5" fill="#0F172A">{c.info1}</text>
          <text x={c.x + 82} y="232" textAnchor="middle" fontFamily={SANS} fontSize="10.2" fill="#475569">{c.info2}</text>
          {i < 3 && (
            <line x1={c.x + 165} y1="195" x2={c.x + 178} y2="195" stroke="#64748B" strokeWidth="1.8" markerEnd="url(#m42-mem-arrow-slate)" />
          )}
        </g>
      ))}

      {/* Bottom: Go 1.22~1.27 Modern optimizations & Scavenger */}
      <rect
        x="22"
        y="278"
        width="736"
        height="96"
        rx="12"
        fill={hiOpt ? '#EEF2FF' : '#F8FAFC'}
        stroke={hiOpt ? '#4F46E5' : '#CBD5E1'}
        strokeWidth={hiOpt ? 2.2 : 1.3}
        className="viz-anim"
      />
      <text x="38" y="303" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill="#3730A3">
        现代演进（Go 1.22 ~ 1.27）与 RSS 归还排障关键指标
      </text>
      <text x="38" y="328" fontFamily={SANS} fontSize="11.5" fill="#334155">
        • Go 1.22+ 指针位图下沉至 mspan 尾部与对象头；Go 1.26 运行时(≤512B) + Go 1.27 编译器(≤80B) 尺寸特化分配提速 20%~30%！
      </text>
      <text x="38" y="352" fontFamily={SANS} fontSize="11.5" fill="#334155">
        • bgscavenge 用 MADV_DONTNEED 立即降 Linux RSS；pprof 用 inuse_space 查常驻泄漏、alloc_space 查高频分配 GC 压力。
      </text>
    </svg>
  );
}

export const module42Memory: ModuleDef = {
  id: '4.2-memory',
  chapter: '第四章 · Go 运行时三大支柱',
  code: '4.2',
  title: 'Go 内存管理底层原理',
  shortTitle: '内存管理',
  summary: '剖析 TCMalloc 四级分层分配（mcache / mcentral / mheap / 稀疏 heapArena）、scan/noscan 优化与 Go 1.27 尺寸特化分配（内置路径模拟器）。',
  googleDocUrl:
    'https://docs.google.com/document/d/1vv9Ifh14kMh35ycf4U1bd2za-TpIHUMTpjZpW5AhgnA/edit',
  presets: [
    {
      id: 'tcmalloc-tiers',
      label: 'TCMalloc 四级架构、Size Class 与现代特化分配',
      shortLabel: '四级内存架构',
      subtitle: '如何消除全局锁与外部碎片，以及不同大小对象分别走哪条分配路径',
      codeTitle: 'runtime/malloc.go',
      code: [
        '// 1. 0 字节返回全局 runtime.zerobase',
        '// 2. Tiny (<16B 且无指针 noscan) → mcache.tiny 16B 拼接',
        '// 3. Small (16B ~ 32KB) → 67 种 Size Class × scan/noscan (136类)',
        '//    mcache(绑P无锁) → mcentral(双spanSet) → mheap(基数树)',
        '// 4. Large (>32KB) → 直走 mheap 按 8KB Go Page 分配',
        '// 5. Go 1.26(≤512B) / Go 1.27(≤80B) 尺寸特化分配提速 20%~30%!',
      ],
      steps: [
        {
          id: 'arena',
          title: '稀疏 heapArena（64MB）与 136 类 spanClass 设计',
          badge: 'TCMalloc 思想',
          badgeTone: 'cyan',
          description:
            'Go 将虚拟内存划分为固定 8KB 的 Page 与 64MB 稀疏 heapArena；按 67 种小对象档位 + 0 号大对象类与 scan/noscan 拆出 136 个 spanClass，换取近零外部碎片。',
          highlightLines: [3, 4],
          keyInsight: '无指针对象落入 noscan Span，GC 标记阶段直接跳过扫描，大幅降低 GC CPU 耗时！',
        },
        {
          id: 'tiers',
          title: 'Tiny / Small / Large 三级分流与 Per-P 无锁 mcache',
          badge: '逐级降频加锁',
          badgeTone: 'emerald',
          description:
            '绝大多数小对象在当前 P 独占的 mcache 中通过 allocCache 位图 O(1) 无锁取槽；用尽才向 mcentral 批领，mcentral 不足再向 mheap 批发连续页。',
          highlightLines: [1, 2, 3, 4, 5],
          keyInsight: 'Goroutine 栈同样经 stackalloc 从 mheap 批发（小栈 2~16KB 走 stackcache/stackpool），与 GC 堆解耦。',
        },
        {
          id: 'modern-scav',
          title: 'Go 1.26~1.27 尺寸特化分配与 Scavenger 物理页归还',
          badge: 'Go 1.27 提速 30%',
          badgeTone: 'indigo',
          description:
            'Go 1.26/1.27 对小对象跳过通用 mallocgc 分支直入特化分配函数；闲置内存由后台 bgscavenge 经 MADV_DONTNEED 主动归还 OS 降低 RSS。',
          highlightLines: [6],
          keyInsight: '试试下方模拟器，输入对象字节数与是否含指针，实时查看 Go 运行时的精准分配路径！',
        },
      ],
      renderStage: (step) => <TcmallocTiersStage step={step} />,
      renderInteractiveFooter: () => <AllocPathSimulator />,
    },
  ],
};
