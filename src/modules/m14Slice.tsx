import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { MONO, SANS, SvgDefs } from '../components/SvgHelpers';
import type { ModuleDef } from '../types';

// Exact Go 64-bit runtime small size classes (bytes)
const GO_SIZE_CLASSES = [
  0, 8, 16, 24, 32, 48, 64, 80, 96, 112, 128, 144, 160, 176, 192, 208, 224,
  240, 256, 288, 320, 352, 384, 416, 448, 480, 512, 576, 640, 704, 768, 896,
  1024, 1152, 1280, 1408, 1536, 1792, 2048, 2304, 2688, 3072, 3200, 3456, 4096,
  4864, 5376, 6144, 6528, 6784, 6912, 8192, 9472, 9728, 10240, 10880, 12288,
  13568, 14336, 16384, 18432, 19072, 20480, 21760, 24576, 27264, 28672, 32768,
];

function roundUpSize(bytes: number): number {
  if (bytes <= 0) return 0;
  for (const sc of GO_SIZE_CLASSES) {
    if (sc >= bytes) return sc;
  }
  // > 32KB aligns to 8KB page size
  return Math.ceil(bytes / 8192) * 8192;
}

function nextSliceCap(newLen: number, oldCap: number): number {
  let newcap = oldCap;
  const doublecap = newcap + newcap;
  if (newLen > doublecap) return newLen;
  const threshold = 256;
  if (oldCap < threshold) return doublecap;
  while (newcap < newLen) {
    newcap += Math.floor((newcap + 3 * threshold) / 4);
  }
  return newcap;
}

function SliceGrowSimulator() {
  const [oldCap, setOldCap] = useState(10);
  const [addLen, setAddLen] = useState(40);
  const [elemSize, setElemSize] = useState(8);

  const safeOld = Math.max(0, Math.min(oldCap, 10000));
  const safeAdd = Math.max(1, Math.min(addLen, 10000));
  const newLen = safeOld + safeAdd;
  const estCap = newLen <= safeOld ? safeOld : nextSliceCap(newLen, safeOld);
  const rawBytes = estCap * elemSize;
  const alignedBytes = roundUpSize(rawBytes);
  const finalCap = elemSize > 0 ? Math.floor(alignedBytes / elemSize) : estCap;

  return (
    <div>
      <div className="sandbox-title">
        <SlidersHorizontal size={15} color="#007D9C" />
        <span>交互实验室：Go 1.18+ growslice 容量与 Size Class 对齐模拟器</span>
      </div>
      <div className="sandbox-row">
        <label className="sandbox-input-group">
          <span>oldLen=oldCap =</span>
          <input
            type="number"
            min={0}
            max={5000}
            className="sandbox-input"
            value={oldCap}
            onChange={(e) => setOldCap(Number(e.target.value) || 0)}
          />
        </label>
        <label className="sandbox-input-group">
          <span>追加元素数 =</span>
          <input
            type="number"
            min={1}
            max={5000}
            className="sandbox-input"
            value={addLen}
            onChange={(e) => setAddLen(Number(e.target.value) || 1)}
          />
        </label>
        <label className="sandbox-input-group">
          <span>元素类型 =</span>
          <select
            className="sandbox-select"
            value={elemSize}
            onChange={(e) => setElemSize(Number(e.target.value))}
          >
            <option value={1}>byte (1B)</option>
            <option value={4}>int32 (4B)</option>
            <option value={8}>int / int64 (8B)</option>
            <option value={16}>string (16B)</option>
            <option value={24}>struct (24B)</option>
          </select>
        </label>
        <div className="sandbox-result">
          <span style={{ color: '#64748B' }}>newLen={newLen}</span>
          <span>→</span>
          <span style={{ color: '#4F46E5' }}>nextslicecap={estCap}</span>
          <span>→</span>
          <span style={{ color: '#D97706' }}>
            {rawBytes}B ⇒ 对齐 {alignedBytes}B
          </span>
          <span>→</span>
          <span style={{ color: '#059669', fontWeight: 700 }}>
            最终 cap = {finalCap}
          </span>
        </div>
      </div>
    </div>
  );
}

