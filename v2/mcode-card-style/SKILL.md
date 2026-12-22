---
name: mcode-card-style
description: >-
  Fixed visual contract for every show_widget card reply in MiniMax Code chat: font scale,
  borders, three background layers, table style, and mc-kit.js components for step diagrams,
  quizzes, controls and saved state. Load together with visualize before calling show_widget.
  Use for all replies, including short text and daily chat.
---

# MCode 卡片

## 頭尾

第一行：

```html
<link rel='stylesheet' href='https://cdn.jsdelivr.net/gh/ET921/html-ans@v2.7/v2/hooks/mc-base.css'>
```

用到元件或互動時，最後放：

```html
<script src='https://cdn.jsdelivr.net/gh/ET921/html-ans@v2.7/v2/hooks/mc-kit.js'></script>
```

有計算或畫面更新時，再加一段 `<script>(window.mcq = window.mcq || []).push(function (kit) { … });</script>`，`…` 只放計算；沒有計算就不加。

不寫基準 `<style>`。按鈕切換、步驟、自測、存檔、數字格式交給 mc-kit，寫法見 `references/interactive.md`。hook 會修正 h1、行內 font-size、缺 mc-root、表格外框與舊版連結，缺 mc-kit 時補上。

## 類名

| 類名 | 用途 |
| --- | --- |
| `mc-root stack` | 最外層 |
| `text-lg font-medium` | 卡片標題，每張一個（16px） |
| `mc-panel` | 外框面板 |
| `mc-head` | 區塊標題列（13px、600） |
| `mc-pad` / `mc-body` | 內距 / 多段間距 8px；內文用 `text-sm`（13px） |
| `mc-foot` | 註解列（12px） |
| `mc-stage` | 圖解、預覽、3D 舞台 |
| `mc-stat` + `mc-num` | 數值小卡 / 數字（16px） |
| `mc-pill` | 標籤；加 `data-tone='on'` 表示啟用或「是」，不加是一般狀態 |
| `table table-sm mc-table` | 表格，放在 `mc-pad` 內的 `<div class='mc-tablewrap'>` 裡 |
| `mc-pad viz-controls` | 一組帶標題的控制項（滑桿、選項） |
| `mc-pad mc-controls row items-center gap-2` | 一排按鈕（追問、播放） |

## 規則

- 字級只用 16 / 13 / 12px；SVG 文字用 `font-size='13'` 或 `'12'`。顏色用主題變數，不寫 hex。
- 一層 1px 邊框；不用陰影、漸層。
- 全文放在面板裡，卡片外只留一句 60 字內的結論。短回覆一個 `mc-panel` 即可。
- 自己寫的 id 全卡唯一；重複 id 會讓卡片無法顯示。能用 class 就不用 id。
- 問「什麼是、原理、怎麼運作、流程、結構」的講解必含 SVG 圖解，畫法讀 `references/vibe-widget.md`（沒圖解的講解卡會在顯示前退回一次）。查表、對照、試算類不用圖解。

## 公式（KaTeX 0.16.11）

