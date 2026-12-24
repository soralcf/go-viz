# go-viz · Go 底层原理交互动画实验室

面向 Google Docs 面试精读资料的可交互 SVG 原理动画站，托管于 GitHub Pages：

- 在线地址：`https://soralcf.github.io/go-viz/`
- 支持参数：
  - `?preset=<id>`：直达具体预设场景
  - `?embed=1`：极简嵌入模式（适配侧边栏抽屉/分屏）
  - `?autoplay=1`：自动循环播放
  - `?capture=1&step=<N>`：静态帧导出模式（供自动录制 Google Docs 预览 GIF）

## 已上线：第一章 · 基础语法与核心容器（1.1 ~ 1.5）

| 专题 | 场景 | 在线交互直达 | Google Docs 预览 GIF |
| --- | --- | --- | --- |
| 1.1 基础语法 | `for range` 闭包捕获（1.21 vs 1.22+） | `#/1.1-basics?preset=range-closure` | `gifs/1.1-basics__range-closure.gif` |
| 1.1 基础语法 | 纯值传递全景 & `new(expr)` / `make` | `#/1.1-basics?preset=value-passing` | `gifs/1.1-basics__value-passing.gif` |
| 1.2 初始化与逃逸 | 跨包依赖拓扑与 `init()` 执行链 | `#/1.2-init-escape?preset=pkg-init` | `gifs/1.2-init-escape__pkg-init.gif` |
| 1.2 初始化与逃逸 | 栈堆判定与逃逸分析（1.25~1.27） | `#/1.2-init-escape?preset=escape-analysis` | `gifs/1.2-init-escape__escape-analysis.gif` |
| 1.3 String 底层 | `stringStruct(16B)` & UTF-8 vs Rune | `#/1.3-string?preset=utf8-layout` | `gifs/1.3-string__utf8-layout.gif` |
| 1.3 String 底层 | 子串泄漏、`strings.Clone` 与零拷贝 | `#/1.3-string?preset=subslice-clone` | `gifs/1.3-string__subslice-clone.gif` |
| 1.4 Slice 底层 | 共享底层数组覆写 & 三索引限容 | `#/1.4-slice?preset=shared-append` | `gifs/1.4-slice__shared-append.gif` |
| 1.4 Slice 底层 | 平滑扩容与 Size Class 对齐（含实时模拟器） | `#/1.4-slice?preset=grow-align` | `gifs/1.4-slice__grow-align.gif` |
| 1.4 Slice 底层 | `nil` 切片 vs 空切片（`zerobase` & JSON） | `#/1.4-slice?preset=nil-vs-empty` | `gifs/1.4-slice__nil-vs-empty.gif` |
| 1.5 Map 底层 | Go 1.24+ Swiss Tables & 局部裂变 | `#/1.5-map?preset=swiss-tables` | `gifs/1.5-map__swiss-tables.gif` |
| 1.5 Map 底层 | 经典 `hmap/bmap` 与 `growWork` 渐进搬迁 | `#/1.5-map?preset=classic-hmap` | `gifs/1.5-map__classic-hmap.gif` |

## 本地运行与 GIF 生成

```bash
npm install
npm run dev          # 本地预览 http://localhost:5173
npm run build        # 类型检查 + 生产构建 dist/
npm run capture:gifs # 使用 Chrome Headless + ffmpeg 批量生成 public/gifs/*.gif
```
