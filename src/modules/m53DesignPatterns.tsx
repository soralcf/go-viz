import { MONO, SANS, SvgDefs } from '../components/SvgHelpers';
import type { ModuleDef } from '../types';

function OptionsOnceStage({ step }: { step: number }) {
  // step 0: Functional Options pipeline NewServer(addr, WithTimeout(5s), WithTLS(cert))
  // step 1: sync.Once / OnceValue double-check hot path + Decorator middleware chain
  const isOnce = step === 1;
  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="Go 函数式选项模式与 sync.OnceValue 单例">
      <SvgDefs idPrefix="m53-dp" />

      {/* Top: Functional Options */}
      <rect x="20" y="18" width="740" height="170" rx="12" fill={!isOnce ? '#F0F9FF' : '#F8FAFC'} stroke={!isOnce ? '#00ADD8' : '#CBD5E1'} strokeWidth={!isOnce ? 2 : 1.3} className="viz-anim" />
      <text x="38" y="42" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill="#007D9C">
        函数式选项模式（Functional Options）— gRPC / Zap / Kratos 标配构造范式
      </text>
      {[
        { x: 38, t: '① 默认配置', v: 's := &Server{Timeout: 3s}', s: '消除零值歧义!', col: '#00ADD8' },
        { x: 244, t: '② WithTimeout(5s)', v: 'func(s *Server) { s.Timeout=5s }', s: '闭包注入按需覆盖', col: '#4F46E5' },
        { x: 486, t: '③ WithTLS(cfg)', v: 'func(s *Server) { s.TLS=cfg }', s: '新增选项 100% 向后兼容', col: '#059669' },
      ].map((b, i) => (
        <g key={b.t}>
          <rect x={b.x} y="58" width={i === 0 ? 186 : i === 1 ? 222 : 254} height="74" rx="9" fill="#FFFFFF" stroke={b.col} strokeWidth="1.6" />
          <text x={b.x + 12} y="80" fontFamily={SANS} fontSize="11.5" fontWeight="700" fill={b.col}>{b.t}</text>
          <text x={b.x + 12} y="102" fontFamily={MONO} fontSize="10.2" fontWeight="700" fill="#0F172A">{b.v}</text>
          <text x={b.x + 12} y="121" fontFamily={SANS} fontSize="10" fill="#64748B">{b.s}</text>
        </g>
      ))}
      <line x1="224" y1="95" x2="240" y2="95" stroke="#64748B" strokeWidth="1.8" markerEnd="url(#m53-dp-arrow-slate)" />
      <line x1="466" y1="95" x2="482" y2="95" stroke="#64748B" strokeWidth="1.8" markerEnd="url(#m53-dp-arrow-slate)" />
      <text x="38" y="162" fontFamily={SANS} fontSize="11.5" fill="#334155">
        破解两大语言特性痛点：Go 无函数默认参数/重载 + 传 Config 结构体时无法区分“调用方显式传 0”还是“未填写”。
      </text>

      {/* Bottom: Singleton (sync.Once / OnceValue) & Go Idiomatic Patterns */}
      <rect x="20" y="206" width="740" height="166" rx="12" fill={isOnce ? '#ECFDF5' : '#F8FAFC'} stroke={isOnce ? '#059669' : '#CBD5E1'} strokeWidth={isOnce ? 2 : 1.3} className="viz-anim" />
      <text x="38" y="232" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill="#065F46">
        Go 轻量化 GoF 模式：组合 + 小接口 + 一等函数（告别冗重类继承层次）
      </text>
      {[
        { x: 38, t: '单例：sync.OnceValue', s1: 'Go 1.21+ 泛型懒加载单例', s2: 'atomic 快路径内联 (panic 也置位!)', col: '#059669' },
        { x: 278, t: '装饰器：HTTP 中间件', s1: 'func(http.Handler) http.Handler', s2: '同接口链式包裹做鉴权/限流/日志', col: '#4F46E5' },
        { x: 518, t: '策略 & 模板方法', s1: '无状态策略直接传 func', s2: '模板方法显式传接口给骨架函数', col: '#D97706' },
      ].map((c) => (
        <g key={c.t}>
          <rect x={c.x} y="248" width="224" height="78" rx="9" fill="#FFFFFF" stroke={c.col} strokeWidth="1.6" />
          <text x={c.x + 12} y="272" fontFamily={MONO} fontSize="11" fontWeight="700" fill={c.col}>{c.t}</text>
          <text x={c.x + 12} y="295" fontFamily={SANS} fontSize="10.8" fill="#0F172A">{c.s1}</text>
          <text x={c.x + 12} y="315" fontFamily={SANS} fontSize="10.2" fill="#475569">{c.s2}</text>
        </g>
      ))}
      <text x="38" y="354" fontFamily={SANS} fontSize="11.2" fill="#065F46">
        避坑：Go 匿名内嵌没有传统 OOP 虚方法重写，实现模板方法模式须将子步骤接口作为参数传入公共骨架函数 RunCook(c Cooker)。
      </text>
    </svg>
  );
}

