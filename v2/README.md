# html-ans v3：對話內卡片（show_widget）樣式、元件、複製按鈕與卡片引用

v2 把回覆從 HTML 檔改成 MiniMax Code 對話內的 `show_widget` 卡片。樣式與互動元件從 jsDelivr 載入，hooks 負責檢查與自動修正，不靠模型自律。

v3.0 加入：每張卡片右上角的自動複製按鈕、卡片 ID／摘要與 session 註冊表、card-index 索引 hook，以及重載安全的 `mc-card-ref` 引用更新（hook 展開＋privateContent 自癒快照；無快照時顯示 placeholder 與「重新產生」）。

## 內容

| 路徑 | 作用 |
| --- | --- |
| `v2/mcode-card-style/SKILL.md` | 頭尾連結、類名、規則 |
| `v2/mcode-card-style/references/interactive.md` | mc-kit 寫法；取代 visualize 內建的 interactive.md |
| `v2/mcode-card-style/references/vibe-widget.md` | vibe-learning 分步 SVG 圖解的畫法 |
| `v2/hooks/mc-base.css` | 基準樣式；卡片第一行用 jsDelivr 載入 |
| `v2/hooks/mc-kit.js` | 元件庫、圖表與 KaTeX 公式渲染；卡片最後載入 |
| `v2/hooks/card-guard.py` | PreToolUse(show_widget)：先按標記分流（`mc-root`／`mc-panel`／`mc-base.css`／`mc-kit.js`／`data-mc-*`）——原生 Live UI 卡原樣放行，CardAns 卡才修正 h1、行內 font-size、表格外框、Markdown 圍欄、重複 id、缺 mc-root／mc-kit；講解必含圖解的觸發詞收窄為「什麼是／什麼原理／explain what」 |
| `v2/hooks/post-card.py` | PostToolUse(show_widget)：讀真實結果；原生卡成功／失敗都靜默；CardAns 卡成功 promote pending 入註冊表並回傳短訊息（允許多張 show_widget），保存 last-good；失敗清 pending 並告知舊卡仍有效 |
| `v2/hooks/card-index.py` | UserPromptSubmit：只在 prompt 涉及更新／引用／卡片時注入最近 5 張卡 ID＋摘要（≤420 字元；`MCODE_CARD_INDEX=0` 可關） |
| `v2/hooks/card_registry.py` | 共用註冊表／pending（原子寫入、0700/0600、上限 50 張、meta 計數器） |
| `v2/hooks/card_policy.py` | 共用政策引擎：整輪助手文字、跨 session 傳送內容、session_send 長文、raw HTML、清單／表格／標題、60 字上限與純文字豁免；`reply-guard`／`wrap-guard`／`send-guard` 共用 |
| `v2/hooks/wrap-guard.py` | PreToolUse(wrap_up)：回合結束前先檢查格式；卡外長文或 raw HTML 會退回工具結果，在同一個工具循環內補 show_widget，避免 Stop hook 退回形成假 user 訊息 |
| `v2/hooks/send-guard.py` | PreToolUse(session_send)：防止跨 session 長文取代本 session 卡片；只允許一句短摘要連同原 session ID／卡 ID（≤200 字）；兩次退回後放行避免死循環 |
| `v2/hooks/viz_router.py` | 標記式分流：CardAns 標記存在才走 CardAns pipeline，其餘原生卡保持原樣 |
| `v2/hooks/reply-guard.py` | Stop 最後防線：套用 `card_policy` 到整輪所有輸出通道（含 assistant 文字與 session_send）；不因 `stop_hook_active` 盲目放行；每 turn 最多退 2 次後放開 |
| `v2/hooks/hooks.example.json` | hooks.json 範例 |

## mc-kit 元件（v3.0）

