---
name: mcode-card-style
description: >-
  Fixed visual contract for every show_widget card reply in MiniMax Code chat: font scale,
  border hierarchy, radius, table style and three layered backgrounds. Base CSS is injected by a
  PreToolUse hook, so the model only writes class names. Load together with visualize before
  calling show_widget. Use for all replies, including short text and daily chat.
---

# MCode 卡片樣式

基準 CSS 由 PreToolUse hook（card-guard.py）在 show_widget 前按用到的類名注入。**不要自寫這些規則的 `<style>`**，只寫類名。hook 也會自動修正 h1、行內 font-size、缺少 `.mc-root`、未包外框的表格。

## 類名

| 類名 | 用途 | 字級 |
| --- | --- | --- |
| `mc-root stack` | 最外層 | — |
| `text-lg font-medium` | 卡片標題，每張卡一個 | 16px |
| `mc-panel` | 外框面板，1px 邊框、圓角 12px | — |
| `mc-head` | 區塊標題，帶 L1 背景與下緣線 | 13px/600 |
| `mc-pad` / `mc-body` | 內距 / 多段文字（gap 8px） | 內文 `text-sm` 13px |
| `mc-foot` | 註解，帶 L1 背景與上緣線 | 12px |
| `mc-stage` | 預覽、圖、3D 舞台（L2 背景） | — |
| `mc-stat` + `mc-num` | 數值小卡 / 數字 | 16px |
| `mc-pill`，`data-tone="on"` | 狀態標籤 | 12px |
| `mc-table` | 表格（搭 `table table-sm`，hook 自動包 `mc-tablewrap`） | 表頭 12px、內容 13px |
| `mc-controls` | 控制列，按鈕統一 28px 高 | — |

背景三層：L0 `--card`（面板）、L1 `--muted`（head、foot、控制列）、L2 foreground 4%（stage）。表格：外框 22%、表頭 10%、偶數列 5%。顏色一律用主題變數與 `color-mix`，不寫 hex。

## 規則

- 字級只用 16 / 13 / 12px；SVG 文字用 `var(--text-sm)`、`var(--text-xs)`，不寫 px。
- 面板與小卡各一層 1px 邊框，選中狀態改邊框顏色，不加粗；不用陰影、漸層。
- 回覆全文放在面板裡，卡片外只留一句 60 字內的結論（Stop hook 檢查）。
- 短回覆用一個 `mc-panel` 即可，不要為填滿而拆多張卡。

## 骨架

```html
<div class="mc-root stack">
  <p class="text-lg font-medium">一句結論</p>
  <div class="mc-panel">
    <div class="mc-head">區塊標題</div>
    <div class="mc-pad mc-body"><p class="text-sm">內文</p></div>
    <div class="mc-foot">註解</div>
  </div>
</div>
```
