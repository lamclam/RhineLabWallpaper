# 中英文与统一设置验证（2026-09-14）

工作分支：`codex/english-localization`，基线 `3e8b8ba`。延续原生界面与既有美术，未修改前段 2D 开场、字体资源或模型资源。

## 内容与兼容

- 两种语言各 40 份档案，共 80 份 UTF-8 TXT。编号、顺序、每列八份、分类所属、原英文眉题和设定来源逐项对应；英文正文与页面/下载共用数据。
- 全部原有 WE 属性键、值、范围、排序、条件逐项对比基线保持一致；仅移除 `showsettings` 并新增默认 `zh-CN` 的 `language`。
- WE 属性分组、标签和下拉选项均有 `en-us` / `zh-chs` 翻译。语言选项中的语言自称保持可辨识。
- 壁纸构建不渲染设置按钮，`openModal` 拒绝壁纸设置弹窗；旧 `showsettings` 回调及模拟旧按钮点击无法恢复入口。重播与 3D 开关保留。
- 字体通知放在软件包根目录，完整 MiSans 许可与来源仍在字体目录；ZIP 校验确认这些文件随包交付，公开包继续不含 MyFonts 字体二进制。
- 原中文内容及原英文美术文件无改动；中英文的差异只来自新增翻译表及对应界面标签。基线对比检查覆盖 `boot.ts`、`boot-motion.ts`、`boot-lettering.ts`、字形数据、品牌与工作台固定英文图形。

## 浏览器运行

`scripts/check-localization.mjs` 使用 Edge 153.0.4234.32、真实构建产物和 Three.js 场景。结果见 `localization/results.json`。

- 英文宿主初始回调、重新载入与部分/无效属性回调。
- 语言切换保留专注截止时间、事项完成状态；刻意将用户事项和歌名设为与 UI 相同的中文“今日事项”，仍保留原文。
- 选中 X-040、进入研究记录、收藏后双向切换，保持档案、页签、收藏与同一 WebGL canvas；导出指向相应语言。
- 打开 360° 查看器并拆解后切换，保留同一模型 canvas、拆解状态和标题，关闭可返回原入口焦点。
- 检索输入、当前分类、结果数量在切换后保留。小游戏入口、退出与当前提示翻译正常。
- 1920×1080、2560×1440 和 390×844 检查工作台文字边界；英文桌面导航适度加宽。检查暗色 HUD、英文详情、检索与拆解查看器截图。竖屏工作台按原规则独立滚动，截图展示的首屏不是全部内容。
- 无 JavaScript 页面错误。截图使用性能画质以控制测试成本，不作为原始画质的视觉对照。

## 实际 Wallpaper Engine

`scripts/check-localization-host.mjs` 通过独立离屏诊断工程运行，读取真实 `file:` 宿主初始语言属性；未替换桌面壁纸。WE CEF 为 Chromium 146，结果见 `localization/host.json`。

- 启动读取 English，工作台正常显示英文；后续模拟宿主增量回调双向切换，保留计时与事项。
- 旧设置入口属性无效。
- 定位开场实际身份确认时刻，确认已显示 `ID CONFIRMED : JOYCE MOORE`；同步切换语言前后，对比 `#boot` 内部 DOM/字形完整相同。
- 属性面板翻译按官方 `general.localization` 格式和双语条目完整性验证；未更改本机 WE 软件语言来截取英文宿主属性面板。

## 命令

```powershell
npm run build:wallpaper
npm run check:content
node scripts/check-workbench.mjs
node scripts/check-wallpaper.mjs
node scripts/check-localization.mjs --content-only
# PLAYWRIGHT_MODULE 可指向本机 Playwright 包，或使用已安装的 playwright。
node scripts/check-localization.mjs
node scripts/check-localization-host.mjs
npm run build
npm run pack:wallpaper
npm run check:wallpaper-release
```

浏览器小视口为桌面 Edge 模拟，未声称本轮通过真实手机验收。中英文翻译已逐份完成与语义复核，未经过独立母语编辑审校。工坊上传仍由用户执行。

## 2026-09-14：WE 折叠分组乱码修复

用户反馈分组标题显示 `&#30331;` 等十进制 HTML 实体。上轮只校验了属性翻译表完整性，没有覆盖 WE 原生分组的显示差异。

读取本机 WE 的 `ui/dist/scripts/scripts.js` 与 `vendor.js` 后确认：`localeLoaderSupport.insertTranslations` 对自定义翻译调用 `$sanitize`，中文会编码为 HTML 实体。普通属性和下拉选项使用 `translate` 指令，实体会被解码；`browseruserpropertiesgroup.html` 却通过 `{{groupProperty.text|translate}}` 写入文本节点，导致实体直接显示。添加 HTML 包裹同样不能解决文本节点输出。

十个分组改为直接写入中英双语标题，不经过自定义翻译表。普通属性及下拉选项继续使用本地化，所有配置值、条件与顺序保持原样。

新增 `scripts/check-we-property-labels.mjs`：只读载入本机 WE 的实际翻译服务、普通标签、分组和下拉模板，在 Edge 中运行；先确认旧写法确实输出实体，再验证中英文环境各 155 项标签（包含十个分组、普通标签、下拉选择和列表选项）。结果为 `localization/property-labels.json`，分组截图为 `localization/host-groups-*.png`。这是 WE 组件级回归，不等同于自动操作用户的原生主窗口。

