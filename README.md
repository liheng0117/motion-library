# Motion Library · 动效组件库

基于 [夏夏的AI灵感 / xiaxia-motion-library](https://github.com/xiaxia-motion/xiaxia-motion-library)（MIT 许可）整理的开源衍生项目：**完整上游归档 + 统一 API 的精选组件 + 中文演示文档站**。

- **444 组上游动效**：覆盖 40 期主题、27 个分类，原始 ZIP、README、提示词与各组许可文件全部保留在 `upstream/`。
- **14 个精选封装**：从上游 ZIP 提取到 `components/<id>/`，通过统一的 `mountMotion()` 接口挂载，同时保留原始 `effect.js` 与许可。
- **中文文档站**：按分类、期数筛选与关键词搜索，支持收藏、三种预览方式（原片页面 / 独立交互页 / 标准 API 预览），可在线查看并复制提示词、接入代码、源码与说明文档。
- **本地优先**：构建与运行不依赖外网，`public/` 下的预览资源与索引数据都由 `scripts/prepare.mjs` 从 `upstream/` 快照生成。

## 线上演示

**在线地址：** [https://motion-library-7pt.pages.dev/](https://motion-library-7pt.pages.dev/)

当前线上版本通过 **Cloudflare Pages** 部署，完整包含 444 个原片预览页、446 个源码文件、372 张缩略图与 14 个精选统一 API 组件，共 5075 个文件（约 151MB），无需后端与数据库。

### 画廊首页

按分类、期数筛选与关键词搜索组件，支持收藏、排序和响应式布局。

![Motion Library 首页](docs/screenshots/home.png)

### 精选组件详情（原片页面）

支持原片页面 / 标准 API 预览切换；右侧查看概览、提示词、接入代码、源码与说明文档。

![精选组件详情](docs/screenshots/detail.png)

### 标准 API 预览

14 个精选组件通过统一的 `mountMotion()` 接口挂载，可直接在画布上拖拽、点击交互，实时读取与设置组件值。

![标准 API 预览](docs/screenshots/api-preview.png)

### 移动端布局

窄屏下侧栏切换为抽屉式导航，卡片与工具栏自适应单列排布。

<img src="docs/screenshots/mobile.png" alt="移动端布局" width="360" />

## 快速开始

需要 Node.js 20.19+ 或 22.12+（Vite 8 的要求；本项目在 Node 24 下开发验证）。

```bash
git clone https://github.com/liheng0117/motion-library.git
cd motion-library
npm install

# 开发：先由 predev 解压资源并生成索引，再启动 Vite
npm run dev

# 构建：prebuild 执行 prepare + verify，再 tsc + vite build
npm run build

# 预览生产构建（dist/）
npm run preview

# 单独校验：资源、许可、来源、接口、生成数据完整性
npm run verify

# 类型检查 + 完整校验
npm run check
```

> 首次拉取仓库后直接运行 `npm run build` 或 `npm run verify` 即可；`public/previews/`、`public/source/`、`src/data/generated.json` 属于生成物，已写入 `.gitignore`，不需要手动维护。

### 常用脚本

| 命令 | 说明 |
| --- | --- |
| `npm run prepare:assets` | 解压 444 个上游 ZIP 到 `public/previews/<id>/`，同步源码与缩略图，并生成 `src/data/generated.json` |
| `npm run verify` | 先执行 `prepare`，再校验许可、来源、组件数量、分类、缩略图、精选组件文件和 API 声明 |
| `npm run check` | `tsc --noEmit` + `npm run verify` |
| `npm run import:curated` | 按 `scripts/curated.json` 从 `upstream/` 的 ZIP 重新导入精选组件到 `components/<id>/` |
| `npm run dev` / `build` / `preview` | 开发、生产构建、预览构建产物 |

## 目录结构

```text
motion-library/
├─ upstream/                    # 上游完整只读快照（catalog.json、各期笔记、ZIP、LICENSE）
├─ components/                  # 14 个精选组件
│  └─ <id>/
│     ├─ effect.js              # 上游原版单文件组件
│     ├─ README.md              # 上游说明文档
│     ├─ 提示词.txt              # 上游提示词
│     ├─ LICENSE.txt            # 上游 MIT 许可
│     └─ meta.json              # 规范化的 id、API 命名空间、画布尺寸、默认参数、标签、来源
├─ public/
│  ├─ previews/                 # 生成物：444 个组件的解压页面（可 iframe 直接运行）
│  ├─ source/                   # 生成物：单文件 effect.js 源码
│  └─ thumbs/                   # 372 张上游缩略图（随仓库保留）
├─ scripts/
│  ├─ curated.json              # 精选组件清单与 API 声明（唯一数据源）
│  ├─ import-curated.mjs        # 从上游 ZIP 导入精选组件
│  ├─ prepare.mjs               # 资源解压、复制与 generated.json 生成
│  └─ verify.mjs                # 完整性、许可、来源与接口校验
├─ src/
│  ├─ App.tsx                   # 画廊、视图/分类/期数筛选、搜索、收藏、hash 路由
│  ├─ components/               # Sidebar / ComponentCard / DetailModal / Icons
│  ├─ data/index.ts             # 读取 generated.json 与 components/*/meta.json
│  ├─ data/generated.json       # 生成物：444 条组件索引（已忽略）
│  ├─ lib/motion.ts             # 统一 API：mountMotion() / MotionHandle
│  ├─ lib/markdown.ts           # 轻量 Markdown 渲染
│  ├─ lib/clipboard.ts          # 复制（含降级方案）
│  └─ styles.css                # 站点样式（暗色主题、响应式布局）
├─ docs/
│  └─ screenshots/              # 线上页面截图（README 展示用）
├─ index.html
├─ LICENSE                      # MIT（保留上游版权声明）
├─ NOTICE                       # 上游来源、修改说明、第三方依赖与素材声明
└─ package.json
```

## 数据与生成流程

1. `upstream/` 是上游仓库的完整快照，作为只读归档与唯一素材来源；`upstream/catalog.json` 列出全部 444 个组件。
2. `scripts/prepare.mjs` 读取 `catalog.json` 与 `upstream/notes/`，用 `fflate` 解压每个 ZIP 到 `public/previews/<id>/`，复制 `upstream/source/` 与缩略图，并生成 `src/data/generated.json`（组件名称、期数、分类、时长、提示词、预览路径、上游链接等）。
3. `scripts/import-curated.mjs` 按 `scripts/curated.json` 从 ZIP 中提取 `effect.js`、`README.md`、`提示词.txt`、`LICENSE.txt`，写入 `components/<id>/` 并生成 `meta.json`。
4. `scripts/verify.mjs` 在任何构建前验证：许可与来源信息、catalog 唯一性、ZIP 与预览存在、生成数据数量、分类字段、缩略图、精选组件文件、`meta.json` 与清单一致、`effect.js` 内存在声明的全局命名空间与 `key`。

分类映射按上游"期"归并：`prepare.mjs` 中的 `NOTE_CATEGORY` 将第 11–40 期映射到 27 个分类，`CATEGORY_ORDER` 决定侧栏显示顺序。

## 精选组件与统一 API

```
XiaxiaSliders  → wave（音浪滑块）、range（双头滑块）
XiaxiaKnobs    → detent（磁吸换挡）、amplifier（复古音响）
XiaxiaLikes    → jelly（果冻爆赞）、neon（霓虹通电）
XiaxiaPull     → jelly（果冻拉环）、lamp（拉绳开灯）
XiaxiaNav      → label（伸缩标签）、bookmark（抽屉书签）
XiaxiaCount    → roll（回弹滚字）、flip（机械翻页）
XiaxiaColor    → beads（浮起色珠）、fan（纸扇色卡）
```

| 组件 ID | 名称 | 上游接口 | 画布 | 默认参数 | 标签 |
| --- | --- | --- | --- | --- | --- |
| `33-slider-range` | 双头滑块 | `XiaxiaSliders.range` | 1200×900 | `{"value":[0.2,0.8]}` | 滑块 / 区间选择 / 输入 / Canvas 2D |
| `33-slider-wave` | 音浪滑块 | `XiaxiaSliders.wave` | 1200×900 | `{"value":0.72}` | 滑块 / 输入 / 声音反馈 / Canvas 2D |
| `34-knob-amplifier` | 复古音响 | `XiaxiaKnobs.amplifier` | 1200×900 | `{"value":0.6}` | 旋钮 / 音量 / 拟物 / Canvas 2D |
| `34-knob-detent` | 磁吸换挡 | `XiaxiaKnobs.detent` | 1200×900 | `{"value":0.6666666666666666}` | 旋钮 / 挡位 / 输入 / Canvas 2D |
| `35-like-jelly` | 果冻爆赞 | `XiaxiaLikes.jelly` | 960×720 | `{}` | 点赞 / 按钮 / 果冻 / Canvas 2D |
| `35-like-neon` | 霓虹通电 | `XiaxiaLikes.neon` | 960×720 | `{}` | 点赞 / 按钮 / 霓虹 / Canvas 2D |
| `36-pull-jelly` | 果冻拉环 | `XiaxiaPull.jelly` | 960×720 | `{}` | 下拉刷新 / 手势 / 果冻 / Canvas 2D |
| `36-pull-lamp` | 拉绳开灯 | `XiaxiaPull.lamp` | 960×720 | `{}` | 下拉刷新 / 手势 / 开关 / Canvas 2D |
| `37-nav-bookmark` | 抽屉书签 | `XiaxiaNav.bookmark` | 1440×600 | `{"initial":0,"compact":true,"transparent":true}` | 底部导航 / 书签 / 移动端 / Canvas 2D |
| `37-nav-label` | 伸缩标签 | `XiaxiaNav.label` | 1440×600 | `{"initial":0,"compact":true,"transparent":true}` | 底部导航 / 标签 / 移动端 / Canvas 2D |
| `38-count-flip` | 机械翻页 | `XiaxiaCount.flip` | 1440×680 | `{"initial":1,"compact":true,"transparent":true}` | 计数 / 翻页 / 拟物 / Canvas 2D |
| `38-count-roll` | 回弹滚字 | `XiaxiaCount.roll` | 1440×680 | `{"initial":1,"compact":true,"transparent":true}` | 计数 / 数字 / 输入 / Canvas 2D |
| `39-color-beads` | 浮起色珠 | `XiaxiaColor.beads` | 1440×1080 | `{"initial":0}` | 选色器 / 颜色 / 拾色 / Canvas 2D |
| `39-color-fan` | 纸扇色卡 | `XiaxiaColor.fan` | 1440×1080 | `{"initial":0}` | 选色器 / 颜色 / 纸扇 / Canvas 2D |

### 方式一：使用统一 API

`src/lib/motion.ts` 是框架无关的挂载封装（当前演示站用 React 调用它，也可以在其他项目里直接使用）：

```ts
import { mountMotion } from './src/lib/motion';

const handle = await mountMotion('33-slider-wave', document.querySelector('#app')!, {
  value: 0.5,
});

handle.on('input', (value) => console.log('拖动中', value));
handle.on('change', (value) => console.log('最终值', value));

handle.setValue(0.8);
// 用完后释放实例与事件：
handle.destroy();
```

- `mountMotion(id, target, options)` 返回 `Promise<MotionHandle>`；`target` 可以是已有的 `<canvas>`，也可以是普通容器（会自动创建按 `meta.api.canvas` 尺寸初始化的 canvas）。
- `options` 会与 `meta.json` 的默认参数合并，并自动注入 `reducedMotion`（读取 `prefers-reduced-motion`）；你传入的 `onInput` / `onChange` / `onActivate` / `onState` / `onPreview` 回调也会被保留和转发。
- 句柄包含 `id`、`meta`、`canvas`、`effect`、`player`、`value`（getter）、`setValue(value)`、`update({ value, initial })`、`on(event, listener)`（返回取消订阅函数）与 `destroy()`。事件名为 `input`、`change`、`activate`、`state`、`preview`。
- 同一个 canvas 重复挂载时会先销毁旧实例；容器创建的 canvas 会在 `destroy()` 时移除。
- 常用参数：`value` / `initial` 初始值，`active`、`label`、`labels`、`min`、`max`，以及 `compact`、`transparent`（导航与计数组件）。具体默认值见各组件 `meta.json` 与上游 README。

### 方式二：直接引入单个 `effect.js`

每个精选组件都是自包含的 Canvas 2D 单文件组件，不依赖打包器命名空间即可运行。将 `components/<id>/effect.js` 与 `LICENSE.txt` 复制到你的项目中：

```html
<canvas id="slider" width="1200" height="900"></canvas>
<script src="/components/33-slider-wave/effect.js"></script>
<script>
  const player = window.XiaxiaSliders.wave.mount(document.getElementById('slider'), {
    value: 0.72,
  });
  // player.value / player.setValue(0.5) / player.destroy()
</script>
```

上游接口名见上表的「上游接口」列。

### 方式三：iframe 嵌入原片页面

演示站里的 444 组原片页面都在 `public/previews/<id>/` 下，可以直接用 iframe 嵌入：

```html
<iframe
  src="/previews/33-slider-wave/index.html"
  title="音浪滑块"
  style="width: 100%; aspect-ratio: 16 / 10; border: 0; border-radius: 12px"
  loading="lazy"
></iframe>
```

87 个组件还包含 `interactive/index.html` 独立交互页（例如 `01-rm11-01`），演示站会自动给出对应的预览标签。

## 上游同步流程

1. 用上游目标 commit 的完整快照替换 `upstream/`，并更新 `NOTICE` 中的快照 commit；
2. 同步更新 `scripts/prepare.mjs` 的 `upstreamCommit`、`scripts/import-curated.mjs` 中的 commit，以及 `scripts/verify.mjs` 中的 commit 校验；
3. 若上游新增期数，还要更新 `scripts/prepare.mjs` 的 `NOTE_CATEGORY` / `CATEGORY_ORDER` 与 `scripts/verify.mjs` 的期数校验；
4. 如上游的精选组件接口有变化，修改 `scripts/curated.json` 并运行 `npm run import:curated`；
5. 依次执行：

```bash
npm run prepare:assets
npm run verify
npm run check
npm run build
```

`prepare.mjs` 默认复用已存在的 `public/previews/<id>/`，需要强制重新解压时使用 `node scripts/prepare.mjs --force`。

## 部署（Cloudflare Pages）

当前线上站点使用 Cloudflare Pages 的 Direct Upload 部署，生产地址为 [https://motion-library-7pt.pages.dev/](https://motion-library-7pt.pages.dev/)，项目名 `motion-library`，生产分支 `main`。

```bash
# 1. 构建完整静态站点（prebuild 会自动解压资源并校验）
npm run build

# 2. 首次使用先登录 Cloudflare（浏览器授权）
npx wrangler login

# 3. 上传 dist/ 到 Cloudflare Pages
npx wrangler pages deploy dist \
  --project-name motion-library \
  --branch main \
  --commit-dirty=true
```

- 线上产物为根路径部署，无需配置后端或数据库；`public/previews/` 与 `public/source/` 会由 `prebuild` 自动生成。
- 当前完整构建为 5075 个文件、约 151MB，符合 Cloudflare Pages 免费版额度（20,000 个文件、单文件 25MiB）。
- 每次部署会替换线上版本；如需绑定自定义域名，可在 Cloudflare 控制台的项目 `Custom domains` 中添加，DNS 配置由 Cloudflare 提供。

## 许可证与署名

- 上游仓库：[`xiaxia-motion/xiaxia-motion-library`](https://github.com/xiaxia-motion/xiaxia-motion-library)，作者 **夏夏的AI灵感**，MIT 许可；本项目使用的上游快照为 commit `6f437f831b54206a1e740b259450516c42c61869`（2026-12-28）。
- 根目录 [`LICENSE`](LICENSE) 保留上游版权声明 `Copyright (c) 2026 夏夏的AI灵感`；`components/<id>/LICENSE.txt` 与各 ZIP 内许可是对应作品的原始许可文本。
- 本项目新增的文档站、脚本与统一 API 封装同样以 MIT 许可发布。
- 第三方依赖与素材（React、Three.js、Outfit 字体 SIL OFL 1.1、部分 CC BY-SA 图片等）的署名与许可见 [`NOTICE`](NOTICE) 及对应组件包内文件；二次分发时请一并保留。

## 已知限制

- `public/previews/`、`public/source/` 与 `src/data/generated.json` 是本地生成物，不入库；克隆后先运行 `npm run prepare:assets`（`dev`/`build`/`verify` 会自动执行）。
- 当前只有第 33–39 期的 14 个组件进入精选统一 API 层；第 40 期（北欧极简 72 件）等其余组件以原片页面形式完整提供，可继续按 `scripts/curated.json` 的模式扩充。
- 第 40 期的 72 个组件没有上游 `effect.js` 与缩略图，演示站使用按 ID 生成的渐变占位图，并只提供原片页面。
- 站点默认按根路径 `/` 部署（`generated.json` 中路径均为绝对路径）；若部署到子目录，需要同时调整 Vite `base` 与 `prepare.mjs` 生成的 URL 前缀。
- 预览页运行在 iframe 沙箱（`allow-scripts allow-same-origin allow-forms allow-modals allow-popups`）中；音频等浏览器能力受自动播放策略限制，需在预览中首次交互后才会生效。