export const module53DesignPatterns: ModuleDef = {
  id: '5.3-design-patterns',
  chapter: '第五章 · 工程实践、Web 与微服务生态',
  code: '5.3',
  title: 'Go 常用设计模式（轻量化范式）',
  shortTitle: '设计模式',
  summary: '可视化函数式选项模式（Functional Options）、Go 1.21+ sync.OnceValue 懒加载单例与 Go 组合/函数式适配范式。',
  googleDocUrl:
    'https://docs.google.com/document/d/19TaYQWTu91vxeXYpjocMX45-apmFIAjopCU-FS-Asao/edit',
  presets: [
    {
      id: 'options-once',
      label: 'Functional Options & sync.OnceValue 单例范式',
      shortLabel: '选项与单例模式',
      subtitle: 'Go 如何靠结构体组合、隐式小接口与一等函数极大简化传统 GoF 设计模式',
      codeTitle: 'functional_options.go',
      code: [
        'type Option func(*Server)',
        'func WithTimeout(d time.Duration) Option {',
        '    return func(s *Server) { s.Timeout = d }',
        '}',
        'func NewServer(addr string, opts ...Option) *Server {',
        '    s := &Server{Addr: addr, Timeout: 3 * time.Second}',
        '    for _, opt := range opts { opt(s) }',
        '    return s',
        '}',
        'var getCfg = sync.OnceValue(loadConfig) // Go 1.21+ 懒单例',
      ],
      steps: [
        {
          id: 'options',
          title: 'Functional Options：优雅默认值 + 永久 API 向后兼容',
          badge: 'Go 标配构造范式',
          badgeTone: 'cyan',
          description:
            '先在构造函数中填充合理默认值，再遍历应用可选的 Option 闭包列表；新增配置项只需加一个 WithXxx 函数，现有调用方一行代码都不用改。',
          highlightLines: [1, 2, 3, 4, 5, 6, 7, 8, 9],
          keyInsight: '工厂模式在 Go 中同样极简：闭包高阶函数 NewPersonFactory(age) 即可轻量实现工厂方法。',
        },
        {
          id: 'once',
          title: 'sync.OnceValue 单例与无继承组合范式',
          badge: 'Go 1.21+ 泛型单例',
          badgeTone: 'emerald',
          description:
            'sync.Once 拆出热路径 atomic.Uint32 内联检查与慢路径 doSlow，Go 1.21+ 直接提供泛型 sync.OnceValue/OnceValues；注意初始化期间 panic 也会置位不重试。',
          highlightLines: [10],
          keyInsight: 'Go 中无状态策略直接传函数类型，有状态策略抽小接口；中间件用 func(Handler) Handler 装饰器链式叠加。',
        },
      ],
      renderStage: (step) => <OptionsOnceStage step={step} />,
    },
  ],
};
