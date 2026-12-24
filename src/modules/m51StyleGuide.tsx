import { MONO, SANS, SvgDefs } from '../components/SvgHelpers';
import type { ModuleDef } from '../types';

function ErrorPanicFlowStage({ step }: { step: number }) {
  // step 0: Error wrapping tree (%w + errors.Join) & errors.Is / errors.As traversal
  // step 1: panic / recover boundary + modern static toolchain (gofmt -> go vet -> go fix 1.27 -> golangci-lint v2)
  const isToolchain = step === 1;
  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="Go 错误包装树与现代静态检查工具链">
      <SvgDefs idPrefix="m51-err" />

      {/* Top: Error Wrapping Tree */}
      <rect x="20" y="18" width="740" height="170" rx="12" fill={!isToolchain ? '#F0F9FF' : '#F8FAFC'} stroke={!isToolchain ? '#00ADD8' : '#CBD5E1'} strokeWidth={!isToolchain ? 2 : 1.3} className="viz-anim" />
      <text x="38" y="42" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill="#007D9C">
        现代 Go 错误处理链：fmt.Errorf("%w") / errors.Join 多路包装与 errors.Is / As 解包
      </text>

      {[
        { x: 38, t: 'DAO 层根因', v: 'sql.ErrNoRows', s: '哨兵错误 / 自定义结构体', col: '#E11D48' },
        { x: 230, t: 'Service 层包装', v: 'fmt.Errorf("user %d: %w")', s: '保留上下文不丢根因', col: '#4F46E5' },
        { x: 452, t: 'Handler 层判定', v: 'errors.Is(err, ErrNoRows)', s: '穿透包装树 → 返回 404!', col: '#059669' },
      ].map((b, i) => (
        <g key={b.t}>
          <rect x={b.x} y="58" width={i === 0 ? 168 : i === 1 ? 198 : 288} height="68" rx="9" fill="#FFFFFF" stroke={b.col} strokeWidth="1.6" />
          <text x={b.x + 12} y="80" fontFamily={SANS} fontSize="11.5" fontWeight="700" fill={b.col}>{b.t}</text>
          <text x={b.x + 12} y="100" fontFamily={MONO} fontSize="10.8" fontWeight="700" fill="#0F172A">{b.v}</text>
          <text x={b.x + 12} y="117" fontFamily={SANS} fontSize="10" fill="#64748B">{b.s}</text>
        </g>
      ))}
      <line x1="206" y1="92" x2="226" y2="92" stroke="#64748B" strokeWidth="1.8" markerEnd="url(#m51-err-arrow-slate)" />
      <line x1="428" y1="92" x2="448" y2="92" stroke="#64748B" strokeWidth="1.8" markerEnd="url(#m51-err-arrow-slate)" />

      <text x="38" y="156" fontFamily={SANS} fontSize="11.5" fill="#334155">
        规范铁律：error 居末位、文案小写无标点、独立早返回；panic 仅限启动强依赖/MustXxx，recover 仅限框架边界！
      </text>
      <text x="38" y="175" fontFamily={SANS} fontSize="11" fill="#BE123C" fontWeight="600">
        勿用 log.Fatal 替代错误返回（底层调用 os.Exit(1) 直接跳过所有 defer 且不打印调用栈）。
      </text>

      {/* Bottom: Modern Go 1.27 Quality Pipeline */}
      <rect x="20" y="206" width="740" height="166" rx="12" fill={isToolchain ? '#ECFDF5' : '#F8FAFC'} stroke={isToolchain ? '#059669' : '#CBD5E1'} strokeWidth={isToolchain ? 2 : 1.3} className="viz-anim" />
      <text x="38" y="232" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill="#065F46">
        Go 1.27 现代静态检查流水线（已彻底废弃 golint · go.mod tool 指令锁版本）
      </text>

      {[
        { x: 38, t: 'gofmt / goimports', s1: '强制格式化对齐', s2: '标准→三方→内部→匿名', col: '#00ADD8' },
        { x: 218, t: 'go vet (1.27)', s1: 'copylocks / waitgroup', s2: 'go test 内置 stdversion', col: '#4F46E5' },
        { x: 398, t: 'go fix (1.26~1.27)', s1: '重写增强自动迁移', s2: 'atomictypes / embedlit', col: '#059669' },
        { x: 578, t: 'golangci-lint v2', s1: 'staticcheck / revive', s2: 'errcheck / bodyclose', col: '#D97706' },
      ].map((c, i) => (
        <g key={c.t}>
          <rect x={c.x} y="248" width="164" height="74" rx="9" fill="#FFFFFF" stroke={c.col} strokeWidth="1.6" />
          <text x={c.x + 82} y="271" textAnchor="middle" fontFamily={MONO} fontSize="11" fontWeight="700" fill={c.col}>{c.t}</text>
          <text x={c.x + 82} y="293" textAnchor="middle" fontFamily={SANS} fontSize="10.5" fill="#0F172A">{c.s1}</text>
          <text x={c.x + 82} y="311" textAnchor="middle" fontFamily={MONO} fontSize="9.8" fill="#64748B">{c.s2}</text>
          {i < 3 && <line x1={c.x + 165} y1="285" x2={c.x + 178} y2="285" stroke="#64748B" strokeWidth="1.8" markerEnd="url(#m51-err-arrow-slate)" />}
        </g>
      ))}
      <text x="38" y="352" fontFamily={SANS} fontSize="11.2" fill="#065F46">
        命名与复杂度红线：禁 util/common 垃圾桶包、Getter 不加 Get、函数参数 ≤5 个且 slice/map/chan/interface 禁传指针、单函数 ≤80 行。
      </text>
    </svg>
  );
}

