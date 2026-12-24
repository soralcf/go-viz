import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { MONO, SANS, SvgDefs } from '../components/SvgHelpers';
import type { ModuleDef } from '../types';

interface SwissSlot {
  ctrl: number; // 0x80=empty, 0xFE=deleted, 0x00..0x7F=H2
  key: string | null;
}

function quickH2(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) & 0x7f;
}

const INIT_SWISS_SLOTS: SwissSlot[] = [
  { ctrl: quickH2('go'), key: 'go' },
  { ctrl: quickH2('rpc'), key: 'rpc' },
  { ctrl: 0x80, key: null },
  { ctrl: quickH2('net'), key: 'net' },
  { ctrl: 0x80, key: null },
  { ctrl: 0x80, key: null },
  { ctrl: 0x80, key: null },
  { ctrl: 0x80, key: null },
];

function SwissTableSandbox() {
  const [slots, setSlots] = useState<SwissSlot[]>(INIT_SWISS_SLOTS);
  const [keyInput, setKeyInput] = useState('gin');
  const [matchedIdxs, setMatchedIdxs] = useState<number[]>([]);
  const [log, setLog] = useState('输入任意 Key 点击 Put / Get / Delete，观察 64 位 ctrl 字与墓碑行为');

  const h2 = quickH2(keyInput.trim() || 'k');
  const h2Hex = `0x${h2.toString(16).toUpperCase().padStart(2, '0')}`;
  const emptyCount = slots.filter((s) => s.ctrl === 0x80).length;
  const tombCount = slots.filter((s) => s.ctrl === 0xfe).length;

  const doPut = () => {
    const k = keyInput.trim();
    if (!k) return;
    const existIdx = slots.findIndex((s) => s.key === k);
    if (existIdx >= 0) {
      setMatchedIdxs([existIdx]);
      setLog(`Put("${k}")：H2=${h2Hex} 命中槽 [${existIdx}]，原地覆盖更新`);
      return;
    }
    // Prefer reusing tombstone (0xFE) or empty (0x80)
    const targetIdx = slots.findIndex((s) => s.ctrl === 0xfe || s.ctrl === 0x80);
    if (targetIdx < 0) {
      setMatchedIdxs([]);
      setLog('当前 Group 8/8 已满！按三角探测跳转下一 Group，或 Delete 体验 0xFE 墓碑！');
      return;
    }
    const reusedTomb = slots[targetIdx].ctrl === 0xfe;
    const next = slots.map((s, i) => (i === targetIdx ? { ctrl: h2, key: k } : s));
    setSlots(next);
    setMatchedIdxs([targetIdx]);
    setLog(
      reusedTomb
        ? `Put("${k}")：复用墓碑槽 [${targetIdx}] (0xFE → ${h2Hex})，不消耗新的空槽预算`
        : `Put("${k}")：写入空槽 [${targetIdx}]，ctrl[${targetIdx}] = ${h2Hex}${emptyCount === 1 ? '（组已满 8/8，此时 Delete 将产生 0xFE 墓碑！）' : ''}`
    );
  };

  const doGet = () => {
    const k = keyInput.trim();
    if (!k) return;
    const h2Matches: number[] = [];
    let hit = -1;
    for (let i = 0; i < slots.length; i++) {
      if (slots[i].ctrl === h2) {
        h2Matches.push(i);
        if (slots[i].key === k) hit = i;
      }
    }
    setMatchedIdxs(h2Matches);
    if (hit >= 0) {
      setLog(`Get("${k}")：SWAR 8 路并行筛出 H2=${h2Hex} 候选 [${h2Matches.join(',')}] → Key.Equal 命中槽 [${hit}]!`);
    } else {
      setLog(`Get("${k}")：H2=${h2Hex} 未命中（遇 0x80 ctrlEmpty 立即终止，无需全表扫）`);
    }
  };

  const doDelete = () => {
    const k = keyInput.trim();
    if (!k) return;
    const idx = slots.findIndex((s) => s.key === k);
    if (idx < 0) {
      setMatchedIdxs([]);
      setLog(`Delete("${k}")：Key 不存在`);
      return;
    }
    // If group still has ctrlEmpty, can clear directly to 0x80; otherwise MUST leave 0xFE tombstone!
    const hasEmpty = slots.some((s) => s.ctrl === 0x80);
    const newCtrl = hasEmpty ? 0x80 : 0xfe;
    const next = slots.map((s, i) => (i === idx ? { ctrl: newCtrl, key: null } : s));
    setSlots(next);
    setMatchedIdxs([idx]);
    setLog(
      hasEmpty
        ? `Delete("${k}")：组内仍有空槽，直接将 ctrl[${idx}] 置 0x80 (ctrlEmpty)`
        : `Delete("${k}")：组内无空槽！必须写 0xFE (ctrlDeleted 墓碑) 防止截断探测链!`
    );
  };

  return (
    <div>
      <div className="sandbox-title">
        <SlidersHorizontal size={15} color="#007D9C" />
        <span>交互实验室：Go 1.24+ Swiss Table 单 Group 8 槽位实时探测模拟器</span>
      </div>
      <div className="sandbox-row" style={{ marginBottom: 10 }}>
        <label className="sandbox-input-group">
          <span>Key =</span>
          <input
            type="text"
            className="sandbox-input"
            style={{ width: 92 }}
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            maxLength={10}
          />
          <span style={{ fontFamily: MONO, fontSize: 11.5, color: '#4F46E5' }}>
            H2={h2Hex}
          </span>
        </label>
        <div className="sandbox-btn-group">
          <button type="button" className="mini-btn primary" onClick={doPut}>Put</button>
          <button type="button" className="mini-btn" onClick={doGet}>Get (SWAR)</button>
          <button type="button" className="mini-btn danger" onClick={doDelete}>Delete</button>
          <button
            type="button"
            className="mini-btn"
            onClick={() => {
              setSlots(INIT_SWISS_SLOTS);
              setMatchedIdxs([]);
              setLog('已重置为初始 Group 状态');
            }}
          >
            重置
          </button>
        </div>
        <span className="sandbox-pill">
          空槽(0x80)={emptyCount} · 墓碑(0xFE)={tombCount}
        </span>
      </div>
      <div className="swiss-slot-strip">
        {slots.map((s, i) => {
          const isMatch = matchedIdxs.includes(i);
          const ctrlStr = `0x${s.ctrl.toString(16).toUpperCase().padStart(2, '0')}`;
          const cls =
            s.ctrl === 0x80
              ? 'slot-empty'
              : s.ctrl === 0xfe
                ? 'slot-tomb'
                : isMatch
                  ? 'slot-hit'
                  : 'slot-used';
          return (
            <div key={i} className={`swiss-slot-cell ${cls}`}>
              <div className="swiss-slot-ctrl">[{i}] {ctrlStr}</div>
              <div className="swiss-slot-key">{s.key ? `"${s.key}"` : s.ctrl === 0xfe ? '墓碑' : '空'}</div>
            </div>
          );
        })}
      </div>
      <div className="sandbox-log">{log}</div>
    </div>
  );
}