| 標記 | 作用 |
| --- | --- |
| `svg[data-mc-steps]` + `data-step` / `data-say` | 分步圖：上一步、下一步、步數 |
| `[data-mc-quiz]` + `p[data-q]` | 翻卡自測；不會的題目存進 `modelContent.mcQuiz` |
| `input[data-mc-key]`（range、number、checkbox）、`select[data-mc-key]` | 夾值、`<output>` 讀數、aria-valuetext、存檔與還原 |
| `.segmented[data-mc-key]` + `button[data-v]` | 單選；加 `data-mc-filter='選擇器'` 可篩列或篩欄 |
| `button[data-mc-ask]` | 追問；宿主不支援時隱藏 |
| `button[data-mc-play]` + `kit.loop(fn)` | 播放 / 暫停；減少動態時預設暫停 |
| `(window.mcq = window.mcq || []).push(function (kit) { … })` | 計算邏輯；不論 script 載入先後都會執行。`kit.bind`、`get`、`set`、`clamp`、`num`、`pct`、`money`、`delta`、`loop` |
| `[data-mc-math]`、`[data-mc-math="block"]` | KaTeX 0.16.11 公式；有公式才從 jsDelivr 載入 CSS 與 JS，失敗時保留原始 TeX |
| `.mc-chart[data-mc-chart="bar"｜"line"]` + `data-mc-values` / `data-mc-labels` / `data-mc-highlight` | 內建長條／折線圖；主題色 SVG、強調格用 accent；`kit.chart(el, { values, labels, highlight })` 動態重畫 |
| `.mc-metrics` + `.mc-stat` + `.mc-num` | 自適應數值格；`kit.metric(el, value, { format, unit, tone })` 更新讀數與色調 |
| `.mc-grid[data-min="110"…"260"]` | 自適應格線；同輩控制項放同一列，長標籤由 `.mc-wrap` 自動換行 |
| `[data-mc-progress]`、`[data-mc-ring]`、`[data-mc-units]` | 進度條、環形進度、單位格（最多 400 格）；`kit.progress`、`kit.ring`、`kit.units` 更新 |
| `[data-mc-chips][data-mc-key]` + `button[data-v]` | 多選 Chip 陣列，aria-pressed 與 `data-tone="on"` 同步、存檔 |
| `[data-mc-carousel]` + `[data-mc-slide]` | 輪播，自動加上一張／下一張與頁數，位置存 private |
| `[data-mc-sheet-toggle]` + target `hidden` | Sheet 抽屜開關、aria-expanded |
| `[data-mc-points]`、`.mc-motion[data-mc-motion]` | 自動旋轉點雲、spin／pulse／float CSS 動效，減少動態時停止 |
| `details.mc-panel`、`.mc-avatar`、`.mc-figure` | Accordion（零 JS）、頭像、圖說；DatePicker／TimePicker 用原生 input date/time 加 `data-mc-key` |
| `data-mc-source`、自動 `.mc-audit-bar` | 一鍵「查看原始資料」與「重設預設值」；模型只需寫公式與假設 |

| 自動 `.mc-copy` 按鈕 | 每個 `.mc-panel` 右上角各自一個 28×28 複製按鈕（冇 panel 時 `.mc-root` 一個）；`window.minimax.copyText`→`navigator.clipboard`→`execCommand` 後備；`mc-kit:copy`；`data-mc-copy='off'` 可停用 |
| `data-mc-card-id` / `data-mc-summary` | 卡片身份；hook 在 PostToolUse 成功後寫入 `$MINIMAX_HOOKS_DATA/cards/<session>.json` |
| `.mc-card-ref` stub + `data-mc-set` | 引用更新；hook 展開 `data-mc-initial`、`data-mc-ref-from`；重載由 `privateContent.mcSnap` 自癒或 placeholder |
| `kit.card()` / `kit.cardText()` | 卡片 ID 與可複製文字（測試／進階 API） |

mc-kit 不產生 id，所以不會造成 duplicate_id。

## v3.1.1：提示詞精簡

