import { MONO, SANS, SvgDefs } from '../components/SvgHelpers';
import type { ModuleDef } from '../types';

function SynctestMockStage({ step }: { step: number }) {
  // step 0: Go 1.25+ testing/synctest virtual clock bubble (5s timeout test finishes in 0ms deterministically!)
  // step 1: Test double pyramid: Table-Driven + gomock (go.uber.org/mock) + httptest/sqlmock + b.Loop()
  const isMock = step === 1;
  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="Go 1.25+ testing/synctest 虚拟时钟与 Mock 分层">
      <SvgDefs idPrefix="m52-st" />

      {/* Top: synctest Bubble */}
      <rect x="20" y="18" width="740" height="172" rx="12" fill={!isMock ? '#EEF2FF' : '#F8FAFC'} stroke={!isMock ? '#4F46E5' : '#CBD5E1'} strokeWidth={!isMock ? 2 : 1.3} className="viz-anim" />
      <text x="38" y="42" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill="#3730A3">
        Go 1.25 GA：testing/synctest 虚拟时钟隔离气泡（彻底终结 flaky 并发超时测试！）
      </text>

      <rect x="38" y="56" width="212" height="116" rx="9" fill="#FFF1F2" stroke="#FDA4AF" />
      <text x="52" y="78" fontFamily={SANS} fontSize="11.5" fontWeight="700" fill="#BE123C">传统真实时钟痛点</text>
      <text x="52" y="102" fontFamily={MONO} fontSize="10.8" fill="#881337">time.Sleep(5 * time.Second)</text>
      <text x="52" y="124" fontFamily={SANS} fontSize="10.8" fill="#475569">• 单测干等 5 秒拖慢 CI</text>
      <text x="52" y="144" fontFamily={SANS} fontSize="10.8" fill="#475569">• CI 机器一卡顿就偶发失败</text>

      <line x1="252" y1="114" x2="282" y2="114" stroke="#4F46E5" strokeWidth="2.2" markerEnd="url(#m52-st-arrow-indigo)" />

      <rect x="288" y="56" width="454" height="116" rx="9" fill="#FFFFFF" stroke="#4F46E5" strokeWidth="1.8" />
      <text x="304" y="78" fontFamily={MONO} fontSize="11.8" fontWeight="700" fill="#3730A3">
        synctest.Test(t, func(t *testing.T) {`{ ... }`}) 隔离气泡
      </text>
      <text x="304" y="102" fontFamily={SANS} fontSize="11.2" fill="#0F172A">
        ① 气泡内所有协程共享独立虚拟时钟（起始 2000-01-01）
      </text>
      <text x="304" y="123" fontFamily={SANS} fontSize="11.2" fill="#0F172A">
        ② 当气泡内全部 Goroutine 均处于 durably blocked 时，虚拟时钟瞬间跳进 5s！
      </text>
      <text x="304" y="144" fontFamily={SANS} fontSize="11.2" fontWeight="700" fill="#059669">
        ③ 5 秒超时逻辑在 0.1ms 内 100% 确定性跑完；Go 1.27 连 httptest.NewTestServer 也已原生适配！
      </text>
      <text x="304" y="164" fontFamily={MONO} fontSize="10.2" fill="#4338CA">
        synctest.Wait() 精准等待所有子协程进入阻塞态后再断言
      </text>

      {/* Bottom: Testing & Mocking Stack */}
      <rect x="20" y="206" width="740" height="166" rx="12" fill={isMock ? '#ECFDF5' : '#F8FAFC'} stroke={isMock ? '#059669' : '#CBD5E1'} strokeWidth={isMock ? 2 : 1.3} className="viz-anim" />
      <text x="38" y="232" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill="#065F46">
        Go 工程测试与打桩分层选型（CI 必开 go test -race）
      </text>
      {[
        { x: 38, t: 'Table-Driven + 现代 API', s1: 't.Run + t.Parallel(1.22安全)', s2: '1.24 b.Loop() / t.Context()', col: '#00ADD8' },
        { x: 278, t: '依赖注入 + uber/mock', s1: '替代归档 golang/mock', s2: '接口契约行为验证首选', col: '#059669' },
        { x: 518, t: 'HTTP/SQL & 遗留兜底', s1: 'httptest + go-sqlmock', s2: 'gomonkey 仅作遗留兜底', col: '#D97706' },
      ].map((c) => (
        <g key={c.t}>
          <rect x={c.x} y="248" width="224" height="78" rx="9" fill="#FFFFFF" stroke={c.col} strokeWidth="1.6" />
          <text x={c.x + 12} y="272" fontFamily={MONO} fontSize="11.2" fontWeight="700" fill={c.col}>{c.t}</text>
          <text x={c.x + 12} y="295" fontFamily={SANS} fontSize="11" fill="#0F172A">{c.s1}</text>
          <text x={c.x + 12} y="315" fontFamily={SANS} fontSize="10.8" fill="#475569">{c.s2}</text>
        </g>
      ))}
      <text x="38" y="354" fontFamily={SANS} fontSize="11.2" fill="#065F46">
        区分：Stub 只模拟返回值（状态验证），Mock 额外断言调用次数/参数/顺序（行为验证）；gomonkey 改机器码非线程安全且 ARM64 W^X 受限。
      </text>
    </svg>
  );
}