运行需要本机 WE 和 Playwright；可通过 `WALLPAPER_ENGINE_DIR` 与 `PLAYWRIGHT_MODULE` 指定位置。CI 的 `check-localization.mjs --content-only` 同时限制分组标题必须为不含 HTML 实体的中英字面文本，防止再次误用翻译 token。

## 2026-12-17：繁体中文（zh-HK / zh-cht / MiSans TC）三语验证

对应分支：`feat/zh-hk-localization`（及审查修复分支 `review-fixes`）。新增繁体中文内容语言 `zh-HK`（40 份《明日方舟》官方繁体译名档案、`public/archives/zh-hk/` UTF-8 BOM 导出及 `content/ui.zh-HK.json`）、Wallpaper Engine `zh-cht` 宿主属性翻译，以及随包本地 `MiSans TC` 分片（`misans-webfont@4.3.1`）。

### 内容、构建与规范检查

- `npm run check:content`：22/22 测试通过，校验 `zh-CN`、`zh-HK`、`en-US` 共 120 份 TXT 导出与内容约束。
- `node scripts/check-localization.mjs --content-only`：在 Windows `core.autocrlf=true` 干净检出下直接通过（读取 `public/archives/` 时统一将 `\r\n` 归一化为 `\n`，无需预先执行 `export:archives`），验证三语档案对应、繁体用词与禁用字符检查、`ui.zh-HK.json` 键位与香港软件用词、`wallpaper/project.json` 的 `zh-chs` / `zh-cht` / `en-us` 属性映射、12 组双语字面分组标题以及 `docs/WORKSHOP-DESCRIPTION.txt` 同步。
- `npm run sync:description`（`unchanged`）、`npx tsc --noEmit`、`node scripts/check-wallpaper.mjs`、`node scripts/check-workbench.mjs` 全部通过。
- `npm run release:wallpaper`（含 `scripts/check-wallpaper-release.mjs`）：产出并校验 `RhineLabWallpaper-dev.zip`（1,387 个工程文件、4 份 GLB、1,227 个 `.woff2` 分片含全部 `tc-*`、三语共 120 份导出 TXT 与许可文件，总计 52.0 MiB，全部 CRC 校验通过）。

### 浏览器自动化验证（Microsoft Edge `159.0.4402.55`）

- `node scripts/check-localization.mjs`：基于实际 `release/wallpaper` 构建与 Three.js 场景运行，结果见 `localization/results.json` 及截图：
  - 验证宿主初始语言、重载保持、设置入口移除及旧属性忽略，以及三向即时切换（`zh-CN` / `zh-HK` / `en-US`）下保留计时截止时间、事项完成状态、Operator Input（用户任务与媒体信息）与 Authored English Graphics；
  - 验证 **Archive Record** 详情页页签、收藏状态、同一 WebGL 画布、语言导出路径，以及 `#tab-panel`（4 条访问记录）、`#detail-content`（`390×844` 竖屏）和 `#search-results` 在三语即时切换中的非零 `scrollTop` 保持；
  - 验证 **Model Viewer** 在三语即时切换中保留模型画布、`ASSEMBLY / 裝配結構`、拆解状态与焦点恢复；验证档案检索弹窗及收藏弹窗（`[data-action="saved"]`）在 `zh-HK` 下的「收藏檔案」标题、收藏计数与跨语言保留收藏行；
  - 在 `1920×1080`、`2560×1440`、`390×844` 视口下校验 **Desktop Workspace**、**Archive Display**（callout、`#detail-content`、检索与收藏弹窗）与 **Model Viewer**（`#viewer-title`、`.viewer-actions`、`.viewer-help`）在 `zh-HK` 与 `en-US` 下的文本不裁切（忽略 `!el.getClientRects().length` 隐藏节点）；
  - 验证暗色 HUD、波纹接力小游戏、`[MODEL_RESOURCE]` 启动诊断本地化，以及 `zh-HK` 加载 `tc-*` `MiSans TC` 分片同时 `.brand` 维持基础 `MiSans` 宽度度量不变。
- `node scripts/check-font-loading.mjs`：确认 `zh-CN` 首屏仅请求 20 个基础分片（424,676 bytes，无 `tc-*` 请求），`.brand` 宽度 `[287.046875, 269.625, 270]`（`graphicWidth: 269.5`）保持校准，`dist/pwa-build.json` 与 `dist/sw.js` 均已排除 `tc-*` 分片与 `archives/zh-hk/`、`archives/en/`（822 个文件、42.5 MiB）。
- `node scripts/check-pwa.mjs`：离线安装、离线重载、文档导出、Model Viewer 拆解、音频读取、更新提示与失败回退全部通过（`errors: []`）。

### 本机环境跳过项

- 本机未安装 Wallpaper Engine，`node scripts/check-we-property-labels.mjs` 与 `node scripts/check-localization-host.mjs` 均因未检测到安装路径而按预期干净跳过（退出码 0）。因此 `verification/localization/property-labels.json` 与 `verification/localization/host.json` 仍保留自 `2026-09-14` 本机 WE 实测运行记录，尚待在已安装 Wallpaper Engine 的环境补跑 `zh-cht` 宿主实机复核。
