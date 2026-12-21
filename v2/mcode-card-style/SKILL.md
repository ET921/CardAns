---
name: mcode-card-style
description: >-
  Fixed visual contract for every show_widget card reply in MiniMax Code chat: font scale,
  border hierarchy, radius, and the three layered background surfaces built from theme CSS
  variables. Load together with visualize before calling show_widget. Use for all replies,
  including short text explanations and daily chat.
---

# MCode 卡片固定樣式

回覆卡片一律照這份樣式寫，不要每次臨時發明字級、邊框或色碼。
卡片放在 `show_widget` 的 `html` 片段裡；載入 `visualize` 取得沙盒與元素限制，本檔只負責外觀。

## 字級（只用這五個，不要在 style 屬性或自訂規則裡寫 font-size 的 px 值）

| 用途 | 寫法 | 大小 |
| --- | --- | --- |
| 卡片開頭標題（整張卡最多一個） | `text-lg font-medium` | 16px |
| 區塊標題、表頭 | `.mc-head` 或 `text-sm font-medium` | 13px |
| 內文、清單、表格儲存格、數字說明 | `text-sm` | 13px |
| 頁腳、圖說、標籤 | `mc-foot` 或 `text-xs text-muted` | 12px |
| 數值 | `.mc-num` | 16px、tabular-nums |

不要在卡片裡用 `h1`、內嵌 `<small>` 或行內 `style="font-size:…"`。表格用 `table table-sm`。

## 邊框與圓角

- 外層面板 `.mc-panel`：`1px solid var(--border)`、圓角 `var(--radius-card)`、底色 `var(--card)`、`overflow: hidden`。
- 面板內分段：只在上緣或下緣加 `1px solid var(--border)` 分隔（`.mc-head` 下緣、`.mc-foot` 上緣），不要再套第二層完整圓角框。
- 獨立小卡（數值 `.mc-stat`）：`1px solid var(--border)`、圓角 `var(--radius-control)`、底色 `var(--card)`。
- 標籤 `.mc-pill`：`1px solid var(--border)`、圓角 999px；只有「選中 / 狀態」才把邊框顏色換成 accent 或 category 色，粗細仍是 1px。
- 不要 `box-shadow`、漸層、2px 以上的裝飾邊；SVG 圖線可以到 2px。

## 背景三層（由主題變數算，不寫 hex）

| 層 | 規則 | 用在哪 |
| --- | --- | --- |
| L0 底 | `var(--card)` | 面板底色 |
| L1 帶 | `var(--muted)` | 表頭、頁腳、控制列（`.mc-head`、`.mc-foot`、`.mc-layer1`） |
| L2 舞台 | `color-mix(in srgb, var(--foreground) 4%, var(--card))` | 預覽區、3D 舞台（`.mc-stage`） |
| 色標 | `color-mix(in srgb, var(--category-orange|blue|green|red) 14%, var(--card))`、邊框 50% | 狀態欄、數值卡、強調列 |

寫死 hex 會在深色 / 淺色主題下失效，所以固定的是這組「變數 + 百分比」配方，不是顏色值。

## 內距與排列

- 面板內距：`.mc-pad`、`.mc-stage` 用 `padding: 12px 14px`；`.mc-head` 用 `10px 14px`；`.mc-foot` 用 `8px 14px`。
- 面板內元素間距 8px；數值卡格線 `grid-template-columns: repeat(auto-fit, minmax(150px, 1fr))`、gap 8px。
- 控制項用 `.viz-controls`，分段鈕用 `.segmented`（包在 `.form-label` 裡），按鈕用 `.btn`、`.btn-sm`、`.btn-primary`。
- 面板內有多段文字時包在 `.mc-body`（flex column、gap 8px），段落不要直接相貼。
- 區塊標題 `.mc-head` 固定 600 字重，和 13px 內文拉開層級。

## 基準 CSS（由 harness 強制注入，模型不用寫）

PreToolUse hook `card-guard.py` 在每次 `show_widget` 前把 `/Users/evan/.minimax/hook-scripts/mc-base.css` 注入成 `<style id="mc-base">`，所以模型不必也不應再複製上表全部規則，只寫 `.mc-*` 類名與真正必要的卡片專屬樣式。

hook 同時會擋下：

- 最外層缺少 `.mc-root` 容器：拒絕，請加 `class="mc-root stack"`。
- 出現 `<h1>` 或行內 `style="font-size:…"`：拒絕，改用 token 類名。
- `.mc-table` 忘了包 `.mc-tablewrap`：hook 自動補上外框。

## 骨架

```html
<div class="mc-root stack">
  <p class="text-lg font-medium">一句結論</p>
  <div class="mc-panel">
    <div class="mc-head">區塊標題</div>
    <div class="mc-pad">內文 text-sm</div>
    <div class="mc-foot">註解 text-xs</div>
  </div>
</div>
```

## 表格（必須有外框與底色區分）

- 表格一律放在 `.mc-pad` 裡，外包一層 `.mc-tablewrap`：邊框 `color-mix(in srgb, var(--foreground) 22%, var(--card))`、圓角 8px、`overflow: hidden`，不要讓表格直接貼在面板邊上。
- 表頭底色 `color-mix(in srgb, var(--foreground) 10%, var(--card))`、字重 600、字色 `var(--foreground)`，下緣同一條 22% 邊線。
- 內容列 13px，列與列之間 1px `color-mix(in srgb, var(--foreground) 12%, var(--card))`；偶數列底色 `color-mix(in srgb, var(--foreground) 5%, var(--card))`。
- 最後一列不畫下緣；表格別再用第二層外框。

## 圖與控制項補充

- SVG 內文字不准寫 px：節點名稱用 `font-size: var(--text-sm)`（13px）加 `font-weight: 500`，副標與箭頭標籤用 `font-size: var(--text-xs)`（12px）。用 flex 或對齊線對齊，不要靠目測。
- 同一列的控制項（segmented 按鈕、`.btn`、pill）統一 `min-height: 28px`，垂直置中：`.mc-root .mc-controls button { min-height: 28px; display: inline-flex; align-items: center; justify-content: center; }`。
- 狀態 pill 的「完成 / 啟用」不得只靠淺灰底：`.mc-pill[data-tone="on"] { background: color-mix(in srgb, var(--primary) 14%, var(--card)); border-color: color-mix(in srgb, var(--primary) 45%, var(--card)); color: var(--foreground); }`。
- 色點與標籤文字之間留 8px（`margin-right: 8px`），不要貼字。
- 虛線只用在回傳路徑，端點對齊節點中心線；同一條線的 dash 間距保持一致。

## 檢查

- 全卡只有一個 16px 標題；表格與內文都是 13px；SVG 節點 13px、副標 12px。
- 沒有行內 font-size、沒有 hex / rgb 色碼、沒有陰影。
- 面板與小卡各只有一層 1px 邊框，選中狀態靠邊框顏色而不是粗細。