function SwissTablesStage({ step }: { step: number }) {
  // Go 1.24+ internal/runtime/maps Swiss Tables + Extendible Hashing
  // step 0: 64-bit hash split into H1 (top 57 bits) + H2 (low 7 bits, e.g. 0x3A)
  // step 1: Group 8 slots + 64-bit ctrl word SWAR/SIMD 8-way parallel H2 match!
  // step 2: ctrlDeleted (0xFE) tombstone vs ctrlEmpty (0x80) stop sentinel & Triangular probing
  // step 3: Extendible Hashing Directory (maxTableCapacity=1024) -> local split of 1 full table into 2!
  if (step === 3) {
    return (
      <svg viewBox="0 0 780 390" role="img" aria-label="Go 1.24+ Swiss Tables 可扩展哈希目录局部裂变">
        <SvgDefs idPrefix="m15-split" />
        <text x="24" y="34" fontFamily={SANS} fontSize="13.5" fontWeight="700" fill="#0F172A">
          Go 1.24+ 大 Map 绝招：可扩展哈希目录（Extendible Hashing）局部裂变
        </text>
        <text x="24" y="54" fontFamily={SANS} fontSize="11.5" fill="#475569">
          单子表封顶 maxTableCapacity = 1024 槽位；满表时仅将这 1 张子表一分为二，彻底消灭百万级全局 rehash 尾延迟！
        </text>

        {/* Directory array */}
        <rect x="24" y="70" width="214" height="284" rx="12" fill="#F0F9FF" stroke="#00ADD8" strokeWidth="1.8" />
        <text x="131" y="94" textAnchor="middle" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#007D9C">
          dirPtr []*table
        </text>
        <text x="131" y="112" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fill="#475569">
          globalDepth = 2 (len=4)
        </text>

        {[
          { idx: '00', lbl: 'dir[0] (00...)', tone: '#E2E8F0', target: 'Table A (local=1)' },
          { idx: '01', lbl: 'dir[1] (01...)', tone: '#E2E8F0', target: 'Table A (local=1)' },
          { idx: '10', lbl: 'dir[2] (10...)', tone: '#D1FAE5', target: 'Table B0 (新裂变!)' },
          { idx: '11', lbl: 'dir[3] (11...)', tone: '#EEF2FF', target: 'Table B1 (新裂变!)' },
        ].map((d, i) => {
          const y = 128 + i * 54;
          return (
            <g key={d.idx}>
              <rect
                x="38"
                y={y}
                width="186"
                height="44"
                rx="7"
                fill={d.tone}
                stroke={i >= 2 ? (i === 2 ? '#059669' : '#4F46E5') : '#94A3B8'}
                strokeWidth={i >= 2 ? 1.8 : 1.2}
              />
              <text x="50" y={y + 20} fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#0F172A">
                {d.lbl}
              </text>
              <text x="50" y={y + 36} fontFamily={SANS} fontSize="10.5" fill="#475569">
                → {d.target}
              </text>
            </g>
          );
        })}

        {/* Table A (untouched!) */}
        <rect x="306" y="72" width="446" height="84" rx="11" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
        <text x="324" y="98" fontFamily={MONO} fontSize="12.5" fontWeight="700" fill="#475569">
          Table A · localDepth = 1 · 保持不动（0 拷贝！）
        </text>
        <text x="324" y="122" fontFamily={SANS} fontSize="11.5" fill="#64748B">
          管理所有哈希前缀为 0* 的 Key，dir[0] 与 dir[1] 共同指向它
        </text>
        <text x="324" y="142" fontFamily={MONO} fontSize="11" fill="#64748B">
          cap = 512 slots · 无需参与本次扩容
        </text>

        {/* Split result: Table B0 & B1 — lifted slightly so bottom channel is clear for dir[3] arrow */}
        <rect x="306" y="172" width="214" height="164" rx="11" fill="#ECFDF5" stroke="#059669" strokeWidth="2" />
        <text x="322" y="198" fontFamily={MONO} fontSize="12.5" fontWeight="700" fill="#047857">
          Table B0 (前缀 10*)
        </text>
        <text x="322" y="218" fontFamily={MONO} fontSize="11" fill="#065F46">
          localDepth: 1 → 2
        </text>
        <text x="322" y="242" fontFamily={SANS} fontSize="11.5" fill="#334155">
          接收原满表 B 中
        </text>
        <text x="322" y="261" fontFamily={SANS} fontSize="11.5" fill="#334155">
          次高位为 0 的 ~512 项
        </text>
        <rect x="322" y="282" width="182" height="38" rx="7" fill="#FFFFFF" stroke="#6EE7B7" />
        <text x="413" y="305" textAnchor="middle" fontFamily={MONO} fontSize="11" fontWeight="700" fill="#059669">
          搬迁上限 ≤ 1024 槽!
        </text>

        <rect x="538" y="172" width="214" height="164" rx="11" fill="#EEF2FF" stroke="#4F46E5" strokeWidth="2" />
        <text x="554" y="198" fontFamily={MONO} fontSize="12.5" fontWeight="700" fill="#3730A3">
          Table B1 (前缀 11*)
        </text>
        <text x="554" y="218" fontFamily={MONO} fontSize="11" fill="#4338CA">
          localDepth: 1 → 2
        </text>
        <text x="554" y="242" fontFamily={SANS} fontSize="11.5" fill="#334155">
          接收原满表 B 中
        </text>
        <text x="554" y="261" fontFamily={SANS} fontSize="11.5" fill="#334155">
          次高位为 1 的 ~512 项
        </text>
        <rect x="554" y="282" width="182" height="38" rx="7" fill="#FFFFFF" stroke="#C7D2FE" />
        <text x="645" y="305" textAnchor="middle" fontFamily={MONO} fontSize="11" fontWeight="700" fill="#4F46E5">
          极小 Map(≤8) 直指单 Group
        </text>

        {/* Clean non-overlapping arrows */}
        <path d="M 224 150 L 302 114" fill="none" stroke="#94A3B8" strokeWidth="1.6" markerEnd="url(#m15-split-arrow-slate)" />
        <path d="M 224 204 L 302 128" fill="none" stroke="#94A3B8" strokeWidth="1.6" markerEnd="url(#m15-split-arrow-slate)" />
        <path d="M 224 258 L 302 250" fill="none" stroke="#059669" strokeWidth="2.2" markerEnd="url(#m15-split-arrow-emerald)" />
        <path d="M 224 312 L 268 312 L 268 364 L 645 364 L 645 340" fill="none" stroke="#4F46E5" strokeWidth="2.2" strokeLinejoin="round" markerEnd="url(#m15-split-arrow-indigo)" />
      </svg>
    );
  }

  const ctrlSlots = [
    { idx: 0, hex: '0x12', key: '"go"', state: 'used' },
    { idx: 1, hex: '0x3A', key: '"net"', state: 'match-collision' },
    { idx: 2, hex: '0xFE', key: '(已删)', state: 'deleted' },
    { idx: 3, hex: '0x3A', key: '"rpc"', state: 'match-hit' },
    { idx: 4, hex: '0x5C', key: '"io"', state: 'used' },
    { idx: 5, hex: '0x09', key: '"os"', state: 'used' },
    { idx: 6, hex: '0x80', key: '(空)', state: 'empty' },
    { idx: 7, hex: '0x80', key: '(空)', state: 'empty' },
  ];

  const probing = step >= 1;
  const tombStep = step === 2;

  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="Go 1.24+ Swiss Tables 8槽位Group与64位控制字并行探测">
      <SvgDefs idPrefix="m15-swiss" />

      {/* Top: 64-bit Hash Split */}
      <rect x="24" y="16" width="732" height="84" rx="11" fill="#F8FAFC" stroke="#CBD5E1" />
      <text x="40" y="38" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#0F172A">
        查找 m["rpc"] → hash("rpc") = 0xA492_01F8_0023_1B3A（64-bit）
      </text>
      <rect x="40" y="48" width="494" height="40" rx="7" fill="#E0F7FC" stroke="#00ADD8" strokeWidth="1.6" />
      <text x="287" y="73" textAnchor="middle" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#007D9C">
        H1 = hash &gt;&gt; 7（高 57 位）→ 路由目录 + 定位起始 Group
      </text>
      <rect x="546" y="48" width="194" height="40" rx="7" fill="#4F46E5" />
      <text x="643" y="73" textAnchor="middle" fontFamily={MONO} fontSize="12.5" fontWeight="700" fill="#FFFFFF">
        H2 = 0x3A（低 7 位）
      </text>

      {/* Group 64-bit Control Word */}
      <text x="26" y="132" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill="#0F172A">
        目标 Group：64 位控制字 ctrl（8 字节 × 1B）— SWAR / SIMD 单指令 8 路并行比对 H2 = 0x3A
      </text>

      {ctrlSlots.map((s, i) => {
        const x = 26 + i * 91;
        const isH2Match = probing && (s.state === 'match-collision' || s.state === 'match-hit');
        const isTomb = tombStep && s.state === 'deleted';
        const isEmpty = tombStep && s.state === 'empty';
        return (
          <g key={s.idx}>
            {/* Control byte cell */}
            <rect
              x={x}
              y="144"
              width="84"
              height="52"
              rx="8"
              fill={
                isTomb
                  ? '#FEF3C7'
                  : isEmpty
                    ? '#F1F5F9'
                    : isH2Match
                      ? s.state === 'match-hit'
                        ? '#D1FAE5'
                        : '#EEF2FF'
                      : '#FFFFFF'
              }
              stroke={
                isTomb
                  ? '#D97706'
                  : isEmpty
                    ? '#64748B'
                    : isH2Match
                      ? s.state === 'match-hit'
                        ? '#059669'
                        : '#4F46E5'
                      : '#CBD5E1'
              }
              strokeWidth={isH2Match || isTomb ? 2.4 : 1.3}
              className="viz-anim"
            />
            <text x={x + 42} y="162" textAnchor="middle" fontFamily={MONO} fontSize="9.5" fill="#64748B">
              ctrl[{s.idx}]
            </text>
            <text
              x={x + 42}
              y="183"
              textAnchor="middle"
              fontFamily={MONO}
              fontSize="13.5"
              fontWeight="800"
              fill={
                s.state === 'deleted'
                  ? '#B45309'
                  : s.state === 'empty'
                    ? '#64748B'
                    : isH2Match
                      ? '#047857'
                      : '#0F172A'
              }
            >
              {s.hex}
            </text>

            {/* Bitmask match indicator */}
            {probing && (
              <text
                x={x + 42}
                y="214"
                textAnchor="middle"
                fontFamily={MONO}
                fontSize="11"
                fontWeight="700"
                fill={isH2Match ? '#059669' : '#94A3B8'}
              >
                {isH2Match ? '✓ 命中!' : '×'}
              </text>
            )}

            {/* Slot payload */}
            <rect
              x={x}
              y="224"
              width="84"
              height="64"
              rx="8"
              fill={
                probing && s.state === 'match-hit'
                  ? '#ECFDF5'
                  : probing && s.state === 'match-collision'
                    ? '#FFF1F2'
                    : '#F8FAFC'
              }
              stroke={
                probing && s.state === 'match-hit'
                  ? '#059669'
                  : probing && s.state === 'match-collision'
                    ? '#E11D48'
                    : '#E2E8F0'
              }
              strokeWidth={probing && s.state === 'match-hit' ? 2.2 : 1.2}
              className="viz-anim"
            />
            <text x={x + 42} y="248" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#0F172A">
              {s.key}
            </text>
            <text
              x={x + 42}
              y="272"
              textAnchor="middle"
              fontFamily={SANS}
              fontSize="10"
              fontWeight="600"
              fill={
                s.state === 'match-hit' && probing
                  ? '#059669'
                  : s.state === 'match-collision' && probing
                    ? '#E11D48'
                    : s.state === 'deleted'
                      ? '#D97706'
                      : '#64748B'
              }
            >
              {s.state === 'match-hit' && probing
                ? 'Key 相等!'
                : s.state === 'match-collision' && probing
                  ? 'H2 假阳性'
                  : s.state === 'deleted'
                    ? '墓碑跳过'
                    : s.state === 'empty'
                      ? '终止哨兵'
                      : '已占用'}
            </text>
          </g>
        );
      })}

      {/* Bottom Legend / Probing Rule */}
      <rect x="24" y="304" width="732" height="70" rx="10" fill={tombStep ? '#FFFBEB' : '#EEF2FF'} stroke={tombStep ? '#FDE68A' : '#C7D2FE'} />
      <text x="40" y="330" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill={tombStep ? '#92400E' : '#3730A3'}>
        {tombStep
          ? '控制字三态规则 + 三角探测（Triangular Probing）：最大负载因子 7/8（87.5%）'
          : 'SWAR 并行筛查：1 次位运算同时比对全部 8 个槽位，仅对极少数 H2 命中槽做完整 Key.Equal'}
      </text>
      <text x="40" y="355" fontFamily={MONO} fontSize="11.5" fill="#334155">
        {tombStep
          ? '0x80(ctrlEmpty) 遇空即停 | 0xFE(ctrlDeleted) 跳过不截断链 | 满组按步长 +1,+2,+3... 探测下一组'
          : '误判率仅 1/128；无需溢出桶指针追逐，连续 Group 内存高度契合 CPU L1/L2 缓存行预取'}
      </text>
    </svg>
  );
}

