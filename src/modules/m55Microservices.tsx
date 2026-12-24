import { MONO, SANS, SvgDefs } from '../components/SvgHelpers';
import type { ModuleDef } from '../types';

function SreBreakerStage({ step }: { step: number }) {
  // Google SRE Adaptive Circuit Breaker (core of go-zero & Kratos v3!)
  // P(drop) = max(0, (requests - K * accepts) / (requests + 1))
  // step 0: Healthy traffic (requests=100, accepts=98, K=1.5 -> K*accepts=147 > 100 -> dropProb=0%)
  // step 1: Downstream degrades (requests=100, accepts=40, K=1.5 -> (100-60)/101 = 39.6% adaptive shedding!)
  // step 2: Framework architecture comparison (go-zero vs Kratos v3 vs Kitex)
  const degraded = step === 1;
  const compare = step === 2;

  if (compare) {
    return (
      <svg viewBox="0 0 780 390" role="img" aria-label="Go 主流微服务框架全景对比">
        <SvgDefs idPrefix="m55-cmp" />
        <text x="24" y="34" fontFamily={SANS} fontSize="13.5" fontWeight="700" fill="#0F172A">
          现代 Go 微服务框架选型决策全景（主流收敛于 go-zero 与 Kratos v3）
        </text>
        {[
          {
            x: 22,
            name: 'go-zero (v1.10~1.11)',
            tag: 'CNCF · 工具大于约定',
            p1: 'goctl 一键生成 rest/zrpc/缓存Model',
            p2: '内置 SRE 熔断、CPU 降载、Redis 限流',
            p3: '适合：追求开箱治理与极速交付',
            col: '#00ADD8',
            bg: '#F0F9FF',
          },
          {
            x: 274,
            name: 'Kratos v3',
            tag: '轻量可插拔 · Proto-First',
            p1: '单份 .proto 同时生 HTTP/gRPC 与错误码',
            p2: 'Clean Architecture + Wire + log/slog',
            p3: '适合：重视标准库契约与长期演进',
            col: '#4F46E5',
            bg: '#EEF2FF',
          },
          {
            x: 526,
            name: 'Kitex / Dubbo-go',
            tag: '特定极致场景补充',
            p1: 'Kitex：Netpoll + 极致 RPC 吞吐',
            p2: 'Dubbo-go / TarsGo：跨生态互通',
            p3: '单体/纯 HTTP 直选 Gin 或 net/http',
            col: '#059669',
            bg: '#ECFDF5',
          },
        ].map((fw) => (
          <g key={fw.name}>
            <rect x={fw.x} y="54" width="232" height="236" rx="12" fill={fw.bg} stroke={fw.col} strokeWidth="1.7" />
            <text x={fw.x + 14} y="82" fontFamily={MONO} fontSize="12.5" fontWeight="800" fill={fw.col}>{fw.name}</text>
            <rect x={fw.x + 14} y="92" width="160" height="20" rx="5" fill={fw.col} />
            <text x={fw.x + 94} y="106" textAnchor="middle" fontFamily={SANS} fontSize="10" fontWeight="700" fill="#FFFFFF">{fw.tag}</text>
            <text x={fw.x + 14} y="140" fontFamily={SANS} fontSize="11.2" fill="#0F172A">• {fw.p1}</text>
            <text x={fw.x + 14} y="170" fontFamily={SANS} fontSize="11.2" fill="#0F172A">• {fw.p2}</text>
            <rect x={fw.x + 14} y="206" width="204" height="68" rx="8" fill="#FFFFFF" stroke={fw.col} />
            <text x={fw.x + 24} y="232" fontFamily={SANS} fontSize="11.2" fontWeight="700" fill={fw.col}>选型建议</text>
            <text x={fw.x + 24} y="256" fontFamily={SANS} fontSize="10.8" fill="#334155">{fw.p3}</text>
          </g>
        ))}
        <rect x="22" y="308" width="736" height="62" rx="10" fill="#FFFBEB" stroke="#FDE68A" />
        <text x="40" y="335" fontFamily={SANS} fontSize="12" fontWeight="700" fill="#92400E">
          架构铁律：避免为了微服务而过度分布式化——单体或中小并发直接用 Gin / Go 1.22+ net/http，复杂度最低！
        </text>
        <text x="40" y="356" fontFamily={SANS} fontSize="11" fill="#78350F">
          go-kit（样板代码多）、go-micro / Jupiter 社区活跃度已趋弱，新项目优先在 go-zero 与 Kratos v3 之间抉择。
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="Google SRE 自适应熔断器与请求治理流水线">
      <SvgDefs idPrefix="m55-sre" />

      {/* Top Formula Banner */}
      <rect x="22" y="16" width="736" height="72" rx="11" fill={degraded ? '#FFF1F2' : '#F0F9FF'} stroke={degraded ? '#E11D48' : '#00ADD8'} strokeWidth="1.8" className="viz-anim" />
      <text x="40" y="40" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill={degraded ? '#BE123C' : '#007D9C'}>
        Google SRE 客户端自适应熔断算法（go-zero &amp; Kratos v3 内核共用的核心稳定性防线）
      </text>
      <text x="40" y="68" fontFamily={MONO} fontSize="12.5" fontWeight="800" fill="#0F172A">
        P(drop) = max(0, (requests - K × accepts) / (requests + 1))   ·  K = 1.5
      </text>

      {/* Pipeline 4 boxes */}
      {[
        { x: 22, t: '① 超时级联', s1: 'Context 剩余时间透传', s2: '防雪崩积压', col: '#00ADD8' },
        { x: 208, t: '② 自适应降载/限流', s1: 'CPU > 90% 触发降载', s2: 'Redis Lua 分布式限流', col: '#4F46E5' },
        { x: 394, t: '③ SRE 自适应熔断', s1: degraded ? '丢弃率 39.6% 保护下游!' : '健康：丢弃率 0%', s2: '保留探活自动平滑恢复', col: degraded ? '#E11D48' : '#059669' },
        { x: 580, t: '④ 下游 RPC/DB', s1: degraded ? '超时率飙升 (accepts=40)' : '正常响应 (accepts=98)', s2: 'P99 延迟受控', col: degraded ? '#D97706' : '#059669' },
      ].map((b, i) => (
        <g key={b.t}>
          <rect x={b.x} y="106" width="174" height="92" rx="10" fill="#FFFFFF" stroke={b.col} strokeWidth={i === 2 ? 2.2 : 1.5} className="viz-anim" />
          <text x={b.x + 87} y="131" textAnchor="middle" fontFamily={SANS} fontSize="12" fontWeight="700" fill={b.col}>{b.t}</text>
          <text x={b.x + 87} y="156" textAnchor="middle" fontFamily={SANS} fontSize="10.8" fontWeight="600" fill="#0F172A">{b.s1}</text>
          <text x={b.x + 87} y="178" textAnchor="middle" fontFamily={SANS} fontSize="10.2" fill="#64748B">{b.s2}</text>
          {i < 3 && <line x1={b.x + 176} y1="152" x2={b.x + 188} y2="152" stroke="#64748B" strokeWidth="1.8" markerEnd="url(#m55-sre-arrow-slate)" />}
        </g>
      ))}

      {/* Bottom: Numerical calculation panel */}
      <rect x="22" y="218" width="736" height="154" rx="12" fill={degraded ? '#FFFBEB' : '#ECFDF5'} stroke={degraded ? '#F59E0B' : '#6EE7B7'} strokeWidth="1.6" className="viz-anim" />
      <text x="40" y="246" fontFamily={SANS} fontSize="13" fontWeight="700" fill={degraded ? '#92400E' : '#065F46'}>
        {degraded
          ? '故障演练：滑动窗口 requests = 100，下游成功 accepts = 40（K = 1.5）'
          : '健康态演示：滑动窗口 requests = 100，下游成功 accepts = 98（K = 1.5）'}
      </text>
      <text x="40" y="278" fontFamily={MONO} fontSize="13" fontWeight="700" fill="#0F172A">
        {degraded
          ? 'P(drop) = (100 - 1.5 × 40) / 101 = 40 / 101 ≈ 39.6% 本地快速失败！'
          : 'P(drop) = max(0, (100 - 1.5 × 98) / 101) = max(0, -47/101) = 0% 全量放行'}
      </text>
      <text x="40" y="312" fontFamily={SANS} fontSize="11.5" fill="#334155">
        相比传统“全开/全闭/半开”三态熔断器（Hystrix），Google SRE 概率自适应熔断不需要硬切 100% 流量，
      </text>
      <text x="40" y="336" fontFamily={SANS} fontSize="11.5" fill="#334155">
        按失败比例平滑拒绝多余流量并天然持续放行少量探活请求，下游恢复瞬间 accepts 回升，丢弃率自动平滑归零！
      </text>
    </svg>
  );
}

export const module55Microservices: ModuleDef = {
  id: '5.5-microservices',
  chapter: '第五章 · 工程实践、Web 与微服务生态',
  code: '5.5',
  title: 'Go 微服务治理与生态选型',
  shortTitle: '微服务生态',
  summary: '动态演练 Google SRE 自适应熔断公式与请求治理流水线，并全景对比 go-zero、Kratos v3 与 Kitex 选型边界。',
  googleDocUrl:
    'https://docs.google.com/document/d/1iKcY2fI4fEyr0GZhvVDWIlWqsFcOSCWyXllx8a5CEKI/edit',
  presets: [
    {
      id: 'sre-breaker',
      label: 'Google SRE 自适应熔断器 & 框架选型全景',
      shortLabel: 'SRE 熔断与选型',
      subtitle: 'go-zero 与 Kratos v3 共同采用的平滑概率熔断算法与工程架构抉择',
      codeTitle: 'sre_breaker.go',
      code: [
        '// Google SRE 自适应熔断核心判定（滑动窗口统计）',
        'func (b *Breaker) Allow() error {',
        '    reqs, accepts := b.window.Summary()',
        '    dropRatio := (float64(reqs) - b.k*float64(accepts)) / float64(reqs+1)',
        '    if dropRatio > 0 && rand.Float64() < dropRatio {',
        '        return ErrServiceUnavailable // 本地快速失败防雪崩',
        '    }',
        '    return nil',
        '}',
      ],
      steps: [
        {
          id: 'healthy',
          title: '健康态：K × accepts 覆盖总请求，丢弃率严格为 0%',
          badge: '全量放行',
          badgeTone: 'emerald',
          description:
            'K（通常取 1.5~2.0）为容忍系数：当下游成功率高（98/100），1.5×98=147 远大于 100，分子为负，熔断器零损耗全量放行。',
          highlightLines: [2, 3, 4, 8],
          keyInsight: 'K 越小熔断越激进、保护越快；K 越大容忍偶发抖动能力越强。',
        },
        {
          id: 'degrade',
          title: '故障降级：成功率骤降，概率平滑拒绝 39.6% 保护下游！',
          badge: '平滑自适应削峰',
          badgeTone: 'rose',
          description:
            '当 accepts 跌至 40 时，计算丢弃概率为 39.6%，本地直接快速失败减轻下游压力，同时天然放行剩余流量作为持续探活，故障恢复即自动回落。',
          highlightLines: [4, 5, 6],
          keyInsight: '配合 Context 超时级联与 CPU 自适应降载，构成完整的微服务稳定性三件套。',
        },
        {
          id: 'compare',
          title: '开源生态选型：go-zero vs Kratos v3 vs Kitex',
          badge: '选型决策矩阵',
          badgeTone: 'indigo',
          description:
            '追求强约束、goctl 代码生成与开箱治理选 go-zero；重视轻量可插拔、单 Proto 双协议与标准库 log/slog 选 Kratos v3；纯 HTTP 业务直接选 Gin/net/http。',
          highlightLines: [1],
          keyInsight: 'Kratos v3 已全面迁至标准库 log/slog 并内化 SRE 熔断器；go-zero v1.11 新增 K8s EndpointSlice 与 MCP 集成。',
        },
      ],
      renderStage: (step) => <SreBreakerStage step={step} />,
    },
  ],
};
