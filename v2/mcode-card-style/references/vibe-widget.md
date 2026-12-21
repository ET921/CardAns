# 分步圖解（vibe-learning，show_widget 版）

來源：Tasihi89/vibe-learning（MIT）的 answer-spec，改成 show_widget 卡片的寫法。目標是幫讀者在腦中搭出模型：有哪些東西、怎麼連、背後是哪條規律。

## 選哪種

| 內容 | 用 |
| --- | --- |
| 有先後的過程 | 分步 SVG（3 到 7 步，下方模板） |
| 一組東西的關係、前後對比 | 靜態 SVG（不加控制列） |
| 本質是三維 | three.js（cdnjs r128，拖曳旋轉），旁邂要有文字 |
| 數字比較 | viz-chart |

## 畫法

1. 圖表示模型：位置、大小、包含、箭頭、顏色都有意思，不要把句子裝進一排方框。
2. 用真術語，下面跟一句白話小註；寫完整句子，不用箭頭或等號代替關係。
3. 一步一個變化：為它服務的箭頭、數字、結果在同一步出現，共 3 到 7 步。
4. 每步一兩句話寫在圖裡（`data-say`），翻到下一步變淡；第一次講的真術語加粗。
5. 重點只有一處，用 `var(--accent)` 描邊圈出，只在該步出現（`data-step='k-k'`）。
6. 字：標籤 `font-size='13'`、小註 `'12'`；中文一字寬約等於字號，先算位置，字不壓字、不壓線、不出界。一行 say 不超過 38 字。
7. 顏色只用主題變數（`--foreground`、`--muted-foreground`、`--border`、`--card`、`--muted`、`--accent`）；SVG 不超過 12KB。
8. 圖外文字不超過三句，說答案，不重述圖上的話。

## 分步 SVG 模板

`data-step='k'` 第 k 步起一直在，`'k-m'` 只在 k 到 m 步出現，`data-say='k'` 第 k 步出現、之後變淡。最後一步就是完整圖。控制列用 `mc-controls`。

```html
<div class='mc-panel'>
  <div class='mc-head'>圖解</div>
  <div class='mc-stage'>
    <svg id='vs-svg' data-steps='3' viewBox='0 0 600 280' role='img' aria-label='最後一步的完整圖畫了什麼'>
      <g data-step='1'><rect x='10' y='30' width='100' height='46' rx='8' fill='var(--card)' stroke='var(--border)'/><text x='60' y='58' text-anchor='middle' font-size='13' fill='var(--foreground)'>A</text></g>
      <g data-step='2'><path d='M110 53 H128 M123 49 L128 53 L123 57' fill='none' stroke='var(--muted-foreground)'/></g>
      <g data-step='3-3'><rect x='6' y='26' width='108' height='54' rx='10' fill='none' stroke='var(--accent)' stroke-width='1.6'/></g>
      <g data-say='1'><text x='20' y='150' font-size='13' fill='var(--foreground)'>第 1 步說的一句完整的話。</text></g>
      <g data-say='2'><text x='20' y='176' font-size='13' fill='var(--foreground)'>第 2 步說的一句完整的話。</text></g>
      <g data-say='3'><text x='20' y='202' font-size='13' fill='var(--foreground)'>第 3 步說的一句完整的話。</text></g>
    </svg>
  </div>
  <div class='mc-pad mc-controls row items-center gap-2'>
    <button class='btn btn-sm' id='vs-prev' type='button'>上一步</button>
    <button class='btn btn-sm btn-primary' id='vs-next' type='button'>下一步</button>
    <span class='mc-pill' id='vs-pos'>1 / 3</span>
  </div>
</div>
<script>
(function () {
  const svg = document.getElementById('vs-svg');
  const total = Number(svg.dataset.steps);
  const prev = document.getElementById('vs-prev');
  const next = document.getElementById('vs-next');
  const pos = document.getElementById('vs-pos');
  let step = 1;
  function show() {
    svg.querySelectorAll('[data-step]').forEach(function (g) {
      const r = g.dataset.step.split('-');
      const a = Number(r[0]);
      const b = r[1] ? Number(r[1]) : total;
      g.style.display = step >= a && step <= b ? '' : 'none';
    });
    svg.querySelectorAll('[data-say]').forEach(function (g) {
      const k = Number(g.dataset.say);
      g.style.display = step >= k ? '' : 'none';
      g.style.opacity = step === k ? '1' : '0.42';
    });
    pos.textContent = step + ' / ' + total;
    prev.disabled = step <= 1;
    next.disabled = step >= total;
  }
  prev.addEventListener('click', function () { step = Math.max(1, step - 1); show(); });
  next.addEventListener('click', function () { step = Math.min(total, step + 1); show(); });
  show();
})();
</script>
```

多張圖同在一張卡時，id 要唯一（`vs1-`、`vs2-`）。不要用自動計時器換步，一律由按鈕控制。
