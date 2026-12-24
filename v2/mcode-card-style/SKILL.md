---
name: mcode-card-style
description: >-
  Fixed visual contract for every show_widget card reply in MiniMax Code chat: font scale,
  borders, adaptive grid, built-in data-analysis components (charts, metrics, progress, ring,
  units), trust toolbar (raw data + reset), controls, carousel, sheet, chips, motion and saved
  state. Load together with visualize before calling show_widget. Use for all replies.
---

# MCode 卡片

## 頭尾

第一行必寫（link 與 script 都要由模型自己寫齊；hook 的即時改寫唔會入對話紀錄，重載後要靠原稿）：

```html
<link rel='stylesheet' href='https://cdn.jsdelivr.net/gh/ET921/html-ans@v3.1.0/v2/hooks/mc-base.css'>
```

最後必寫（即使冇互動都要寫；右上角複製按鈕靠 mc-kit 自動加）：

```html
<script src='https://cdn.jsdelivr.net/gh/ET921/html-ans@v3.1.0/v2/hooks/mc-kit.js'></script>
```

有計算或畫面更新時，再加一段 `<script>(window.mcq = window.mcq || []).push(function (kit) { … });</script>`，`…` 只放計算；沒有計算就不加。

不寫基準 `<style>`。按鈕切換、步驟、自測、存檔、數字格式、圖表、進度、輪播、Chips 與信任工具列交給 mc-kit；寫法見 `references/interactive.md`。hook 會修正 h1、行內 font-size、缺 mc-root、表格外框、重複 id 與舊版連結。

## 元件分類

| 類別 | 元件 | 用途 |
| --- | --- | --- |
| 數據分析 | `data-mc-chart`（bar／line）、`.mc-metrics`＋`.mc-stat`＋`.mc-num`、`data-mc-progress`、`data-mc-ring`、`data-mc-units`、`table.mc-table` | 把數字、比例、趨勢可視化；必須能追溯原始資料與假設 |
| 數據輸入 | `[data-mc-key]`（range／number／select／checkbox／date／time）、`.segmented`、`[data-mc-chips]`、`data-mc-filter` | 讓讀者調參數；存檔與還原 |
| 版面與呈現 | `mc-panel`、`mc-grid`、`mc-metrics`、`mc-stat`、`mc-pill`、`mc-avatar`、`mc-figure`、lucide 圖示、`details.mc-panel`（Accordion）、`mc-wrap` | 排版、標籤、頭像、圖說與可展開註解 |
| 導覽與互動 | `[data-mc-carousel]`、`[data-mc-sheet-toggle]`、`svg[data-mc-steps]`、`[data-mc-quiz]`、`[data-mc-play]`、`[data-mc-points]`、`.mc-motion` | 輪播、抽屜、分步、自測與動效 |
| 信任層 | `data-mc-source`、自動 `.mc-audit-bar`（查看原始資料＋重設預設值） | 數據分析卡的必備守門 |

## 類名

| 類名 | 用途 |
| --- | --- |
| `mc-root stack` | 最外層；可加 `data-mc-source='公式或假設'` |
| `text-lg font-medium` | 卡片標題，每張一個（16px） |
| `mc-panel` / `mc-head` / `mc-pad` / `mc-body` / `mc-foot` | 面板、標題列、內距、多段間距、註解列 |
| `mc-stage` | 圖解、預覽、點雲舞台 |
| `mc-grid` | 自適應格線；加 `data-min='110'` 到 `'260'` 調最小欄寬 |
| `mc-metrics` | 放 2–4 張 `mc-stat` 的數值格線（最小 140px） |
| `mc-stat`＋`mc-num` | 數值小卡；加 `data-tone='good'｜'warn'｜'bad'` |
| `mc-progress` / `mc-ring` / `mc-units` | 進度條、環形進度、單位格；配 `data-mc-progress` / `data-mc-ring` / `data-mc-units` |
| `mc-chart` | 內建圖表容器：`data-mc-chart='bar'｜'line'` |
| `mc-chips` | 多選 Chip 容器，加 `data-mc-chips` 與 `data-mc-key` |
| `mc-carousel`＋`mc-carousel-slide` | 輪播；容器加 `data-mc-carousel`，每張子元素加 `data-mc-slide` |
| `mc-avatar` / `mc-figure` | 頭像、圖＋圖說 |
| `mc-wrap` / `mc-pill` | 長標籤換行、標籤 |
| `details.mc-panel`＋`summary.mc-head` | Accordion，零 JS |
| `table table-sm mc-table` | 表格，放在 `mc-pad` 內的 `<div class='mc-tablewrap'>` 裡 |

