import { MONO, SANS, SvgDefs } from '../components/SvgHelpers';
import type { ModuleDef } from '../types';

function Utf8LayoutStage({ step }: { step: number }) {
  // s := "Go语言" -> 8 bytes: 'G'(0x47), 'o'(0x6F), '语'(0xE8,0xAF,0xAD), '言'(0xE8,0xA8,0x80)
  // step 0: stringStruct (16B) pointing to .rodata 8-byte array
  // step 1: len(s) == 8 bytes & for i := 0 byte indexing breaks Chinese characters
  // step 2: for i, r := range s decodes UTF-8 into 4 runes (indices 0, 1, 2, 5!)
  // step 3: immutability & .rodata SIGSEGV guard
  const bytes = [
    { idx: 0, hex: '47', ch: 'G', group: 0 },
    { idx: 1, hex: '6F', ch: 'o', group: 1 },
    { idx: 2, hex: 'E8', ch: '语', group: 2 },
    { idx: 3, hex: 'AF', ch: '', group: 2 },
    { idx: 4, hex: 'AD', ch: '', group: 2 },
    { idx: 5, hex: 'E8', ch: '言', group: 3 },
    { idx: 6, hex: 'A8', ch: '', group: 3 },
    { idx: 7, hex: '80', ch: '', group: 3 },
  ];
  const groupColors = ['#00ADD8', '#0284C7', '#4F46E5', '#059669'];

  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="Go stringStruct 16字节头与UTF-8编码模型">
      <SvgDefs idPrefix="m13-utf8" />

      {/* Top: stringStruct Header */}
      <rect x="24" y="18" width="290" height="96" rx="11" fill="#F0F9FF" stroke="#00ADD8" strokeWidth="1.8" />
      <text x="38" y="40" fontFamily={MONO} fontSize="12.5" fontWeight="700" fill="#007D9C">
        runtime.stringStruct（恒占 16 字节）
      </text>
      <rect x="38" y="52" width="128" height="48" rx="7" fill="#FFFFFF" stroke="#00ADD8" />
      <text x="102" y="70" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fill="#64748B">str (8B)</text>
      <text x="102" y="89" textAnchor="middle" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#0F172A">0x004a1200</text>
      <rect x="176" y="52" width="124" height="48" rx="7" fill="#FFFFFF" stroke="#00ADD8" />
      <text x="238" y="70" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fill="#64748B">len (8B · 无 cap)</text>
      <text x="238" y="89" textAnchor="middle" fontFamily={MONO} fontSize="14" fontWeight="700" fill="#007D9C">8</text>

      {/* Info badge on right */}
      <rect x="346" y="18" width="410" height="96" rx="11" fill="#F8FAFC" stroke="#E2E8F0" />
      <text x="364" y="44" fontFamily={MONO} fontSize="13" fontWeight="700" fill="#0F172A">
        s := "Go语言"
      </text>
      <text x="364" y="68" fontFamily={MONO} fontSize="12" fill="#007D9C">
        len(s) = 8 (字节数) · unsafe.Sizeof(s) = 16
      </text>
      <text x="364" y="92" fontFamily={MONO} fontSize="12" fill="#4F46E5">
        utf8.RuneCountInString(s) = 4 (字符/rune数)
      </text>

      {/* Pointer arrow to .rodata */}
      <path
        d="M 102 100 L 102 152"
        fill="none"
        stroke="#00ADD8"
        strokeWidth="2.2"
        markerEnd="url(#m13-utf8-arrow-cyan)"
      />
      <text x="114" y="135" fontFamily={MONO} fontSize="11" fill="#007D9C">
        指向只读段 .rodata（不可原地写）
      </text>

      {/* .rodata Byte Array */}
      <rect
        x="24"
        y="156"
        width="732"
        height="118"
        rx="12"
        fill={step === 3 ? '#FFF1F2' : '#FFFFFF'}
        stroke={step === 3 ? '#E11D48' : '#CBD5E1'}
        strokeWidth={step === 3 ? 2 : 1.5}
        className="viz-anim"
      />
      <text x="40" y="178" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill={step === 3 ? '#BE123C' : '#475569'}>
        .rodata 连续字节数组（UTF-8：ASCII 占 1B，常用汉字占 3B）
      </text>

      {bytes.map((b, idx) => {
        const x = 40 + idx * 88;
        const c = groupColors[b.group];
        return (
          <g key={b.idx}>
            <rect
              x={x}
              y="192"
              width="78"
              height="64"
              rx="8"
              fill={step === 1 && b.idx === 2 ? '#FFE4E6' : '#F8FAFC'}
              stroke={step === 1 && b.idx === 2 ? '#E11D48' : c}
              strokeWidth={step === 2 ? 2 : 1.4}
              className="viz-anim"
            />
            <text x={x + 39} y="209" textAnchor="middle" fontFamily={MONO} fontSize="10" fill="#64748B">
              [{b.idx}]
            </text>
            <text x={x + 39} y="230" textAnchor="middle" fontFamily={MONO} fontSize="13.5" fontWeight="700" fill="#0F172A">
              0x{b.hex}
            </text>
            <text x={x + 39} y="248" textAnchor="middle" fontFamily={SANS} fontSize="11" fontWeight="700" fill={c}>
              {b.ch || '续字节'}
            </text>
          </g>
        );
      })}

      {/* Bottom: Comparison bar */}
      {step === 1 && (
        <g>
          <rect x="24" y="292" width="732" height="78" rx="10" fill="#FFF1F2" stroke="#FECDD3" />
          <text x="42" y="320" fontFamily={MONO} fontSize="12.5" fontWeight="700" fill="#BE123C">
            s[2] == 0xE8 (byte/uint8) → 仅取到“语”的第 1 个 UTF-8 字节，直接打印会乱码!
          </text>
          <text x="42" y="348" fontFamily={SANS} fontSize="12" fill="#881337">
            下标索引 s[i] 按字节访问；需要按字符切片或修改时，应先转为 []rune(s)。
          </text>
        </g>
      )}

      {step === 2 && (
        <g>
          <rect x="24" y="292" width="732" height="78" rx="10" fill="#EEF2FF" stroke="#C7D2FE" />
          <text x="42" y="316" fontFamily={SANS} fontSize="12" fontWeight="700" fill="#3730A3">
            for i, r := range s 自动按 UTF-8 解码为 rune (int32)，下标按字节起始位跳跃：
          </text>
          {[
            { x: 40, txt: "i=0, r='G' (1B)", col: '#00ADD8' },
            { x: 218, txt: "i=1, r='o' (1B)", col: '#0284C7' },
            { x: 396, txt: "i=2, r='语' (3B)", col: '#4F46E5' },
            { x: 574, txt: "i=5, r='言' (3B)", col: '#059669' },
          ].map((tag) => (
            <g key={tag.txt}>
              <rect x={tag.x} y="328" width="162" height="28" rx="6" fill="#FFFFFF" stroke={tag.col} strokeWidth="1.4" />
              <text x={tag.x + 81} y="346" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill={tag.col}>
                {tag.txt}
              </text>
            </g>
          ))}
        </g>
      )}

      {(step === 0 || step === 3) && (
        <g>
          <rect
            x="24"
            y="292"
            width="732"
            height="78"
            rx="10"
            fill={step === 3 ? '#FFF1F2' : '#ECFDF5'}
            stroke={step === 3 ? '#FDA4AF' : '#A7F3D0'}
          />
          <text x="42" y="322" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill={step === 3 ? '#BE123C' : '#065F46'}>
            {step === 3
              ? '不可变红线：字面量位于操作系统只读内存页 (.rodata)'
              : '不可变带来的三大红利：无锁并发安全读 · O(1) 安全子串共享 · 稳定作为 Map Key'}
          </text>
          <text x="42" y="348" fontFamily={SANS} fontSize="12" fill={step === 3 ? '#881337' : '#047857'}>
            {step === 3
              ? '通过 unsafe 强改字面量底层字节直接触发 SIGSEGV 崩溃；修改字符串必须转 []byte / []rune 后生成新串。'
              : 'string 不可为 nil（零值为 ""），没有 cap 字段因此不支持原地扩容。'}
          </text>
        </g>
      )}
    </svg>
  );
}

