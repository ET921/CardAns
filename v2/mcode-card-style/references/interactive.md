# 互動卡（mc-kit v3.1）

卡片只寫標記；控制項狀態、存檔與還原、數字格式、分步圖、自測、圖表、進度、Chips、輪播、Sheet、動效與信任工具列由 mc-kit.js 處理。自己的 JS 只寫「值怎麼算、畫面怎麼更新」。

## 設計

- 開卡就是合理預設下的完整答案；可調參數做成控制項，不要先問使用者。
- **先給控制項**：第一個控制項放卡片前段（標題後的第一個面板）。
- **結論由狀態推導**：標題、數字、圖表與說明句都用 `kit.bind` 從同一組 `data-mc-key` 值算出；HTML 先寫預設值。
- **優先內建元件**：數字比較用 `mc-metrics`、`data-mc-chart`、`data-mc-progress`、`data-mc-ring`、`data-mc-units`；不要手寫長條圖 SVG 或比例尺。
- **數據分析卡必設 `data-mc-source`**：公式、單位、假設寫在 `.mc-root` 或元件上；mc-kit 會自動加「查看原始資料」與「重設預設值」工具列。
- **版面自適應**：比較數字放 `mc-metrics`；同輩控制項放 `mc-grid data-min='200'`；長標籤自動換行。
- 一個有意義的選擇對應一個控制項；不加無關篩選或評分。控制項放在它影響的圖或結果旁邊。

## 元件分類

| 類別 | 元件 |
| --- | --- |
| 數據分析 | `data-mc-chart`（bar／line）、`mc-metrics`＋`mc-stat`、`data-mc-progress`、`data-mc-ring`、`data-mc-units`、`mc-table` |
| 數據輸入 | `[data-mc-key]`（range／number／select／checkbox／date／time）、`.segmented`、`[data-mc-chips]`、`data-mc-filter` |
| 版面與呈現 | `mc-panel`、`mc-grid`、`mc-pill`、`mc-avatar`、`mc-figure`、lucide 圖示、`details.mc-panel`、`mc-wrap` |
| 導覽與互動 | `[data-mc-carousel]`、`[data-mc-sheet-toggle]`、`svg[data-mc-steps]`、`[data-mc-quiz]`、`[data-mc-play]`、`[data-mc-points]`、`.mc-motion` |
| 信任層 | `data-mc-source`、自動 `.mc-audit-bar`（查看原始資料／重設預設值） |

## 標記