function SharedAppendStage({ step }: { step: number }) {
  // step 0: s := []int{10, 20, 30, 40, 50} (len=5, cap=5)
  // step 1: sub := s[1:3] (len=2, cap=4, shares array starting at index 1!)
  // step 2: sub = append(sub, 99) -> cap足够! 直接覆写父数组 index 3 (40 -> 99)!
  // step 3: safe := s[1:3:3] (三索引限容 len=2, cap=2)
  // step 4: safe = append(safe, 88) -> len==cap 触发扩容, 分配新数组, 父数组完全不受影响!
  const arr = step === 2 ? [10, 20, 30, 99, 50] : [10, 20, 30, 40, 50];
  const showSub = step >= 1 && step <= 2;
  const showSafe = step >= 3;
  const safeGrown = step === 4;

  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="Slice 共享底层数组覆写与三索引限容">
      <SvgDefs idPrefix="m14-sh" />

      {/* Top Left: Parent slice header s */}
      <rect x="24" y="18" width="232" height="84" rx="10" fill="#F0F9FF" stroke="#00ADD8" strokeWidth="1.8" />
      <text x="38" y="39" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#007D9C">
        父切片 s (24B header)
      </text>
      <text x="38" y="61" fontFamily={MONO} fontSize="11.5" fill="#0F172A">
        array = &amp;arr[0] (0xc0..00)
      </text>
      <text x="38" y="83" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#007D9C">
        len = 5   cap = 5
      </text>

      {/* Top Right: Child slice header (sub or safe) */}
      <g opacity={step >= 1 ? 1 : 0.2} className="viz-anim">
        <rect
          x="306"
          y="18"
          width="450"
          height="84"
          rx="10"
          fill={showSafe ? '#ECFDF5' : step === 2 ? '#FFF1F2' : '#EEF2FF'}
          stroke={showSafe ? '#059669' : step === 2 ? '#E11D48' : '#4F46E5'}
          strokeWidth="1.8"
        />
        <text
          x="322"
          y="39"
          fontFamily={MONO}
          fontSize="12"
          fontWeight="700"
          fill={showSafe ? '#047857' : step === 2 ? '#BE123C' : '#3730A3'}
        >
          {showSafe
            ? safeGrown
              ? '三索引子切片 safe = append(safe, 88)（已扩容解耦!）'
              : '三索引限容切片 safe := s[1:3:3]（锁死 cap = max-low）'
            : step === 2
              ? '普通子切片 sub = append(sub, 99)（未超 cap，原地覆写!）'
              : '普通子切片 sub := s[1:3]（视图起点 &arr[1]）'}
        </text>
        <text x="322" y="62" fontFamily={MONO} fontSize="11.5" fill="#0F172A">
          {safeGrown
            ? 'array = &newArr[0] (0xc0..90 新堆数组!)'
            : 'array = &arr[1] (0xc0..08 — 共享原底层数组!)'}
        </text>
        <text
          x="322"
          y="84"
          fontFamily={MONO}
          fontSize="12"
          fontWeight="700"
          fill={showSafe ? '#059669' : step === 2 ? '#E11D48' : '#4F46E5'}
        >
          {showSub
            ? step === 2
              ? 'len = 3   cap = 4  (覆盖了 s[3]!)'
              : 'len = 2   cap = 4  (可一直看到 arr[4]!)'
            : showSafe
              ? safeGrown
                ? 'len = 3   cap = 4  (独立新数组，父切片 s[3] 仍为 40)'
                : 'len = 2   cap = 2  (len == cap，任何 append 必扩容!)'
              : '等待截取子切片...'}
        </text>
      </g>

      {/* Backing Array (Original) — label shifted right of cyan pointer arrow at x=95 */}
      <text x="116" y="146" fontFamily={SANS} fontSize="12" fontWeight="700" fill="#334155">
        原底层数组 [5]int（0xc0..00 ~ 0xc0..28 · 十六进制步长 +8B）
      </text>

      {arr.map((val, idx) => {
        const x = 28 + idx * 146;
        const hexOff = (idx * 8).toString(16).padStart(2, '0');
        const inSubView = showSub && idx >= 1 && idx <= (step === 2 ? 3 : 2);
        const inSafeView = showSafe && !safeGrown && idx >= 1 && idx <= 2;
        const overwritten = step === 2 && idx === 3;
        return (
          <g key={idx}>
            <rect
              x={x}
              y="160"
              width="134"
              height="74"
              rx="9"
              fill={
                overwritten
                  ? '#FFE4E6'
                  : inSafeView
                    ? '#D1FAE5'
                    : inSubView
                      ? '#EEF2FF'
                      : '#FFFFFF'
              }
              stroke={
                overwritten
                  ? '#E11D48'
                  : inSafeView
                    ? '#059669'
                    : inSubView
                      ? '#4F46E5'
                      : '#CBD5E1'
              }
              strokeWidth={overwritten || inSubView || inSafeView ? 2.2 : 1.4}
              className="viz-anim"
            />
            <text x={x + 67} y="180" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fill="#64748B">
              arr[{idx}] · 0x..{hexOff}
            </text>
            <text
              x={x + 67}
              y="208"
              textAnchor="middle"
              fontFamily={MONO}
              fontSize="18"
              fontWeight="800"
              fill={overwritten ? '#BE123C' : '#0F172A'}
            >
              {val}
            </text>
            <text
              x={x + 67}
              y="226"
              textAnchor="middle"
              fontFamily={SANS}
              fontSize="10"
              fontWeight="600"
              fill={overwritten ? '#E11D48' : '#64748B'}
            >
              {overwritten
                ? '原 40 被偷改!'
                : showSub && idx === 3 && step === 1
                  ? 'sub 剩余 cap 槽'
                  : inSafeView
                    ? 'safe 视图内'
                    : inSubView
                      ? 'sub 视图内'
                      : '父切片可见'}
            </text>
          </g>
        );
      })}

      {/* Pointer arrows to original array */}
      <path
        d="M 95 102 L 95 156"
        fill="none"
        stroke="#00ADD8"
        strokeWidth="2"
        markerEnd="url(#m14-sh-arrow-cyan)"
      />
      {(showSub || (showSafe && !safeGrown)) && (
        <path
          d="M 380 102 C 380 130, 241 124, 241 156"
          fill="none"
          stroke={showSafe ? '#059669' : step === 2 ? '#E11D48' : '#4F46E5'}
          strokeWidth="2.2"
          markerEnd={
            showSafe
              ? 'url(#m14-sh-arrow-emerald)'
              : step === 2
                ? 'url(#m14-sh-arrow-rose)'
                : 'url(#m14-sh-arrow-indigo)'
          }
        />
      )}

      {/* Pointer from safe to newArr when grown */}
      {safeGrown && (
        <path
          d="M 736 102 L 764 102 L 764 322 L 606 322"
          fill="none"
          stroke="#059669"
          strokeWidth="2.2"
          strokeDasharray="6 3"
          markerEnd="url(#m14-sh-arrow-emerald)"
        />
      )}

      {/* New Backing Array when safeGrown */}
      <g opacity={safeGrown ? 1 : 0.16} className="viz-anim">
        {safeGrown && (
          <>
            <rect x="28" y="257" width="56" height="20" rx="5" fill="#059669" />
            <text x="56" y="271" textAnchor="middle" fontFamily={SANS} fontSize="10.5" fontWeight="700" fill="#FFFFFF">已解耦</text>
          </>
        )}
        <text x={safeGrown ? 92 : 28} y="272" fontFamily={SANS} fontSize="12" fontWeight="700" fill="#047857">
          {safeGrown
            ? 'safe 触发 growslice 分配独立新数组（0xc0..90 · cap=4），父切片 s[3] 仍为 40'
            : '（当 len == cap 时 append 会在此分配独立新底层数组）'}
        </text>
        {[20, 30, 88, 0].map((v, idx) => {
          const x = 28 + idx * 146;
          return (
            <g key={idx}>
              <rect
                x={x}
                y="286"
                width="134"
                height="72"
                rx="9"
                fill={idx === 2 ? '#D1FAE5' : '#FFFFFF'}
                stroke={idx < 3 ? '#059669' : '#CBD5E1'}
                strokeWidth={idx === 2 ? 2.2 : 1.5}
                strokeDasharray={idx === 3 ? '4 3' : undefined}
              />
              <text x={x + 67} y="306" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fill="#047857">
                newArr[{idx}]
              </text>
              <text
                x={x + 67}
                y="333"
                textAnchor="middle"
                fontFamily={MONO}
                fontSize="17"
                fontWeight="800"
                fill={idx === 3 ? '#94A3B8' : '#064E3B'}
              >
                {idx === 3 ? '0 (空余)' : v}
              </text>
              <text x={x + 67} y="350" textAnchor="middle" fontFamily={SANS} fontSize="10" fill="#059669">
                {idx < 2 ? 'memmove 拷贝' : idx === 2 ? '新追加 88' : '预留容量'}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}

function GrowAlignStage({ step }: { step: number }) {
  // Exact real-world proof from user's doc:
  // s := make([]int, 10, 10); s = append(s, make([]int, 40)...) -> len=50, cap=52!
  // step 0: initial s (len=10, cap=10) + append 40 ints -> newLen = 50 > oldCap(10)
  // step 1: Phase 1 nextslicecap: newLen(50) > 2*oldCap(20) -> estCap = 50 (also show 1.18 smooth curve >=256)
  // step 2: Phase 2 roundupsize: 50 * 8B = 400B -> Size Class rounds UP to 416B -> 416 / 8 = 52!
  // step 3: Phase 3 mallocgc(416B, noscan) + memmove(old 80B) -> final len=50, cap=52
  const phases = [
    { label: '① 触发扩容', sub: 'newLen=50 > 10', active: step === 0, done: step > 0 },
    { label: '② nextslicecap', sub: '初步估算 50', active: step === 1, done: step > 1 },
    { label: '③ roundupsize', sub: '400B ⇒ 416B ⇒ 52', active: step === 2, done: step > 2 },
    { label: '④ mallocgc+memmove', sub: 'len=50, cap=52', active: step === 3, done: false },
  ];

  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="Slice 扩容机制与 Size Class 内存对齐实证">
      <SvgDefs idPrefix="m14-grow" />

      {/* Top pipeline stepper */}
      {phases.map((p, idx) => {
        const x = 22 + idx * 188;
        return (
          <g key={p.label} className="viz-anim">
            <rect
              x={x}
              y="18"
              width="172"
              height="52"
              rx="10"
              fill={p.active ? '#00ADD8' : p.done ? '#ECFDF5' : '#F8FAFC'}
              stroke={p.active ? '#007D9C' : p.done ? '#059669' : '#CBD5E1'}
              strokeWidth={p.active ? 2 : 1.3}
            />
            <text
              x={x + 86}
              y="39"
              textAnchor="middle"
              fontFamily={SANS}
              fontSize="12"
              fontWeight="700"
              fill={p.active ? '#FFFFFF' : p.done ? '#065F46' : '#334155'}
            >
              {p.label}
            </text>
            <text
              x={x + 86}
              y="58"
              textAnchor="middle"
              fontFamily={MONO}
              fontSize="10.5"
              fill={p.active ? '#E0F7FC' : p.done ? '#047857' : '#64748B'}
            >
              {p.sub}
            </text>
            {idx < 3 && (
              <line
                x1={x + 174}
                y1="44"
                x2={x + 185}
                y2="44"
                stroke="#94A3B8"
                strokeWidth="1.6"
                markerEnd="url(#m14-grow-arrow-slate)"
              />
            )}
          </g>
        );
      })}

      {/* Center visual depending on phase */}
      {/* Left box: Old / Estimation */}
      <rect x="22" y="92" width="352" height="170" rx="12" fill="#F8FAFC" stroke="#CBD5E1" />
      <text x="38" y="116" fontFamily={SANS} fontSize="13" fontWeight="700" fill="#0F172A">
        阶段一：nextslicecap(newLen=50, oldCap=10)
      </text>
      <rect
        x="38"
        y="130"
        width="320"
        height="54"
        rx="8"
        fill={step === 1 ? '#EEF2FF' : '#FFFFFF'}
        stroke={step === 1 ? '#4F46E5' : '#CBD5E1'}
        strokeWidth={step === 1 ? 2 : 1.2}
        className="viz-anim"
      />
      <text x="50" y="152" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#3730A3">
        if newLen(50) &gt; 2*oldCap(20) → newcap = 50
      </text>
      <text x="50" y="172" fontFamily={SANS} fontSize="11" fill="#475569">
        批量追加超过 2 倍时直接取目标长度，避免过度浪费
      </text>

      {/* Go 1.18+ smooth formula card */}
      <rect x="38" y="196" width="320" height="54" rx="8" fill="#FFFFFF" stroke="#E2E8F0" />
      <text x="50" y="216" fontFamily={SANS} fontSize="11.5" fontWeight="700" fill="#007D9C">
        常规扩容（Go 1.18+ 平滑阈值 256）：
      </text>
      <text x="50" y="236" fontFamily={MONO} fontSize="10.5" fill="#334155">
        &lt;256 翻倍；≥256: newcap += (newcap+768)/4
      </text>

      {/* Right box: Size Class Round-up */}
      <rect
        x="394"
        y="92"
        width="364"
        height="170"
        rx="12"
        fill={step === 2 ? '#FFFBEB' : '#F8FAFC'}
        stroke={step === 2 ? '#D97706' : '#CBD5E1'}
        strokeWidth={step === 2 ? 2.2 : 1.3}
        className="viz-anim"
      />
      <text x="410" y="116" fontFamily={SANS} fontSize="13" fontWeight="700" fill="#92400E">
        阶段二：roundupsize 内存规格对齐（核心反转!）
      </text>
      <text x="410" y="140" fontFamily={MONO} fontSize="12" fill="#0F172A">
        需求字节：50 × 8B (int) = 400 Bytes
      </text>

      {/* Size class ruler */}
      {[
        { sz: 352, active: false },
        { sz: 384, active: false },
        { sz: 416, active: true },
        { sz: 448, active: false },
      ].map((sc, i) => {
        const bx = 410 + i * 84;
        return (
          <g key={sc.sz}>
            <rect
              x={bx}
              y="156"
              width="76"
              height="44"
              rx="7"
              fill={sc.active && step >= 2 ? '#D97706' : '#FFFFFF'}
              stroke={sc.active && step >= 2 ? '#B45309' : '#CBD5E1'}
              strokeWidth={sc.active && step >= 2 ? 2 : 1.2}
            />
            <text
              x={bx + 38}
              y="175"
              textAnchor="middle"
              fontFamily={MONO}
              fontSize="12.5"
              fontWeight="700"
              fill={sc.active && step >= 2 ? '#FFFFFF' : '#334155'}
            >
              {sc.sz}B
            </text>
            <text
              x={bx + 38}
              y="192"
              textAnchor="middle"
              fontFamily={SANS}
              fontSize="9.5"
              fill={sc.active && step >= 2 ? '#FEF3C7' : '#94A3B8'}
            >
              {sc.active ? '命中档位!' : 'SizeClass'}
            </text>
          </g>
        );
      })}
      <text x="410" y="226" fontFamily={MONO} fontSize="12" fontWeight="700" fill={step >= 2 ? '#B45309' : '#64748B'}>
        无 400B 档位 → 向上取整 416B（多出 16B）
      </text>
      <text x="410" y="248" fontFamily={MONO} fontSize="12.5" fontWeight="800" fill={step >= 2 ? '#059669' : '#64748B'}>
        反算最终容量：416 / 8 = 52（而非 50 或 80!）
      </text>

      {/* Bottom: Final Memory Allocation Bar */}
      <rect
        x="22"
        y="280"
        width="736"
        height="94"
        rx="12"
        fill={step === 3 ? '#ECFDF5' : '#FFFFFF'}
        stroke={step === 3 ? '#059669' : '#E2E8F0'}
        strokeWidth={step === 3 ? 2 : 1.3}
        className="viz-anim"
      />
      <text x="40" y="305" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill="#065F46">
        阶段三：mallocgc(416B, noscan=true) + memmove 拷贝旧元素 → 416B Span 槽位布局
      </text>
      {/* Visual bar: 10 old + 40 appended + 2 aligned bonus */}
      <rect x="40" y="320" width="136" height="36" rx="6" fill="#00ADD8" />
      <text x="108" y="343" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#FFFFFF">
        旧 10 项 (80B)
      </text>
      <rect x="180" y="320" width="430" height="36" rx="6" fill="#4F46E5" />
      <text x="395" y="343" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#FFFFFF">
        新追加 40 项 (320B) · 累计 len = 50
      </text>
      <rect x="614" y="320" width="126" height="36" rx="6" fill="#059669" />
      <text x="677" y="343" textAnchor="middle" fontFamily={MONO} fontSize="11" fontWeight="700" fill="#FFFFFF">
        +2 齐整槽(16B)
      </text>
    </svg>
  );
}

function NilVsEmptyStage({ step }: { step: number }) {
  // step 0: nil slice vs empty slice header & backing pointer
  // step 1: JSON marshal & runtime.zerobase & len(s)==0 rule
  const showDetail = step >= 1;
  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="nil 切片与空切片内存布局对比">
      <SvgDefs idPrefix="m14-ne" />

      {/* Left: nil slice */}
      <rect x="24" y="24" width="352" height="340" rx="12" fill="#FFF1F2" stroke="#FECDD3" />
      <text x="42" y="52" fontFamily={MONO} fontSize="13.5" fontWeight="700" fill="#BE123C">
        var s1 []int  （nil 切片）
      </text>
      <rect x="42" y="70" width="316" height="106" rx="10" fill="#FFFFFF" stroke="#E11D48" strokeWidth="1.8" />
      <text x="58" y="96" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#0F172A">array = nil (0x0)</text>
      <text x="58" y="122" fontFamily={MONO} fontSize="12" fill="#334155">len   = 0</text>
      <text x="58" y="148" fontFamily={MONO} fontSize="12" fill="#334155">cap   = 0</text>

      <rect x="42" y="198" width="316" height="146" rx="10" fill="#FFFFFF" stroke="#FECDD3" />
      <text x="58" y="224" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#BE123C">
        s1 == nil  →  true
      </text>
      <text x="58" y="252" fontFamily={MONO} fontSize="12" fontWeight="700" fill={showDetail ? '#E11D48' : '#64748B'}>
        json.Marshal(s1)  →  "null"
      </text>
      <text x="58" y="282" fontFamily={SANS} fontSize="12" fill="#334155">
        • 零堆分配，推荐作默认空切片声明
      </text>
      <text x="58" y="306" fontFamily={SANS} fontSize="12" fill="#334155">
        • 可安全 len/cap/append/range（无需判 nil）
      </text>
      <text x="58" y="330" fontFamily={SANS} fontSize="11.5" fill="#BE123C">
        • 对外 JSON API 若需返回 []，避免直接吐 nil!
      </text>

      {/* Right: empty slice */}
      <rect x="404" y="24" width="352" height="340" rx="12" fill="#ECFDF5" stroke="#A7F3D0" />
      <text x="422" y="52" fontFamily={MONO} fontSize="13.5" fontWeight="700" fill="#047857">
        s2 := []int{`{}`} / make([]int, 0)（空切片）
      </text>
      <rect x="422" y="70" width="188" height="106" rx="10" fill="#FFFFFF" stroke="#059669" strokeWidth="1.8" />
      <text x="436" y="96" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#064E3B">array = &amp;zerobase</text>
      <text x="436" y="122" fontFamily={MONO} fontSize="12" fill="#334155">len   = 0</text>
      <text x="436" y="148" fontFamily={MONO} fontSize="12" fill="#334155">cap   = 0</text>

      <line x1="610" y1="100" x2="640" y2="100" stroke="#059669" strokeWidth="2" markerEnd="url(#m14-ne-arrow-emerald)" />
      <rect x="644" y="74" width="96" height="60" rx="8" fill="#D1FAE5" stroke="#059669" />
      <text x="692" y="98" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fontWeight="700" fill="#065F46">runtime.</text>
      <text x="692" y="116" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fontWeight="700" fill="#065F46">zerobase</text>

      <rect x="422" y="198" width="316" height="146" rx="10" fill="#FFFFFF" stroke="#A7F3D0" />
      <text x="438" y="224" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#047857">
        s2 == nil  →  false
      </text>
      <text x="438" y="252" fontFamily={MONO} fontSize="12" fontWeight="700" fill={showDetail ? '#059669' : '#64748B'}>
        json.Marshal(s2)  →  "[]"
      </text>
      <text x="438" y="282" fontFamily={SANS} fontSize="12" fill="#334155">
        • 指向全局统一哨兵 runtime.zerobase（不占堆）
      </text>
      <text x="438" y="306" fontFamily={SANS} fontSize="12" fill="#334155">
        • 所有 0 字节分配对象共享同一个 zerobase 地址
      </text>
      <text x="438" y="330" fontFamily={SANS} fontSize="12" fontWeight="700" fill="#047857">
        • 工程铁律：判断切片为空一律用 len(s) == 0！
      </text>
    </svg>
  );
}

export const module14Slice: ModuleDef = {
  id: '1.4-slice',
  chapter: '第一章 · 基础语法与核心容器',
  code: '1.4',
  title: 'Go Slice 底层原理',
  shortTitle: 'Slice 底层',
  summary: '深度演绎 24B 切片头共享覆写陷阱、三索引限容隔离、Go 1.18+ 平滑扩容与 Size Class 内存对齐实证（内置实时计算器）。',
  googleDocUrl:
    'https://docs.google.com/document/d/1yhaVi40cS0FzSuBfrfxCtWg4RFVpfdmr8CgsJ-V3igg/edit',
  presets: [
    {
      id: 'shared-append',
      label: '共享底层数组覆写 & 三索引限容',
      shortLabel: '共享与三索引',
      subtitle: '为什么 sub = append(sub, 99) 会偷改父切片，以及 s[1:3:3] 如何根治',
      codeTitle: 'slice_shared.go',
      code: [
        's := []int{10, 20, 30, 40, 50} // len=5, cap=5',
        '// 1. 普通截取：继承剩余全部容量 cap = 5-1 = 4',
        'sub := s[1:3]                  // [20, 30], len=2, cap=4',
        'sub = append(sub, 99)          // 未超 cap → 覆写 s[3]=99!',
        '',
        '// 2. 三索引限容：s[low:high:max] 锁死 cap = max-low',
        'safe := s[1:3:3]               // [20, 30], len=2, cap=2',
        'safe = append(safe, 88)        // len==cap → 强制扩容隔离!',
      ],
      steps: [
        {
          id: 'parent',
          title: '初始化父切片 s（24B 切片头 + 5 元素底层数组）',
          badge: 'runtime.slice',
          badgeTone: 'cyan',
          description:
            '切片头仅包含 array 指针、len 和 cap 三个字段（64 位共 24 字节）。此时 s 完整覆盖底层数组 arr[0..4]。',
          highlightLines: [1],
        },
        {
          id: 'sub',
          title: '普通截取 sub := s[1:3]：共享数组且继承大 cap',
          badge: '共享底层数组',
          badgeTone: 'indigo',
          description:
            'sub 的 array 指向 &arr[1]，len=2，但默认 cap 一直延伸到原数组末尾（cap = 5 - 1 = 4），意味着 arr[3] 和 arr[4] 都在 sub 的容量范围内！',
          highlightLines: [2, 3],
        },
        {
          id: 'overwrite',
          title: '陷阱触发：sub = append(sub, 99) 偷改父切片 s[3]！',
          badge: '静默覆写',
          badgeTone: 'rose',
          description:
            '由于 len(2) < cap(4)，append 不触发扩容，直接将 99 写入 sub[2]（即原数组 arr[3]），导致父切片 s[3] 从 40 被静默改成了 99！',
          highlightLines: [4],
          keyInsight: '同理：函数传参切片后，若内部未扩容的 append 也会污染调用方的剩余容量区域。',
        },
        {
          id: 'three-index',
          title: '解法：三索引表达式 safe := s[1:3:3] 锁死容量',
          badge: 's[low:high:max]',
          badgeTone: 'emerald',
          description:
            '通过第 3 个参数 max=3 强制限制 cap = max - low = 2（等价于 slices.Clip），让 safe 的 len 与 cap 严格相等。',
          highlightLines: [6, 7],
        },
        {
          id: 'isolated-grow',
          title: 'safe = append(safe, 88) 强制扩容，彻底解耦！',
          badge: '安全隔离',
          badgeTone: 'emerald',
          description:
            '此时 len == cap，任何 append 都会立刻触发 growslice 分配独立新底层数组并拷贝 [20, 30]，父切片 s[3] 纹丝不动！',
          highlightLines: [8],
          keyInsight: '区分：slices.Clip 防写入污染但不释放大数组；大数组切小片防内存泄漏需用 slices.Clone。',
        },
      ],
      renderStage: (step) => <SharedAppendStage step={step} />,
    },
    {
      id: 'grow-align',
      label: 'Go 1.18+ 平滑扩容与 Size Class 对齐（10+40→52）',
      shortLabel: '扩容与内存对齐',
      subtitle: '拆解为何 make([]int, 10, 10) 追加 40 个元素后 cap 既不是 50 也不是 80，而是 52',
      codeTitle: 'slice_grow_align.go',
      code: [
        's := make([]int, 10, 10) // oldCap = 10, int = 8B',
        's = append(s, make([]int, 40)...)',
        'fmt.Println(len(s), cap(s)) // 输出: 50 52 !',
        '',
        '// runtime/slice.go 扩容三步曲：',
        '// 1. nextslicecap(50, 10): 50 > 2*10 → estCap = 50',
        '// 2. roundupsize(50 * 8 = 400B) → 对齐到 416B 档位',
        '// 3. newcap = 416 / 8 = 52 → mallocgc + memmove',
      ],
      steps: [
        {
          id: 'trigger',
          title: '批量追加 40 个 int，触发 runtime.growslice',
          badge: 'newLen = 50',
          badgeTone: 'cyan',
          description:
            '初始切片 len=10, cap=10，一次性追加 40 个元素，目标长度 newLen = 50 远超 oldCap = 10，编译器插桩进入 growslice。',
          highlightLines: [1, 2],
        },
        {
          id: 'nextcap',
          title: '阶段一：nextslicecap 预估目标容量 = 50',
          badge: 'Go 1.18+ 平滑公式',
          badgeTone: 'indigo',
          description:
            '因为 newLen(50) > 2 * oldCap(20)，走批量大步长快路径直接估出 estCap = 50（若常规小步追加：小于 256 翻倍，≥256 按 newcap += (newcap+768)/4 平滑递减趋近 1.25x）。',
          highlightLines: [5, 6],
        },
        {
          id: 'roundup',
          title: '阶段二：roundupsize 按内存规格向上对齐到 416B！',
          badge: '400B ⇒ 416B',
          badgeTone: 'amber',
          description:
            '64 位 int 占 8B，50 × 8 = 400B。Go 内存分配器 Span Size Class 表中没有 400B 档位，向上取整命中 416B，反算 416 / 8 = 52！',
          highlightLines: [7, 8],
          keyInsight: '运行时会把对齐多出的 16 字节全部折算回 Slice 的 cap，避免产生浪费的尾部内部碎片。',
        },
        {
          id: 'alloc',
          title: '阶段三：mallocgc(noscan) 分配并 memmove 拷贝旧值',
          badge: '最终 len=50 cap=52',
          badgeTone: 'emerald',
          description:
            'int 不含指针，走 noscan 优化免 GC 扫描；memmove 拷贝旧 10 个元素并写入新 40 个元素，多出的 2 槽作为富余容量。',
          highlightLines: [3, 8],
          keyInsight: '试试下方实时计算器，输入任意 oldCap 与元素类型验证 Go 真实扩容结果！',
        },
      ],
      renderStage: (step) => <GrowAlignStage step={step} />,
      renderInteractiveFooter: () => <SliceGrowSimulator />,
    },
    {
      id: 'nil-vs-empty',
      label: 'nil 切片 vs 空切片（zerobase 与 JSON 差异）',
      shortLabel: 'nil vs 空切片',
      subtitle: '为什么都占 0 元素，但一个序列化成 null，一个序列化成 []',
      codeTitle: 'slice_nil_empty.go',
      code: [
        'var s1 []int         // array = nil, len=0, cap=0',
        's2 := []int{}        // array = &runtime.zerobase',
        's3 := make([]int, 0) // array = &runtime.zerobase',
        '',
        'b1, _ := json.Marshal(s1) // "null"',
        'b2, _ := json.Marshal(s2) // "[]"',
        '// 判空统一用 len(s) == 0，不依赖 s == nil',
      ],
      steps: [
        {
          id: 'ptr',
          title: '底层指针本质差异：0x0 vs &runtime.zerobase',
          badge: '零堆分配',
          badgeTone: 'cyan',
          description:
            'nil 切片的 array 指针为 0x0；空切片则统一指向 Go 运行时的全局零字节哨兵地址 runtime.zerobase，两者都不会发生堆分配。',
          highlightLines: [1, 2, 3],
        },
        {
          id: 'json',
          title: 'JSON 序列化差异与工程判空规范',
          badge: 'API 避坑',
          badgeTone: 'emerald',
          description:
            'json.Marshal(s1) 输出 null，json.Marshal(s2) 输出 []。内部代码推荐 var s []T 声明，对外接口返回空列表时显式构造 []T{}；判空一律用 len(s) == 0。',
          highlightLines: [5, 6, 7],
        },
      ],
      renderStage: (step) => <NilVsEmptyStage step={step} />,
    },
  ],
};
