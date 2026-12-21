---
name: mcode-card-style
description: >-
  Fixed visual contract for every show_widget card reply in MiniMax Code chat: font scale,
  border hierarchy, radius, table style, three layered backgrounds, mc-kit components (step
  diagrams, flashcard quiz) and the vibe-learning diagram rule for explanations. Load together
  with visualize before calling show_widget. Use for all replies, including short text and daily chat.
---

# MCode 卡片樣式

## 頭尾兩行

第一行固定放樣式：

```html
<link rel='stylesheet' href='https://cdn.jsdelivr.net/gh/ET921/html-ans@v2.5/v2/hooks/mc-base.css'>
```

用到分步圖或自測時，最後一行放元件庫：

```html
<script src='https://cdn.jsdelivr.net/gh/ET921/html-ans@v2.5/v2/hooks/mc-kit.js'></script>
```

不要自寫基準 `<style>`；分步圖與自測不要手寫 JS、按鈕或 id，由 mc-kit 產生。hook 會修正 h1、行內 font-size、缺 `.mc-root`、未包外框的表格與舊版連結，用了元件卻缺 script 時也會補上。

只用類名與元件的卡片不用讀 visualize 的 references；自訂模擬、圖表或 3D 時才讀。

## 類名

| 類名 | 用途 | 字級 |
| --- | --- | --- |
| `mc-root stack` | 最外層 | — |
| `text-lg font-medium` | 卡片標題，每張卡一個 | 16px |
| `mc-panel` | 外框面板，1px 邊框、圓角 12px | — |
| `mc-head` | 區塊標題，帶 L1 背景與下緣線 | 13px/600 |
| `mc-pad` / `mc-body` | 內距 / 多段文字（gap 8px） | 內文 `text-sm` 13px |
| `mc-foot` | 註解，帶 L1 背景與上緣線 | 12px |
| `mc-stage` | 圖解、預覽、3D 舞台（L2 背景） | — |
| `mc-stat` + `mc-num` | 數值小卡 / 數字 | 16px |
| `mc-pill`，`data-tone='on'` | 狀態標籤 | 12px |
| `mc-table` | 表格（搭 `table table-sm`） | 表頭 12px、內容 13px |
| `mc-controls` | 控制列，按鈕統一 28px 高 | — |

背景三層：L0 `--card`（面板）、L1 `--muted`（head、foot、控制列）、L2 foreground 4%（stage）。表格：外框 22%、表頭 10%、偶數列 5%。顏色一律用主題變數與 `color-mix`，不寫 hex。

## 元件（mc-kit）

| 元件 | 寫法 | mc-kit 產生 |
| --- | --- | --- |
| 分步圖 | `<svg data-mc-steps viewBox='…'>` 內：`<g data-step='k'>` 第 k 步起出現，`<g data-step='k-m'>` 只在 k 到 m 步，`<g data-say='k'>` 該步說明、之後變淡 | 上一步、下一步、步數；總步數自動計算 |
| 翻卡自測 | `<div data-mc-quiz>` 裡每題寫 `<p data-q='問題'>答案</p>` | 顯示答案、會、不會、只練不會的、打亂重來、進度與結果 |
| 分頁 | visualize 內建的 `.tabs` | 主程式處理 |

- 分步圖放在 `<div class='mc-stage'>` 裡，按鈕列會接在舞台下方。
- 自測題目放在 `<div class='mc-pad mc-body'>` 裡；使用者標為不會的題目存進卡片狀態（modelContent.mcQuiz），下一輪看得到。
- mc-kit 沒載入時，分步圖顯示完整最後一步，自測列出全部題目與答案。

## 規則

- 字級只用 16 / 13 / 12px；SVG 文字用 `font-size='13'` 或 `'12'` 屬性。
- 面板與小卡各一層 1px 邊框，選中狀態改邊框顏色；不用陰影、漸層。
- 回覆全文放在面板裡，卡片外只留一句 60 字內的結論。
- 短回覆一個 `mc-panel` 即可，不要為填滿而拆多張卡。
- 表格自己包 `<div class='mc-tablewrap'>`（放在 `mc-pad` 裡）。
- 自己寫的 id 全卡唯一；重複 id 會讓卡片無法顯示。

## 圖解（vibe-learning）

講解、原理、流程、結構類回覆必含一幅 SVG 圖解（無圖解的講解卡會在顯示前被退回一次）。畫法讀 `references/vibe-widget.md`。使用者說「不用圖」時免。

## 骨架

```html
<link rel='stylesheet' href='https://cdn.jsdelivr.net/gh/ET921/html-ans@v2.5/v2/hooks/mc-base.css'>
<div class='mc-root stack'>
  <p class='text-lg font-medium'>一句結論</p>
  <div class='mc-panel'>
    <div class='mc-head'>圖解</div>
    <div class='mc-stage'><svg data-mc-steps viewBox='0 0 600 240' role='img' aria-label='圖畫了什麼'></svg></div>
    <div class='mc-foot'>註解</div>
  </div>
  <div class='mc-panel' data-mc-quiz>
    <div class='mc-head'>自測</div>
    <div class='mc-pad mc-body'><p data-q='問題'>答案</p></div>
  </div>
</div>
<script src='https://cdn.jsdelivr.net/gh/ET921/html-ans@v2.5/v2/hooks/mc-kit.js'></script>
```