## 規則

- 字級只用 16 / 13 / 12px；SVG 文字用 `font-size='13'` 或 `'12'`。顏色用主題變數，不寫 hex。
- 一層 1px 邊框；不用陰影、漸層。
- 全文放在面板裡，卡片外只留一句 60 字內的結論。短回覆一個 `mc-panel` 即可。
- 自己寫的 id 全卡唯一；重複 id 會讓卡片無法顯示。能用 class 就不用 id。
- 問「什麼是、原理、怎麼運作、流程、結構」的講解必含 SVG 圖解，畫法讀 `references/vibe-widget.md`（沒圖解的講解卡會在顯示前退回一次）。查表、對照、試算類不用圖解。

## 互動、版面與信任

- **先給控制項**：有可調參數時，第一個控制項放在卡片前段（標題後的第一個面板）。
- **結論由狀態推導**：標題、數字、圖表、說明都用 `kit.bind` 從同一組控制項值算出；HTML 內先寫預設值。
- **優先內建元件**：數字比較用 `mc-metrics`、`data-mc-chart`、`data-mc-progress`、`data-mc-ring`、`data-mc-units`；不要手繪長條圖、畫軸或比例尺。
- **版面自適應**：比較數字用 `mc-metrics` 或 `mc-grid`；同輩控制項放同一列；長標籤用 `mc-wrap`。
- **數據分析卡必設 `data-mc-source`**：在 `.mc-root`、圖表或其外包元素寫 `data-mc-source='公式、單位與假設'`；可多個，會集中顯示在原始資料面板。
- **信任工具列自動出現**：卡片只要有圖表、進度／環形／單位格、`mc-metrics` 或控制項，mc-kit 會在 `.mc-root` 尾端自動加「查看原始資料」與「重設預設值」：前者列出每張圖的標籤與數值、指標目前讀值與假設；後者把所有控制項還原成 HTML 預設值並清掉已存狀態。不要把這兩顆按鈕藏起來或自己重做。
- **不要讓數字憑空出現**：每個圖表或指標都要能從控制項或 `data-mc-source` 解釋；沒有公式就寫「示範資料」。

## 公式（KaTeX 0.16.11）

- 行內：`<span data-mc-math>E = mc^2</span>`；區塊：`<div data-mc-math='block'>\int_0^1 x^2\,dx = \frac{1}{3}</div>`，放在 `mc-pad mc-body` 裡。
- 屬性內容只寫 LaTeX 本體，不要包 `$`、`\(` 或 `\[`。mc-kit 偵測到 `[data-mc-math]` 才 lazy load KaTeX；不要自己載入或改寫成 `<math>`。
- 回覆文字（卡片外）仍用 Markdown `$…$` / `$$…$$`。

## 卡片身份與引用（v3.0）

- **每張新卡**：最外層 `data-mc-card-id`（小寫英數與連字號，2–32 字元、以英數開頭，例 `loan-01`）與 `data-mc-summary`（≤60 字元結論摘要）。ID 在 session 內唯一；重複或格式錯會在顯示前退回。
- **要改同一張卡的參數／情境**：不要重貼整張 HTML，寫引用 stub（≤550 字元）：

