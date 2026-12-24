# mc-kit 互動元件速查（v3.1）

## 通用
- 控制項用 data-mc-key='k' 標記；同一 key 的值會存檔；kit.bind(fn) 開卡與每次改動時收到 v（例：v.rate）。HTML 先寫預設值，標題、數字、圖表都由同一組 v 算出。
- 只寫計算：(window.mcq=window.mcq||[]).push(function(kit){ ... });，入面可用 kit.bind(fn)、kit.values()、kit.get(key, 預設)。元件初始化由 mc-kit 做，唔使自己寫 listener／存檔。
- data-fmt='num:0|pct:1|money:HKD|delta:1|raw'、data-unit='年'、data-tone='good|warn|bad'。
- 格式化工具：kit.num(v,位)、kit.pct(v,位)、kit.money(v,幣別,位)、kit.delta(v,位)、kit.fmt(v,spec,unit)、kit.clamp(v,lo,hi,預設)。

## 控制項
| 用途 | 寫法 |
| --- | --- |
| 連續數值 | <label class='form-label'>標題 <input type='range' class='form-range' data-mc-key='k' min max step value data-fmt data-unit> <output>預設</output></label> |
| 數字／文字 | <input type='number'|'text' class='form-control' data-mc-key='k' value='...'> |
| 日期／時間 | <input type='date'|'time' class='form-control' data-mc-key='k' value='2026-12-24'>（字串存檔） |
| 下拉 | <select class='form-select' data-mc-key='k'><option value='a'>A</option>...</select>（數字字串變 number） |
| 開關 | <input type='checkbox' class='form-switch' data-mc-key='k'>（true/false） |
| 2–4 選項 | <div class='segmented' data-mc-key='k'><button type='button' data-v='a' aria-pressed='true'>A</button>...</div>；加 data-mc-filter='.sel' 可篩列（項目加 data-k='a'） |
| 多選 Chips | <div class='mc-chips' data-mc-chips data-mc-key='k'><button type='button' class='mc-pill' data-v='a' aria-pressed='true'>A</button>...</div>（值是字串陣列） |
| 追問 | <button type='button' class='btn btn-sm' data-mc-ask='完整問題'>短標題</button>（最多 3 個；宿主唔支援時隱藏） |
| 播放 | <button type='button' class='btn btn-sm' data-mc-play></button>＋kit.loop(fn)（減少動態時預設暫停） |
| Sheet | <button type='button' class='btn btn-sm' data-mc-sheet-toggle='.my-sheet'></button><div class='mc-panel my-sheet' hidden>...</div> |

## 顯示元件
| 用途 | 寫法（API） |
| --- | --- |
| 數值格 | <div class='mc-metrics'><div class='mc-stat'><div class='text-xs text-muted'>標籤</div><div class='mc-num'>0</div></div></div>；kit.metric(el, 值, {format, unit, tone}) |
| 圖表 | <div class='mc-chart' data-mc-chart='bar'|'line' data-mc-values='[10,20,30]' data-mc-labels='["A","B","C"]' data-mc-highlight='1' data-mc-format='num:0' data-mc-height='170' data-mc-label='圖表說明'></div>；kit.chart(el, {values, labels, highlight, kind, max, format, height}) |
| 進度／環／單位 | <div class='mc-progress' data-mc-progress='60' data-mc-max='100' data-mc-label='完成度'></div>；data-mc-ring='60'；data-mc-units='60' data-mc-max='100' data-mc-cols='10'；kit.progress/ring/units(el, 值, max) |
| 自適應欄 | <div class='mc-grid' data-min='200'>...</div>（110–260；數字比較用 mc-metrics） |
| 表格 | <div class='mc-tablewrap'><table class='table table-sm mc-table'>...</table></div>（放 mc-pad） |
| 手風琴 | <details class='mc-panel'><summary class='mc-head'>標題</summary><div class='mc-pad'>...</div></details> |
| 輪播 | <div class='mc-carousel' data-mc-carousel><div class='mc-carousel-slide' data-mc-slide>...</div>...</div>（自動加上一張／下一張） |
| 分步圖 | <svg data-mc-steps>（見 vibe-widget.md） |
| 翻卡自測 | <div class='mc-panel' data-mc-quiz><p data-q='問題'>答案</p>...</div> |
| 其他 | mc-pill、mc-wrap、mc-avatar、mc-figure＋figcaption、[data-mc-points='48'] 點雲、.mc-motion＋data-mc-motion='spin|pulse|float'、<i data-lucide='target'></i>（宿主渲染）、分頁 .tabs（宿主） |