| 需求 | 寫法 | mc-kit 做什麼 |
| --- | --- | --- |
| 連續數值 | `<label class='form-label'>標題 <input type='range' class='form-range' data-mc-key='k' min max step value data-fmt> <output>預設讀數</output></label>` | 夾在 min/max，更新 output 與 aria-valuetext，放開時存檔 |
| 輸入數字／文字 | `<input type='number'|'text' class='form-control' data-mc-key='k' …>` | 同上 |
| 日期／時間 | `<input type='date'|'time' class='form-control' data-mc-key='k' value='2026-12-24'>` | 值以字串存檔；日期時間選好才更新 |
| 長清單 | `<select class='form-select' data-mc-key='k'>…</select>` | 存檔、還原；數字選項轉 number |
| 開關 | `<input type='checkbox' class='form-switch' data-mc-key='k'>` | 值是 true / false |
| 2–4 選項 | `<div class='segmented' data-mc-key='k'><button type='button' data-v='a' aria-pressed='true'>A</button>…</div>` | 單選、aria-pressed、存檔；加 `data-mc-filter='選擇器'` 可篩列或篩欄 |
| 多選 Chip | `<div class='mc-chips' data-mc-chips data-mc-key='k'><button type='button' class='mc-pill' data-v='a' aria-pressed='true'>A</button>…</div>` | 多選，值是陣列；aria-pressed 與 data-tone='on' 同步，存檔 |
| 分步圖 | `<svg data-mc-steps>`，見 vibe-widget.md | 上一步、下一步、步數 |
| 翻卡自測 | `<div class='mc-panel' data-mc-quiz>` 內每題 `<p data-q='問題'>答案</p>` | 顯示答案、會／不會、只練不會的 |
| 長條／折線圖 | `<div class='mc-chart' data-mc-chart='bar' data-mc-values='[…]' data-mc-labels='[…]' data-mc-highlight='1' data-mc-format='num:0' data-mc-height='170' data-mc-label='圖表說明'></div>` | 主題色 SVG；強調格 accent；`kit.chart(el, {values, labels, highlight})` 重畫 |
| 數值格 | `<div class='mc-metrics'><div class='mc-stat'><div class='text-xs text-muted'>標籤</div><div class='mc-num'>0</div></div></div>` | `kit.metric(el, 值, {format, unit, tone})` 更新讀數與色調 |
| 進度條 | `<div class='mc-progress' data-mc-progress='60' data-mc-max='100' data-mc-label='完成度'></div>` | 角色 progressbar＋aria；`kit.progress(el, 值, max)` 更新 |
| 環形進度 | `<div class='mc-ring' data-mc-ring='60' data-mc-max='100' data-mc-label='達成率'></div>` | 畫 SVG 圓環與中央讀數；`kit.ring(el, 值, max)` 更新 |
| 單位格 | `<div class='mc-units' data-mc-units='60' data-mc-max='100' data-mc-cols='10' data-mc-label='單位格'></div>` | 100 格方格圖（最多 400 格）；`kit.units(el, 值, max, cols)` 更新 |
| 自適應欄 | `<div class='mc-grid' data-min='200'>…</div>`，`data-min` 可選 110–260 | 依寬度自動換欄；同輩控制項同列 |
| 手風琴 | `<details class='mc-panel'><summary class='mc-head'>標題</summary><div class='mc-pad'>…</div></details>` | 零 JS 展開收起；箭頭由 CSS 加 |
| 輪播 | `<div class='mc-carousel' data-mc-carousel><div class='mc-carousel-slide' data-mc-slide>…</div>…</div>` | 自動加上一張／下一張與頁數，位置存 private |
| Sheet | `<button type='button' class='btn btn-sm' data-mc-sheet-toggle='.my-sheet'></button><div class='mc-panel my-sheet' hidden>…</div>` | 切換 hidden、aria-expanded；按鈕留空會自動顯示「打開／收起」 |
| 頭像／頭像列 | `<span class='mc-avatar'>E</span>` | 32px 圓形頭像，內文居中 |
| 圖＋圖說 | `<figure class='mc-figure'><svg>…</svg><figcaption>說明</figcaption></figure>` | 圖說小字配色 |
| 圖示 | `<i data-lucide='target'></i>` | 由宿主 runtime 渲染 |
| 點雲 | `<div data-mc-points='48' data-mc-label='旋轉點雲'></div>`（放 `mc-stage` 內） | 自動畫 n 個點並繞 Y 軸旋轉；減少動態時靜止 |
| 動效 | 任意元素加 `.mc-motion` 與 `data-mc-motion='spin'｜'pulse'｜'float'` | CSS 動效；減少動態時自動停 |
| 播放／暫停 | `<button type='button' class='btn btn-sm' data-mc-play></button>`＋`kit.loop` | 按鈕文字；減少動態時預設暫停 |
| 追問 | `<button class='btn btn-sm' data-mc-ask='完整的第一人稱問題'>短標題</button>`，最多 3 個 | 點擊才送出；宿主不支援時隱藏 |
| 分頁 | visualize 的 `.tabs` | 主程式處理 |

`data-fmt`：`num:0`、`pct:1`、`money:HKD`、`delta:1`、`raw`；`data-unit='年'` 加在數字後。`data-tone` 可用 `good`／`warn`／`bad`。

## 信任工具列（自動）

- 卡片出現 `data-mc-chart`、`data-mc-progress`、`data-mc-ring`、`data-mc-units`、`.mc-metrics`、任何 `[data-mc-key]` 或 `[data-mc-audit]` 時，mc-kit 在 `.mc-root` 尾端加兩顆按鈕：
  - **查看原始資料**：展開面板，列出每張圖表的標籤與原始數值、進度／環形／單位格的數值與上限、所有 Metric 指標目前讀值，以及 `data-mc-source` 的公式與假設。
  - **重設預設值**：把所有控制項（含 Chips、選單、日期時間）還原成 HTML 預設值、清除該卡已存的 model 狀態、重新計算所有綁定，並顯示「已重設為預設值」。
- 模型只需：在 `.mc-root` 或元件寫 `data-mc-source='公式、單位與假設'`；不要自己再做一顆重設或原始資料按鈕。
- 原始資料面板的數值會隨控制項即時更新（改滑桿後再開仍是現值）。

## 複製按鈕（自動）

