# html-ans v2: 對話內卡片 (show_widget) 樣式與 harness 守門

v2 把回覆從 HTML 檔改成 MiniMax Code 對話內的 `show_widget` 卡片，並用 hooks 讓樣式與分段不靠模型自律。

## 內容

| 路徑 | 作用 |
| --- | --- |
| `v2/mcode-card-style/SKILL.md` | 類名表、字級、邊框、三層背景、表格規則 |
| `v2/mcode-card-style/references/vibe-widget.md` | vibe-learning 分步 SVG 圖解畫法與模板 |
| `v2/hooks/mc-base.css` | 基準樣式；卡片第一行用 jsDelivr 連結載入 |
| `v2/hooks/card-guard.py` | PreToolUse(show_widget)：自動修正 h1、行內 font-size、缺 mc-root、表格外框；缺 CSS link 時補樣式；舊版連結改成當前版本；講解類問題的卡片沒有 SVG 時，在顯示前退回一次；卡片送出後提醒只回一句文字 |
| `v2/hooks/reply-guard.py` | Stop：只在本輪完全沒呼叫 show_widget 時擋下一次；文字過長只記錄，不擋 |
| `v2/hooks/hooks.example.json` | hooks.json 範例 |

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
[widget-ans always-on] 回覆一律用 show_widget 出卡，含日常短回覆與閒聊；全文放在卡片面板裡，卡片外只留一句 60 字內的結論或指向。出卡前先載入 visualize 與 mcode-card-style（同一對話只載入一次），照後者的類名寫，卡片第一行加它規定的 CSS link，不要自寫基準 CSS 或 px 字級，樣式由 hooks 檢查。講解、原理、流程、結構類回覆必含分步 SVG 圖解（vibe-learning，做法見 mcode-card-style/references/vibe-widget.md）。樣式或流程要改進時，先更新 skill 或 hook 腳本再執行。不要生成 html-ans 頁面或 HTML 檔，除非使用者明確要求。純命令輸出、使用者要求純文字、子 Agent 向父 Agent 的內部匯報除外。
```

## 版本與 CSS 連結

- 卡片第一行連結：`https://cdn.jsdelivr.net/gh/ET921/html-ans@v2.4/v2/hooks/mc-base.css`。
- jsDelivr 的 `@v2` 分支與 `@2` 範圍寫法實測回傳 404，所以固定版本號。
- 改 CSS 時：提交、打新 tag（例如 v2.5）、把 `card-guard.py` 的 `CSS_VERSION` 與 SKILL.md 的連結改成新版。card-guard 會把任何舊版連結改成 `CSS_VERSION`。
- 新打的 tag 可能先回 404；用 `https://purge.jsdelivr.net/gh/ET921/html-ans@<tag>/v2/hooks/mc-base.css` 清快取後重試。

## 已知限制

- 不要在 Stop hook 因文字過長而擋下：重試時模型會再畫一張同樣的卡，對話裡出現重複回覆（實測 21:45 的對話）。

- 對話紀錄只存模型原文；hook 注入或改寫的內容是否保留在展開檢視，尚未驗證，所以 SKILL.md 要求模型自己寫 CSS link。
- reply-guard 依賴對話紀錄檔判斷本輪是否出卡；若紀錄尚未寫入，可能誤擋一次，不會迴圈（有 stop_hook_active 檢查）。
- 識圖 hook 不在此 repo。