## 信任工具列、複製按鈕、卡片 ID
- 有 data-mc-chart／progress／ring／units／mc-metrics／任何 data-mc-key／data-mc-audit 時，mc-kit 自動在 .mc-root 尾端加「查看原始資料」「重設預設值」；唔好自己重做。data-mc-source 寫公式與假設。
- 每個 .mc-panel 右上角自動有 .mc-copy（28×28），點擊只複製該 panel 可見文字（表格 Tab、SVG text、✓ 已選 chip；排除工具列／hidden／按鈕）。data-mc-copy='off' 可停用；模型唔好自寫複製按鈕。
- 新卡寫 data-mc-card-id＋data-mc-summary；引用更新用 .mc-card-ref stub（見 SKILL）。hook 注入 data-mc-initial 覆寫初始值，reset 回 override；hook 驗 data-mc-set 的 key／型別／範圍／step／選項，錯即退回。衍生卡不可再引用；改結構／文案寫新卡。

## 精簡完整例子
```html
<link rel='stylesheet' href='https://cdn.jsdelivr.net/gh/ET921/html-ans@v3.1.0/v2/hooks/mc-base.css'>
<div class='mc-root stack' data-mc-card-id='save-01' data-mc-summary='月薪5萬、儲20%：每月儲1萬' data-mc-source='每月儲蓄＝月薪×儲蓄率'>
  <p class='text-lg font-medium'>月薪 5 萬、儲 20%：每月儲 1 萬元</p>
  <div class='mc-panel'>
    <div class='mc-head'>儲蓄計劃</div>
    <div class='mc-pad viz-controls'><div class='mc-grid' data-min='200'>
      <label class='form-label'>月薪 <input type='range' class='form-range' data-mc-key='pay' min='20000' max='80000' step='5000' value='50000' data-fmt='num:0'> <output>50,000</output></label>
      <label class='form-label'>儲蓄率 <input type='range' class='form-range' data-mc-key='rate' min='0.05' max='0.5' step='0.05' value='0.2' data-fmt='pct:0'> <output>20%</output></label>
    </div></div>
    <div class='mc-pad'><div class='mc-metrics'><div class='mc-stat'><div class='text-xs text-muted'>每月儲蓄</div><div class='mc-num save'>10,000 元</div></div></div></div>
    <div class='mc-pad'><div class='mc-progress' data-mc-progress='20' data-mc-max='100' data-mc-label='儲蓄率'></div></div>
  </div>
</div>
<script src='https://cdn.jsdelivr.net/gh/ET921/html-ans@v3.1.0/v2/hooks/mc-kit.js'></script>
<script>(window.mcq=window.mcq||[]).push(function(kit){ var el=document.querySelector('.save'); var pr=document.querySelector('[data-mc-progress]'); kit.bind(function(v){ kit.metric(el, v.pay*v.rate, {format:'num:0', unit:'元'}); kit.progress(pr, v.rate*100, 100); }); });</script>
```

## 唔好
- 自寫 aria-pressed／存檔／Intl 格式化／步驟／自測／原始資料面板／重設／複製按鈕。
- 手繪長條圖、座標軸或比例尺；用內建元件。
- localStorage、alert、網絡請求；開卡用 Math.random()（點擊才用）；setTimeout 換步（播放除外）。