- **點解要精簡**：元件 index 化只減 output tokens；prompt 大頭係 SKILL.md（6,570 字元）＋interactive.md（10,774 字元）＋vibe-widget.md（2,028 字元），合共 19,372 字元／7,989 tokens。
- **做咗乜**：三份文件重寫成 compact 規則＋速查表＋一個精簡骨架；完整範例縮短、重複規則去重、只保留關鍵屬性與 API；vibe-widget 模板壓縮；加回一行 kit 格式化工具（num／pct／money／delta／fmt／clamp）。冇改動 mc-kit.js／mc-base.css／hooks（仍係 v3.1.0 資產）。
- **實測（同題房貸試算，kiro/grok-4.7，溫度 0.2，各一次）**：prompt tokens 8,075 → 3,858（-52%）；輸出字元 3,667 → 3,676；輸出 tokens 1,728 → 2,312（單次樣本波動）。
- **回歸驗證**：card-guard 無 deny；Chrome headless 渲染：3 滑桿、3 指標、5 柱圖表、audit bar、bind 更新、panel 複製按鈕全部正常；ref 更新 stub 展開為 data-mc-initial 並套用 rate=3.5；多面板卡（3 panel）→ 3 個複製按鈕、各自複製範圍正確。

## v3.0：複製按鈕、卡片引用與重載自癒

- **複製按鈕**：mc-kit 自動在每個 `.mc-panel` 右上角加各自嘅 `.mc-copy`（點擊只複製該 panel；冇 panel 時才 `.mc-root` 一個）（28×28、inline SVG copy/check icon）。複製目前可見文字（表格 Tab、SVG text、✓ 已選 chip；排除 audit bar／隱藏面板／script／按鈕自己）。狀態 idle→busy→ok（1.6s）／fail（2.4s），`aria-live`，事件 `mc-kit:copy`。
- **卡片身份**：新卡 `data-mc-card-id` + `data-mc-summary`；PreToolUse 寫 `pending/<tool_use_id>.json`，PostToolUse 確認 ok 才 promote 入註冊表並在訊息回傳 ID；失敗清 pending、不留幽靈卡。索引 hook（UserPromptSubmit，`card-index.py`，`MCODE_CARD_INDEX=0` 可關）每輪注入最近 12 張卡的 ID＋摘要（≤800 字元）。
- **引用更新**：模型只寫短 stub（≤550 字元）；hook 驗證 scaffold、base、`data-mc-set` 型別／範圍／step／選項（錯即 deny 並列可用值），展開成 `data-mc-initial` 覆寫初始值與重設基準；衍生卡不可再引用。
- **重載自癒**：引用卡即時展開時由 mc-kit 擷取容器原稿（含後面才出現的 inline script）存 `widgetState.privateContent.mcSnap`（JSON ≤15000 bytes，宿主上限 16 KiB）；重載時 stub 還原 DOM、依序重跑 script 再 `kit.init()`；無快照／超額／被淘汰／readOnly 時顯示 placeholder＋「重新產生」（`data-mc-ask`）。
- **已知限制**：舊卡（v2.9 link）重載後不會有複製按鈕；快照只覆蓋 ≤8 KiB 的卡；每 session 100 個 widget 上限會淘汰舊快照；重載自癒可靠 standalone runtime 與 mock widgetState 驗證，真機重載建議在測試 session 再確認一次。

## v2.9：元件分類與信任工具列

- **元件分類**：SKILL.md 與 interactive.md 把元件分成「數據分析」（chart、metrics、progress、ring、units、table）、「數據輸入」（data-mc-key、segmented、chips、filter）、「版面與呈現」（panel、grid、pill、avatar、figure、Accordion、lucide）、「導覽與互動」（carousel、sheet、steps、quiz、play、points、motion）與「信任層」。
- **信任工具列**：只要卡片含圖表、進度／環形／單位格、Metric 或任何控制項，mc-kit 自動在 `.mc-root` 尾端加「查看原始資料」與「重設預設值」。原始資料面板列出每張圖的標籤與數值、進度數值、Metric 現值與 `data-mc-source` 的公式假設；重設會還原 HTML 預設值並清除已存狀態。
- **新元件**：Progress、Ring、Units、多選 Chips、Carousel、Sheet、Accordion 樣式、Avatar、Figure、日期／時間輸入、`data-mc-points` 點雲、`.mc-motion` 動效；`mc-base.css` 與 `card-guard.py` 觸發同步更新。
- **解題邏輯**：數字錯了看不出來的風險，靠「先給控制項 → 狀態推導數字 → 必寫 data-mc-source → 一鍵看原始資料 → 一鍵回退預設」五步降低，而不是只靠模型自律。

