import { MONO, SANS, SvgDefs } from '../components/SvgHelpers';
import type { ModuleDef } from '../types';

function EfaceIfaceStage({ step }: { step: number }) {
  // step 0: eface (16B) vs iface (16B) side-by-side memory layout
  // step 1: iface -> abi.ITab (Inter, Type, Hash, Fun[0..N] sorted by method name)
  // step 2: dynamic conversion -> lock-free itabTable lookup & negative cache
  // step 3: Go 1.18~1.27 interface vs generics boundary (PGO devirtualization + 1.27 generic methods)
  const showItab = step >= 1;
  const showCache = step >= 2;
  const showBoundary = step === 3;

  if (showBoundary) {
    return (
      <svg viewBox="0 0 780 390" role="img" aria-label="接口与泛型边界及 PGO 去虚化">
        <SvgDefs idPrefix="m21-bnd" />
        <text x="24" y="34" fontFamily={SANS} fontSize="13.5" fontWeight="700" fill="#0F172A">
          接口 vs 泛型选型边界（Go 1.18 ~ 1.27）与 PGO 守卫去虚化
        </text>

        <rect x="24" y="54" width="356" height="202" rx="12" fill="#F0F9FF" stroke="#00ADD8" strokeWidth="1.6" />
        <rect x="40" y="68" width="128" height="22" rx="6" fill="#00ADD8" />
        <text x="104" y="83" textAnchor="middle" fontFamily={SANS} fontSize="11" fontWeight="700" fill="#FFFFFF">
          Interface（运行期多态）
        </text>
        <text x="40" y="114" fontFamily={SANS} fontSize="12" fill="#0F172A">• 异构集合：[]io.Reader 混存文件/网络/内存</text>
        <text x="40" y="140" fontFamily={SANS} fontSize="12" fill="#0F172A">• 通过 iface.tab.Fun[i] 间接调用方法</text>
        <text x="40" y="166" fontFamily={SANS} fontSize="12" fill="#007D9C" fontWeight="600">• PGO 守卫去虚化：热路径若 95% 为 *os.File</text>
        <text x="40" y="188" fontFamily={MONO} fontSize="11" fill="#334155">  if tab == FileTab → 直接内联, 否则回退虚调</text>
        <text x="40" y="218" fontFamily={SANS} fontSize="11.5" fill="#BE123C">• 接口方法禁带类型参数；1.27 泛型方法不可实现接口</text>
        <text x="40" y="240" fontFamily={SANS} fontSize="11.5" fill="#475569">• 通用约束接口 (~int | ~string) 不可作为运行时变量</text>

        <rect x="400" y="54" width="356" height="202" rx="12" fill="#ECFDF5" stroke="#059669" strokeWidth="1.6" />
        <rect x="416" y="68" width="142" height="22" rx="6" fill="#059669" />
        <text x="487" y="83" textAnchor="middle" fontFamily={SANS} fontSize="11" fontWeight="700" fill="#FFFFFF">
          Generics（编译期多态）
        </text>
        <text x="416" y="114" fontFamily={SANS} fontSize="12" fill="#0F172A">• 同构容器/算法：slices.Sort、Max[T]、缓存池</text>
        <text x="416" y="140" fontFamily={SANS} fontSize="12" fill="#0F172A">• GCShape 单态化 + 字典传参，彻底零装箱逃逸</text>
        <text x="416" y="166" fontFamily={SANS} fontSize="12" fill="#047857" fontWeight="600">• Go 1.25：语言规范正式移除形式化 Core Types</text>
        <text x="416" y="192" fontFamily={SANS} fontSize="12" fill="#047857" fontWeight="600">• Go 1.26：允许类型参数自引用约束</text>
        <text x="416" y="218" fontFamily={SANS} fontSize="12" fill="#047857" fontWeight="600">• Go 1.27：支持泛型方法（不可用于满足接口）</text>
        <text x="416" y="240" fontFamily={SANS} fontSize="11.5" fill="#475569">• 静态类型安全，无需运行期类型断言与反射</text>

        {/* Bottom compile-time assertion bar */}
        <rect x="24" y="274" width="732" height="94" rx="12" fill="#EEF2FF" stroke="#C7D2FE" />
        <text x="42" y="302" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill="#3730A3">
          工程黄金惯用法：编译期接口实现校验 &amp; 方法集铁律
        </text>
        <text x="42" y="328" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#4F46E5">
          var _ io.Reader = (*MyReader)(nil)  // 零内存开销，缺方法直接编译报错
        </text>
        <text x="42" y="352" fontFamily={SANS} fontSize="11.5" fill="#475569">
          方法集：值 T 仅含值接收器方法；指针 *T 同时包含值与指针接收器方法（编译器自动生成值包装方法）。
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="eface 与 iface 底层结构及 itabTable 缓存">
      <SvgDefs idPrefix="m21-ef" />

      {/* Left: eface */}
      <rect x="20" y="18" width="232" height="154" rx="12" fill="#F0F9FF" stroke="#00ADD8" strokeWidth="1.8" />
      <text x="36" y="42" fontFamily={MONO} fontSize="12.5" fontWeight="700" fill="#007D9C">
        eface（空接口 any · 16B）
      </text>
      <rect x="36" y="56" width="200" height="44" rx="7" fill="#FFFFFF" stroke="#00ADD8" />
      <text x="48" y="75" fontFamily={MONO} fontSize="11" fontWeight="700" fill="#0F172A">_type *abi.Type (8B)</text>
      <text x="48" y="92" fontFamily={SANS} fontSize="10" fill="#64748B">直接指向具体类型元数据</text>
      <rect x="36" y="110" width="200" height="44" rx="7" fill="#FFFFFF" stroke="#00ADD8" />
      <text x="48" y="129" fontFamily={MONO} fontSize="11" fontWeight="700" fill="#0F172A">data unsafe.Pointer (8B)</text>
      <text x="48" y="146" fontFamily={SANS} fontSize="10" fill="#64748B">指向具体值（小值可装箱/静态表）</text>

      {/* Middle: iface */}
      <rect x="272" y="18" width="232" height="154" rx="12" fill="#EEF2FF" stroke="#4F46E5" strokeWidth="1.8" />
      <text x="288" y="42" fontFamily={MONO} fontSize="12.5" fontWeight="700" fill="#3730A3">
        iface（非空接口 · 16B）
      </text>
      <rect x="288" y="56" width="200" height="44" rx="7" fill="#FFFFFF" stroke="#4F46E5" strokeWidth={showItab ? 2 : 1.2} />
      <text x="300" y="75" fontFamily={MONO} fontSize="11" fontWeight="700" fill="#3730A3">tab *abi.ITab (8B)</text>
      <text x="300" y="92" fontFamily={SANS} fontSize="10" fill="#64748B">指向接口+具体类型方法表</text>
      <rect x="288" y="110" width="200" height="44" rx="7" fill="#FFFFFF" stroke="#4F46E5" />
      <text x="300" y="129" fontFamily={MONO} fontSize="11" fontWeight="700" fill="#0F172A">data unsafe.Pointer (8B)</text>
      <text x="300" y="146" fontFamily={SANS} fontSize="10" fill="#64748B">指向实现者的具体值地址</text>

      {/* Right: abi.ITab */}
      <g opacity={showItab ? 1 : 0.25} className="viz-anim">
        <line x1="488" y1="78" x2="526" y2="78" stroke="#4F46E5" strokeWidth="2.2" markerEnd="url(#m21-ef-arrow-indigo)" />
        <rect x="532" y="18" width="228" height="222" rx="12" fill="#FFFFFF" stroke="#4F46E5" strokeWidth={showItab ? 2 : 1.3} />
        <text x="548" y="42" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#3730A3">
          runtime / abi.ITab
        </text>
        {[
          { k: 'Inter *InterfaceType', v: '接口方法签名清单' },
          { k: 'Type  *abi.Type', v: '实现者动态具体类型' },
          { k: 'Hash  uint32', v: 'Type.Hash（加速 Type Switch）' },
          { k: 'Fun   [1]uintptr', v: '变长数组：按方法名字典序排列' },
        ].map((f, idx) => (
          <g key={f.k}>
            <rect x="546" y={54 + idx * 44} width="200" height="36" rx="6" fill={idx === 3 ? '#EEF2FF' : '#F8FAFC'} stroke={idx === 3 ? '#4F46E5' : '#E2E8F0'} />
            <text x="556" y={69 + idx * 44} fontFamily={MONO} fontSize="10.5" fontWeight="700" fill="#0F172A">{f.k}</text>
            <text x="556" y={84 + idx * 44} fontFamily={SANS} fontSize="9.8" fill="#475569">{f.v}</text>
          </g>
        ))}
      </g>

      {/* Bottom: itabTable Cache */}
      <g opacity={showCache ? 1 : 0.28} className="viz-anim">
        <rect x="20" y="192" width="484" height="178" rx="12" fill="#ECFDF5" stroke="#059669" strokeWidth={showCache ? 2 : 1.3} />
        <text x="38" y="216" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill="#065F46">
          全局 itabTable 缓存（读完全无锁 · 异或哈希 + 二次探查 + 负缓存）
        </text>
        <rect x="38" y="232" width="448" height="44" rx="8" fill="#FFFFFF" stroke="#6EE7B7" />
        <text x="52" y="251" fontFamily={MONO} fontSize="11" fontWeight="700" fill="#047857">
          hash = (Inter.Hash ^ Type.Hash) &amp; mask
        </text>
        <text x="52" y="268" fontFamily={SANS} fontSize="10.5" fill="#475569">
          静态转换（编译期已知类型）直接生成 itab 零查找；动态断言走 getitab()
        </text>
        <rect x="38" y="288" width="216" height="66" rx="8" fill="#FFFFFF" stroke="#A7F3D0" />
        <text x="50" y="309" fontFamily={SANS} fontSize="11.5" fontWeight="700" fill="#059669">命中缓存 / 持久内存</text>
        <text x="50" y="328" fontFamily={SANS} fontSize="10.5" fill="#475569">atomic.Loadp 无锁读取，itab 分配在</text>
        <text x="50" y="344" fontFamily={SANS} fontSize="10.5" fill="#475569">persistentalloc 永不释放免 GC</text>

        <rect x="268" y="288" width="218" height="66" rx="8" fill="#FFFBEB" stroke="#FDE68A" />
        <text x="280" y="309" fontFamily={SANS} fontSize="11.5" fontWeight="700" fill="#B45309">负缓存（Fun[0] == 0）</text>
        <text x="280" y="328" fontFamily={SANS} fontSize="10.5" fill="#475569">v, ok := x.(Reader) 失败也缓存，</text>
        <text x="280" y="344" fontFamily={SANS} fontSize="10.5" fill="#475569">避免重复扫描方法列表</text>
      </g>

      {/* Bottom Right: Type Switch */}
      <g opacity={showCache ? 1 : 0.25} className="viz-anim">
        <rect x="532" y="256" width="228" height="114" rx="12" fill="#FFFBEB" stroke="#F59E0B" strokeWidth="1.5" />
        <text x="548" y="280" fontFamily={SANS} fontSize="12" fontWeight="700" fill="#92400E">
          多分支 Type Switch 优化
        </text>
        <text x="548" y="304" fontFamily={MONO} fontSize="10.8" fill="#78350F">
          按 Type.Hash 排序二分查找
        </text>
        <text x="548" y="326" fontFamily={SANS} fontSize="11" fill="#475569">
          O(log N) 定位类型，避免线性
        </text>
        <text x="548" y="346" fontFamily={SANS} fontSize="11" fill="#475569">
          逐个比较，热路径极快
        </text>
      </g>
    </svg>
  );
}

function TypedNilStage({ step }: { step: number }) {
  // step 0: var p *MyError = nil
  // step 1: return p as error -> iface { tab: *ITab(error, *MyError), data: nil }
  // step 2: err == nil checks BOTH tab==nil && data==nil -> returns FALSE!
  // step 3: equality panic rule: comparing two interfaces holding uncomparable slice/map/func -> PANIC
  const returned = step >= 1;
  const compared = step >= 2;
  const showEqPanic = step === 3;

  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="Go 接口 typed nil 不等于 nil 陷阱">
      <SvgDefs idPrefix="m21-nil" />

      {/* Left: True nil interface */}
      <rect x="22" y="20" width="352" height="218" rx="12" fill="#ECFDF5" stroke="#059669" strokeWidth="1.7" />
      <rect x="38" y="34" width="66" height="20" rx="5" fill="#059669" />
      <text x="71" y="48" textAnchor="middle" fontFamily={SANS} fontSize="10.5" fontWeight="700" fill="#FFFFFF">真 nil</text>
      <text x="112" y="48" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#065F46">
        var e1 error = nil
      </text>

      <rect x="38" y="68" width="150" height="58" rx="8" fill="#FFFFFF" stroke="#059669" />
      <text x="113" y="88" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fill="#64748B">iface.tab</text>
      <text x="113" y="112" textAnchor="middle" fontFamily={MONO} fontSize="14" fontWeight="800" fill="#059669">nil (0x0)</text>

      <rect x="202" y="68" width="156" height="58" rx="8" fill="#FFFFFF" stroke="#059669" />
      <text x="280" y="88" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fill="#64748B">iface.data</text>
      <text x="280" y="112" textAnchor="middle" fontFamily={MONO} fontSize="14" fontWeight="800" fill="#059669">nil (0x0)</text>

      <rect x="38" y="142" width="320" height="80" rx="8" fill="#FFFFFF" stroke="#A7F3D0" />
      <text x="54" y="168" fontFamily={MONO} fontSize="13" fontWeight="800" fill="#059669">
        e1 == nil  ⇒  true
      </text>
      <text x="54" y="192" fontFamily={SANS} fontSize="11.5" fill="#334155">
        判定铁律：接口值仅在动态类型 (tab/_type) 与
      </text>
      <text x="54" y="210" fontFamily={SANS} fontSize="11.5" fill="#334155">
        动态值 (data) 同时为 nil 时，才等于 nil！
      </text>

      {/* Right: Typed nil interface */}
      <g opacity={returned ? 1 : 0.25} className="viz-anim">
        <rect x="406" y="20" width="352" height="218" rx="12" fill="#FFF1F2" stroke="#E11D48" strokeWidth={compared ? 2.2 : 1.7} />
        <rect x="422" y="34" width="84" height="20" rx="5" fill="#E11D48" />
        <text x="464" y="48" textAnchor="middle" fontFamily={SANS} fontSize="10.5" fontWeight="700" fill="#FFFFFF">Typed nil</text>
        <text x="514" y="48" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#BE123C">
          var p *MyErr; e2 = p
        </text>

        <rect x="422" y="68" width="166" height="58" rx="8" fill="#FFE4E6" stroke="#E11D48" strokeWidth="2" />
        <text x="505" y="88" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fill="#9F1239">iface.tab（非空!）</text>
        <text x="505" y="112" textAnchor="middle" fontFamily={MONO} fontSize="12" fontWeight="800" fill="#BE123C">*ITab(*MyErr)</text>

        <rect x="598" y="68" width="144" height="58" rx="8" fill="#FFFFFF" stroke="#FDA4AF" />
        <text x="670" y="88" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fill="#64748B">iface.data</text>
        <text x="670" y="112" textAnchor="middle" fontFamily={MONO} fontSize="14" fontWeight="800" fill="#64748B">nil (0x0)</text>

        <rect x="422" y="142" width="320" height="80" rx="8" fill="#FFFFFF" stroke="#FECDD3" />
        <text x="438" y="168" fontFamily={MONO} fontSize="13" fontWeight="800" fill="#E11D48">
          e2 == nil  ⇒  false !!（高频生产 Bug）
        </text>
        <text x="438" y="192" fontFamily={SANS} fontSize="11.5" fill="#881337">
          函数签名返回 error 时，无错务必显式 return nil，
        </text>
        <text x="438" y="210" fontFamily={SANS} fontSize="11.5" fill="#881337">
          绝不要返回值为 nil 的具体自定义错误指针！
        </text>
      </g>

      {/* Bottom: Interface equality & panic rule */}
      <rect
        x="22"
        y="256"
        width="736"
        height="114"
        rx="12"
        fill={showEqPanic ? '#FFFBEB' : '#F8FAFC'}
        stroke={showEqPanic ? '#D97706' : '#CBD5E1'}
        strokeWidth={showEqPanic ? 2 : 1.3}
        className="viz-anim"
      />
      <text x="40" y="284" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill={showEqPanic ? '#92400E' : '#334155'}>
        接口相等性比较规则（a == b）与运行期 Panic 雷区
      </text>
      <text x="40" y="310" fontFamily={MONO} fontSize="11.8" fill="#0F172A">
        var a any = []int{`{1}`}; var b any = []int{`{1}`}  →  a == b  // 运行期直接 PANIC!
      </text>
      <text x="40" y="336" fontFamily={SANS} fontSize="11.5" fill="#475569">
        规则：两个接口先比较动态类型，不同直接返回 false；若动态类型相同且不可比较（slice / map / func），运行期 panic！
      </text>
      <text x="40" y="356" fontFamily={SANS} fontSize="11.5" fill="#007D9C" fontWeight="600">
        特例：不同动态类型（如 []int 与 int）比较不会 panic，直接返回 false。
      </text>
    </svg>
  );
}