- mc-kit v3.1 在每個 `.mc-panel` 小卡片右上角各自自動掛一個 28×28 的 `.mc-copy` 圖示按鈕（`data-mc-kit-ui`、`data-mc-copy-ignore`）；點擊只複製該 panel 的可見文字（`data-mc-copy='off'` 加在 panel 可停用該 panel；加在 .mc-root 停用全部）。嵌套 panel（panel 內再有 .mc-panel）與 `[data-mc-kit-ui]` panel 不另掛按鈕；整張卡沒有 panel 時才在 .mc-root 掛一個複製整張卡。
- 點擊時用 `window.minimax.copyText(text)`（hosted 經宿主寫入剪貼板，要有真實使用者手勢）；沒有 minimax 時退回 `navigator.clipboard.writeText`，最後 `execCommand('copy')`。全部失敗入 fail 狀態，不 throw。
- 複製內容是「目前可見文字」：表格每列一行、儲存格 Tab 分隔；包含 SVG `<text>`、KaTeX 可見文字、output 現值、segmented／chips 已選項（前加 ✓）；排除 script／style／link、`[hidden]`、`[data-mc-kit-ui]`（審計列、輪播控制等）、`.mc-copy`、`.katex-mathml`、`.sr-only`、closed `<details>` 的非 summary 內容、`display:none|visibility:hidden` 元素。長度上限 32,000 字元。
- 狀態：idle → busy → ok（check icon、aria-label 變「已複製」，1600ms 復原）／fail（「複製失敗，請手動選取」，2400ms 復原）；有 `aria-live='polite'` 的 `.mc-copy-live`。成功／失敗都 dispatch `mc-kit:copy`，detail `{ ok, chars }`。
- `kit.cardText()` 回傳同一份抽取文字（測試用）。

## 卡片身份、初始值覆寫與引用（v3.0）

- 新卡：`.mc-root` 寫 `data-mc-card-id`（`[a-z0-9][a-z0-9-]{1,31}`）與 `data-mc-summary`。hook 在 PreToolUse 寫 pending，PostToolUse 確認成功顯示才寫入 session 註冊表（`$MINIMAX_HOOKS_DATA/cards/<session>.json`），並在成功訊息回傳 ID。
- 引用：模型只輸出 stub（`.mc-card-ref` div＋唯一 mc-base.css link＋唯一 mc-kit script）。card-guard 驗證 scaffold、base ID（不可引用衍生卡）、`data-mc-set`（鍵／型別／範圍／step／選項）後，把 base HTML 的受管屬性換成 `data-mc-card-id`、`data-mc-summary`、`data-mc-initial`、`data-mc-ref-from` 再送 show_widget。
- `data-mc-initial`（hook 注入，模型不用寫）：override（有該 key）＞ 已存 model 狀態 ＞ HTML 預設；override 生效時刪除該 key 的舊 cache.model，`f.initial` 用瀏覽器／readField 正規化後的值；「重設預設值」回到 override 值。
- 重載自癒：即時展開的引用卡在 mc-kit 啟動、init 之前擷取卡片容器原稿（DOM 完成後補上後面才出現的 inline script）；若快照 JSON ≤15000 bytes，就存入 `widgetState.privateContent.mcSnap = { v:1, id, html }`（宿主每 widget 狀態總上限 16 KiB）。重新開 session 時 stub 由 mc-kit 讀同一 widgetId 的 mcSnap，注入 DOM、依序重跑 script、`started=true`、`kit.init()` 後回復互動；`data-mc-kit-ref='restored'`。
- 無快照／超額／被淘汰：`data-mc-kit-ref='placeholder'`，渲染 `.mc-panel` 說明＋`data-mc-ask` 的「重新產生」按鈕（sendFollowUpMessage 帶 ref 與 set）；宿主不支援 sendFollowUpMessage 時按鈕自動隱藏。
- 沒有 `data-mc-initial` 的舊卡行為不變。
- API：`kit.card()` → `{ id, refFrom }`；`kit.cardText()`；事件 `mc-kit:card`、`mc-kit:copy`；`mc-kit:ready` detail 會標 `restored:true` 或 `placeholder:true`。

## 完整範例

