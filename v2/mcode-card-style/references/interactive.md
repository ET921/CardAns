# 互動卡（mc-kit 版）

卡片只寫標記；控制項狀態、讀數、存檔與還原、數字格式、分步圖、自測由 mc-kit.js 處理。自己的 JS 只寫「值怎麼算、畫面怎麼更新」。

## 設計

- 開卡就是一個合理預設下的完整答案；可調的參數做成控制項，不要先問使用者。
- 一個有意義的選擇對應一個控制項；不加無關的篩選、重設、評分。
- 控制項放在它影響的圖或結果旁邊，中間不夾長表格。
- 過程用分步圖或單次觸發；要觀察長期變化才用播放/暫停。
- 讀數、結果、表格在 HTML 裡先寫好預設值，mc-kit 沒載入時畫面仍然正確。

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
| 播放/暫停 | `<button data-mc-play></button>`，配 `kit.loop` | 按鈕文字；系統要求減少動態時預設暫停 |
| 追問 | `<div class='mc-pad mc-controls row items-center gap-2'><button class='btn btn-sm' data-mc-ask='完整的第一人稱問題'>短標題</button></div>`，最多 3 個 | 點擊才送出；宿主不支援時隱藏 |
| 分頁 | visualize 的 `.tabs` | 主程式處理 |

`data-fmt`：`num:0`（小數位）、`pct:1`（0.25 顯示 25%）、`money:HKD`、`delta:1`（帶正負號）；`data-unit='年'` 加在數字後。數字型的選項與下拉值會轉成 number。

## 完整範例

```html
<div class='mc-panel'>
  <div class='mc-head'>存錢試算</div>
  <div class='mc-pad viz-controls'>
    <label class='form-label'>月薪 <input type='range' class='form-range' data-mc-key='salary' min='10000' max='100000' step='1000' value='30000' data-fmt='money:HKD'> <output>HK$30,000</output></label>
    <label class='form-label'>存款比例 <input type='range' class='form-range' data-mc-key='rate' min='0.05' max='0.6' step='0.05' value='0.2' data-fmt='pct'> <output>20%</output></label>
  </div>
  <div class='mc-pad'><p class='text-sm save-result'>每月存 HK$6,000，約 6.9 年存到 50 萬</p></div>
</div>
<script src='https://cdn.jsdelivr.net/gh/ET921/html-ans@v2.6/v2/hooks/mc-kit.js'></script>
<script>
(window.mcq = window.mcq || []).push(function (kit) {
  const out = document.querySelector('.save-result');
  kit.bind(function (v) {
    const monthly = v.salary * v.rate;
    out.textContent = '每月存 ' + kit.money(monthly, 'HKD') + '，約 ' + kit.num(500000 / (monthly * 12), 1) + ' 年存到 50 萬';
  });
});
</script>
```

- `kit.bind(fn)`：開卡時和每次控制項變動時呼叫 `fn(值)`，`值` 以 data-mc-key 為鍵。
- `kit.get(key, 預設)`、`kit.set(key, 值)`：讀寫卡片狀態，下一輪模型看得到；總量不超過 16 KiB，不要每幀存。
- `kit.clamp(v, lo, hi, 預設)`、`kit.num(v, 位)`、`kit.pct(v, 位)`、`kit.money(v, 幣別)`、`kit.delta(v, 位)`。例：`kit.money(30000, 'HKD')` 是 `HK$30,000`，`kit.pct(0.25)` 是 `25%`，`kit.delta(3)` 是 `+3`。
- `kit.loop(fn)`：播放時每幀呼叫 `fn(dt, t)`（秒），回傳 `{ play, pause }`。
- 公式：用 `[data-mc-math]` 標記，mc-kit 會自動渲染並發 `mc-kit:math` 事件；一般不用自己呼叫 `kit.math()`。
- 選元素用 class；畫 SVG 幾何時只改專用 `<g>` 的內容。

## 不要

- 自寫 aria-pressed 切換、按鈕事件、存檔、Intl 格式化、步驟或自測邏輯。
- setTimeout 換步、沒有使用者操作就變化的計時器（播放/暫停除外）、localStorage、alert、網路請求。
- 開卡時用 Math.random()；隨機只在點擊時。
