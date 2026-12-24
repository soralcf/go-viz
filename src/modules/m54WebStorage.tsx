import { MONO, SANS, SvgDefs } from '../components/SvgHelpers';
import type { ModuleDef } from '../types';

function GinOnionStage({ step }: { step: number }) {
  // step 0: Request enters Logger -> Auth -> Handler (c.Next() pushes down stack index++)
  // step 1: Response unwinds Handler -> Auth(after) -> Logger(latency)
  // step 2: Auth failure calls c.Abort() (sets index = abortIndex 63) + MUST return!
  const unwinding = step === 1;
  const aborted = step === 2;

  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="Gin 洋葱中间件模型与 c.Abort 熔断轨迹">
      <SvgDefs idPrefix="m54-gin" />

      {/* Onion nested layers */}
      <rect x="24" y="18" width="732" height="256" rx="14" fill="#F0F9FF" stroke="#00ADD8" strokeWidth="2" />
      <text x="42" y="42" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#007D9C">
        Layer 0 · Logger()（idx=0）— 记录请求开始 / 统计耗时与状态码
      </text>

      <rect x="60" y="56" width="660" height="196" rx="12" fill={aborted ? '#FFF1F2' : '#EEF2FF'} stroke={aborted ? '#E11D48' : '#4F46E5'} strokeWidth={aborted ? 2.4 : 1.8} className="viz-anim" />
      <text x="78" y="80" fontFamily={MONO} fontSize="12" fontWeight="700" fill={aborted ? '#BE123C' : '#3730A3'}>
        Layer 1 · AuthJWT()（idx=1）— {aborted ? '鉴权失败 → c.Abort() 将 idx 置 63 + return!' : '校验 Token → 调用 c.Next() 进入内层'}
      </text>

      <rect
        x="110"
        y="98"
        width="560"
        height="130"
        rx="10"
        fill={aborted ? '#F1F5F9' : '#ECFDF5'}
        stroke={aborted ? '#94A3B8' : '#059669'}
        strokeDasharray={aborted ? '6 4' : undefined}
        strokeWidth="1.8"
        className="viz-anim"
      />
      <text x="390" y="132" textAnchor="middle" fontFamily={MONO} fontSize="13.5" fontWeight="800" fill={aborted ? '#64748B' : '#047857'}>
        {aborted ? 'Layer 2 · GetUserHandler() — 已被跳过不执行!' : 'Layer 2 · GetUserHandler()（idx=2 核心业务）'}
      </text>

      {/* Flow arrows */}
      {!aborted ? (
        <g>
          <rect x="148" y="152" width="212" height="52" rx="8" fill="#FFFFFF" stroke="#00ADD8" strokeWidth={!unwinding ? 2.2 : 1.2} />
          <text x="254" y="174" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#007D9C">
            ① 请求穿透（c.Next()）
          </text>
          <text x="254" y="194" textAnchor="middle" fontFamily={SANS} fontSize="10.5" fill="#475569">
            Logger前 → Auth前 → Handler
          </text>

          <line x1="364" y1="178" x2="412" y2="178" stroke="#059669" strokeWidth="2.2" markerEnd="url(#m54-gin-arrow-emerald)" />

          <rect x="418" y="152" width="214" height="52" rx="8" fill="#FFFFFF" stroke="#059669" strokeWidth={unwinding ? 2.2 : 1.2} />
          <text x="525" y="174" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#047857">
            ② 响应回溯（函数栈弹回）
          </text>
          <text x="525" y="194" textAnchor="middle" fontFamily={SANS} fontSize="10.5" fill="#475569">
            Handler → Auth后 → Logger耗时
          </text>
        </g>
      ) : (
        <g>
          <rect x="190" y="154" width="400" height="52" rx="8" fill="#FFE4E6" stroke="#E11D48" strokeWidth="1.8" />
          <text x="390" y="176" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#BE123C">
            c.AbortWithStatusJSON(401, ...) 后必须紧跟 return!
          </text>
          <text x="390" y="195" textAnchor="middle" fontFamily={SANS} fontSize="10.5" fill="#881337">
            Abort 只阻止后续 Handler，不会自动中断当前函数剩余代码！
          </text>
        </g>
      )}

      {/* Bottom: Context sync.Pool warning */}
      <rect x="24" y="290" width="732" height="84" rx="11" fill="#FFFBEB" stroke="#FDE68A" />
      <text x="42" y="316" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill="#92400E">
        Gin 生产必背两大避坑：Context 复用池 &amp; 存储客户端选型
      </text>
      <text x="42" y="340" fontFamily={SANS} fontSize="11.5" fill="#334155">
        • gin.Context 来自 sync.Pool：开启异步 Goroutine 时务必传入只读拷贝 cCopy := c.Copy()，严禁直接引用原 c！
      </text>
      <text x="42" y="360" fontFamily={SANS} fontSize="11.5" fill="#334155">
        • 现代生态首选：log/slog(1.26 MultiHandler) / zap + GORM v2 泛型 gorm.G[T] (或 sqlc) + go-redis/v9（彻底淘汰 seelog / redigo）。
      </text>
    </svg>
  );
}

