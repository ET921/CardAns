# CardAns

> 把 MiniMax Code 的 `show_widget` 回覆變成好看、可互動、可複製的卡片。

**CardAns** 是原 `html-ans` 的 v2／v3 卡片方案，現在是 repo 的主線。它幫你處理三件事：

- **一致的卡片樣式**：字級、間距、邊框與深淺主題統一，不用每次重寫 CSS。
- **現成互動元件**：指標、圖表、進度、滑桿、分步圖、KaTeX 公式與複製按鈕。
- **自動檢查的 hooks**：出卡前修正格式、補上卡片 ID 與摘要、展開卡片引用；失敗時保留上一張成功的卡片。

## Demo

2026-12-22 錄製的 12 秒操作示範（GitHub 會直接渲染成播放器）：

https://github.com/user-attachments/assets/d277fedb-d29c-4f46-91c0-871672c247a9

- [原始 MP4](https://github.com/ET921/CardAns/blob/main/v2/media/demo-2026-12-22.mp4)（391 KB，H.264，12.3 秒）
- [原始 MOV](https://github.com/ET921/CardAns/blob/main/v2/media/demo-2026-12-22.mov)（2.2 MB，2164×1666）
- [GIF 備份](https://github.com/ET921/CardAns/blob/main/v2/media/demo-2026-12-22.gif)（0.95 MB）

## 快速開始

需求：MiniMax Code（macOS / Linux）與 Python 3。以下指令可直接複製。

### 1. 下載 repo

```bash
git clone https://github.com/ET921/CardAns.git /tmp/cardans
```

### 2. 安裝 hooks 與 skill

```bash
mkdir -p ~/.minimax/hook-scripts ~/.minimax/skills/mcode-card-style
cp /tmp/cardans/v2/hooks/*.py /tmp/cardans/v2/hooks/mc-base.css ~/.minimax/hook-scripts/
cp -R /tmp/cardans/v2/mcode-card-style/. ~/.minimax/skills/mcode-card-style/
```

### 3. 合併 hooks 設定

把 `v2/hooks/hooks.example.json` 的內容合併到 `~/.minimax/hooks.json`，保留 `"enabled": true`，並依實際環境調整 `python3` 路徑。

### 4. 加入全域規則（可選）

<details>
<summary>展開要貼到 ~/.minimax/AGENTS.md 的內容</summary>

```markdown
[widget-ans always-on] 回覆一律用 show_widget 出卡，含日常短回覆與閒聊；全文放在卡片面板裡，卡片外只留一句 60 字內的結論或指向。出卡前先載入 visualize 與 mcode-card-style（同一對話只載入一次），照後者的類名與 mc-kit 元件寫，頭尾照它規定加 CSS link 與 mc-kit script，不要自寫基準 CSS 或 px 字級，樣式由 hooks 檢查。講解、原理、流程、結構類回覆必含分步 SVG 圖解（vibe-learning，做法見 mcode-card-style/references/vibe-widget.md）。樣式或流程要改進時，先更新 skill 或 hook 腳本再執行。不要生成 html-ans 頁面或 HTML 檔，除非使用者明確要求。純命令輸出、使用者要求純文字、子 Agent 向父 Agent 的內部匯報除外。
```

</details>

### 5. 開一個新對話

新對話才會載入新規則；hooks 會在下一則訊息開始生效。

> [!TIP]
> 不確定怎麼開始？直接對 MiniMax Code 說「用卡片解釋 X」或「做一個可調參數的計算卡片」，skill 就會接手。

## 運作方式

| 時機 | 檔案 | 作用 |
| --- | --- | --- |
| 出卡前 | `v2/hooks/card-guard.py` | 修正常見格式問題、補齊 mc-kit、注入卡片 ID 與摘要、展開 `mc-card-ref` |
| 出卡後 | `v2/hooks/post-card.py` | 確認卡片成功顯示，寫入 session 註冊表與 last-good；失敗時提示舊卡仍有效 |
| 每輪開始 | `v2/hooks/card-index.py` | 注入最近 12 張卡的 ID 與摘要，方便引用舊卡 |
| 整輪結束 | `v2/hooks/reply-guard.py` | 本輪沒出卡或卡片失敗時提醒一次；有背景子 Agent 時不阻擋 |

## 常用元件

| 想做什麼 | 使用什麼 |
| --- | --- |
| 調參數、即時算結果 | `input[data-mc-key]`、`select[data-mc-key]`、`.segmented`、`kit.bind` |
| 數字指標 | `.mc-metrics`、`.mc-stat`、`.mc-num`、`kit.metric` |
| 長條圖／折線圖 | `.mc-chart[data-mc-chart="bar"｜"line"]`、`kit.chart` |
| 進度、環形、單位格 | `[data-mc-progress]`、`[data-mc-ring]`、`[data-mc-units]` |
| 分步圖、翻卡自測 | `svg[data-mc-steps]`、`[data-mc-quiz]` |
| 多選、輪播、抽屜 | `[data-mc-chips]`、`[data-mc-carousel]`、`[data-mc-sheet-toggle]` |
| 公式 | `[data-mc-math]`、`[data-mc-math="block"]`（KaTeX） |
| 引用舊卡 | `.mc-card-ref` + `data-mc-set` |
| 原始資料與重設 | 在卡片加 `data-mc-source`，mc-kit 會自動加上工具列 |

完整寫法見 `v2/mcode-card-style/references/interactive.md`。

## 專案結構

| 路徑 | 內容 |
| --- | --- |
| `v2/mcode-card-style/` | 卡片 skill：規則、元件寫法與分步圖指南 |
| `v2/hooks/` | mc-base.css、mc-kit.js、hooks 腳本與設定範例 |
| `v2/media/` | Demo 影片與 GIF |
| `SKILL.md`、`scripts/`、`examples/`、`references/` | 舊版 html-ans 一頁 HTML 圖解技能（保留，非主線） |

## 版本與 CDN

- 目前版本：`v3.1.1`（提示詞精簡版，卡片功能不變）。
- CSS 與 mc-kit 固定使用 `v3.1.0` tag：`https://cdn.jsdelivr.net/gh/ET921/CardAns@v3.1.0/v2/hooks/...`
- 發布新版本時，先提交並打 tag，確認 jsDelivr 回傳 200 後，再更新 `card-guard.py` 的 `CSS_VERSION`。
- 舊 `ET921/html-ans` 的 jsDelivr 連結仍可正常使用。

## 已知限制

- 卡片重載後的行為取決於宿主保存的 widget 狀態；引用卡需要 `privateContent` 快照才能自動還原。
- KaTeX 公式由 jsDelivr 載入，離線時會顯示原始 TeX。
- 寬表格會由 App 自動加上橫向捲動。
- hooks 目前只支援 MiniMax Code；其他宿主可直接使用 `mcode-card-style` skill。

## 舊版 html-ans

舊的一頁 HTML 圖解技能仍在主線目錄中（`SKILL.md`、`scripts/`、`examples/`），需要 Node.js 20+；說明與截圖留在 `v2` 分支的 README。若只使用 CardAns 卡片，可以忽略這一節。

## 授權

MIT。上游授權與字型授權見 `licenses/` 與各檔案標示。