```html
<link rel='stylesheet' href='https://cdn.jsdelivr.net/gh/ET921/html-ans@v3.1.0/v2/hooks/mc-base.css'>
<div class='mc-root stack' data-mc-source='每月還款＝本息平均攤還；貸款 640 萬、首付 20%'>
  <p class='text-lg font-medium'>房價 800 萬、利率 2.5%、30 年，每月還 25,288 元，總利息 270.4 萬</p>
  <div class='mc-panel'>
    <div class='mc-head'>房貸試算</div>
    <div class='mc-pad viz-controls'>
      <div class='mc-grid' data-min='200'>
        <label class='form-label'>年利率 <input type='range' class='form-range' data-mc-key='rate' min='0.5' max='8' step='0.1' value='2.5' data-fmt='num:1' data-unit='%'> <output>2.5%</output></label>
        <label class='form-label'>年期 <input type='range' class='form-range' data-mc-key='term' min='5' max='40' step='1' value='30' data-fmt='num:0' data-unit=' 年'> <output>30 年</output></label>
      </div>
    </div>
    <div class='mc-pad'>
      <div class='mc-metrics'>
        <div class='mc-stat pay'><div class='text-xs text-muted'>每月還款</div><div class='mc-num'>25,288 元</div></div>
        <div class='mc-stat interest'><div class='text-xs text-muted'>總利息</div><div class='mc-num'>270.4 萬</div></div>
      </div>
    </div>
    <div class='mc-pad'>
      <div class='mc-chart rate-chart' data-mc-chart='bar' data-mc-values='[22088,23656,25288,26983,28739]' data-mc-labels='["1.5%","2.0%","2.5%","3.0%","3.5%"]' data-mc-highlight='2' data-mc-format='num:0' data-mc-height='170' data-mc-label='不同利率下的每月還款'></div>
    </div>
    <div class='mc-foot'>等額本息，不含手續費與保險。</div>
  </div>
</div>
<script src='https://cdn.jsdelivr.net/gh/ET921/html-ans@v3.1.0/v2/hooks/mc-kit.js'></script>
<script>
(window.mcq = window.mcq || []).push(function (kit) {
  var P = 6400000;
  var payEl = document.querySelector('.pay');
  var interestEl = document.querySelector('.interest');
  var chartEl = document.querySelector('.rate-chart');
  function monthly(rate, n) {
    var r = rate / 100 / 12;
    return r === 0 ? P / n : P * r / (1 - Math.pow(1 + r, -n));
  }
  kit.bind(function (v) {
    var n = v.term * 12;
    var m = monthly(v.rate, n);
    kit.metric(payEl, m, { format: 'num:0', unit: '元' });
    kit.metric(interestEl, (m * n - P) / 10000, { format: 'num:1', unit: '萬' });
    var rates = [-1, -0.5, 0, 0.5, 1].map(function (d) { return Math.max(0.1, v.rate + d); });
    kit.chart(chartEl, {
      values: rates.map(function (x) { return monthly(x, n); }),
      labels: rates.map(function (x) { return kit.num(x, 1) + '%'; }),
      highlight: 2
    });
  });
});
</script>
```

- `kit.bind(fn)`：開卡時和每次控制項變動時呼叫 `fn(值)`，`值` 以 data-mc-key 為鍵；Chips 的值是字串陣列。
- `kit.get(key, 預設)`、`kit.set(key, 值)`、`kit.values()`：讀寫卡片狀態；總量不超過 16 KiB。
- `kit.clamp(v, lo, hi, 預設)`、`kit.num(v, 位)`、`kit.pct(v, 位)`、`kit.money(v, 幣別)`、`kit.delta(v, 位)`、`kit.fmt(v, spec, unit)`。
- `kit.chart(el, { values, labels, highlight, kind, max, format, height })`、`kit.metric(el, 值, { format, unit, tone })`、`kit.progress(el, 值, max)`、`kit.ring(el, 值, max)`、`kit.units(el, 值, max, cols)`。
- `kit.loop(fn)`：播放時每幀呼叫 `fn(dt, t)`，回傳 `{ play, pause }`。
- `kit.reset()`、`kit.audit()`：等同工具列的重設與刷新原始資料面板。
- `kit.card()`：回傳 `{ id, refFrom }`；`kit.cardText()`：回傳目前卡片可見文字（複製用）。
- 公式：用 `[data-mc-math]`，mc-kit 自動渲染並發 `mc-kit:math` 事件。

## 不要

- 自寫 aria-pressed、存檔、Intl 格式化、步驟、自測、原始資料面板或重設按鈕。
- 手繪長條圖、畫座標軸或算比例尺；用內建元件。
- setTimeout 換步、沒有使用者操作的計時器（播放除外）、localStorage、alert、網路請求。
- 開卡時用 Math.random()；隨機只在點擊時。
- 自己寫複製按鈕、`mc-copy` 或 `data-mc-initial`（hook 注入用）；也不要用引用 stub 包其他 HTML。