export const module51StyleGuide: ModuleDef = {
  id: '5.1-style-guide',
  chapter: '第五章 · 工程实践、Web 与微服务生态',
  code: '5.1',
  title: 'Go 编码规范与现代质量门禁',
  shortTitle: '编码规范',
  summary: '梳理错误包装解包链（%w/Is/As）、panic/recover 边界以及 Go 1.27 静态检查工具链流水线。',
  googleDocUrl:
    'https://docs.google.com/document/d/1dNNTAiGRE5qTBLo6oG75wFl9rBBc39G2yeCc_GNtLpU/edit',
  presets: [
    {
      id: 'error-panic-flow',
      label: '错误包装解包链 & Go 1.27 静态检查流水线',
      shortLabel: '错误链与工具链',
      subtitle: '工业级 Go 代码的错误处理边界与自动化代码质量门禁',
      codeTitle: 'style_errors.go',
      code: [
        'if err := repo.Find(ctx, id); err != nil {',
        '    return nil, fmt.Errorf("load user %d: %w", id, err)',
        '}',
        '// 调用方精准解包，绝不用 err.Error() 字符串匹配：',
        'if errors.Is(err, sql.ErrNoRows) {',
        '    return ErrNotFound',
        '}',
        '// CI 质量门禁：gofmt → go vet → go fix → golangci-lint v2',
      ],
      steps: [
        {
          id: 'errors',
          title: '错误包装链（%w / errors.Join）与 Is/As 精准判定',
          badge: '显式错误值',
          badgeTone: 'cyan',
          description:
            '每层附加业务上下文并用 %w 保留原始根因；上游通过 errors.Is/As 穿透整棵错误树匹配目标错误，避免暴露内部实现细节或依赖易碎的字符串比对。',
          highlightLines: [1, 2, 3, 4, 5, 6, 7],
          keyInsight: '先判 err 再注册 defer（防止对 nil 资源调用 Close）；单行 import 按标准→三方→内部→匿名四组排序。',
        },
        {
          id: 'toolchain',
          title: 'Go 1.27 现代静态检查工具链与工程红线',
          badge: 'CI 自动化门禁',
          badgeTone: 'emerald',
          description:
            '统一使用 gofmt/goimports + go vet（1.27 内置 stdversion）+ go fix（1.26~1.27 自动现代化迁移）+ golangci-lint v2，并通过 go.mod tool 指令锁死版本。',
          highlightLines: [8],
          keyInsight: '保持短小函数（≤80 行、嵌套 ≤4 层）、Go Doc 导出注释以符号名开头、必提交 go.sum。',
        },
      ],
      renderStage: (step) => <ErrorPanicFlowStage step={step} />,
    },
  ],
};
