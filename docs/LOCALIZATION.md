# 多语言本地化与设置入口

在 Wallpaper Engine 的壁纸属性顶部选择「语言 / Language → 简体中文 / 繁體中文 / English」，即时生效并由宿主保存。默认简体中文（`zh-CN`），旧用户的 `zh-CN` 与 `en-US` 配置在升级后继续兼容；其他属性的键和值未改名。壁纸内部设置按钮、弹窗及 WE「显示设置入口」已移除，所有长期配置统一在 WE 属性调整。右下角原有重播与左下角 3D 开关继续保留。

简体中文与繁体中文模式保留混排终端标题：已有英文标识、2D 开场英文动画与 Novecento 字形、工作台英文眉题、3D 档案盒印刷标签及时间轴不随语言改变；繁体中文（`zh-HK`）将详情与弹窗标题保持 `ENGLISH / 繁體` 混排（如 `DEPARTMENT / 科室`、`COLLECTION / 編目範圍`、`RELATED / 相關人物`、`STATUS / 狀態`、`ABSTRACT / 摘要`、`RESEARCH NOTES / 研究記錄`、`ACCESS LOG / 本次訪問`、`FILE / 檔案`、`ASSEMBLY / 裝配結構`），`English` 则为全英文界面与档案。用户输入的登录姓名、今日事项、日程标题以及系统媒体信息在三种语言下均保持原文，不经翻译词典改写。

WE 普通属性名称和下拉选项的翻译跟随 **WE 软件自身的界面语言**，由 `wallpaper/project.json` 的 `general.localization`（`zh-chs`、`zh-cht`、`en-us`，其中 `zh-cht` 的 `ui_language` 为 `語言 / Language`）提供；12 个折叠分组标题继续保持简洁的中英双语字面文本，避免 WE 对分组翻译转义出十进制 HTML 实体或在约 340px 侧栏中折行。壁纸内容语言由 `language` 属性独立控制，两者互不影响。官方说明：https://docs.wallpaperengine.io/en/web/customization/localization.html

## 维护

- `content/ui.zh-HK.json` 与 `content/ui.en.json`：键名严格一一对应的繁体中文与英文界面词典；`tr` / `translateLiteral` 只处理开发者写入的字面量或模板静态片段，不处理模板插入的用户数据或原始错误堆栈。
- **繁体中文（`zh-HK`）分域用词规范**（详见 [`docs/adr/0001-traditional-chinese-zh-hk-and-misans-tc.md`](adr/0001-traditional-chinese-zh-hk-and-misans-tc.md)）：
  - **软件控件、WE 属性（`zh-cht`）与系统诊断**：采用地道香港软件用语（如「桌布」「解像度」「網絡」「檢視器」「預設」「自訂」「視窗」「重新載入」「頁尾」「媒體資訊」「錯誤訊息」），工作台重要日程倒计时路由至 `tr("天后")` / `tr("天前")`，确保显示「天後 / 天前」及 `zh-HK` 日期星期格式。
  - **终端档案与 40 份档案正文**：采用经人工校订的《明日方舟》官方繁体译名与档案词汇（如「萊茵生命」「克麗斯騰」「塞雷婭」「赫默」「繆爾賽思」「斐爾迪南」「多蘿西」「伊芙利特」「白面鴞」「梅爾」「麥哲倫」「羅德島」「幹員」「源石技藝」「鈣質化」「魯特拉工作室」「龍騰式支援無人機」「萬星園」「靜滯所」「機構檔案」「工程研究」「生命科學」「能量研究」「特別項目」「數據資料組」「檔案檢索」「工作台」），使用直角引号（`「…」` 与嵌套 `『…』`）。禁止整批执行台湾 `zh-TW` 机械词库替换（避免「資料資料組」「特別專案」「臺」或弯引号 `“”`）。
- `content/archives.json`、`content/archives.zh-HK.json` 与 `content/archives.en.json`：三套各 40 份档案，编号（`X-001`..`X-040`）、排列、每列八份的分类所属、原英文标题（`en`）、`lead`、`clearance`、`findings` 条目数及 `source` 链接一一对应，共用同一设定来源。
- `src/i18n.ts` 与 `src/data.ts`：管理 `"zh-CN" | "zh-HK" | "en-US"` 即时语言状态与静态界面绑定；`setLanguage` 忽略未知或局部载荷，更新 `<html lang>` 并派发 `rhine-language-change` 原位刷新工作台、档案阵列、详情、360° 查看器、检索/收藏弹窗、波纹接力小游戏与错误诊断，同时保留现有选档、标签页、滚动位置、收藏、计时截止时间、事项完成状态与三维画布。
- 纯文本导出分别位于 `public/archives/`（`zh-CN`）、`public/archives/zh-hk/`（`zh-HK`，带 UTF-8 BOM 及「科室」「編目範圍」「相關人物」「訪問範圍」「研究記錄」「設定參考」栏位与繁体非原文改编声明）和 `public/archives/en/`（`en-US`）；详情页 `EXPORT` 链接随当前语言指向对应路径。
- 固定英文开场与品牌元素继续由 `boot-*`、`workbench-lettering`、`brand.ts` 与 `scene.ts` 的 `drawLabel` 实现，不得按语言切换替换其美术文字。

