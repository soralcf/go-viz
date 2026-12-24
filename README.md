# go-viz · Go 底层原理交互动画实验室

面向 Google Docs Golang 面试精读资料的可交互 SVG 原理动画站，完整覆盖 **6 阶段 23 篇文档 · 37 个交互场景**，托管于 GitHub Pages：

- 在线地址：`https://soralcf.github.io/go-viz/`
- URL 参数：
  - `?preset=<id>`：直达指定场景
  - `?embed=1`：极简嵌入模式（适配侧边栏抽屉 / 分屏）
  - `?autoplay=1`：自动循环播放
  - `?capture=1&step=<N>`：静态帧导出模式（900×634 锁定尺寸，供生成 Google Docs 预览 GIF）

## 全 6 阶段已上线清单（23 专题 · 37 场景）

- **第一章 · 基础语法与核心容器（1.1 ~ 1.5）**：`for range` 1.22+ 闭包捕获、纯值传递与 Go 1.26 `new(expr)`、包依赖 `init()` 拓扑、栈堆与逃逸分析（1.25~1.27）、`stringStruct(16B)` UTF-8、`strings.Clone` 与 `unsafe` 零拷贝、Slice 共享覆写与三索引限容、Go 1.18+ 平滑扩容与 Size Class 对齐（含实时模拟器）、`nil` vs 空切片、Go 1.24+ Swiss Tables 8 槽并行探测与局部裂变、经典 `hmap/bmap` 渐进搬迁
- **第二章 · 接口、反射与控制流底层（2.1 ~ 2.3）**：`eface`/`iface` & `itabTable`、Typed nil ≠ nil 陷阱、反射三大法则与 `CanSet` / `TypeAssert[T]`、`defer` LIFO 与 `return` 三步法、Defer 三代演进与 Go 1.23 `rangefunc`
- **第三章 · 并发编程、同步原语与并发容器（3.1 ~ 3.5）**：优雅 Worker Pool 与 Go 1.23+ Timer / Go 1.27 `goroutineleak`、`hchan` 环形队列与 `sudog` FIFO 唤醒、`closechan` 与 `selectgo`、Context 派生树与 `timerCtx` 剪枝、`sync.Mutex` 正常/饥饿双模式、`RWMutex` 与 `sync.Pool`、Go 1.24+ `sync.Map` `HashTrieMap` 16 路并发树与经典三态状态机
- **第四章 · Go 运行时三大支柱（4.1 ~ 4.3）**：GMP `runnext`/溢出/Work Stealing、三类阻塞 Hand-off 与 `SIGURG` 异步抢占、TCMalloc 四级内存架构（含实时分配路径模拟器）、三色标记与混合写屏障、Go 1.26+ Green Tea GC 页级批扫革新
- **第五章 · 工程实践、Web 与微服务生态（5.1 ~ 5.5）**：错误包装解包链与 Go 1.27 静态工具链、Go 1.25+ `testing/synctest` 虚拟时钟与 Mock 分层、Functional Options 与 `sync.OnceValue`、Gin 洋葱中间件与 `httprouter` Radix Tree、Google SRE 自适应熔断与 go-zero/Kratos v3 选型
- **第六章 · 实战调优与高频面试验收（6.1 ~ 6.2）**：令牌环 Channel 并发编码通解与六大内存泄漏排查矩阵、`GOMAXPROCS(1)` `runnext` 压轴推演与 48 题总验收全景

## 本地命令

```bash
npm install
npm run dev                                   # 本地预览
npm run build                                 # TypeScript 检查 + 生产构建
node scripts/capture-gifs.mjs --only-missing  # 仅补录新增 GIF
npm run capture:gifs                          # 全量重录全部 37 张 GIF
```