export const module52Testing: ModuleDef = {
  id: '5.2-testing',
  chapter: '第五章 · 工程实践、Web 与微服务生态',
  code: '5.2',
  title: 'Go 单元测试、synctest 与 Mock',
  shortTitle: '单元测试与Mock',
  summary: '演示 Go 1.25+ testing/synctest 虚拟时钟如何零等待测并发超时，以及 b.Loop()、uber/mock 与分层打桩选型。',
  googleDocUrl:
    'https://docs.google.com/document/d/1d5tSJV7XmNJ-HDWvoAPvKXkD7HWTffg5oREmq8Oc2AY/edit',
  presets: [
    {
      id: 'synctest-mock',
      label: 'Go 1.25+ testing/synctest 虚拟时钟 & Mock 分层',
      shortLabel: 'synctest & Mock',
      subtitle: '为什么不再需要 time.Sleep 赌运气，以及接口 Mock 与 Monkey 打桩的边界',
      codeTitle: 'synctest_demo_test.go',
      code: [
        'func TestTimeoutFast(t *testing.T) {',
        '    synctest.Test(t, func(t *testing.T) { // 虚拟时钟气泡',
        '        ctx, cancel := context.WithTimeout(t.Context(), 5*time.Second)',
        '        defer cancel()',
        '        time.Sleep(5 * time.Second) // 0ms 瞬间推进虚拟时钟!',
        '        synctest.Wait()',
        '        if ctx.Err() != context.DeadlineExceeded { t.Fatal("fail") }',
        '    })',
        '}',
        '// Go 1.24 基准测试新写法：for b.Loop() { doWork() }',
      ],
      steps: [
        {
          id: 'synctest',
          title: 'testing/synctest 虚拟时钟气泡：0ms 确定性测试并发超时',
          badge: 'Go 1.25 GA',
          badgeTone: 'indigo',
          description:
            'synctest.Test 在隔离气泡内接管时间与协程阻塞状态：一旦所有协程都进入阻塞，虚拟时钟立即快进到下一个定时事件，5 秒超时单测不到 1 毫秒跑完！',
          highlightLines: [1, 2, 3, 4, 5, 6, 7, 8, 9],
          keyInsight: 'Go 1.27 连 httptest.NewTestServer 也已适配 synctest；Go 1.24 起基准测试改用 b.Loop() 防死代码消除。',
        },
        {
          id: 'mock',
          title: 'Table-Driven + uber/mock + httptest/sqlmock 分层选型',
          badge: '打桩体系',
          badgeTone: 'emerald',
          description:
            '常规业务用表驱动 + testify/cmp.Diff；外部依赖通过接口注入 + go.uber.org/mock（替代归档的 golang/mock）验证契约；HTTP/SQL 分别配 httptest 与 go-sqlmock。',
          highlightLines: [10],
          keyInsight: 'CI 流水线务必默认开启 go test -race，并善用 xxx_test 黑盒测试包防止循环依赖与过度耦合内部实现。',
        },
      ],
      renderStage: (step) => <SynctestMockStage step={step} />,
    },
  ],
};
