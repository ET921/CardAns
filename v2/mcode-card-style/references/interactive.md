# 互動卡（mc-kit 版）

卡片只寫標記；控制項狀態、讀數、存檔與還原、數字格式、分步圖、自測、圖表與 Metric 由 mc-kit.js 處理。自己的 JS 只寫「值怎麼算、畫面怎麼更新」。

## 設計

- 開卡就是一個合理預設下的完整答案；可調的參數做成控制項，不要先問使用者。
- **先給控制項**：有可調參數時，第一個控制項放在卡片前段（標題後的第一個面板），先讓讀者看到可玩的模型，再放說明或長表格。
- **結論由狀態推導**：標題、數字、圖表與說明句都用 `kit.bind` 從同一組 `data-mc-key` 值算出；HTML 先寫預設值，mc-kit 沒載入時仍正確。
- **優先內建元件**：數字比較用 `mc-metrics`+`mc-stat` 或 `data-mc-chart`；不要手寫長條圖 SVG、比例尺或座標計算。SVG 只留給圖解、幾何與示意。
- **版面自適應**：比較數字放 `mc-metrics`；同輩控制項放同一列（`mc-grid data-min='200'` 或 `viz-controls`）；長標籤加 `mc-wrap` 自動換行，不要用固定寬度硬塞。
- 一個有意義的選擇對應一個控制項；不加無關的篩選、重設、評分。
- 控制項放在它影響的圖或結果旁邊，中間不夾長表格。
- 過程用分步圖或單次觸發；要觀察長期變化才用播放/暫停。

## 標記

| 需求 | 寫法 | mc-kit 做什麼 |
| --- | --- | --- |
| 連續數值 | `<label class='form-label'>標題 <input type='range' class='form-range' data-mc-key='k' min max step value data-fmt> <output>預設讀數</output></label>` | 夾在 min/max，更新 output 與 aria-valuetext，放開時存檔 |
| 輸入數字 | `<input type='number' class='form-control' data-mc-key='k' min max value>` | 同上 |
| 2–4 個選項 | `<div class='form-label'>標題 <div class='segmented' data-mc-key='k'><button data-v='a' aria-pressed='true'>A</button><button data-v='b'>B</button></div></div>` | aria-pressed、存檔、還原 |
| 依選項篩選 | segmented 加 `data-mc-filter='選擇器'`，卡片內任何選擇器都可以：篩列用 `.mc-table tbody tr`，篩欄用 `.mc-table [data-k]`；被篩元素寫 `data-k='a b'`；`data-v='all'` 顯示全部 | 隱藏不符合的元素，並重新標記每列可見的頭尾格，表格兩側留白不變 |
| 長清單 | `<select class='form-select' data-mc-key='k'>…</select>` | 存檔、還原 |
| 開關 | `<input type='checkbox' class='form-switch' data-mc-key='k'>` | 值是 true / false |
| 分步圖 | `<svg data-mc-steps>`，見 vibe-widget.md | 上一步、下一步、步數 |
| 翻卡自測 | `<div class='mc-panel' data-mc-quiz>` 內的 `mc-pad mc-body` 裡每題 `<p data-q='問題'>答案</p>` | 顯示答案、會/不會、只練不會的；不會的題存進狀態 |
| 長條／折線圖 | `<div class='mc-chart' data-mc-chart='bar' data-mc-values='[1,2,3]' data-mc-labels='["A","B","C"]' data-mc-highlight='1' data-mc-format='num:0' data-mc-height='170' data-mc-label='圖表說明'></div>` | 畫成主題色 SVG；強調格用 `var(--accent)`；動態更新用 `kit.chart(el, {values, labels, highlight})` |
| 數值格 | `<div class='mc-metrics'><div class='mc-stat'><div class='text-xs text-muted'>標籤</div><div class='mc-num'>0</div></div></div>` | `mc-metrics` 自適應格線；`kit.metric(el, 值, {format, unit, tone})` 更新數字與色調 |
| 自適應欄 | `<div class='mc-grid' data-min='200'>…</div>`，`data-min` 可選 110–260 | 依寬度自動換行；同輩控制項放同一列 |
| 播放/暫停 | `<button data-mc-play></button>`，配 `kit.loop` | 按鈕文字；系統要求減少動態時預設暫停 |
| 追問 | `<div class='mc-pad mc-controls row items-center gap-2'><button class='btn btn-sm' data-mc-ask='完整的第一人稱問題'>短標題</button></div>`，最多 3 個 | 點擊才送出；宿主不支援時隱藏 |
| 分頁 | visualize 的 `.tabs` | 主程式處理 |