## v2.8：參考 OpenBlocks UI 的改進

- **內建圖表與 Metric**：新增 `data-mc-chart`（bar／line）、`.mc-metrics`／`.mc-stat` Tone、`kit.chart`、`kit.metric`，常用數字比較不必再手繪長條圖 SVG 與座標計算。
- **版面自適應**：新增 `.mc-grid`（`data-min` 110–260px 自動換欄）與 `.mc-wrap`；同輩控制項同一列，長標籤自動換行。
- **提示詞先給控制項、狀態推導結論**：SKILL.md 與 interactive.md 要求第一個可調控制項放卡片前段，標題、數字、圖表與說明都由 `kit.bind` 從同一組 `data-mc-key` 算出。
- **新版失敗不拆上一版**：card-guard 自動重命名重複 id、拆掉 Markdown 圍欄；空 html 或截斷卡第一次直接退回不顯示，舊卡維持在畫面上；post-card 成功時保存 last-good 並在失敗時提示「舊卡仍有效、只修正重送一次」；reply-guard 對「舊卡成功、較新卡失敗」也提示一次。
- **SKILL.md 修復**：v2.7 的 SKILL.md 曾被重複區塊損壞，v2.8 重寫為乾淨單一版本。

## 公式（KaTeX 0.16.11）

卡片內用 `data-mc-math`，寫 LaTeX 本體（不要包 `$`）：

```html
<span data-mc-math>E = mc^2</span>
<div data-mc-math="block">u = (1-\xi)\,u_{\text{MLP}} + \xi\,u_{\text{KAN}}</div>
```

- mc-kit 偵測到 `[data-mc-math]` 才 lazy load `katex.min.css`（23,335 bytes）與 `katex.min.js`（275,414 bytes）自 jsDelivr，字型由同一 CDN 提供；卡片沒有公式就不請求。
- 行內用 `<span data-mc-math>`，區塊用 `data-mc-math="block"`（過寬可橫向捲動）。
- 解析錯誤或 CDN 失敗時保留原始 TeX、標 `data-mc-math-error`，不影響其他內容。
- 渲染完成會發 `mc-kit:math` 事件（`{ ok, rendered, failed, version }`）；`kit.math(scope)` 可手動重跑。不自動解析 `$…$`。

## 表格左右留白

App 卡片 sandbox 內建的表格樣式是 `.table-sm th, .table-sm td { padding: 8px 16px 8px 0 }`，基礎 `:where(th, td)` 也是左內距 0、最後一欄右內距 0，所以第一欄會貼著邊框。mc-base.css 對 `.mc-root` 內所有表格的頭尾格設 14px（約 4 個半形空格）；篩欄後由 mc-kit 標記每列可見的頭尾格；表格直接放在 `.mc-panel` 時，內層外框改為無框，避免兩條線。

v2.6 用 App 自己的 runtime.js 與 visualize.css（從本機安裝包讀出，不在此 repo）渲染測試：8 種表格擺法、舊版連結、無連結、深色主題、篩掉第一欄或最後一欄，邊框到文字的距離都是 14px。

## 安裝（MiniMax Code，macOS / Linux）