function SubsliceCloneStage({ step }: { step: number }) {
  // step 0: 10MB big string allocated on heap
  // step 1: sub := big[0:4] shares the same backing array -> big goes out of scope, 10MB leaked!
  // step 2: safe := strings.Clone(big[0:4]) copies 4 bytes -> 10MB backing array GC'd!
  // step 3: Go 1.20+ unsafe.String / unsafe.Slice zero-copy vs standard copy
  if (step === 3) {
    return (
      <svg viewBox="0 0 780 390" role="img" aria-label="Go 1.20+ unsafe零拷贝 vs 标准转换">
        <SvgDefs idPrefix="m13-zc" />
        {/* Top: Standard copy */}
        <rect x="24" y="20" width="732" height="162" rx="12" fill="#FFFBEB" stroke="#FDE68A" />
        <text x="40" y="45" fontFamily={SANS} fontSize="13" fontWeight="700" fill="#92400E">
          标准转换 s := string(b)（隔离可变性，必然分配 + 拷贝）
        </text>
        <rect x="44" y="64" width="168" height="54" rx="8" fill="#FFFFFF" stroke="#D97706" />
        <text x="128" y="86" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#0F172A">[]byte b</text>
        <text x="128" y="106" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fill="#64748B">ptr: 0xc0..100 (可变)</text>

        <rect x="256" y="64" width="160" height="54" rx="8" fill="#FEF3C7" stroke="#F59E0B" />
        <text x="336" y="87" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#92400E">mallocgc + copy</text>
        <text x="336" y="106" textAnchor="middle" fontFamily={SANS} fontSize="10.5" fill="#B45309">新增堆分配与 GC 压力</text>

        <rect x="460" y="64" width="276" height="54" rx="8" fill="#FFFFFF" stroke="#00ADD8" />
        <text x="598" y="86" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#007D9C">string s (独立副本)</text>
        <text x="598" y="106" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fill="#64748B">ptr: 0xc0..980 (改 b 不影响 s)</text>
        <line x1="212" y1="91" x2="252" y2="91" stroke="#D97706" strokeWidth="2" markerEnd="url(#m13-zc-arrow-amber)" />
        <line x1="416" y1="91" x2="456" y2="91" stroke="#00ADD8" strokeWidth="2" markerEnd="url(#m13-zc-arrow-cyan)" />
        <text x="44" y="152" fontFamily={SANS} fontSize="11.5" fill="#78350F">
          * 编译器自动免拷贝特例：m[string(b)] 查找、string(b) == "ok" 比较、for range string(b) 均自动零拷贝！
        </text>

        {/* Bottom: Go 1.20+ unsafe zero-copy */}
        <rect x="24" y="202" width="732" height="168" rx="12" fill="#ECFDF5" stroke="#A7F3D0" />
        <text x="40" y="228" fontFamily={SANS} fontSize="13" fontWeight="700" fill="#065F46">
          Go 1.20+ 标准零拷贝：unsafe.String(unsafe.SliceData(b), len(b))（淘汰 reflect.StringHeader）
        </text>
        <rect x="44" y="248" width="180" height="54" rx="8" fill="#FFFFFF" stroke="#059669" strokeWidth="1.8" />
        <text x="134" y="270" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#064E3B">[]byte b</text>
        <text x="134" y="290" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fill="#047857">ptr: 0xc0..100</text>

        <rect x="274" y="248" width="212" height="54" rx="8" fill="#D1FAE5" stroke="#059669" strokeWidth="2" />
        <text x="380" y="270" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#064E3B">同一块底层字节内存</text>
        <text x="380" y="290" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fill="#047857">0 allocs/op · 0B copy</text>

        <rect x="536" y="248" width="200" height="54" rx="8" fill="#FFFFFF" stroke="#00ADD8" strokeWidth="1.8" />
        <text x="636" y="270" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#007D9C">string s (共享指针)</text>
        <text x="636" y="290" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fill="#007D9C">ptr: 0xc0..100</text>

        <line x1="224" y1="275" x2="270" y2="275" stroke="#059669" strokeWidth="2" markerEnd="url(#m13-zc-arrow-emerald)" />
        <line x1="536" y1="275" x2="490" y2="275" stroke="#00ADD8" strokeWidth="2" markerEnd="url(#m13-zc-arrow-cyan)" />

        <text x="44" y="336" fontFamily={SANS} fontSize="11.5" fontWeight="700" fill="#BE123C">
          绝对红线：零拷贝转换后，严禁修改原 []byte（以及反向转换所得 []byte 绝对不可写，防 SIGSEGV / 脏读）
        </text>
      </svg>
    );
  }

  const leaked = step === 1;
  const cloned = step === 2;

  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="子串共享内存泄漏与 strings.Clone 断链">
      <SvgDefs idPrefix="m13-clone" />

      {/* Big 10MB buffer */}
      <text x="30" y="34" fontFamily={SANS} fontSize="13" fontWeight="700" fill="#0F172A">
        堆上 10MB 原始响应文本（big := string(respBody)）
      </text>
      <rect
        x="30"
        y="46"
        width="720"
        height="76"
        rx="10"
        fill={cloned ? '#F1F5F9' : leaked ? '#FFF1F2' : '#E0F7FC'}
        stroke={cloned ? '#94A3B8' : leaked ? '#E11D48' : '#00ADD8'}
        strokeWidth="2"
        strokeDasharray={cloned ? '6 4' : undefined}
        className="viz-anim"
      />
      {/* First 4 bytes */}
      <rect
        x="38"
        y="54"
        width="104"
        height="60"
        rx="7"
        fill={cloned ? '#E2E8F0' : '#00ADD8'}
      />
      <text x="90" y="80" textAnchor="middle" fontFamily={MONO} fontSize="12" fontWeight="700" fill={cloned ? '#64748B' : '#FFFFFF'}>
        "HTTP"
      </text>
      <text x="90" y="100" textAnchor="middle" fontFamily={MONO} fontSize="10" fill={cloned ? '#64748B' : '#E0F7FC'}>
        [0:4] · 4B
      </text>
      <text x="440" y="82" textAnchor="middle" fontFamily={SANS} fontSize="14" fontWeight="700" fill={cloned ? '#64748B' : leaked ? '#BE123C' : '#007D9C'}>
        {cloned ? '已无任何存活引用 → 下轮 GC 完整释放 10MB!' : leaked ? '被 4B 子串死死钉住 → 整块 10MB 无法被 GC 回收!' : '剩余 10,485,756 字节有效载荷 ...'}
      </text>
      <text x="440" y="104" textAnchor="middle" fontFamily={MONO} fontSize="11" fill="#64748B">
        addr: 0xc001000000 ~ 0xc001A00000
      </text>

      {/* Leaked subslice card */}
      <g opacity={leaked ? 1 : 0.25} className="viz-anim">
        <rect x="30" y="196" width="334" height="168" rx="12" fill="#FFF1F2" stroke="#FDA4AF" strokeWidth="1.8" />
        <rect x="48" y="207" width="44" height="20" rx="5" fill="#E11D48" />
        <text x="70" y="221" textAnchor="middle" fontFamily={SANS} fontSize="10.5" fontWeight="700" fill="#FFFFFF">泄漏</text>
        <text x="100" y="221" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#BE123C">
          直接切片：sub := big[:4]
        </text>
        <rect x="48" y="236" width="298" height="52" rx="8" fill="#FFFFFF" stroke="#E11D48" />
        <text x="62" y="258" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#0F172A">
          str = 0xc001000000 (指向 10MB 首地址!)
        </text>
        <text x="62" y="278" fontFamily={MONO} fontSize="11" fill="#E11D48">
          len = 4 · 常驻全局缓存 → 10MB 永久泄漏
        </text>
        <text x="48" y="316" fontFamily={SANS} fontSize="11.5" fill="#881337">
          Go GC 按整块堆对象（Span）追踪可达性，只要有任意
        </text>
        <text x="48" y="336" fontFamily={SANS} fontSize="11.5" fill="#881337">
          指针指向内部字节，整块 10MB 内存都无法释放。
        </text>
        {leaked && (
          <path
            d="M 118 236 L 92 126"
            fill="none"
            stroke="#E11D48"
            strokeWidth="2.4"
            markerEnd="url(#m13-clone-arrow-rose)"
          />
        )}
      </g>

      {/* Cloned safe card */}
      <g opacity={cloned ? 1 : 0.25} className="viz-anim">
        <rect x="404" y="196" width="346" height="168" rx="12" fill="#ECFDF5" stroke="#6EE7B7" strokeWidth="1.8" />
        <rect x="422" y="207" width="44" height="20" rx="5" fill="#059669" />
        <text x="444" y="221" textAnchor="middle" fontFamily={SANS} fontSize="10.5" fontWeight="700" fill="#FFFFFF">断链</text>
        <text x="474" y="221" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#047857">
          Go 1.18+: strings.Clone(big[:4])
        </text>
        <rect x="422" y="236" width="166" height="52" rx="8" fill="#FFFFFF" stroke="#059669" />
        <text x="436" y="258" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#064E3B">
          str = 0xc000008120
        </text>
        <text x="436" y="278" fontFamily={MONO} fontSize="11" fill="#059669">
          len = 4 (独立新内存)
        </text>
        <line x1="588" y1="262" x2="622" y2="262" stroke="#059669" strokeWidth="2" markerEnd="url(#m13-clone-arrow-emerald)" />
        <rect x="628" y="242" width="104" height="40" rx="7" fill="#059669" />
        <text x="680" y="267" textAnchor="middle" fontFamily={MONO} fontSize="12.5" fontWeight="700" fill="#FFFFFF">
          "HTTP" 4B
        </text>
        <text x="422" y="316" fontFamily={SANS} fontSize="11.5" fill="#065F46">
          只分配 4 字节新空间并拷贝内容，彻底断开对 10MB
        </text>
        <text x="422" y="336" fontFamily={SANS} fontSize="11.5" fill="#065F46">
          大数组的引用；另推荐 Go 1.24+ strings.SplitSeq 消分配。
        </text>
      </g>
    </svg>
  );
}