`data-fmt`：`num:0`（小數位）、`pct:1`（0.25 顯示 25%）、`money:HKD`、`delta:1`（帶正負號）、`raw`；`data-unit='年'` 加在數字後。數字型的選項與下拉值會轉成 number。`data-tone` 可用 `good`／`warn`／`bad`。

## 圖表與 Metric

- `data-mc-values` 與 `data-mc-labels` 接受 JSON 陣列或逗號分隔字串；`data-mc-highlight` 是要強調的索引（0 起算，省略則不強調）。
- `data-mc-chart` 支援 `bar` 與 `line`；`data-mc-height` 是整張圖高度（120–360，預設 190）；`data-mc-max` 可固定上限。
- 動態更新只呼叫 `kit.chart('.rate-chart', { values: [...], labels: [...], highlight: 2 })`，它會同步改回容器屬性並重畫；不要自己找 SVG 子節點。
- `kit.metric('.pay', 25287, { format: 'num:0', unit: '元', tone: 'good' })` 會更新該容器內的 `.mc-num`，`tone` 可省略。

## 完整範例

```html
<div class='mc-panel'>
  <div class='mc-head'>房貸試算</div>
  <div class='mc-pad viz-controls'>
    <div class='mc-grid' data-min='200'>
      <label class='form-label'>年利率 <input type='range' class='form-range' data-mc-key='rate' min='0.5' max='8' step='0.1' value='2.5' data-fmt='num:1' data-unit='%'> <output>2.5%</output></label>
      <label class='form-label'>年期（年）<input type='range' class='form-range' data-mc-key='term' min='5' max='40' step='1' value='30' data-fmt='num:0'> <output>30</output></label>
    </div>
  </div>
  <div class='mc-pad'>
    <div class='mc-metrics'>
      <div class='mc-stat pay'><div class='text-xs text-muted'>每月還款</div><div class='mc-num'>25,287 元</div></div>
      <div class='mc-stat interest'><div class='text-xs text-muted'>總利息</div><div class='mc-num'>270.3 萬</div></div>
    </div>
  </div>
  <div class='mc-pad'>
    <div class='mc-chart rate-chart' data-mc-chart='bar' data-mc-values='[22088,23656,25287,26981,28738]' data-mc-labels='["1.5%","2.0%","2.5%","3.0%","3.5%"]' data-mc-highlight='2' data-mc-format='num:0' data-mc-height='170' data-mc-label='不同利率下的每月還款'></div>
  </div>
  <div class='mc-foot'>假設貸款 640 萬、首付 20%、等額本息。</div>
</div>
<script src='https://cdn.jsdelivr.net/gh/ET921/html-ans@v2.8/v2/hooks/mc-kit.js'></script>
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

- `kit.bind(fn)`：開卡時和每次控制項變動時呼叫 `fn(值)`，`值` 以 data-mc-key 為鍵。
- `kit.get(key, 預設)`、`kit.set(key, 值)`：讀寫卡片狀態，下一輪模型看得到；總量不超過 16 KiB，不要每幀存。
- `kit.clamp(v, lo, hi, 預設)`、`kit.num(v, 位)`、`kit.pct(v, 位)`、`kit.money(v, 幣別)`、`kit.delta(v, 位)`。例：`kit.money(30000, 'HKD')` 是 `HK$30,000`，`kit.pct(0.25)` 是 `25%`，`kit.delta(3)` 是 `+3`。
- `kit.chart(選擇器或元素, { values, labels, highlight, kind, max, format, height })`：重畫 `data-mc-chart` 圖表。
- `kit.metric(選擇器或元素, 值, { format, unit, tone })`：更新 `.mc-num` 讀數。
- `kit.loop(fn)`：播放時每幀呼叫 `fn(dt, t)`（秒），回傳 `{ play, pause }`。
- 公式：用 `[data-mc-math]` 標記，mc-kit 會自動渲染並發 `mc-kit:math` 事件；一般不用自己呼叫 `kit.math()`。
- 選元素用 class；畫 SVG 幾何時只改專用 `<g>` 的內容。

## 不要

- 自寫 aria-pressed 切換、按鈕事件、存檔、Intl 格式化、步驟或自測邏輯。
- 手繪長條圖、畫座標軸或算比例尺；用 `data-mc-chart`。
- setTimeout 換步、沒有使用者操作就變化的計時器（播放/暫停除外）、localStorage、alert、網路請求。
- 開卡時用 Math.random()；隨機只在點擊時。
