import { MONO, SANS, SvgDefs } from '../components/SvgHelpers';
import type { ModuleDef } from '../types';

function ReflectLawsStage({ step }: { step: number }) {
  // step 0: ValueOf(x) -> 24B reflect.Value {typ_, ptr, flag} (CanAddr=false because value copied!)
  // step 1: ValueOf(&x) -> Ptr kind (still CanAddr=false), call .Elem() -> sets flagAddr (CanAddr=true!)
  // step 2: CanSet check -> needs flagAddr && !flagRO (unexported struct field is addressable but NOT settable!)
  // step 3: Go 1.22~1.26 modern reflect (TypeFor[T], Go 1.25 TypeAssert[T] zero-alloc, 1.26 Fields/Methods iter)
  const elemCalled = step >= 1;
  const setChecked = step >= 2;
  const showModern = step === 3;

  if (showModern) {
    return (
      <svg viewBox="0 0 780 390" role="img" aria-label="Go 1.22~1.27 现代反射零分配演进">
        <SvgDefs idPrefix="m22-mod" />
        <text x="24" y="34" fontFamily={SANS} fontSize="13.5" fontWeight="700" fill="#0F172A">
          现代反射演进（Go 1.22 ~ 1.27）与热路径零反射优化
        </text>
        {[
          {
            ver: 'Go 1.22',
            api: 'reflect.TypeFor[io.Reader]()',
            desc: '告别 reflect.TypeOf((*io.Reader)(nil)).Elem()，零分配直取任意接口/具体类型',
            col: '#00ADD8',
            bg: '#F0F9FF',
          },
          {
            ver: 'Go 1.25',
            api: 'val, ok := reflect.TypeAssert[int](v)',
            desc: '替代 v.Interface().(int)，彻底消除 Interface() 装箱导致的堆内存分配！',
            col: '#059669',
            bg: '#ECFDF5',
          },
          {
            ver: 'Go 1.26',
            api: 'for f := range typ.Fields() / Methods()',
            desc: 'Type / Value 原生提供 Fields / Methods / Ins / Outs 迭代器（配合 1.23 Value.Seq）',
            col: '#4F46E5',
            bg: '#EEF2FF',
          },
          {
            ver: '热路径优化',
            api: 'sync.Map 缓存 Field.Offset + unsafe.Add',
            desc: 'ORM/序列化框架仅启动期反射一次缓存字段偏移，热路径指针直读提速 10~50x（1.27 泛型方法不可反射）',
            col: '#D97706',
            bg: '#FFFBEB',
          },
        ].map((item, idx) => {
          const y = 52 + idx * 78;
          return (
            <g key={item.ver}>
              <rect x="24" y={y} width="732" height="66" rx="10" fill={item.bg} stroke={item.col} strokeWidth="1.5" />
              <rect x="38" y={y + 13} width="84" height="24" rx="6" fill={item.col} />
              <text x="80" y={y + 29} textAnchor="middle" fontFamily={MONO} fontSize="11" fontWeight="700" fill="#FFFFFF">
                {item.ver}
              </text>
              <text x="136" y={y + 29} fontFamily={MONO} fontSize="12.5" fontWeight="700" fill="#0F172A">
                {item.api}
              </text>
              <text x="136" y={y + 52} fontFamily={SANS} fontSize="11.5" fill="#475569">
                {item.desc}
              </text>
            </g>
          );
        })}
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="Go 反射三大法则与 CanSet 寻址链">
      <SvgDefs idPrefix="m22-ref" />

      {/* Top: Original variable in memory */}
      <rect x="24" y="18" width="218" height="96" rx="11" fill="#F0F9FF" stroke="#00ADD8" strokeWidth="1.8" />
      <text x="40" y="42" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#007D9C">
        原变量 x（栈/堆内存）
      </text>
      <text x="40" y="68" fontFamily={MONO} fontSize="12" fill="#0F172A">
        addr: 0xc000018090
      </text>
      <text x="40" y="94" fontFamily={MONO} fontSize="14" fontWeight="800" fill={setChecked ? '#059669' : '#0F172A'}>
        x = {setChecked ? '99  (修改成功!)' : '42'}
      </text>

      {/* Step 1: ValueOf(x) vs ValueOf(&x) */}
      <rect x="282" y="18" width="474" height="96" rx="11" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
      <text x="298" y="40" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#0F172A">
        reflect.Value（24 字节核心结构体，基于 eface 拆包）
      </text>
      {[
        { k: 'typ_ *abi.Type', v: elemCalled ? 'int (经 Elem 解引用)' : '*int (指针类型)', w: 144, x: 298 },
        { k: 'ptr unsafe.Pointer', v: '0xc000018090', w: 142, x: 452 },
        { k: 'flag uintptr', v: elemCalled ? 'Kind|flagAddr ✓' : 'Kind=Ptr (无 Addr)', w: 140, x: 604 },
      ].map((col, idx) => (
        <g key={col.k}>
          <rect
            x={col.x}
            y="52"
            width={col.w}
            height="48"
            rx="7"
            fill={idx === 2 && elemCalled ? '#ECFDF5' : '#F8FAFC'}
            stroke={idx === 2 && elemCalled ? '#059669' : '#CBD5E1'}
            strokeWidth={idx === 2 && elemCalled ? 1.8 : 1.2}
          />
          <text x={col.x + 8} y="70" fontFamily={MONO} fontSize="10" fontWeight="700" fill="#334155">{col.k}</text>
          <text x={col.x + 8} y="89" fontFamily={MONO} fontSize="10" fill={idx === 2 && elemCalled ? '#059669' : '#64748B'}>{col.v}</text>
        </g>
      ))}
      <line x1="242" y1="66" x2="278" y2="66" stroke="#00ADD8" strokeWidth="2" markerEnd="url(#m22-ref-arrow-cyan)" />

      {/* Middle: Three Laws Flow */}
      <rect x="24" y="134" width="732" height="114" rx="12" fill="#F8FAFC" stroke="#E2E8F0" />
      <text x="40" y="158" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill="#0F172A">
        修改路径校验：为什么 reflect.ValueOf(x).SetInt(99) 会直接 Panic？
      </text>

      {[
        {
          x: 40,
          title: 'ValueOf(x)',
          sub: '值拷贝入 any 装箱',
          res: 'CanAddr=false → Panic!',
          col: '#E11D48',
          bg: '#FFF1F2',
          hi: step === 0,
        },
        {
          x: 280,
          title: 'ValueOf(&x).Elem()',
          sub: '解引用置位 flagAddr',
          res: 'CanAddr=true, 可定位原址',
          col: '#4F46E5',
          bg: '#EEF2FF',
          hi: step === 1,
        },
        {
          x: 520,
          title: 'CanSet() → SetInt(99)',
          sub: '需 flagAddr 且无 flagRO',
          res: '直写 0xc0..90 原内存!',
          col: '#059669',
          bg: '#ECFDF5',
          hi: step === 2,
        },
      ].map((b, i) => (
        <g key={b.title} opacity={step >= i ? 1 : 0.3} className="viz-anim">
          <rect x={b.x} y="170" width="218" height="66" rx="8" fill={b.bg} stroke={b.col} strokeWidth={b.hi ? 2.2 : 1.3} />
          <text x={b.x + 12} y="191" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill={b.col}>{b.title}</text>
          <text x={b.x + 12} y="209" fontFamily={SANS} fontSize="10.5" fill="#475569">{b.sub}</text>
          <text x={b.x + 12} y="226" fontFamily={MONO} fontSize="10.5" fontWeight="700" fill="#0F172A">{b.res}</text>
          {i < 2 && (
            <line x1={b.x + 220} y1="203" x2={b.x + 236} y2="203" stroke="#64748B" strokeWidth="1.8" markerEnd="url(#m22-ref-arrow-slate)" />
          )}
        </g>
      ))}

      {/* Bottom: CanAddr vs CanSet & Safe Guards */}
      <rect x="24" y="266" width="732" height="106" rx="12" fill="#FFFBEB" stroke="#FDE68A" />
      <text x="42" y="292" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill="#92400E">
        高频边界红线（CanAddr ≠ CanSet · Map 元素不可寻址 · IsNil 仅限 6 种 Kind）
      </text>
      <text x="42" y="318" fontFamily={SANS} fontSize="11.5" fill="#334155">
        • 结构体非导出字段（小写开头）：经 Elem() 后 CanAddr=true，但带 flagRO 只读位 → CanSet=false，禁止 Set() / Interface()！
      </text>
      <text x="42" y="340" fontFamily={SANS} fontSize="11.5" fill="#334155">
        • 切片元素 slice.Index(i) 可寻址；但 map 元素（扩容会迁移）与值数组元素均不可寻址；调 IsNil 前须确认 Kind 属 6 类引用型。
      </text>
      <text x="42" y="360" fontFamily={MONO} fontSize="11" fontWeight="700" fill="#B45309">
        安全链：v.IsValid() → Kind 校验 → v.CanSet() → 修改/断言
      </text>
    </svg>
  );
}

export const module22Reflect: ModuleDef = {
  id: '2.2-reflect',
  chapter: '第二章 · 接口、反射与控制流底层',
  code: '2.2',
  title: 'Go 反射（Reflect）深度解析',
  shortTitle: 'Reflect 反射',
  summary: '拆解 24B reflect.Value 内存布局、CanAddr/CanSet 与 flagRO 权限位，以及 Go 1.22~1.26 零分配现代反射 API。',
  googleDocUrl:
    'https://docs.google.com/document/d/164YqG7rWkosebhgpW0ytLyykh4hwWz5X8LP1giaqaII/edit',
  presets: [
    {
      id: 'three-laws',
      label: 'reflect.Value 布局、CanSet 寻址链与现代反射',
      shortLabel: '三大法则与 CanSet',
      subtitle: '为什么修改值必须传指针 + Elem()，以及 Go 1.25 TypeAssert[T] 零装箱演进',
      codeTitle: 'reflect_canset.go',
      code: [
        'x := 42',
        '// 1. 传值拷贝：v1.CanAddr() == false，SetInt 会 Panic!',
        'v1 := reflect.ValueOf(x)',
        '// 2. 传指针 + Elem() 解引用：置位 flagAddr',
        'v2 := reflect.ValueOf(&x).Elem()',
        'if v2.CanSet() { // 需同时满足 flagAddr && !flagRO',
        '    v2.SetInt(99) // 直接修改原内存 x = 99',
        '}',
        '// Go 1.25+ 零分配反向还原（替代 v.Interface().(int)）',
        'val, ok := reflect.TypeAssert[int](v2)',
      ],
      steps: [
        {
          id: 'copy-trap',
          title: '定律 1：ValueOf(x) 传值拷贝，CanAddr 为 false',
          badge: 'eface 拆包',
          badgeTone: 'rose',
          description:
            'reflect.ValueOf 接收 any，会先对 x 做值拷贝再拆包构造 24B reflect.Value{typ_, ptr, flag}。因指向的是临时副本而非原变量，不允许修改。',
          highlightLines: [1, 2, 3],
          keyInsight: '反射建立在空接口 eface 之上：Kind 穿透自定义类型，对应 26 种底层种类。',
        },
        {
          id: 'elem-addr',
          title: 'ValueOf(&x).Elem() 解引用，置位 flagAddr',
          badge: 'flagAddr 置位',
          badgeTone: 'indigo',
          description:
            '传入指针 &x 本身也不可寻址，必须调用 .Elem() 解引用定位到原变量地址 0xc0..90，此时 flag 中的 flagAddr 位被置为 1。',
          highlightLines: [4, 5],
          keyInsight: '同理：切片可通过 v.Index(i) 获得可寻址元素，但 Map 元素因扩容可能迁移永远不可寻址。',
        },
        {
          id: 'canset',
          title: 'CanSet() 校验 flagAddr && !flagRO，写回原内存',
          badge: '定律 3：可设置性',
          badgeTone: 'emerald',
          description:
            '结构体非导出字段虽可寻址但带有只读位 flagRO，因此 CanSet() 为 false；可写字段通过校验后调用 SetInt(99) 直接改写原变量 x。',
          highlightLines: [6, 7, 8],
          keyInsight: '防 Panic 铁律：先判 IsValid()，且 IsNil() 仅允许对 Chan/Func/Interface/Map/Pointer/Slice 六种 Kind 调用。',
        },
        {
          id: 'modern-reflect',
          title: 'Go 1.22 ~ 1.27 现代反射零分配 API 与热路径缓存',
          badge: 'Go 1.25 TypeAssert',
          badgeTone: 'cyan',
          description:
            'Go 1.22 新增 TypeFor[T]()，Go 1.25 新增 TypeAssert[T](v) 消除 Interface() 装箱堆分配，Go 1.26 补齐 Fields()/Methods() 迭代器。',
          highlightLines: [9, 10],
          keyInsight: '高性能框架（如 JSON/ORM）应通过 sync.Map 缓存字段 Offset + unsafe.Add，或改用泛型与 go generate。',
        },
      ],
      renderStage: (step) => <ReflectLawsStage step={step} />,
    },
  ],
};
