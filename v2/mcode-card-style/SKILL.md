---
name: mcode-card-style
description: >-
  Fixed visual contract for every show_widget card reply in MiniMax Code chat: font scale,
  border hierarchy, radius, table style, three layered backgrounds, and the vibe-learning
  step-by-step SVG diagram rule for explanations. Load together with visualize before calling
  show_widget. Use for all replies, including short text and daily chat.
---

# MCode 卡片樣式

## 第一行固定放 CSS link

```html
<link rel='stylesheet' href='https://cdn.jsdelivr.net/gh/ET921/html-ans@v2.4/v2/hooks/mc-base.css'>
```

不要自寫基準 `<style>`。link 寫進卡片原文，展開檢視、重新載入歷史時才仍有樣式；hook 只能改即時畫面，缺 link 時才補注入。hook 也會自動修正 h1、行內 font-size、缺 `.mc-root`、未包外框的表格。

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
| `mc-table` | 表格（搭 `table table-sm`，hook 自動包 `mc-tablewrap`） | 表頭 12px、內容 13px |
| `mc-controls` | 控制列，按鈕統一 28px 高 | — |

背景三層：L0 `--card`（面板）、L1 `--muted`（head、foot、控制列）、L2 foreground 4%（stage）。表格：外框 22%、表頭 10%、偶數列 5%。顏色一律用主題變數與 `color-mix`，不寫 hex。

## 規則

- 字級只用 16 / 13 / 12px；SVG 文字用 `font-size='13'` 或 `'12'` 屬性，不要用 style。
- 面板與小卡各一層 1px 邊框，選中狀態改邊框顏色，不加粗；不用陰影、漸層。
- 回覆全文放在面板裡，卡片外只留一句 60 字內的結論（卡片送出後 hook 會提醒，不會擋下重寫，避免重複回覆）。
- 短回覆一個 `mc-panel` 即可，不要為填滿而拆多張卡。
- 表格自己包 `<div class='mc-tablewrap'>`（放在 `mc-pad` 裡），展開檢視才有外框。

## 圖解（vibe-learning）

講解、原理、流程、結構類回覆（什麼是、怎麼運作）**必含一幅 SVG 圖解**，card-guard 會在無圖解的講解卡顯示前退回一次。畫之前先讀 `references/vibe-widget.md`（分步圖模板與畫法）。使用者說「不用圖」時免。

## 骨架

```html
<link rel='stylesheet' href='https://cdn.jsdelivr.net/gh/ET921/html-ans@v2.4/v2/hooks/mc-base.css'>
<div class='mc-root stack'>
  <p class='text-lg font-medium'>一句結論</p>
  <div class='mc-panel'>
    <div class='mc-head'>區塊標題</div>
    <div class='mc-pad mc-body'><p class='text-sm'>內文</p></div>
    <div class='mc-foot'>註解</div>
  </div>
</div>
```