```html
<link rel='stylesheet' href='https://cdn.jsdelivr.net/gh/ET921/html-ans@v3.1.0/v2/hooks/mc-base.css'>
<div class='mc-card-ref mc-root stack' data-mc-ref='loan-01' data-mc-card-id='loan-02' data-mc-set='{"salary":60000,"rate":0.1}' data-mc-summary='月薪 6 萬、利率 10% 的房貸版本'>引用更新：loan-02</div>
<script src='https://cdn.jsdelivr.net/gh/ET921/html-ans@v3.1.0/v2/hooks/mc-kit.js'></script>
```

- `data-mc-set` 只寫純值（string／number／boolean／純量陣列），鍵要係 base 卡實際有的 `data-mc-key`；range／number 要喺 min/max 之內、對齊 step；select／segmented／chips 要寫清單內的值。錯咗會在顯示前退回並列可用值，唔會出錯卡。
- 引用只改控制項初始值；base 卡的文字／數字／圖表一定要由 `kit.bind` 導出。冇 `data-mc-key` 的卡、或本身係引用產生的卡，唔可以用引用。
- 引用卡第一次顯示由 hook 展開；重新開 session 時靠 mc-kit 自癒還原（快照 ≤8 KiB）；還原唔到會顯示 placeholder，讀者可按「重新產生」。
- 要換主題、加減面板、改圖表種類或改文案 → 寫完整新卡。
- 每次只引用一張；引用後照樣卡片外一句 60 字內收尾。

## 複製按鈕（v3.0，自動）

- 每個 `.mc-panel` 小卡片由 mc-kit 自動喺右上角加自己嘅 `.mc-copy` 圖示按鈕（28×28）；點擊只複製嗰個 panel 嘅文字（成張卡都冇 panel 時，先加喺 .mc-root 右上角）。模型唔好自己寫複製按鈕或用 `mc-copy` 類名。
- 點擊複製目前可見文字（表格 Tab、SVG 文字、✓ 已選 chip；排除審計列、隱藏面板、按鈕同 script）。
- 特殊卡可加 `data-mc-copy='off'` 停用。

## 參考

- 控制項、圖表、進度、Chips、輪播、Sheet、信任工具列、API：`references/interactive.md`。
- 分步圖解：`references/vibe-widget.md`。
- 只有 3D 或精密幾何才讀 visualize 的 `chart.md`、`diagram.md`。

## 骨架

```html
<link rel='stylesheet' href='https://cdn.jsdelivr.net/gh/ET921/html-ans@v3.1.0/v2/hooks/mc-base.css'>
<div class='mc-root stack' data-mc-card-id='loan-01' data-mc-summary='利率 2.5%、30 年，每月還 25,287 元' data-mc-source='每月還款＝本息平均攤還公式，貸款 640 萬'>
  <p class='text-lg font-medium'>一句結論</p>
  <div class='mc-panel'>
    <div class='mc-head'>房貸試算</div>
    <div class='mc-pad viz-controls'>
      <div class='mc-grid' data-min='200'>
        <label class='form-label'>年利率 <input type='range' class='form-range' data-mc-key='rate' min='0.5' max='8' step='0.1' value='2.5' data-fmt='num:1' data-unit='%'> <output>2.5%</output></label>
      </div>
    </div>
    <div class='mc-pad'><div class='mc-metrics'><div class='mc-stat'><div class='text-xs text-muted'>每月還款</div><div class='mc-num pay'>25,287 元</div></div></div></div>
    <div class='mc-pad'><div class='mc-chart' data-mc-chart='bar' data-mc-values='[20585,22089,23656,25287]' data-mc-labels='["1.5%","2.0%","2.5%","3.0%"]' data-mc-highlight='2' data-mc-format='num:0' data-mc-label='不同利率下的每月還款'></div></div>
    <div class='mc-foot'>註解</div>
  </div>
</div>
<script src='https://cdn.jsdelivr.net/gh/ET921/html-ans@v3.1.0/v2/hooks/mc-kit.js'></script>
```
