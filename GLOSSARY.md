# Rhine Lab Interactive Desktop

An unofficial *Arknights* interactive desktop wallpaper inspired by the Rhine Lab archive terminal, combining an interactive **Archive Array** with an everyday **Desktop Workspace**.

## Modes & Surfaces

**Desktop Workspace**:
The everyday utility mode presenting time and date, daily priorities, an event countdown, media playback metadata, and a focus timer alongside the background **Archive Array**.
_Avoid_: Workbench mode, pure mode, widget panel

**Archive Display**:
The exploration mode dedicated to browsing the **Archive Array**, inspecting decrypted **Archive Record** details, and examining cassette internals in the **Model Viewer**.
_Avoid_: Gallery mode, story mode

**Model Viewer**:
The isolated 360-degree inspection surface for rotating, zooming, exploding, and toggling the glass finish of a single **Archive Record** cassette.
_Avoid_: 3D preview, inspector popup

## Archives & Content

**Archive Array**:
The looping five-column three-dimensional grid of forty glass archive cassettes organized by research category.
_Avoid_: Card grid, file list, carousel

**Archive Record**:
One of the forty cataloged Rhine Lab dossiers (`X-001` through `X-040`), comprising a stable identifier, **Authored English Graphics** heading, localized title, department, category, abstract, research notes, and public lore reference.
_Avoid_: Story chapter, card data, post

**Operator Input**:
Text supplied by the user or their media player—login identity, daily tasks, event title, and now-playing song metadata—preserved verbatim across **Content Language** changes.
_Avoid_: User content, dynamic text, custom strings

**Authored English Graphics**:
Fixed in-world English lettering and marks—the opening sequence phrases, top-left brand wordmark, workspace section eyebrows, and printed cassette label—that form part of the Rhine Lab visual identity and remain invariant across **Content Language** choices.
_Avoid_: Untranslated strings, hardcoded English, fallback text

## Localization

**Content Language**:
The user-selected language (`简体中文`, `繁體中文`, or `English`) governing on-screen terminal chrome, **Desktop Workspace** labels, **Archive Record** prose, and downloadable text exports, while leaving **Authored English Graphics** and **Operator Input** unchanged.
_Avoid_: App locale, system language, host language

**Host Property Locale**:
The interface language of the Wallpaper Engine application itself, which governs labels and dropdown options in the external wallpaper settings panel independently of **Content Language**.
_Avoid_: Wallpaper language, content locale