- 行內：`<span data-mc-math>E = mc^2</span>`；區塊：`<div data-mc-math='block'>\int_0^1 x^2\,dx = \frac{1}{3}</div>`，放在 `mc-pad mc-body` 裡。
- 屬性內容只寫 LaTeX 本體，不要包 `---
name: mcode-card-style
description: >-
  Fixed visual contract for every show_widget card reply in MiniMax Code chat: font scale,
  borders, three background layers, table style, and mc-kit.js components for step diagrams,
  quizzes, controls and saved state. Load together with visualize before calling show_widget.
  Use for all replies, including short text and daily chat.
---

# MCode 卡片

## 頭尾

第一行：

```html
<link rel='stylesheet' href='https://cdn.jsdelivr.net/gh/ET921/html-ans@v2.7/v2/hooks/mc-base.css'>
```

用到元件或互動時，最後放：

```html
<script src='https://cdn.jsdelivr.net/gh/ET921/html-ans@v2.7/v2/hooks/mc-kit.js'></script>
```

有計算或畫面更新時，再加一段 `<script>(window.mcq = window.mcq || []).push(function (kit) { … });</script>`，`…` 只放計算；沒有計算就不加。

不寫基準 `<style>`。按鈕切換、步驟、自測、存檔、數字格式交給 mc-kit，寫法見 `references/interactive.md`。hook 會修正 h1、行內 font-size、缺 mc-root、表格外框與舊版連結，缺 mc-kit 時補上。

## 類名

| 類名 | 用途 |
| --- | --- |
| `mc-root stack` | 最外層 |
| `text-lg font-medium` | 卡片標題，每張一個（16px） |
| `mc-panel` | 外框面板 |
| `mc-head` | 區塊標題列（13px、600） |
| `mc-pad` / `mc-body` | 內距 / 多段間距 8px；內文用 `text-sm`（13px） |
| `mc-foot` | 註解列（12px） |
| `mc-stage` | 圖解、預覽、3D 舞台 |
| `mc-stat` + `mc-num` | 數值小卡 / 數字（16px） |
| `mc-pill` | 標籤；加 `data-tone='on'` 表示啟用或「是」，不加是一般狀態 |
| `table table-sm mc-table` | 表格，放在 `mc-pad` 內的 `<div class='mc-tablewrap'>` 裡 |
| `mc-pad viz-controls` | 一組帶標題的控制項（滑桿、選項） |
| `mc-pad mc-controls row items-center gap-2` | 一排按鈕（追問、播放） |

## 規則

- 字級只用 16 / 13 / 12px；SVG 文字用 `font-size='13'` 或 `'12'`。顏色用主題變數，不寫 hex。
- 一層 1px 邊框；不用陰影、漸層。
- 全文放在面板裡，卡片外只留一句 60 字內的結論。短回覆一個 `mc-panel` 即可。
- 自己寫的 id 全卡唯一；重複 id 會讓卡片無法顯示。能用 class 就不用 id。
- 問「什麼是、原理、怎麼運作、流程、結構」的講解必含 SVG 圖解，畫法讀 `references/vibe-widget.md`（沒圖解的講解卡會在顯示前退回一次）。查表、對照、試算類不用圖解。

 或 `\(`。mc-kit 偵測到 `[data-mc-math]` 才從 jsDelivr 載入 KaTeX CSS 與 JS；卡片最後一行要有 mc-kit.js 的 script（hook 會自動補）。
- 解析或載入失敗時顯示原始 TeX，不影響其他內容；不要自己載入 KaTeX，也不要改寫成 `<math>`。
- 回覆文字（卡片外）仍用 Markdown `$…---
name: mcode-card-style
description: >-
  Fixed visual contract for every show_widget card reply in MiniMax Code chat: font scale,
  borders, three background layers, table style, and mc-kit.js components for step diagrams,
  quizzes, controls and saved state. Load together with visualize before calling show_widget.
  Use for all replies, including short text and daily chat.
---

# MCode 卡片

## 頭尾

第一行：

```html
<link rel='stylesheet' href='https://cdn.jsdelivr.net/gh/ET921/html-ans@v2.7/v2/hooks/mc-base.css'>
```

用到元件或互動時，最後放：

```html
<script src='https://cdn.jsdelivr.net/gh/ET921/html-ans@v2.7/v2/hooks/mc-kit.js'></script>
```

有計算或畫面更新時，再加一段 `<script>(window.mcq = window.mcq || []).push(function (kit) { … });</script>`，`…` 只放計算；沒有計算就不加。

不寫基準 `<style>`。按鈕切換、步驟、自測、存檔、數字格式交給 mc-kit，寫法見 `references/interactive.md`。hook 會修正 h1、行內 font-size、缺 mc-root、表格外框與舊版連結，缺 mc-kit 時補上。

## 類名

| 類名 | 用途 |
| --- | --- |
| `mc-root stack` | 最外層 |
| `text-lg font-medium` | 卡片標題，每張一個（16px） |
| `mc-panel` | 外框面板 |
| `mc-head` | 區塊標題列（13px、600） |
| `mc-pad` / `mc-body` | 內距 / 多段間距 8px；內文用 `text-sm`（13px） |
| `mc-foot` | 註解列（12px） |
| `mc-stage` | 圖解、預覽、3D 舞台 |
| `mc-stat` + `mc-num` | 數值小卡 / 數字（16px） |
| `mc-pill` | 標籤；加 `data-tone='on'` 表示啟用或「是」，不加是一般狀態 |
| `table table-sm mc-table` | 表格，放在 `mc-pad` 內的 `<div class='mc-tablewrap'>` 裡 |
| `mc-pad viz-controls` | 一組帶標題的控制項（滑桿、選項） |
| `mc-pad mc-controls row items-center gap-2` | 一排按鈕（追問、播放） |

## 規則

- 字級只用 16 / 13 / 12px；SVG 文字用 `font-size='13'` 或 `'12'`。顏色用主題變數，不寫 hex。
- 一層 1px 邊框；不用陰影、漸層。
- 全文放在面板裡，卡片外只留一句 60 字內的結論。短回覆一個 `mc-panel` 即可。
- 自己寫的 id 全卡唯一；重複 id 會讓卡片無法顯示。能用 class 就不用 id。
- 問「什麼是、原理、怎麼運作、流程、結構」的講解必含 SVG 圖解，畫法讀 `references/vibe-widget.md`（沒圖解的講解卡會在顯示前退回一次）。查表、對照、試算類不用圖解。

 / `$…$`，由 App 渲染。

## 參考

- 控制項、分步圖、自測、計算、存檔：`references/interactive.md`。它取代 visualize 的 `references/interactive.md`，不要讀後者；visualize 裡 Intl 格式化、clamp、setWidgetState 的寫法也改用 mc-kit。
- 圖表、3D、精密幾何才讀 visualize 的 `chart.md`、`diagram.md`。

## 骨架

```html
<link rel='stylesheet' href='https://cdn.jsdelivr.net/gh/ET921/html-ans@v2.7/v2/hooks/mc-base.css'>
<div class='mc-root stack'>
  <p class='text-lg font-medium'>一句結論</p>
  <div class='mc-panel'>
    <div class='mc-head'>區塊標題</div>
    <div class='mc-pad mc-body'><p class='text-sm'>內文</p></div>
    <div class='mc-pad'><div class='mc-tablewrap'><table class='table table-sm mc-table'>…</table></div></div>
    <div class='mc-foot'>註解</div>
  </div>
</div>
```
