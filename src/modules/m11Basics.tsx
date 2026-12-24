import { MONO, SANS, SvgDefs } from '../components/SvgHelpers';
import type { ModuleDef } from '../types';

function RangeClosureStage({ step }: { step: number }) {
  // step 0: intro loop setup
  // step 1: iter 0 (v="a")
  // step 2: iter 1 (v="b")
  // step 3: iter 2 (v="c")
  // step 4: goroutines execute -> old prints c,c,c; 1.22+ prints a,b,c
  const vals = ['"a"', '"b"', '"c"'];
  const iter = Math.min(step, 3); // 0 = before, 1..3 = iter 0..2
  const oldVal = iter === 0 ? '""' : vals[iter - 1];
  const executing = step === 4;

  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="for range 闭包变量捕获对比">
      <SvgDefs idPrefix="m11-range" />

      {/* Left Column: Go <= 1.21 */}
      <rect x="18" y="16" width="360" height="358" rx="12" fill="#FFF1F2" stroke="#FECDD3" />
      <rect x="30" y="28" width="160" height="24" rx="12" fill="#FFE4E6" />
      <text x="110" y="44" textAnchor="middle" fontFamily={SANS} fontSize="12" fontWeight="700" fill="#BE123C">
        Go ≤ 1.21：循环复用单槽位
      </text>

      {/* Single variable slot */}
      <text x="34" y="76" fontFamily={MONO} fontSize="11" fill="#9F1239">
        唯一栈槽位 &amp;v = 0xc000010200
      </text>
      <rect
        x="34"
        y="84"
        width="328"
        height="48"
        rx="8"
        fill="#FFFFFF"
        stroke={iter > 0 ? '#E11D48' : '#FDA4AF'}
        strokeWidth={iter > 0 ? 2.2 : 1.2}
        className="viz-anim"
      />
      <text x="52" y="113" fontFamily={MONO} fontSize="13" fontWeight="700" fill="#881337">
        v = {oldVal}
      </text>
      <text x="346" y="112" textAnchor="end" fontFamily={MONO} fontSize="11" fill="#E11D48">
        {iter === 0 ? '尚未迭代' : `第 ${iter} 轮覆写同一地址`}
      </text>

      {/* 3 Goroutines on left */}
      {[0, 1, 2].map((gIdx) => {
        const created = iter > gIdx;
        const gx = 34 + gIdx * 112;
        return (
          <g key={gIdx} opacity={created ? 1 : 0.25} className="viz-anim">
            <rect
              x={gx}
              y="188"
              width="102"
              height="82"
              rx="9"
              fill="#FFFFFF"
              stroke={executing ? '#E11D48' : '#FDA4AF'}
              strokeWidth={executing ? 2 : 1.4}
            />
            <text x={gx + 51} y="209" textAnchor="middle" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#0F172A">
              G{gIdx + 1} 闭包
            </text>
            <text x={gx + 51} y="229" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fill="#64748B">
              ptr: 0x...200
            </text>
            <rect
              x={gx + 10}
              y="239"
              width="82"
              height="22"
              rx="5"
              fill={executing ? '#FFE4E6' : '#F8FAFC'}
            />
            <text
              x={gx + 51}
              y="254"
              textAnchor="middle"
              fontFamily={MONO}
              fontSize="11.5"
              fontWeight="700"
              fill={executing ? '#BE123C' : '#94A3B8'}
            >
              {executing ? '输出: "c"' : '待调度...'}
            </text>
            {created && (
              <path
                d={`M ${gx + 51} 188 L ${198} 135`}
                fill="none"
                stroke="#E11D48"
                strokeWidth="1.8"
                strokeDasharray={executing ? undefined : '4 3'}
                markerEnd="url(#m11-range-arrow-rose)"
              />
            )}
          </g>
        );
      })}

      {/* Left result bar */}
      <rect x="34" y="294" width="328" height="64" rx="9" fill="#FFFFFF" stroke="#FECDD3" />
      <text x="48" y="318" fontFamily={SANS} fontSize="12" fontWeight="700" fill="#9F1239">
        最终打印结果
      </text>
      <text x="48" y="342" fontFamily={MONO} fontSize="13.5" fontWeight="700" fill={executing ? '#E11D48' : '#94A3B8'}>
        {executing ? 'c, c, c  (数据竞争 + 经典闭包陷阱!)' : '等待 3 个 Goroutine 执行...'}
      </text>

      {/* Right Column: Go 1.22+ */}
      <rect x="402" y="16" width="360" height="358" rx="12" fill="#ECFDF5" stroke="#A7F3D0" />
      <rect x="414" y="28" width="194" height="24" rx="12" fill="#D1FAE5" />
      <text x="511" y="44" textAnchor="middle" fontFamily={SANS} fontSize="12" fontWeight="700" fill="#047857">
        Go 1.22+：每次迭代独立变量
      </text>
      <text x="418" y="76" fontFamily={MONO} fontSize="11" fill="#065F46">
        每轮分配独立地址 (0x...300 / 310 / 320)
      </text>

      {/* 3 separate variable slots + 3 Goroutines */}
      {[0, 1, 2].map((idx) => {
        const created = iter > idx;
        const gx = 418 + idx * 112;
        const addr = `0x...3${idx}0`;
        return (
          <g key={idx} opacity={created ? 1 : 0.22} className="viz-anim">
            {/* Slot */}
            <rect
              x={gx}
              y="84"
              width="102"
              height="48"
              rx="8"
              fill="#FFFFFF"
              stroke={created ? '#059669' : '#6EE7B7'}
              strokeWidth={iter === idx + 1 ? 2.4 : 1.5}
            />
            <text x={gx + 51} y="103" textAnchor="middle" fontFamily={MONO} fontSize="10" fill="#047857">
              {addr}
            </text>
            <text x={gx + 51} y="122" textAnchor="middle" fontFamily={MONO} fontSize="13" fontWeight="700" fill="#064E3B">
              v{idx} = {vals[idx]}
            </text>

            {/* Arrow */}
            {created && (
              <line
                x1={gx + 51}
                y1="188"
                x2={gx + 51}
                y2="136"
                stroke="#059669"
                strokeWidth="1.9"
                markerEnd="url(#m11-range-arrow-emerald)"
              />
            )}

            {/* Goroutine */}
            <rect
              x={gx}
              y="188"
              width="102"
              height="82"
              rx="9"
              fill="#FFFFFF"
              stroke={executing ? '#059669' : '#6EE7B7'}
              strokeWidth={executing ? 2 : 1.4}
            />
            <text x={gx + 51} y="209" textAnchor="middle" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#0F172A">
              G{idx + 1} 闭包
            </text>
            <text x={gx + 51} y="229" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fill="#64748B">
              ptr: {addr}
            </text>
            <rect
              x={gx + 10}
              y="239"
              width="82"
              height="22"
              rx="5"
              fill={executing ? '#D1FAE5' : '#F8FAFC'}
            />
            <text
              x={gx + 51}
              y="254"
              textAnchor="middle"
              fontFamily={MONO}
              fontSize="11.5"
              fontWeight="700"
              fill={executing ? '#047857' : '#94A3B8'}
            >
              {executing ? `输出: ${vals[idx]}` : '待调度...'}
            </text>
          </g>
        );
      })}

      {/* Right result bar */}
      <rect x="418" y="294" width="328" height="64" rx="9" fill="#FFFFFF" stroke="#A7F3D0" />
      <text x="432" y="318" fontFamily={SANS} fontSize="12" fontWeight="700" fill="#065F46">
        最终打印结果（并发乱序，无重复）
      </text>
      <text x="432" y="342" fontFamily={MONO} fontSize="13.5" fontWeight="700" fill={executing ? '#059669' : '#94A3B8'}>
        {executing ? 'a, b, c (安全隔离，无需 v := v 遮蔽)' : '等待 3 个 Goroutine 执行...'}
      </text>
    </svg>
  );
}