```bash
git clone -b v2 https://github.com/ET921/html-ans.git /tmp/html-ans-v2
mkdir -p ~/.minimax/hook-scripts ~/.minimax/skills/mcode-card-style
cp /tmp/html-ans-v2/v2/hooks/*.py /tmp/html-ans-v2/v2/hooks/mc-base.css ~/.minimax/hook-scripts/
cp -R /tmp/html-ans-v2/v2/mcode-card-style/. ~/.minimax/skills/mcode-card-style/
```

1. 把 `hooks.example.json` 合併進 `~/.minimax/hooks.json`，保留 `"enabled": true`，並依實際 python3 路徑調整 command。
2. 把下方全域規則加進 `~/.minimax/AGENTS.md`。
3. 新對話才會載入新規則；hooks 從下一則訊息起生效。

## 全域規則

```markdown
# 全域規則

## Answer me with widget 高頻模式
[widget-ans always-on] 回覆一律用 show_widget 出卡，含日常短回覆與閒聊；全文放在卡片面板裡，卡片外只留一句 60 字內的結論或指向。出卡前先載入 visualize 與 mcode-card-style（同一對話只載入一次），照後者的類名與 mc-kit 元件寫，頭尾照它規定加 CSS link 與 mc-kit script，不要自寫基準 CSS 或 px 字級，樣式由 hooks 檢查。講解、原理、流程、結構類回覆必含分步 SVG 圖解（vibe-learning，做法見 mcode-card-style/references/vibe-widget.md）。樣式或流程要改進時，先更新 skill 或 hook 腳本再執行。不要生成 html-ans 頁面或 HTML 檔，除非使用者明確要求。純命令輸出、使用者要求純文字、子 Agent 向父 Agent 的內部匯報除外。
```

## 版本與 CDN

- 目前 v3.1.1：提示詞精簡版（SKILL＋interactive＋vibe 由 19,372 字元／7,989 prompt tokens 減到 10,636 字元／約 3,800 tokens，約 -52%；元件、規則、複製按鈕、引用更新不變）。mc-kit 與 CSS 仍用 v3.1.0 tag。jsDelivr 的 `@v2` 與 `@2` 寫法實測 404，所以固定版本號。
- 發布順序：提交並打新 tag → 確認 CDN 回 200 → 才把 `card-guard.py` 的 `CSS_VERSION` 改成新版。先改 `CSS_VERSION` 會讓所有卡片連到還不存在的檔案。
- 新 tag 可能先回 404；用 `https://purge.jsdelivr.net/gh/ET921/html-ans@<tag>/v2/hooks/<檔名>` 清快取後重試。

## 已知限制

- 不要在 Stop hook 因文字過長而擋下：重試時模型會再畫一張同樣的卡。
- 對話紀錄存的是模型原文；hook 改寫的 HTML 可能不會保留在重載畫面，所以 SKILL.md 要求模型自己寫 CSS 與 mc-kit 連結。
- visualize 內建的 SKILL.md 與 interactive.md 是 App 檔案，這裡不修改；mcode-card-style 的 interactive.md 指示模型改讀自己的版本。
- 寬表格被 App 自動加上橫向捲動時，右側留白隨捲動位置而定。
- KaTeX（0.16.11）由 jsDelivr 載入，只有卡片含 `[data-mc-math]` 才會請求；離線或 CDN 失敗時公式以原始 TeX 顯示。不自動解析 `$…$`，卡片內要用 `data-mc-math`。
- 識圖 hook 不在此 repo。

## Demo 影片

2026-12-22 錄製的 12 秒操作示範。GitHub README 會移除 `<video>` 標籤，所以內嵌動畫 GIF（960×739，約 0.95 MB）直接在頁面播放；要看原畫質請開下面兩個檔案：

![Demo：v2 卡片操作示範](media/demo-2026-12-22.gif)

- [demo-2026-12-22.mp4](media/demo-2026-12-22.mp4)（391 KB，H.264，12.3 秒；點開在 GitHub 的檔案頁播放）
- [demo-2026-12-22.mov](media/demo-2026-12-22.mov)（原始檔，2.2 MB，2164×1666）

