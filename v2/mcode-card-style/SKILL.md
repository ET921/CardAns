---
name: mcode-card-style
description: >-
  CardAns card shell for MiniMax Code chat (mc-panel sections for prose, lists, tables,
  metrics, steps, quiz, KaTeX, copy, card refs). Use for text-heavy explanations, comparisons
  and data cards, and alongside native visual cards to hold their accompanying text.
  Pure native visuals (custom interactive charts like K-lines, viz-chart, viz-* widgets,
  mockups, simulations) use visualize skill with pure native HTML (no mc-root). All
  paragraphs/lists/tables go inside cards; text outside cards stays within one <=60-char sentence.
---

# MCode 卡片

## 分流（優先於以下全部規則）
- 需要原生專屬視覺化（自繪互動圖如多面板 K 線、viz-chart 標準圖表、viz-waterfall／stack-trace／calendar／flame-chart／date-picker、UI mockup、即時模擬）→ 出純原生卡（無 mc-root、無 mc-base.css／mc-kit.js，不載入本 skill 的頭尾）。
- 同題需要原生視覺＋文字解說時：原生視覺單獨出一張純原生卡，文字解說／比較表／清單／來源另出一張或多張 CardAns 卡（mc-root＋mc-panel），同一輪多張 show_widget 並列；切勿把 HTML 寫進文字回覆。
- 只有文字整理（含純文字想 organize 成卡片）→ 全部用本 skill 的 mc-panel 分段。所有段落／表格／清單／數據／結論都要入卡；卡片外合計只留一句 ≤60 字文字（可不寫）。

## 頭尾（模型自己寫齊；hook 改寫唔會入對話紀錄）
```html
<link rel='stylesheet' href='https://cdn.jsdelivr.net/gh/ET921/html-ans@v3.1.0/v2/hooks/mc-base.css'>
...卡片...
<script src='https://cdn.jsdelivr.net/gh/ET921/html-ans@v3.1.0/v2/hooks/mc-kit.js'></script>
```
- 最外層：<div class='mc-root stack' data-mc-card-id='loan-01' data-mc-summary='≤60字結論' data-mc-source='公式／假設'>。每張新卡寫 data-mc-card-id（小寫英數連字號，2–32 字元）同 data-mc-summary；有數據元件必寫 data-mc-source。
- 互動計算放最後：<script>(window.mcq=window.mcq||[]).push(function(kit){ kit.bind(function(v){...}); });</script>。
- 字級只用 16／13／12px；顏色用主題變數（唔用 hex、陰影、漸層）；自寫 id 要唯一；卡片外一句 ≤60 字；唔寫基準 <style>。

## 規則
- 一個 text-lg font-medium 標題；內容放 mc-panel（mc-head／mc-pad／mc-foot）。每個 .mc-panel 右上角由 mc-kit 自動加複製按鈕（只複製該 panel）；唔好自寫 .mc-copy 或複製按鈕；特殊卡可加 data-mc-copy='off'。
- 可調參數放卡片前段；所有數字、文字、圖表由 kit.bind(function(v){...}) 用同一組 data-mc-key 算出（HTML 先寫預設值）。
- 數字比較用 mc-metrics／mc-stat／mc-num；圖表用 data-mc-chart='bar'|'line'；進度用 data-mc-progress／ring／units；版面用 mc-grid data-min、mc-wrap、mc-pill。唔好手繪長條圖／座標軸。
- 信任工具列（查看原始資料＋重設預設值）由 mc-kit 自動加，唔好自寫；原始資料面板顯示 data-mc-source。
- 講解題（什麼是／原理／流程／結構）必含 SVG 圖解；分步用 <svg data-mc-steps>，畫法讀 references/vibe-widget.md。查表／試算可免。
- 公式用 <span data-mc-math>E=mc^2</span> 或 <div data-mc-math='block'>...</div>（LaTeX 本體，唔包 $）。

## 更新既有卡（引用 stub，唔好重貼 HTML）
```html
<link rel='stylesheet' href='https://cdn.jsdelivr.net/gh/ET921/html-ans@v3.1.0/v2/hooks/mc-base.css'>
<div class='mc-card-ref mc-root stack' data-mc-ref='loan-01' data-mc-card-id='loan-02' data-mc-set='{"rate":3.0}' data-mc-summary='利率3.0版本'>引用更新：loan-02</div>
<script src='https://cdn.jsdelivr.net/gh/ET921/html-ans@v3.1.0/v2/hooks/mc-kit.js'></script>
```
- data-mc-set 只寫 base 卡實際有的 data-mc-key 純值；number 要喺 min/max 內且對齊 step；select／segmented／chips 要寫清單內值；未知 key／超範圍會被退回。
- base 卡要有控制項同 kit.bind；衍生卡不可再引用；改結構／文案／圖表種類就寫完整新卡。
- 引用卡第一次由 hook 展開；重載時 mc-kit 用快照自癒，冇快照顯示 placeholder＋重新產生。

## 骨架（可直接改）
```html
<link rel='stylesheet' href='https://cdn.jsdelivr.net/gh/ET921/html-ans@v3.1.0/v2/hooks/mc-base.css'>
<div class='mc-root stack' data-mc-card-id='loan-01' data-mc-summary='利率2.5%、30年，每月還25,287元' data-mc-source='本息平均攤還；貸款640萬'>
  <p class='text-lg font-medium'>利率 2.5%、30 年：每月還 25,287 元</p>
  <div class='mc-panel'>
    <div class='mc-head'>房貸試算</div>
    <div class='mc-pad viz-controls'><div class='mc-grid' data-min='200'>
      <label class='form-label'>年利率 <input type='range' class='form-range' data-mc-key='rate' min='0.5' max='8' step='0.1' value='2.5' data-fmt='num:1' data-unit='%'> <output>2.5%</output></label>
    </div></div>
    <div class='mc-pad'><div class='mc-metrics'><div class='mc-stat'><div class='text-xs text-muted'>每月還款</div><div class='mc-num pay'>25,287 元</div></div></div></div>
    <div class='mc-pad'><div class='mc-chart' data-mc-chart='bar' data-mc-values='[20585,22089,23656,25287]' data-mc-labels='["1.5%","2.0%","2.5%","3.0%"]' data-mc-highlight='2' data-mc-format='num:0' data-mc-label='不同利率下的每月還款'></div></div>
    <div class='mc-foot'>等額本息，不含手續費。</div>
  </div>
</div>
<script src='https://cdn.jsdelivr.net/gh/ET921/html-ans@v3.1.0/v2/hooks/mc-kit.js'></script>
<script>(window.mcq=window.mcq||[]).push(function(kit){ var P=6400000; var el=document.querySelector('.pay'); kit.bind(function(v){ var n=360, r=v.rate/100/12; var m=r===0?P/n:P*r/(1-Math.pow(1+r,-n)); kit.metric(el, m, {format:'num:0', unit:'元'}); }); });</script>
```
- 其他元件（select、chips、progress、ring、units、carousel、sheet、quiz、steps、points、motion 等）寫法同 API 見 references/interactive.md。