function RadixTreeStage({ step }: { step: number }) {
  // httprouter Radix Tree compressed prefix tree (0 allocs/op)
  // Routes: /api/users, /api/users/:id, /api/orders
  // step 0: Compressed prefix splitting ("/api/" shared root -> "users" / "orders" -> ":id" param child)
  // step 1: Lookup GET /api/users/42 -> O(len(path)), indices fast-byte jump, priority hot sort, 0 heap allocs!
  const matching = step === 1;
  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="httprouter Radix Tree 压缩前缀树路由匹配">
      <SvgDefs idPrefix="m54-rdx" />

      <text x="24" y="34" fontFamily={SANS} fontSize="13.5" fontWeight="700" fill="#0F172A">
        Gin / httprouter 路由引擎：按 HTTP Method 分树的压缩前缀树（Radix Tree）
      </text>

      {/* Root: /api/ */}
      <rect x="260" y="54" width="260" height="62" rx="10" fill={matching ? '#E0F7FC' : '#F8FAFC'} stroke="#00ADD8" strokeWidth={matching ? 2.4 : 1.6} />
      <text x="390" y="78" textAnchor="middle" fontFamily={MONO} fontSize="13" fontWeight="800" fill="#007D9C">
        path: "/api/"
      </text>
      <text x="390" y="100" textAnchor="middle" fontFamily={MONO} fontSize="10.8" fill="#475569">
        indices: "uo" · priority 热点排序
      </text>

      {/* Branches */}
      <line x1="330" y1="116" x2="210" y2="164" stroke={matching ? '#059669' : '#64748B'} strokeWidth={matching ? 2.4 : 1.7} markerEnd={matching ? 'url(#m54-rdx-arrow-emerald)' : 'url(#m54-rdx-arrow-slate)'} />
      <line x1="450" y1="116" x2="570" y2="164" stroke="#94A3B8" strokeWidth="1.6" markerEnd="url(#m54-rdx-arrow-slate)" />

      {/* Left child: users */}
      <rect x="86" y="168" width="248" height="62" rx="10" fill={matching ? '#ECFDF5' : '#FFFFFF'} stroke={matching ? '#059669' : '#CBD5E1'} strokeWidth={matching ? 2.4 : 1.4} />
      <text x="210" y="192" textAnchor="middle" fontFamily={MONO} fontSize="13" fontWeight="700" fill="#064E3B">
        path: "users" (匹配 'u')
      </text>
      <text x="210" y="214" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fill="#047857">
        handler: ListUsers · wildChild: true
      </text>

      {/* Right child: orders */}
      <rect x="446" y="168" width="248" height="62" rx="10" fill="#FFFFFF" stroke="#CBD5E1" opacity={matching ? 0.45 : 1} />
      <text x="570" y="192" textAnchor="middle" fontFamily={MONO} fontSize="13" fontWeight="700" fill="#475569">
        path: "orders" (匹配 'o')
      </text>
      <text x="570" y="214" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fill="#64748B">
        handler: ListOrders
      </text>

      {/* Wildcard param child /:id */}
      <line x1="210" y1="230" x2="210" y2="268" stroke={matching ? '#059669' : '#64748B'} strokeWidth={matching ? 2.4 : 1.7} markerEnd={matching ? 'url(#m54-rdx-arrow-emerald)' : 'url(#m54-rdx-arrow-slate)'} />
      <rect x="86" y="272" width="248" height="66" rx="10" fill={matching ? '#D1FAE5' : '#EEF2FF'} stroke={matching ? '#059669' : '#4F46E5'} strokeWidth={matching ? 2.4 : 1.5} />
      <text x="210" y="296" textAnchor="middle" fontFamily={MONO} fontSize="12.5" fontWeight="800" fill="#047857">
        param: "/:id" → id = "42"
      </text>
      <text x="210" y="319" textAnchor="middle" fontFamily={MONO} fontSize="10.8" fill="#065F46">
        命中 GetUserHandler · 0 allocs/op!
      </text>

      {/* Right comparison card: Why Radix Tree instead of HashMap? */}
      <rect x="372" y="256" width="384" height="114" rx="11" fill="#EEF2FF" stroke="#C7D2FE" />
      <text x="390" y="280" fontFamily={SANS} fontSize="12" fontWeight="700" fill="#3730A3">
        为什么不用 HashMap，而用 Radix Tree？
      </text>
      <text x="390" y="304" fontFamily={SANS} fontSize="11.2" fill="#334155">
        • HashMap 仅支持精确静态路径，无法匹配 /:id、/*path 动态路由
      </text>
      <text x="390" y="326" fontFamily={SANS} fontSize="11.2" fill="#334155">
        • Radix Tree 合并单子链省内存，查找仅与路径长度成正比（0 堆分配）
      </text>
      <text x="390" y="348" fontFamily={SANS} fontSize="11.2" fill="#4338CA" fontWeight="600">
        • 标准库 Go 1.22+ net/http ServeMux 也已原生支持 Method + {`{id}`}!
      </text>
    </svg>
  );
}

export const module54WebStorage: ModuleDef = {
  id: '5.4-web-storage',
  chapter: '第五章 · 工程实践、Web 与微服务生态',
  code: '5.4',
  title: 'Go Web 编程与存储客户端',
  shortTitle: 'Web 与存储',
  summary: '动态演练 Gin HandlersChain 洋葱中间件与 c.Abort 熔断轨迹、httprouter Radix Tree 路由匹配以及现代 Web/存储选型。',
  googleDocUrl:
    'https://docs.google.com/document/d/1463t774utHNdQ7-wOuBZk1q53WYxRpxSk6fSqAQKynA/edit',
  presets: [
    {
      id: 'gin-onion',
      label: 'Gin 洋葱中间件模型（c.Next vs c.Abort）',
      shortLabel: 'Gin 洋葱模型',
      subtitle: 'HandlersChain 切片如何借 index 游标实现洋葱穿透回溯与鉴权熔断',
      codeTitle: 'gin_middleware.go',
      code: [
        'func AuthJWT() gin.HandlerFunc {',
        '    return func(c *gin.Context) {',
        '        if !validToken(c) {',
        '            c.AbortWithStatusJSON(401, errBody)',
        '            return // 必须紧跟 return！Abort 不中断当前函数',
        '        }',
        '        c.Next() // 推进 c.index++ 执行后续链条',
        '    }',
        '}',
      ],
      steps: [
        {
          id: 'enter',
          title: '请求穿透：c.Next() 逐层递增 index 进入核心 Handler',
          badge: 'HandlersChain',
          badgeTone: 'cyan',
          description:
            'Gin 将中间件与业务处理函数展平在 HandlersChain 切片中，每次调用 c.Next() 循环推进 c.index++，依次穿过 Logger → Auth → GetUserHandler。',
          highlightLines: [1, 2, 7],
          keyInsight: '标准库 net/http 采用单连接一 Goroutine（go c.serve），生产务必显式配置 ReadHeaderTimeout 等超时防慢连接攻击。',
        },
        {
          id: 'unwind',
          title: '响应回溯：函数栈自然弹出执行后置逻辑（耗时/日志）',
          badge: '洋葱回溯',
          badgeTone: 'emerald',
          description:
            '核心 Handler 返回后，调用栈自然回退到 c.Next() 之后的后置代码，完成耗时统计、状态码日志记录或 Panic 恢复。',
          highlightLines: [7, 8],
          keyInsight: 'HTTP Client 全局复用 Transport 并判错后 defer resp.Body.Close()（Go 1.27 Close 自动排空优化 Keep-Alive）。',
        },
        {
          id: 'abort',
          title: '鉴权失败熔断：c.Abort() 置 index=63 并必须紧跟 return',
          badge: '熔断避坑',
          badgeTone: 'rose',
          description:
            'c.Abort() 仅将 c.index 设为最大值（63）阻止后续 Handler 被调度，但当前中间件剩余语句仍会执行——忘记写 return 是极高频线上 Bug！',
          highlightLines: [3, 4, 5, 6],
          keyInsight: 'gin.Context 来自 sync.Pool，异步协程消费必须传 c.Copy()；数据库/Redis 首选 GORM v2(或 sqlc) + go-redis/v9。',
        },
      ],
      renderStage: (step) => <GinOnionStage step={step} />,
    },
    {
      id: 'radix-tree',
      label: 'httprouter 压缩前缀树 Radix Tree 路由引擎',
      shortLabel: 'Radix Tree 路由',
      subtitle: '公共前缀分裂、indices 字节索引、priority 热排序与 0 allocs/op 匹配',
      codeTitle: 'radix_router.go',
      code: [
        'r := gin.New()',
        'r.GET("/api/users", listUsers)',
        'r.GET("/api/users/:id", getUser) // 动态参数节点',
        'r.GET("/api/orders", listOrders) // 共享 "/api/" 前缀分裂',
        '// 请求 GET /api/users/42:',
        '//   1. 命中公共前缀 "/api/" → indices 找 "u"',
        '//   2. 命中 "users" → 下降参数节点 ":id" 提取 "42" (0 allocs)',
      ],
      steps: [
        {
          id: 'split',
          title: '公共前缀压缩分裂：按 HTTP Method 构建独立 Radix Tree',
          badge: '压缩前缀树',
          badgeTone: 'cyan',
          description:
            '相同前缀 "/api/" 合并为单个节点，分叉处将首字符收集进 indices 字符串（"uo"），并按访问热度 priority 将高频分支排在前面。',
          highlightLines: [1, 2, 3, 4],
          keyInsight: '相比普通 Trie 树逐字符建节点，Radix Tree 大幅压缩树高与内存占用。',
        },
        {
          id: 'match',
          title: '匹配 GET /api/users/42：O(路径长度) + 零堆分配提取参数',
          badge: '0 allocs/op',
          badgeTone: 'emerald',
          description:
            '沿 "/api/" → indices["u"] → "users" → ":id" 一路无回溯精准命中 GetUserHandler，参数切片复存在池化的 gin.Context 中实现零堆分配。',
          highlightLines: [5, 6, 7],
          keyInsight: '轻量纯 HTTP 服务现已可直接用 Go 1.22+ 标准库 http.NewServeMux（原生支持 "GET /users/{id}"）免三方依赖！',
        },
      ],
      renderStage: (step) => <RadixTreeStage step={step} />,
    },
  ],
};