静态界面绑定必须在填入用户内容之前调用。新增动态状态时，保持中文原始状态／稳定 ID，显示时翻译；不要把显示标签作为存储标识。语言更新不得重新初始化场景、选择档案或启动计时器。

## 字体与离线缓存说明

- **本地字体分包**：`scripts/vendor-fonts.mjs` 从同一校验归档 `misans-webfont@4.3.1`（字体版本 `4.003`）提取原字节未修改的 `MiSans` 与 `MiSans TC`（300/400/600/700 字重，输出至 `public/fonts/misans-webfont-4.3.1/` 的各字重目录及 `tc-light`/`tc-regular`/`tc-demibold`/`tc-bold` 子目录），记录每片大小与 SHA-256 至 `source.json` 并生成无 `local()` 的 `src/fonts.css`。
- **作用域与校准锁定**：`src/localization.css` 仅在 `html[lang="zh-HK"]` 下激活 `"MiSans TC", "MiSans", "PingFang HK", "PingFang TC", "Microsoft JhengHei", system-ui, sans-serif`（覆盖界面文本、档案正文、工作台及非拉丁登录姓名，并在 `zh-CN`/`en-US` 下保持按需零加载）；左上角 `.brand` 品牌文字与 `src/scene.ts` 中 `drawLabel` 绘制的 3D 档案盒标签显式锁定为基础 `"MiSans"`，使三语下已校准的品牌宽度度量保持一致。
- **壁纸包与独立网页版 PWA 差异**：Wallpaper Engine 构建及发行压缩包完整随附 `MiSans TC`（474 个分片，约 11.6 MiB）与全部三语 TXT 导出，保证离线运行；独立网页版（仅 `zh-CN`）的 `scripts/build-pwa.mjs` 会从离线预缓存清单中排除 `tc-*` 字体分片及 `archives/zh-hk/`、`archives/en/` 子目录，避免移动设备安装下载未使用的资源。
- **声明与许可**：界面不再显示字体许可入口。软件包根目录 `THIRD-PARTY-NOTICES.txt` 明确注明使用 MiSans，字体目录保留版权、来源和完整许可文件（来源：https://hyperos.mi.com/font/en/faq/ ）。公开包继续排除 MyFonts 授权字体二进制。

## 繁體中文

在 Wallpaper Engine 桌布屬性頂部選擇「**語言 / Language → 繁體中文**」即可即時切換並由宿主儲存（預設仍為簡體中文）。所有長期設定請於 WE 屬性面板調整；右下角重播與左下角 3D 開關繼續保留。

切換至繁體中文後，系統會載入隨包附帶的 `MiSans TC` 字體，介面按鈕與系統訊息採用香港繁體用語（如「桌布」「解像度」「檢視器」「預設」「自訂」與「天後 / 天前」），並呈現 40 份採用《明日方舟》官方繁體譯名與直角引號的檔案資料及 `zh-hk` 純文字匯出。原有英文開場動畫、品牌圖形、3D 標籤及你輸入的名稱、事項、日程與媒體資訊維持原文；切換語言不會重設目前檔案、收藏、專注計時或 3D 檢視狀態。WE 屬性標籤亦支援繁體中文（`zh-cht`），與桌布內容語言分開設定；摺疊分組標題維持簡潔的中英雙語字面文字，避免面板文字轉義或折行。

## English

Choose **Language / 语言 → 简体中文 / 繁體中文 / English** at the top of this wallpaper's properties in Wallpaper Engine (defaulting to `简体中文`). The choice applies immediately and is saved by Wallpaper Engine. Use that panel for all persistent configuration; the wallpaper no longer has an internal settings dialog. Replay remains at the bottom right, and the 3D toggle remains at the bottom left.

Existing English opening graphics, calibrated `MiSans` brand wordmarks (`.brand` and 3D cassette labels), and user-supplied names, tasks, event titles, and media metadata remain unchanged across all three languages. Workspace tools, hints, the model viewer, the game, startup diagnostics, and all 40 archive records (plus plain-text exports under `archives/`, `archives/zh-hk/`, and `archives/en/`) are available in Simplified Chinese, Traditional Chinese (`zh-HK` with bundled `MiSans TC` typography and curated *Arknights* canon), and English. Language changes preserve the active archive, saved records, focus timer, and model viewer state.

Property labels and dropdown options follow Wallpaper Engine's own interface language (`zh-chs`, `zh-cht`, and `en-us`). Group headings remain concise two-part Chinese/English literals to avoid a host text-encoding issue and sidebar wrapping. The wallpaper's Content Language option controls its on-screen content independently. Font notices and licenses are included in the software package rather than the wallpaper interface, and the `zh-CN` Web PWA offline cache omits unused `MiSans TC` font shards and archive exports for non-default Content Languages.

Validation and limitations: `verification/LOCALIZATION.md`.