function ClassicHmapStage({ step }: { step: number }) {
  // Go <= 1.23 hmap / bmap + incremental growWork evacuation
  // step 0: bmap separated layout (tophash[8] -> 8 Keys -> 8 Values -> overflow) eliminates padding
  // step 1: dual grow trigger (load > 6.5 -> 2x grow; overflow >= 2^B -> same-size compact)
  // step 2: growWork lazy incremental evacuation (evacuate target bucket + nevacuate, max 2 buckets/write)
  const growing = step >= 1;
  const evacuating = step === 2;

  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="Go 经典 hmap/bmap 结构与渐进式扩容">
      <SvgDefs idPrefix="m15-cl" />

      {/* Top: bmap Separated Memory Layout */}
      <rect x="22" y="16" width="736" height="148" rx="12" fill="#F8FAFC" stroke="#CBD5E1" />
      <text x="38" y="39" fontFamily={SANS} fontSize="13" fontWeight="700" fill="#0F172A">
        经典 bmap（每桶 8 槽位）分离排布：消除 Key/Value 交替带来的内存对齐填充
      </text>

      {/* 4 segments inside bmap */}
      <rect x="38" y="54" width="150" height="66" rx="8" fill="#E0F7FC" stroke="#00ADD8" strokeWidth="1.6" />
      <text x="113" y="78" textAnchor="middle" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#007D9C">
        tophash [8]uint8
      </text>
      <text x="113" y="100" textAnchor="middle" fontFamily={SANS} fontSize="10.5" fill="#007D9C">
        哈希高 8 位 + 0~4 状态码
      </text>

      <rect x="198" y="54" width="200" height="66" rx="8" fill="#EEF2FF" stroke="#4F46E5" strokeWidth="1.6" />
      <text x="298" y="78" textAnchor="middle" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#3730A3">
        keys [8]K（连续紧密）
      </text>
      <text x="298" y="100" textAnchor="middle" fontFamily={SANS} fontSize="10.5" fill="#4338CA">
        如 map[int64]int8 省 56B 填充!
      </text>

      <rect x="408" y="54" width="200" height="66" rx="8" fill="#ECFDF5" stroke="#059669" strokeWidth="1.6" />
      <text x="508" y="78" textAnchor="middle" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#047857">
        elems [8]V（连续紧密）
      </text>
      <text x="508" y="100" textAnchor="middle" fontFamily={SANS} fontSize="10.5" fill="#065F46">
        全无指针 ≤128B 标 noscan 免 GC
      </text>

      <rect x="618" y="54" width="124" height="66" rx="8" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.6" />
      <text x="680" y="78" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#92400E">
        overflow *bmap
      </text>
      <text x="680" y="100" textAnchor="middle" fontFamily={SANS} fontSize="10.5" fill="#B45309">
        冲突拉链指针
      </text>

      <text x="38" y="146" fontFamily={MONO} fontSize="11" fill="#475569">
        定位桶：hash 低 B 位（&amp; (2^B - 1)） · 桶内加速：先逐字节比对 tophash，遇 emptyRest(0) 提前终止查找
      </text>

      {/* Bottom: Incremental Evacuation */}
      <rect
        x="22"
        y="180"
        width="736"
        height="194"
        rx="12"
        fill={growing ? '#FFFFFF' : '#F8FAFC'}
        stroke={growing ? '#00ADD8' : '#E2E8F0'}
        strokeWidth={growing ? 1.8 : 1.2}
      />
      <text x="38" y="206" fontFamily={SANS} fontSize="13" fontWeight="700" fill="#0F172A">
        {evacuating
          ? '渐进式搬迁（growWork）：每次写/删最多搬迁 2 个旧桶（目标桶 + nevacuate 进度桶）'
          : '双触发扩容：负载因子 > 6.5 翻倍扩容（B+1）｜溢出桶过多触发等量整理扩容'}
      </text>

      {/* oldbuckets */}
      <g opacity={growing ? 1 : 0.35} className="viz-anim">
        <text x="42" y="232" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#BE123C">
          oldbuckets (2^B = 2 桶)
        </text>
        <rect
          x="38"
          y="242"
          width="184"
          height="50"
          rx="8"
          fill={evacuating ? '#F1F5F9' : '#FFF1F2'}
          stroke={evacuating ? '#94A3B8' : '#E11D48'}
          strokeDasharray={evacuating ? '5 3' : undefined}
        />
        <text x="130" y="264" textAnchor="middle" fontFamily={MONO} fontSize="11" fontWeight="700" fill={evacuating ? '#64748B' : '#9F1239'}>
          Old Bucket 0 (nevacuate)
        </text>
        <text x="130" y="282" textAnchor="middle" fontFamily={SANS} fontSize="10.5" fill={evacuating ? '#059669' : '#BE123C'}>
          {evacuating ? '✓ 已分流至 X(0) / Y(2)' : '待搬迁 (原 B=1)'}
        </text>

        <rect x="38" y="302" width="184" height="50" rx="8" fill="#FFF1F2" stroke="#E11D48" />
        <text x="130" y="324" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#9F1239">
          Old Bucket 1
        </text>
        <text x="130" y="342" textAnchor="middle" fontFamily={SANS} fontSize="10.5" fill="#BE123C">
          留待下次写/删时顺手搬迁
        </text>
      </g>

      {/* Evacuation arrows with clean pill labels */}
      {evacuating && (
        <g>
          <path d="M 224 258 C 274 258, 274 256, 326 256" fill="none" stroke="#00ADD8" strokeWidth="2.2" markerEnd="url(#m15-cl-arrow-cyan)" />
          <path d="M 224 274 C 274 274, 274 322, 326 322" fill="none" stroke="#4F46E5" strokeWidth="2.2" markerEnd="url(#m15-cl-arrow-indigo)" />
          <rect x="245" y="236" width="60" height="17" rx="4" fill="#FFFFFF" stroke="#BAE6FD" />
          <text x="275" y="248" textAnchor="middle" fontFamily={MONO} fontSize="9.8" fontWeight="700" fill="#007D9C">bit=0→X</text>
          <rect x="245" y="328" width="60" height="17" rx="4" fill="#FFFFFF" stroke="#C7D2FE" />
          <text x="275" y="340" textAnchor="middle" fontFamily={MONO} fontSize="9.8" fontWeight="700" fill="#4F46E5">bit=1→Y</text>
        </g>
      )}

      {/* new buckets */}
      <g opacity={growing ? 1 : 0.35} className="viz-anim">
        <text x="332" y="232" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#047857">
          new buckets (2^(B+1) = 4 桶 · 按哈希第 B+1 位分流 X / Y)
        </text>
        {[
          { idx: 0, tag: 'Bucket 0 (X 低半区)', hi: evacuating, col: '#00ADD8' },
          { idx: 1, tag: 'Bucket 1 (空待迁)', hi: false, col: '#CBD5E1' },
          { idx: 2, tag: 'Bucket 2 (Y 高半区)', hi: evacuating, col: '#4F46E5' },
          { idx: 3, tag: 'Bucket 3 (空待迁)', hi: false, col: '#CBD5E1' },
        ].map((b, i) => {
          const colIdx = i % 2;
          const rowIdx = Math.floor(i / 2);
          const x = 332 + colIdx * 208;
          const y = 242 + rowIdx * 60;
          return (
            <g key={b.idx}>
              <rect
                x={x}
                y={y}
                width="196"
                height="50"
                rx="8"
                fill={b.hi ? '#ECFDF5' : '#F8FAFC'}
                stroke={b.hi ? b.col : '#CBD5E1'}
                strokeWidth={b.hi ? 2 : 1.2}
              />
              <text x={x + 98} y={y + 23} textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#0F172A">
                {b.tag}
              </text>
              <text x={x + 98} y={y + 40} textAnchor="middle" fontFamily={SANS} fontSize="10" fill="#475569">
                {b.hi ? '已迁入新位槽' : '等待对应旧桶迁移'}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}

export const module15Map: ModuleDef = {
  id: '1.5-map',
  chapter: '第一章 · 基础语法与核心容器',
  code: '1.5',
  title: 'Go Map 两代底层架构',
  shortTitle: 'Map 底层',
  summary: '全景对比 Go 1.24+ Swiss Tables（8 槽 Group 控制字并行探测 + 局部裂变）与经典 hmap/bmap（分离布局 + 渐进搬迁）。',
  googleDocUrl:
    'https://docs.google.com/document/d/1uw90myucc3vGk7dtfPHxPbQxpqBJVtHc5Omf1zi7VWc/edit',
  presets: [
    {
      id: 'swiss-tables',
      label: 'Go 1.24+ Swiss Tables & 局部表裂变',
      shortLabel: 'Swiss Tables (1.24+)',
      subtitle: '64 位控制字 SWAR 8 路并行探测、墓碑机制与可扩展哈希局部裂变',
      codeTitle: 'internal/runtime/maps',
      code: [
        '// Go 1.24+ internal/runtime/maps (Go 1.26 彻底移除旧版)',
        'type group struct {',
        '    ctrl  uint64 // 8B 控制字：0x80空 / 0xFE墓碑 / 0x00~7F H2',
        '    slots [8]struct { key K; elem V }',
        '}',
        '// 1. hash 切分为 H1(高57位) + H2(低7位)',
        '// 2. SWAR/SIMD 单次 8 路比对 group.ctrl == H2',
        '// 3. 满组按三角探测 +1, +2, +3... 最大负载 7/8 (87.5%)',
        '// 4. 单表满 1024 槽 → Extendible Hashing 仅裂变当前子表!',
      ],
      steps: [
        {
          id: 'hash-split',
          title: '64 位哈希切分：H1（高 57 位）+ H2（低 7 位）',
          badge: 'Go 1.24+ 新引擎',
          badgeTone: 'cyan',
          description:
            '计算 64 位哈希值后，高 57 位 H1 负责在可扩展哈希目录中选择子表与起始 Group；低 7 位 H2（如 0x3A）用作槽位指纹。',
          highlightLines: [1, 2, 3, 4, 6],
        },
        {
          id: 'swar-match',
          title: '64 位控制字 SWAR/SIMD 单次 8 路并行匹配！',
          badge: '8-way 并行',
          badgeTone: 'emerald',
          description:
            '用一条位运算/SIMD 指令同时把 H2(0x3A) 与 Group 内 8 个控制字节比对，瞬间筛出槽位 [1] 和 [3] 两个候选；再做 Key.Equal 排除假阳性 [1]，精准命中 [3] "rpc"。',
          highlightLines: [3, 7],
          keyInsight: '相比旧版逐字节循环扫描 tophash 与溢出桶指针追逐，Swiss Tables 的 L1/L2 缓存命中率大幅跃升！',
        },
        {
          id: 'tombstone',
          title: '墓碑 ctrlDeleted(0xFE) vs 终止哨兵 ctrlEmpty(0x80)',
          badge: '负载因子 87.5%',
          badgeTone: 'amber',
          description:
            '查找遇 0xFE 墓碑必须跳过继续探测（防止截断冲突链），遇 0x80 空槽立即确认不存在并停止；若组内无空槽则按三角探测跳转下一 Group，growthLeft 耗尽自动清扫墓碑。',
          highlightLines: [3, 8],
        },
        {
          id: 'local-split',
          title: '可扩展哈希局部裂变：消除百万级 Map 扩容尖刺！',
          badge: '封顶 1024 槽',
          badgeTone: 'indigo',
          description:
            '单张子表上限 1024 槽位。满表时仅把这一张子表裂变为 B0/B1 两张子表并更新 dirPtr，其余子表零拷贝！无论 Map 有多庞大，单次搬迁成本永远封顶在 1024 槽以内。',
          highlightLines: [9],
          keyInsight: '极小 Map（≤ 8 个元素）dirPtr 直接指向单个内联 group，连目录和 table 元数据都免分配！',
        },
      ],
      renderStage: (step) => <SwissTablesStage step={step} />,
      renderInteractiveFooter: () => <SwissTableSandbox />,
    },
    {
      id: 'classic-hmap',
      label: '经典 hmap/bmap（Go ≤ 1.23）与渐进搬迁',
      shortLabel: '经典 hmap/bmap',
      subtitle: '高频经典面试原理解析：8 槽分离排布消填充、双触发条件与 growWork 渐进搬迁',
      codeTitle: 'runtime/map.go (<=1.23)',
      code: [
        'type bmap struct {',
        '    tophash  [8]uint8 // 哈希高 8 位 + 0~4 状态码',
        '    keys     [8]K     // 8 个 Key 紧挨排布',
        '    elems    [8]V     // 8 个 Value 紧挨排布（消对齐填充）',
        '    overflow *bmap    // 溢出桶链表指针',
        '}',
        '// 触发扩容：① 负载因子 > 6.5 (2x 扩容) ② 溢出桶过多 (等量整理)',
        '// growWork: 每次写/删最多搬迁 2 个旧桶 (目标桶 + nevacuate)',
      ],
      steps: [
        {
          id: 'bmap',
          title: 'bmap 分离排布：为什么不是 [8]struct{K; V}？',
          badge: '消除内存填充',
          badgeTone: 'cyan',
          description:
            '若采用 KV 交替排布，map[int64]int8 每个槽都会浪费 7 字节对齐填充（共 56B）；将 8 个 Key 与 8 个 Value 分别集中排布，彻底消除槽间填充空洞。',
          highlightLines: [1, 2, 3, 4, 5, 6],
        },
        {
          id: 'grow-trigger',
          title: '双触发扩容：2 倍扩容 vs 等量整理扩容',
          badge: '负载因子 6.5',
          badgeTone: 'amber',
          description:
            '当 count / 2^B > 6.5 时分配 2 倍新桶；若频繁增删导致溢出桶过多（B<15 达 2^B，B≥15 达 2^15）但元素稀疏，则触发等量扩容将分散数据紧凑重排。',
          highlightLines: [7],
          keyInsight: '注意：扩容期间和并发写场景均禁止对 &m[k] 取地址；并发读写会触发不可 recover 的 fatal error。',
        },
        {
          id: 'evacuate',
          title: 'growWork 渐进式搬迁：分摊 O(N) 延迟',
          badge: '每次最多搬 2 桶',
          badgeTone: 'emerald',
          description:
            'hashGrow 仅分配新 buckets 不立即全量拷贝；后续每次写/删操作顺手搬迁「当前访问旧桶 + nevacuate 进度桶」最多 2 个桶，按哈希新增高位分流到 X / Y 两个新桶。',
          highlightLines: [8],
          keyInsight: 'delete 不会自动缩容（大表清空复用容量用 Go 1.21+ clear(m)，需释放内存须重建 Map）。',
        },
      ],
      renderStage: (step) => <ClassicHmapStage step={step} />,
    },
  ],
};