function ValuePassingStage({ step }: { step: number }) {
  // 4 rows: int/struct, string (16B), slice (24B), map (*hmap 8B)
  // step 0: caller memory overview
  // step 1: value copy into callee stack frame
  // step 2: callee mutates -> what happens to caller?
  // step 3: make vs new(T) / Go 1.26 new(expr)
  const copied = step >= 1;
  const mutated = step >= 2;
  const showNewMake = step === 3;

  if (showNewMake) {
    return (
      <svg viewBox="0 0 780 390" role="img" aria-label="new(T)、Go 1.26 new(expr) 与 make 对比">
        <SvgDefs idPrefix="m11-nm" />
        <text x="24" y="34" fontFamily={SANS} fontSize="14" fontWeight="700" fill="#0F172A">
          内存初始化三剑客：new(T) vs Go 1.26 new(expr) vs make(T)
        </text>

        {/* Card 1: new(T) */}
        <rect x="24" y="54" width="232" height="310" rx="12" fill="#F8FAFC" stroke="#CBD5E1" />
        <rect x="38" y="68" width="110" height="24" rx="6" fill="#E0F7FC" />
        <text x="93" y="84" textAnchor="middle" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#007D9C">
          new(int)
        </text>
        <text x="38" y="114" fontFamily={SANS} fontSize="12" fill="#475569">
          分配零值内存，返回 *T 指针
        </text>
        <rect x="44" y="138" width="84" height="44" rx="8" fill="#FFFFFF" stroke="#00ADD8" strokeWidth="1.8" />
        <text x="86" y="157" textAnchor="middle" fontFamily={MONO} fontSize="11" fill="#64748B">p (*int)</text>
        <text x="86" y="173" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#007D9C">0xc0..10</text>
        <line x1="128" y1="160" x2="162" y2="160" stroke="#00ADD8" strokeWidth="2" markerEnd="url(#m11-nm-arrow-cyan)" />
        <rect x="166" y="138" width="72" height="44" rx="8" fill="#E0F7FC" stroke="#00ADD8" />
        <text x="202" y="156" textAnchor="middle" fontFamily={MONO} fontSize="10" fill="#007D9C">零值</text>
        <text x="202" y="174" textAnchor="middle" fontFamily={MONO} fontSize="14" fontWeight="700" fill="#0F172A">0</text>
        <text x="38" y="218" fontFamily={SANS} fontSize="12" fill="#334155">• 适用于任意类型 T</text>
        <text x="38" y="242" fontFamily={SANS} fontSize="12" fill="#334155">• 未逃逸时仍落栈分配</text>
        <text x="38" y="266" fontFamily={SANS} fontSize="12" fill="#E11D48">• new([]int) 返回 nil 切片指针</text>
        <text x="38" y="290" fontFamily={SANS} fontSize="12" fill="#64748B">  (不初始化底层数组)</text>

        {/* Card 2: Go 1.26 new(expr) */}
        <rect x="274" y="54" width="232" height="310" rx="12" fill="#EEF2FF" stroke="#C7D2FE" />
        <rect x="288" y="68" width="150" height="24" rx="6" fill="#4F46E5" />
        <text x="363" y="84" textAnchor="middle" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#FFFFFF">
          Go 1.26: new(42)
        </text>
        <text x="288" y="114" fontFamily={SANS} fontSize="12" fill="#3730A3">
          表达式直建指针，告别临时变量
        </text>
        <rect x="294" y="138" width="84" height="44" rx="8" fill="#FFFFFF" stroke="#4F46E5" strokeWidth="1.8" />
        <text x="336" y="157" textAnchor="middle" fontFamily={MONO} fontSize="11" fill="#64748B">p (*int)</text>
        <text x="336" y="173" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#4F46E5">0xc0..28</text>
        <line x1="378" y1="160" x2="412" y2="160" stroke="#4F46E5" strokeWidth="2" markerEnd="url(#m11-nm-arrow-indigo)" />
        <rect x="416" y="138" width="72" height="44" rx="8" fill="#FFFFFF" stroke="#4F46E5" strokeWidth="1.8" />
        <text x="452" y="156" textAnchor="middle" fontFamily={MONO} fontSize="10" fill="#4F46E5">初值</text>
        <text x="452" y="174" textAnchor="middle" fontFamily={MONO} fontSize="14" fontWeight="700" fill="#312E81">42</text>
        <text x="288" y="218" fontFamily={SANS} fontSize="12" fill="#312E81">• JSON/Proto 可选指针字段神器</text>
        <text x="288" y="242" fontFamily={MONO} fontSize="11" fill="#4338CA">  Age: new(18)</text>
        <text x="288" y="266" fontFamily={MONO} fontSize="11" fill="#4338CA">  OK:  new(true)</text>
        <text x="288" y="294" fontFamily={SANS} fontSize="12" fill="#475569">• 无需再手写 Ptr[T](v) 辅助函数</text>

        {/* Card 3: make(T) */}
        <rect x="524" y="54" width="232" height="310" rx="12" fill="#ECFDF5" stroke="#A7F3D0" />
        <rect x="538" y="68" width="166" height="24" rx="6" fill="#059669" />
        <text x="621" y="84" textAnchor="middle" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#FFFFFF">
          make([]int, 2, 4)
        </text>
        <text x="538" y="114" fontFamily={SANS} fontSize="12" fill="#065F46">
          初始化内部数据结构，返回 T 值本身
        </text>
        <rect x="538" y="138" width="88" height="58" rx="8" fill="#FFFFFF" stroke="#059669" strokeWidth="1.8" />
        <text x="582" y="156" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fill="#047857">slice header</text>
        <text x="582" y="172" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fill="#0F172A">len=2 cap=4</text>
        <text x="582" y="187" textAnchor="middle" fontFamily={MONO} fontSize="10" fill="#059669">ptr ──▶</text>
        <line x1="626" y1="176" x2="648" y2="176" stroke="#059669" strokeWidth="2" markerEnd="url(#m11-nm-arrow-emerald)" />
        <rect x="652" y="146" width="90" height="44" rx="6" fill="#FFFFFF" stroke="#059669" />
        <text x="697" y="172" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#065F46">[0, 0, _, _]</text>
        <text x="538" y="224" fontFamily={SANS} fontSize="12" fill="#064E3B">• 仅限 slice / map / chan 三种</text>
        <text x="538" y="248" fontFamily={SANS} fontSize="12" fill="#064E3B">• 返回可直接使用的非 nil 值</text>
        <text x="538" y="272" fontFamily={SANS} fontSize="12" fill="#064E3B">• 直接就绪底层数组/哈希表/hchan</text>
      </svg>
    );
  }

  const rows = [
    {
      label: 'int / struct',
      size: '完整拷贝',
      callerVal: 'x = 10',
      calleeVal: mutated ? 'x = 99 (仅改副本)' : 'x = 10 (值拷贝)',
      shared: false,
      impact: mutated ? '外部仍为 10（无影响）' : '栈上完整复制字节',
      color: '#4F46E5',
    },
    {
      label: 'string',
      size: '16B 头拷贝',
      callerVal: '{ptr, len=2}',
      calleeVal: mutated ? '{newPtr, len=3}' : '{ptr, len=2}',
      shared: true,
      immutable: true,
      impact: mutated ? '不可变：重赋值改指向，外部不变' : '共享只读 .rodata',
      color: '#00ADD8',
    },
    {
      label: 'slice []int',
      size: '24B 头拷贝',
      callerVal: '{ptr, 2, 4}',
      calleeVal: mutated ? 's[0]=99 (改共享数组)' : '{ptr, 2, 4}',
      shared: true,
      impact: mutated ? '改元素影响外部；扩容后解耦' : '头拷贝，指针共享底层数组',
      color: '#D97706',
    },
    {
      label: 'map[K]V',
      size: '8B 指针拷贝',
      callerVal: '*Map (0x..80)',
      calleeVal: mutated ? 'm["k"]=1 (直写堆表)' : '*Map (0x..80)',
      shared: true,
      impact: mutated ? '增删改直接作用于同一底层表' : '本质传递 *maps.Map 指针值',
      color: '#059669',
    },
  ];

  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="Go 纯值传递全景图">
      <SvgDefs idPrefix="m11-vp" />

      {/* Headers */}
      <text x="120" y="28" textAnchor="middle" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill="#334155">
        调用方 main() 栈帧
      </text>
      <text x="390" y="28" textAnchor="middle" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill="#334155">
        形参 fn() 栈帧（值拷贝）
      </text>
      <text x="646" y="28" textAnchor="middle" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill="#334155">
        共享底层数据 / 结果
      </text>

      {rows.map((r, i) => {
        const y = 44 + i * 84;
        return (
          <g key={r.label}>
            {/* Row bg */}
            <rect x="16" y={y} width="748" height="72" rx="10" fill="#F8FAFC" stroke="#E2E8F0" />
            {/* Caller box */}
            <rect x="28" y={y + 11} width="188" height="50" rx="8" fill="#FFFFFF" stroke={r.color} strokeWidth="1.6" />
            <text x="40" y={y + 31} fontFamily={MONO} fontSize="12" fontWeight="700" fill={r.color}>
              {r.label}
            </text>
            <text x="40" y={y + 50} fontFamily={MONO} fontSize="11.5" fill="#334155">
              {r.callerVal}
            </text>

            {/* Copy arrow */}
            <g opacity={copied ? 1 : 0.25} className="viz-anim">
              <line
                x1="218"
                y1={y + 36}
                x2="282"
                y2={y + 36}
                stroke={r.color}
                strokeWidth="1.8"
                markerEnd="url(#m11-vp-arrow-slate)"
              />
              <text x="250" y={y + 28} textAnchor="middle" fontFamily={SANS} fontSize="10" fontWeight="600" fill="#475569">
                {r.size}
              </text>
            </g>

            {/* Callee box */}
            <g opacity={copied ? 1 : 0.25} className="viz-anim">
              <rect
                x="288"
                y={y + 11}
                width="206"
                height="50"
                rx="8"
                fill={mutated ? '#FFFBEB' : '#FFFFFF'}
                stroke={mutated ? '#D97706' : '#CBD5E1'}
                strokeWidth="1.5"
              />
              <text x="300" y={y + 41} fontFamily={MONO} fontSize="11.5" fontWeight="600" fill="#0F172A">
                {r.calleeVal}
              </text>
            </g>

            {/* Shared data / impact box */}
            <g opacity={copied ? 1 : 0.35} className="viz-anim">
              <line
                x1="496"
                y1={y + 36}
                x2="526"
                y2={y + 36}
                stroke={r.shared ? r.color : '#94A3B8'}
                strokeWidth="1.6"
                strokeDasharray={r.shared ? undefined : '4 3'}
                markerEnd="url(#m11-vp-arrow-slate)"
              />
              <rect
                x="532"
                y={y + 11}
                width="220"
                height="50"
                rx="8"
                fill={mutated ? '#FFFFFF' : '#F1F5F9'}
                stroke={mutated ? r.color : '#CBD5E1'}
                strokeWidth={mutated ? 1.6 : 1.2}
              />
              <text x="544" y={y + 40} fontFamily={SANS} fontSize="11.5" fontWeight="600" fill="#1E293B">
                {r.impact}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

export const module11Basics: ModuleDef = {
  id: '1.1-basics',
  chapter: '第一章 · 基础语法与核心容器',
  code: '1.1',
  title: 'Go 基础语法核心机制',
  shortTitle: '基础语法',
  summary: '直观对比 Go 1.22+ for range 循环变量独立语义、纯值传递全景以及 Go 1.26 new(expr) 与 make 的内存差异。',
  googleDocUrl:
    'https://docs.google.com/document/d/17YxpBt4AwOdQ2DXrVCWSk_oNtKnKpLUXwnEhobMtCfg/edit',
  presets: [
    {
      id: 'range-closure',
      label: 'for range 闭包捕获（1.21 vs 1.22+）',
      shortLabel: 'for range 1.22+',
      subtitle: '为什么老版本打印 c,c,c，而 Go 1.22+ 天然并发安全',
      codeTitle: 'range_closure.go',
      code: [
        'vals := []string{"a", "b", "c"}',
        'var wg sync.WaitGroup',
        'for _, v := range vals {',
        '    // Go <= 1.21: 全程复用同一个 &v',
        '    // Go >= 1.22: 每次迭代创建独立 v',
        '    wg.Go(func() { // Go 1.25+ wg.Go',
        '        fmt.Println(v)',
        '    })',
        '}',
        'wg.Wait()',
      ],
      steps: [
        {
          id: 'setup',
          title: '准备进入 for range 循环',
          badge: '语义对比',
          badgeTone: 'cyan',
          description:
            '遍历包含 3 个元素的切片 vals := []string{"a", "b", "c"}，并在循环体内启动闭包 Goroutine 打印循环变量 v。',
          highlightLines: [1, 2, 3],
          keyInsight: '闭包捕获的是变量的地址（引用），而不是启动瞬间的拷贝值。',
        },
        {
          id: 'iter0',
          title: '第 1 轮迭代：v = "a"',
          badge: '迭代 0',
          badgeTone: 'indigo',
          description:
            '左侧 Go ≤ 1.21 将 "a" 写入唯一变量槽位 0x...200；右侧 Go 1.22+ 为本轮分配独立变量 v0（0x...300），G1 捕获各自的地址。',
          highlightLines: [3, 4, 5, 6],
        },
        {
          id: 'iter1',
          title: '第 2 轮迭代：v = "b"（旧版原地覆写！）',
          badge: '覆写发生',
          badgeTone: 'amber',
          description:
            '左侧同一地址 0x...200 被直接覆盖为 "b"，G1 还没来得及执行，其指向的值已被偷偷改写；右侧新分配独立槽位 0x...310，G1 与 G2 互不干扰。',
          highlightLines: [3, 4, 5, 6],
        },
        {
          id: 'iter2',
          title: '第 3 轮迭代：v = "c"（循环结束）',
          badge: '迭代完成',
          badgeTone: 'amber',
          description:
            '循环瞬间跑完，左侧唯一槽位定格为最终值 "c"，3 个 Goroutine 的指针全部指向 0x...200；右侧 3 个 Goroutine 各自指向独立变量 v0/v1/v2。',
          highlightLines: [3, 6, 9],
        },
        {
          id: 'exec',
          title: 'Goroutine 调度执行与输出结果',
          badge: 'Go 1.22+ 彻底根治',
          badgeTone: 'emerald',
          description:
            '调度器运行 G1/G2/G3：Go ≤ 1.21 全读到 "c"（且并发读写触发 Race）；Go 1.22+ 准确输出 a、b、c（注意 &v 仍是迭代副本地址，不是底层切片元素地址）。',
          highlightLines: [7, 10],
          keyInsight: 'Go 1.22+ 彻底消除了 v := v 手动遮蔽；但若需修改原切片元素，仍应通过索引 vals[i] 操作。',
        },
      ],
      renderStage: (step) => <RangeClosureStage step={step} />,
    },
    {
      id: 'value-passing',
      label: '纯值传递全景 & new(expr) / make',
      shortLabel: '值传递与初始化',
      subtitle: 'Go 只有值传递：为什么改 slice/map 能影响外部，而 string 不会？',
      codeTitle: 'value_passing.go',
      code: [
        'func mutate(x int, s string, sl []int, m map[string]int) {',
        '    x = 99           // 仅改栈上副本',
        '    s = "new"        // 仅改 16B 头指针',
        '    sl[0] = 99       // 经 24B 头指针改共享底层数组',
        '    m["k"] = 1       // 经 *Map 指针改同一堆哈希表',
        '}',
        '// 内存初始化对比',
        'p1 := new(int)          // 返回 *int，指向零值 0',
        'p2 := new(42)           // Go 1.26+ 表达式直建指针 *int',
        's3 := make([]int, 2, 4) // 初始化底层结构，返回 slice 值',
      ],
      steps: [
        {
          id: 'caller',
          title: '调用方栈帧中的 4 类典型变量',
          badge: 'Go 只有值传递',
          badgeTone: 'cyan',
          description:
            'Go 语言中不存在“引用传递”。int/struct 存值本身，string 是 16B 描述符头，slice 是 24B 描述符头，map 本质是 8B 底层结构体指针。',
          highlightLines: [1],
        },
        {
          id: 'copy',
          title: '函数调用瞬间：统一按值拷贝入形参栈帧',
          badge: '按字节复制',
          badgeTone: 'indigo',
          description:
            '调用 mutate() 时，所有参数一律做值拷贝。关键区别在于：string/slice/map 拷贝的描述符内部携带了指向底层数据的指针。',
          highlightLines: [1],
          keyInsight: '无论 string 或 slice 底层有 100MB 还是 10B，传参永远只拷贝 16B / 24B 头部。',
        },
        {
          id: 'mutate',
          title: '函数内修改对调用方的不同影响',
          badge: '副作用边界',
          badgeTone: 'amber',
          description:
            '改 x 仅影响副本；重赋值 s 仅替换形参头指针且底层不可变；改 sl[0] 和 m["k"] 通过共享指针穿透影响外部（但若 sl 发生扩容则与外部解耦）。',
          highlightLines: [2, 3, 4, 5],
        },
        {
          id: 'new-make',
          title: 'new(T)、Go 1.26 new(expr) 与 make(T) 对比',
          badge: 'Go 1.26 新特性',
          badgeTone: 'emerald',
          description:
            'new(T) 分配零值并返回 *T；Go 1.26 新增 new(expr) 直接用表达式初始化并返回指针，彻底告别临时变量；make 专用于 slice/map/chan 并返回可直接使用的非 nil 值本身。',
          highlightLines: [8, 9, 10],
          keyInsight: 'new(T) 并不强制分配在堆上——逃逸分析判定未逃逸时照样分配在栈上！',
        },
      ],
      renderStage: (step) => <ValuePassingStage step={step} />,
    },
  ],
};
