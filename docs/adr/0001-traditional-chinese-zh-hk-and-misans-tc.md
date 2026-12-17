# Traditional Chinese (`zh-HK`) Lexical Split, `MiSans TC` Scope, and Host Group Headings

We added Traditional Chinese (`繁體中文`, identified as `zh-HK`) as a third **Content Language** alongside `zh-CN` and `en-US`, and added `zh-cht` as a third **Host Property Locale** in `wallpaper/project.json`. Software and Wallpaper Engine controls use Hong Kong (`zh-HK`) phrasing (`桌布`, `解像度`, `網絡`, `檢視器`, `預設`, `自訂`) while in-world terminal chrome and all 40 **Archive Record** entries use curated *Arknights* official Traditional Chinese terminology (`萊茵生命`, `克麗斯騰`, `源石技藝`, `特別項目`, `數據資料組`, `檔案檢索`) and `「…」` corner quotes. Typography for `zh-HK` uses vendored `MiSans TC` (`misans-webfont@4.3.1`), while **Authored English Graphics** calibrated to `MiSans` remain pinned to `MiSans` and Wallpaper Engine collapsible group headings remain two-part literals.

## Considered Options

- **Taiwan (`zh-TW`) or automated OpenCC conversion across all text**: Rejected because mechanical IT-phrase replacement corrupts *Arknights* lore and archival terms (for example turning `数据资料组` into `資料資料組` or `特别项目` into `特別專案`), and the target control phrasing is Hong Kong (`zh-HK`).
- **Reusing base `MiSans` for `zh-HK` or switching `:root` globally to `MiSans TC` without pinning `.brand`**: Reusing base `MiSans` renders Mainland glyph shapes and bottom-left punctuation; switching `.brand` or the 3D cassette canvas to `MiSans TC` would disturb the pixel-calibrated 270px brand wordmark metrics.
- **Localizing Wallpaper Engine group headings via `ui_` tokens or trilingual literals**: Rejected because Wallpaper Engine's `browseruserpropertiesgroup.html` prints `$sanitize`-escaped Chinese tokens as literal decimal HTML entities (`&#30331;`), and three-language literal headings wrap in the ~340px properties sidebar.

## Consequences

- Never run bulk `zh-TW` phrase conversion over `content/ui.zh-HK.json` or `content/archives.zh-HK.json`; software controls follow `zh-HK` phrasing and archives follow official *Arknights* Traditional Chinese lore.
- Keep `.brand` and the 3D cassette label canvas explicitly on `MiSans`, and exclude `tc-*` font shards and non-default `archives/zh-hk/` & `archives/en/` archive exports from the `zh-CN`-only standalone Web PWA Service Worker precache so mobile offline installs avoid ~11.6 MiB of unused `tc-*` font shards (plus non-default archive text exports).
