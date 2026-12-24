---
name: mcode-card-style
description: >-
  Fixed visual contract for every show_widget card reply in MiniMax Code chat: font scale,
  borders, three background layers, adaptive grid, built-in charts and metrics, controls,
  step diagrams, quizzes, formulas and saved state. Load together with visualize before
  calling show_widget. Use for all replies, including short text and daily chat.
---

# MCode 卡片

## 頭尾

第一行：

```html
<link rel='stylesheet' href='https://cdn.jsdelivr.net/gh/ET921/html-ans@v2.8/v2/hooks/mc-base.css'>
```

用到元件或互動時，最後放：

```html
<script src='https://cdn.jsdelivr.net/gh/ET921/html-ans@v2.8/v2/hooks/mc-kit.js'></script>
```

有計算或畫面更新時，再加一段 `<script>(window.mcq = window.mcq || []).push(function (kit) { … });</script>`，`…` 只放計算；沒有計算就不加。

不寫基準 `<style>`。按鈕切換、步驟、自測、存檔、數字格式、圖表、Metric 交給 mc-kit，寫法見 `references/interactive.md`。hook 會修正 h1、行內 font-size、缺 mc-root、表格外框、重複 id 與舊版連結，缺 mc-kit 時補上。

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
| `mc-grid` | 自適應格線；加 `data-min='110'` 到 `'260'` 調最小欄寬，預設 150px |
| `mc-metrics` | 放 2–4 張 `mc-stat` 的數值格線（最小 140px） |
| `mc-stat` + `mc-num` | 數值小卡 / 數字（16px）；加 `data-tone='good'｜'warn'｜'bad'` 標色 |
| `mc-chart` | 內建圖表容器：`data-mc-chart='bar'` 或 `'line'`，見 interactive.md |
| `mc-pill` | 標籤；加 `data-tone='on'｜'warn'｜'bad'` 表示啟用或狀態 |
| `mc-wrap` | 長標籤自動換行（格線、卡片、表單標籤已預設套用） |
| `table table-sm mc-table` | 表格，放在 `mc-pad` 內的 `<div class='mc-tablewrap'>` 裡 |
| `mc-pad viz-controls` | 一組帶標題的控制項（滑桿、選項）；同輩控制項放 `mc-grid data-min='200'` |
| `mc-pad mc-controls row items-center gap-2` | 一排按鈕（追問、播放） |

## 規則

- 字級只用 16 / 13 / 12px；SVG 文字用 `font-size='13'` 或 `'12'`。顏色用主題變數，不寫 hex。
- 一層 1px 邊框；不用陰影、漸層。
- 全文放在面板裡，卡片外只留一句 60 字內的結論。短回覆一個 `mc-panel` 即可。
- 自己寫的 id 全卡唯一；重複 id 會讓卡片無法顯示。能用 class 就不用 id。
- 問「什麼是、原理、怎麼運作、流程、結構」的講解必含 SVG 圖解，畫法讀 `references/vibe-widget.md`（沒圖解的講解卡會在顯示前退回一次）。查表、對照、試算類不用圖解。

## 互動與版面

- **先給控制項**：有可調參數時，第一個控制項放在卡片前段（標題後的第一個面板），讓讀者先玩模型再看說明；不要先堆一大段文字或表格才給滑桿。
- **結論由狀態推導**：標題、數字、圖表、說明都用 `kit.bind` 從同一組控制項值算出；HTML 內先寫預設值，不要寫死互相矛盾的結論。
- **優先內建元件**：數字比較用 `mc-metrics`（`mc-stat`）或 `data-mc-chart`，不要手繪長條圖 SVG 與畫軸 JS；SVG 只留給分步圖解、幾何、示意圖。
- **版面自適應**：比較數字用 `mc-metrics` 或 `mc-grid`；同輩控制項放同一列（`mc-grid data-min='200'` 或 `viz-controls`）；長標籤加 `mc-wrap` 自動換行。面板最多兩三欄，窄螢幕自動堆疊。

## 公式（KaTeX 0.16.11）

- 行內：`<span data-mc-math>E = mc^2</span>`；區塊：`<div data-mc-math='block'>\int_0^1 x^2\,dx = \frac{1}{3}</div>`，放在 `mc-pad mc-body` 裡。
- 屬性內容只寫 LaTeX 本體，不要包 `$`、`\(` 或 `\[`。mc-kit 偵測到 `[data-mc-math]` 才從 jsDelivr 載入 KaTeX CSS 與 JS；卡片最後一行要有 mc-kit.js 的 script（hook 會自動補）。
- 解析或載入失敗時顯示原始 TeX，不影響其他內容；不要自己載入 KaTeX，也不要改寫成 `<math>`。
- 回覆文字（卡片外）仍用 Markdown `$…$` / `$$…$$`，由 App 渲染。

## 參考

- 控制項、分步圖、自測、計算、存檔、圖表、Metric：`references/interactive.md`。它取代 visualize 的 `references/interactive.md`，不要讀後者；visualize 裡 Intl 格式化、clamp、setWidgetState 的寫法也改用 mc-kit。
- 圖表、3D、精密幾何才讀 visualize 的 `chart.md`、`diagram.md`；一般數字比較用 `data-mc-chart` 即可。

## 骨架

```html
<link rel='stylesheet' href='https://cdn.jsdelivr.net/gh/ET921/html-ans@v2.8/v2/hooks/mc-base.css'>
<div class='mc-root stack'>
  <p class='text-lg font-medium'>一句結論</p>
  <div class='mc-panel'>
    <div class='mc-head'>房貸試算</div>
    <div class='mc-pad viz-controls'>
      <div class='mc-grid' data-min='200'>
        <label class='form-label'>年利率 <input type='range' class='form-range' data-mc-key='rate' min='0.5' max='8' step='0.1' value='2.5' data-fmt='num:1' data-unit='%'> <output>2.5%</output></label>
      </div>
    </div>
    <div class='mc-pad'>
      <div class='mc-metrics'>
        <div class='mc-stat'><div class='text-xs text-muted'>每月還款</div><div class='mc-num pay'>25,287 元</div></div>
      </div>
    </div>
    <div class='mc-pad'>
      <div class='mc-chart' data-mc-chart='bar' data-mc-values='[20585,22089,23656,25287]' data-mc-labels='["1.5%","2.0%","2.5%","3.0%"]' data-mc-highlight='2' data-mc-format='num:0' data-mc-label='不同利率下的每月還款'></div>
    </div>
    <div class='mc-foot'>註解</div>
  </div>
</div>
```