export const module13String: ModuleDef = {
  id: '1.3-string',
  chapter: '第一章 · 基础语法与核心容器',
  code: '1.3',
  title: 'Go String 底层原理',
  shortTitle: 'String 底层',
  summary: '剖析 16B stringStruct 内存布局、UTF-8 字节与 rune 差异、大字符串子串泄漏（strings.Clone）及 Go 1.20+ unsafe 零拷贝。',
  googleDocUrl:
    'https://docs.google.com/document/d/1Vor1ZIqWWPfugWaKD_98M2D-1nQ-Z1lh-0GjitgLKh4/edit',
  presets: [
    {
      id: 'utf8-layout',
      label: 'stringStruct(16B) & UTF-8 字节 vs Rune',
      shortLabel: 'UTF-8 与布局',
      subtitle: '为什么 len("Go语言") == 8，以及下标索引与 for range 的区别',
      codeTitle: 'string_utf8.go',
      code: [
        's := "Go语言"',
        'fmt.Println(len(s))                    // 8 (字节数)',
        'fmt.Println(utf8.RuneCountInString(s)) // 4 (字符数)',
        '// 下标按 byte 访问（切碎多字节汉字）',
        'b := s[2] // 0xE8 (uint8)',
        '// for range 自动按 UTF-8 解码为 rune (int32)',
        'for i, r := range s {',
        '    fmt.Printf("i=%d r=%c\\n", i, r) // i: 0, 1, 2, 5',
        '}',
      ],
      steps: [
        {
          id: 'header',
          title: '16 字节 stringStruct 与 .rodata 布局',
          badge: '无 cap · 不可变',
          badgeTone: 'cyan',
          description:
            '64 位下 string 恒占 16 字节（8B 数据指针 + 8B 字节长度），字面量直接存储在二进制只读数据段 .rodata 中。',
          highlightLines: [1, 2, 3],
        },
        {
          id: 'byte-idx',
          title: 'len(s) 与 s[i] 均按字节（byte）计算',
          badge: 'UTF-8 编码',
          badgeTone: 'amber',
          description:
            '"G" 和 "o" 各占 1 字节，"语" 和 "言" 在 UTF-8 中各占 3 字节，故 len(s) == 8。直接取 s[2] 只会拿到 0xE8 半个汉字字节。',
          highlightLines: [2, 4, 5],
        },
        {
          id: 'range-rune',
          title: 'for range 自动解码 UTF-8，索引按字节跳跃',
          badge: 'rune = int32',
          badgeTone: 'indigo',
          description:
            'for i, r := range s 每次按完整 UTF-8 字符解码为 Unicode 码点 rune，索引 i 依次为 0, 1, 2, 5（跳过续字节）。',
          highlightLines: [6, 7, 8, 9],
          keyInsight: '统计字符数用 utf8.RuneCountInString(s)，不要用 len([]rune(s)) 产生多余分配。',
        },
        {
          id: 'immutable',
          title: '不可变性与 .rodata 只读段保护',
          badge: 'SIGSEGV 红线',
          badgeTone: 'rose',
          description:
            '不可变保证了无锁并发安全读、子串 O(1) 共享与稳定 Map Key。强行通过 unsafe 改写字面量底层字节会触发操作系统段错误 SIGSEGV。',
          highlightLines: [1],
        },
      ],
      renderStage: (step) => <Utf8LayoutStage step={step} />,
    },
    {
      id: 'subslice-clone',
      label: '子串泄漏、strings.Clone 与零拷贝',
      shortLabel: '泄漏与零拷贝',
      subtitle: '为什么 4 字节子串能锁死 10MB 内存，以及 Go 1.20+ 标准零拷贝红线',
      codeTitle: 'string_clone_zerocopy.go',
      code: [
        'big := read10MBResponse()',
        '// ❌ 共享底层数组，10MB 无法被 GC 回收',
        'leaked := big[:4]',
        '// ✅ Go 1.18+ 拷贝断链，10MB 立即允许 GC 释放',
        'safe := strings.Clone(big[:4])',
        '',
        '// Go 1.20+ 官方零拷贝（替代废弃的 reflect.StringHeader）',
        'func BytesToString(b []byte) string {',
        '    return unsafe.String(unsafe.SliceData(b), len(b))',
        '}',
      ],
      steps: [
        {
          id: 'big',
          title: '堆上分配 10MB 大字符串',
          badge: '10MB Heap',
          badgeTone: 'cyan',
          description:
            '服务读取了一段 10MB 的 HTTP 响应体并转为字符串 big，我们其实只关心开头 4 字节前缀 "HTTP" 并打算缓存它。',
          highlightLines: [1],
        },
        {
          id: 'leak',
          title: '直接切分子串 → 整块 10MB 永久滞留',
          badge: '内存泄漏陷阱',
          badgeTone: 'rose',
          description:
            'leaked := big[:4] 只构造了一个新 16B 字符串头，其 str 指针依然指向 10MB 缓冲区开头！只要 leaked 存活，GC 就无法回收这 10MB。',
          highlightLines: [2, 3],
          keyInsight: '大字符串切小串（以及大 Slice 切小 Slice）存入长生命周期缓存，是线上最隐蔽的内存泄漏之一。',
        },
        {
          id: 'clone',
          title: 'strings.Clone 精准拷贝 4B，释放 10MB',
          badge: 'Go 1.18+ 断链',
          badgeTone: 'emerald',
          description:
            'strings.Clone(big[:4]) 重新分配 4 字节独立内存并拷贝内容，切断对原 10MB 缓冲的引用，大块内存立刻被下轮 GC 回收。',
          highlightLines: [4, 5],
        },
        {
          id: 'zerocopy',
          title: 'string ↔ []byte 标准拷贝 vs Go 1.20+ 零拷贝',
          badge: 'unsafe.String',
          badgeTone: 'indigo',
          description:
            '常规转换需 mallocgc + copy 隔离可变性（但 m[string(b)] 等临时表达式编译器会自动零拷贝）；极端热路径可用 unsafe.String/Slice，但绝不可再修改原字节。',
          highlightLines: [7, 8, 9, 10],
          keyInsight: '大量拼接选 strings.Builder(+Grow) 或 strings.Join；Go 1.24+ 用 SplitSeq 消除中间 []string 分配。',
        },
      ],
      renderStage: (step) => <SubsliceCloneStage step={step} />,
    },
  ],
};
