# 修改档案内容

[`archives.json`](archives.json)（简体中文）、[`archives.zh-HK.json`](archives.zh-HK.json)（繁体中文 `zh-HK`）与 [`archives.en.json`](archives.en.json)（英文）分别保存三种语言的档案内容，页面与 TXT 下载共用。修改内容无需编辑 TypeScript；三份文件保持相同编号、顺序、分类所属、相关人物（`lead`）、访问范围（`clearance`）、研究记录条目数、设定参考链接（`source`）及原英文标题（`en`）。`src/data.ts` 保持稳定的记录对象与阵列位置映射，按当前语言投影对应内容。

## 文件结构

- `categories`：检索筛选器的五个分类，按显示顺序排列。“全部档案” / “全部檔案” / “All archives” 由界面添加，无需填写（校验也会拒绝将其用作研究分类名）。
- `columns`：三维阵列从左到右的五个分类。与 `categories` 包含相同名称，顺序可以不同。
- `records`：四十份档案，按 `X-001` 至 `X-040` 排列。每个分类必须恰好有八份，同分类在数组中的顺序决定列内顺序。

| 字段                        | 内容                                                                 |
| --------------------------- | -------------------------------------------------------------------- |
| `id`                        | 稳定编号，用于收藏、定位和下载文件名                                 |
| `title`、`en`               | 对应语言标题（简中 / 繁中 / 英文）、原英文标题（三份文件保持一致）   |
| `department`、`category`    | 科室、所属分类；分类须与上面的名称完全一致                           |
| `date`、`lead`、`clearance` | 编目范围、相关人物、访问范围；`RESTRICTED` 对应目录访问状态          |
| `abstract`                  | 摘要                                                                 |
| `findings`                  | 至少一条研究记录，使用字符串数组（三份文件保持相同条数）             |
| `source`                    | 设定参考的完整 HTTP 或 HTTPS 链接（三份文件保持一致）                |

以上字段均必填，文本不能只包含空白。所有内容按纯文本显示，不支持 Markdown 或 HTML；引号按 JSON 规则写为 `\"`，换行写为 `\n`。页面会转义 HTML 特殊字符，TXT 下载保留原文。保留公开设定的来源，区分档案式改写与游戏原文。

编写与校订 [`archives.zh-HK.json`](archives.zh-HK.json) 时，还需遵守以下繁体中文规范：
- 角色、机构、地点与专有名词遵循《明日方舟》官方繁体中文译名与档案词汇（如「萊茵生命」「克麗斯騰」「塞雷婭」「赫默」「繆爾賽思」「斐爾迪南」「多蘿西」「伊芙利特」「白面鴞」「梅爾」「麥哲倫」「羅德島」「幹員」「源石技藝」「鈣質化」「魯特拉工作室」「龍騰式支援無人機」「萬星園」「靜滯所」「機構檔案」「工程研究」「生命科學」「能量研究」「特別項目」「數據資料組」「工作台」）。
- 引号统一使用繁体直角引号（`「…」` 与嵌套 `『…』`），不使用弯引号 `“”`。
- 禁止使用 `zh-TW` 词库批量机翻，避免出现「資料資料組」「特別專案」或「臺」等词形混淆。
- 导出至 `public/archives/zh-hk/` 时自动使用繁体栏位标题（`科室`、`編目範圍`、`相關人物`、`訪問範圍`、`研究記錄`、`設定參考`）及繁体改编声明（`本文為基於公開設定的檔案式改寫，非遊戲原文。`）。

## 修改与验证

1. 编辑对应 JSON 中档案的字段。修改分类名称时，同时更新 `categories`、`columns` 和各档案的 `category`。
2. 同步修改另外两份语言版本（`archives.json`、`archives.zh-HK.json`、`archives.en.json`）。执行 `npm run export:archives`，校验三份数据并同步更新 `public/archives/`、`public/archives/zh-hk/` 和 `public/archives/en/` 中的下载文件。
3. 执行 `npm run check:content` 与 `node scripts/check-localization.mjs --content-only` 检查校验规则、三语一致性与下载文件，再运行 `npm run build` 与 `npm run release:wallpaper` 验证网页及壁纸构建。将 JSON 与更新后的 TXT 一起提交。
4. 在 `npm run dev` 中查看三语标题、详情、检索和下载结果，尤其检查长标题与较长正文的实际布局。

`npm run dev` 启动前和 `npm run build`、`npm run build:wallpaper` 构建前都会自动校验并导出。开发服务器运行期间，JSON 修改会更新页面；下载文件需再次执行 `npm run export:archives` 或重启开发服务器。

当前五列、每列八份与原片布局、循环阵列相连。校验会拒绝增减档案或改变分类数量；调整这些数量需要另行修改阵列逻辑。不要通过交换或重编号档案改变顺序，以免已有收藏指向不同内容。校验可以检查编号格式与排列，无法判断改写后是否仍是原来那份档案。

内容分离的建议来自 [@Tomahawkd 的 PR #3](https://github.com/LBEILC/RhineLabUI/pull/3)。此实现仅拆分当前项目的档案数据、校验和导出。