export const module21Interface: ModuleDef = {
  id: '2.1-interface',
  chapter: '第二章 · 接口、反射与控制流底层',
  code: '2.1',
  title: 'Go Interface 底层原理',
  shortTitle: 'Interface',
  summary: '拆解 16B eface/iface 内存结构、itabTable 无锁缓存、Typed nil 陷阱以及接口与泛型的现代边界。',
  googleDocUrl:
    'https://docs.google.com/document/d/1EPEO9-cnEY22Z1jzNdDy8uMaMBsKDvkMrMZ3TG4-XL8/edit',
  presets: [
    {
      id: 'eface-iface',
      label: 'eface / iface 布局 & itabTable 缓存',
      shortLabel: 'eface/iface',
      subtitle: '16 字节接口双结构如何借 abi.ITab 与无锁 itabTable 支撑零侵入多态',
      codeTitle: 'interface_runtime.go',
      code: [
        'type eface struct { _type *abi.Type; data unsafe.Pointer }',
        'type iface struct { tab *abi.ITab;   data unsafe.Pointer }',
        'type ITab struct {',
        '    Inter *InterfaceType // 接口定义',
        '    Type  *abi.Type      // 动态具体类型',
        '    Hash  uint32         // Type.Hash 加速 type switch',
        '    Fun   [1]uintptr     // 字典序方法指针表 (0=未实现)',
        '}',
        '// 编译期断言实现，零内存开销：',
        'var _ io.Reader = (*MyReader)(nil)',
      ],
      steps: [
        {
          id: 'layout',
          title: '空接口 eface 与非空接口 iface（均恒占 16B）',
          badge: '16B 双字结构',
          badgeTone: 'cyan',
          description:
            '64 位下空接口 any(eface) 与带方法接口(iface) 均占 16 字节，由类型元数据指针 + 数据指针构成，完全由 internal/abi.Type 驱动。',
          highlightLines: [1, 2],
          keyInsight: 'Go 采用非侵入式隐式实现：类型无需声明 implements，只要方法集覆盖即可赋值。',
        },
        {
          id: 'itab',
          title: 'abi.ITab 聚合接口与具体类型的字典序方法表',
          badge: '动态派发核心',
          badgeTone: 'indigo',
          description:
            'iface.tab 指向 abi.ITab，其变长数组 Fun 按方法名字典序存放函数入口地址；调用接口方法时只需一次间接跳转 tab.Fun[idx]。',
          highlightLines: [3, 4, 5, 6, 7],
          keyInsight: 'itab.Hash 拷贝了 Type.Hash，专门用于加速多分支 Type Switch 的 O(log N) 二分查找。',
        },
        {
          id: 'cache',
          title: '全局 itabTable 无锁缓存与负缓存机制',
          badge: '读无锁 + 负缓存',
          badgeTone: 'emerald',
          description:
            '静态转换由编译器直接生成 itab 零开销；动态断言经 getitab() 在全局 itabTable 中无锁哈希查找，失败断言也会写 Fun[0]=0 负缓存。',
          highlightLines: [7, 8],
          keyInsight: 'itab 分配在永不回收的持久内存区（persistentalloc），读路径完全免锁且零 GC 负担。',
        },
        {
          id: 'boundary',
          title: '接口 vs 泛型边界与 PGO 去虚化（1.18 ~ 1.27）',
          badge: 'Go 1.27 演进',
          badgeTone: 'amber',
          description:
            '异构多态选接口（PGO 守卫去虚化可对热点具体类型直接内联）；同构算法选泛型免装箱。Go 1.27 新增泛型方法但仍不可实现接口。',
          highlightLines: [9, 10],
          keyInsight: '记住：var _ io.Reader = (*MyReader)(nil) 在编译期锁死接口契约，零运行成本。',
        },
      ],
      renderStage: (step) => <EfaceIfaceStage step={step} />,
    },
    {
      id: 'typed-nil',
      label: 'Typed nil ≠ nil 陷阱与比较 Panic',
      shortLabel: 'nil 陷阱',
      subtitle: '为什么返回值为 nil 的自定义错误指针会导致 err != nil',
      codeTitle: 'typed_nil_trap.go',
      code: [
        'func badCheck() error {',
        '    var p *MyError = nil // 具体类型指针为 nil',
        '    return p             // 装箱为 iface{tab:*MyError, data:nil}',
        '}',
        'err := badCheck()',
        'if err != nil { // TRUE!! 因为 tab != nil',
        '    log.Println("触发误报!")',
        '}',
        '// 不可比较类型装入接口比较会 panic：',
        'var a, b any = []int{1}, []int{1}; _ = (a == b) // PANIC',
      ],
      steps: [
        {
          id: 'true-nil',
          title: '真 nil 接口：tab 与 data 必须同时为 0x0',
          badge: '双重 nil 判定',
          badgeTone: 'emerald',
          description:
            '只有当接口头的类型指针（tab / _type）与数据指针（data）同时为 nil 时，接口与 nil 比较才返回 true。',
          highlightLines: [1, 2],
          keyInsight: '接口变量不是普通指针，而是 (type, data) 二元组。',
        },
        {
          id: 'box-typed-nil',
          title: '返回 *MyError(nil) → 构造 Typed nil 接口！',
          badge: 'tab 非空',
          badgeTone: 'rose',
          description:
            'badCheck() 返回类型为 error 接口，编译器把 p 装箱成 iface{tab: *ITab(error, *MyError), data: nil}，此时 tab 已经非空！',
          highlightLines: [2, 3],
          keyInsight: '永远不要声明 var err *MyError 再直接 return err；函数内部统一用 error 接口类型或显式 return nil。',
        },
        {
          id: 'compare-false',
          title: '调用方 if err != nil 判定为真，引发线上误报！',
          badge: '经典面试坑',
          badgeTone: 'rose',
          description:
            'err == nil 发现 iface.tab != nil 立即返回 false，导致上游误以为发生错误，进而解引用空指针触发 nil pointer dereference。',
          highlightLines: [5, 6, 7],
          keyInsight: '排障识别：打印 fmt.Printf("%T %v", err, err) 会看到 *MyError <nil>。',
        },
        {
          id: 'eq-panic',
          title: '接口相等比较规则与运行期 Panic 边界',
          badge: '运行期 Panic',
          badgeTone: 'amber',
          description:
            '两个接口值用 == 比较时，若动态类型相同且底层是 slice / map / func 等不可比较类型，编译通过但运行期直接 panic！',
          highlightLines: [9, 10],
          keyInsight: '含不可比较字段的结构体装入 any 后比较同样会 panic，比较切片/Map 应使用 slices.Equal / maps.Equal。',
        },
      ],
      renderStage: (step) => <TypedNilStage step={step} />,
    },
  ],
};
