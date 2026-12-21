# html-ans v2：對話內卡片（show_widget）樣式、元件與 harness 守門

v2 把回覆從 HTML 檔改成 MiniMax Code 對話內的 `show_widget` 卡片。樣式與互動元件從 jsDelivr 載入，hooks 負責檢查與自動修正，不靠模型自律。

## 內容

| 路徑 | 作用 |
| --- | --- |
| `v2/mcode-card-style/SKILL.md` | 類名表、字級、邊框、三層背景、表格規則、mc-kit 元件語法 |
| `v2/mcode-card-style/references/vibe-widget.md` | vibe-learning 分步 SVG 圖解的畫法與標記模板 |
| `v2/hooks/mc-base.css` | 基準樣式；卡片第一行用 jsDelivr 連結載入 |
| `v2/hooks/mc-kit.js` | 元件庫：分步圖（`data-mc-steps`）、翻卡自測（`data-mc-quiz`）；卡片最後一行載入 |
| `v2/hooks/card-guard.py` | PreToolUse(show_widget)：自動修正 h1、行內 font-size、缺 mc-root、表格外框；舊版 CSS / mc-kit 連結改成當前版本；用了元件卻缺 mc-kit 時補上；講解類問題的卡片沒有 SVG 時，在顯示前退回一次 |
| `v2/hooks/post-card.py` | PostToolUse(show_widget)：讀真實結果。成功時提醒只回一句文字；失敗時把錯誤原因交給模型，要求修正後重送 |
| `v2/hooks/reply-guard.py` | Stop：本輪完全沒呼叫 show_widget，或本輪的卡片全部失敗時，擋下一次；文字過長只記錄，不擋 |
| `v2/hooks/hooks.example.json` | hooks.json 範例 |

## 元件（mc-kit）

```html
<link rel='stylesheet' href='https://cdn.jsdelivr.net/gh/ET921/html-ans@v2.5/v2/hooks/mc-base.css'>
<div class='mc-root stack'>
  <div class='mc-panel'>
    <div class='mc-stage'>
      <svg data-mc-steps viewBox='0 0 600 240'>
        <g data-step='1'>第 1 步起出現</g>
        <g data-step='2-2'>只在第 2 步出現</g>
        <g data-say='1'>第 1 步的說明，之後變淡</g>
      </svg>
    </div>
  </div>
  <div class='mc-panel' data-mc-quiz>
    <div class='mc-pad mc-body'><p data-q='問題'>答案</p></div>
  </div>
</div>
<script src='https://cdn.jsdelivr.net/gh/ET921/html-ans@v2.5/v2/hooks/mc-kit.js'></script>
```

- 按鈕、步數、自測進度由 mc-kit 產生，不產生任何 id，所以不會撞 id。
- 標為「不會」的題目寫進卡片狀態 `modelContent.mcQuiz`，下一輪模型讀得到。
- mc-kit 沒載入時，分步圖顯示完整最後一步，自測列出全部題目與答案。
- 按鈕文字依卡片文字自動選繁中、簡中或英文；也可用 `lang` 屬性指定。

## 安裝（MiniMax Code，macOS / Linux）

```bash
git clone -b v2 https://github.com/ET921/html-ans.git /tmp/html-ans-v2
mkdir -p ~/.minimax/hook-scripts ~/.minimax/skills/mcode-card-style
cp /tmp/html-ans-v2/v2/hooks/*.py /tmp/html-ans-v2/v2/hooks/mc-base.css ~/.minimax/hook-scripts/
cp -R /tmp/html-ans-v2/v2/mcode-card-style/. ~/.minimax/skills/mcode-card-style/
```

1. 把 `hooks.example.json` 的內容合併進 `~/.minimax/hooks.json`，保留 `"enabled": true`，並依實際 python3 路徑調整 command。
2. 把下方全域規則加進 `~/.minimax/AGENTS.md`。
3. 新對話才會載入新規則；hooks 從下一則訊息起生效。

## 全域規則

```markdown
# 全域規則

## Answer me with widget 高頻模式
[widget-ans always-on] 回覆一律用 show_widget 出卡，含日常短回覆與閒聊；全文放在卡片面板裡，卡片外只留一句 60 字內的結論或指向。出卡前先載入 visualize 與 mcode-card-style（同一對話只載入一次），照後者的類名與 mc-kit 元件寫，頭尾照它規定加 CSS link 與 mc-kit script，不要自寫基準 CSS 或 px 字級，樣式由 hooks 檢查。講解、原理、流程、結構類回覆必含分步 SVG 圖解（vibe-learning，做法見 mcode-card-style/references/vibe-widget.md）。樣式或流程要改進時，先更新 skill 或 hook 腳本再執行。不要生成 html-ans 頁面或 HTML 檔，除非使用者明確要求。純命令輸出、使用者要求純文字、子 Agent 向父 Agent 的內部匯報除外。
```

## 版本與 CDN

- 目前版本 v2.5；CSS 與 mc-kit 用同一個 tag。
- jsDelivr 的 `@v2` 分支與 `@2` 範圍寫法實測回傳 404，所以固定版本號。
- 改 CSS 或 mc-kit.js 時：提交、打新 tag、把 `card-guard.py` 的 `CSS_VERSION` 與 SKILL.md、vibe-widget.md 裡的連結改成新版。card-guard 會把舊版連結改成 `CSS_VERSION`。
- 新 tag 可能先回 404；用 `https://purge.jsdelivr.net/gh/ET921/html-ans@<tag>/v2/hooks/<檔名>` 清快取後重試。

## 已知限制

- 不要在 Stop hook 因文字過長而擋下：重試時模型會再畫一張同樣的卡，對話裡出現重複回覆。
- show_widget 驗證在 PreToolUse 之後；只有 PostToolUse 看得到真實結果，所以「卡片已顯示」的提示放在 PostToolUse。
- 對話紀錄存的是模型原文；hook 改寫的 HTML 可能不會保留在重載畫面，所以 SKILL.md 要求模型自己寫 CSS link 與 mc-kit script。
- 元件的按鈕在卡片串流完、script 執行後才出現；串流期間先顯示完整內容。
- reply-guard 依賴對話紀錄檔判斷本輪是否出卡；若紀錄尚未寫入，可能誤擋一次，不會迴圈。
- 識圖 hook 不在此 repo。
