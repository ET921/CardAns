# 分步圖解（vibe-learning）

講解題必含 SVG 圖解（用戶講明唔用圖除外；查表／試算可免）。

| 內容 | 用 |
| --- | --- |
| 有先後的過程 | <svg data-mc-steps> 分步（3–7 步） |
| 關係／前後對比 | 靜態 SVG |
| 三維 | three.js（cdnjs r128，旁邊要有文字；先讀 visualize references） |
| 數字比較 | data-mc-chart；唔好手繪長條圖 |

畫法：圖要表達模型（位置、箭頭、大小、顏色都有意義），唔好把句子塞入一排方框；用真術語＋白話小註；一步一個變化（3–7 步）；data-say 每步一兩句，首個術語用 <tspan font-weight='600'>；重點用 var(--accent) 描邊（data-step='k-k'）；SVG 文字 font-size 13／12，字唔壓字、唔壓線、唔出界，say ≤38 字；顏色只用主題變數；SVG ≤12KB；圖外文字 ≤3 句。

模板（data-step='k' 由第 k 步起顯示，k-m 只在 k 到 m 步；data-say='k' 第 k 步出現之後變淡；不用自己寫 JS／按鈕）：
```html
<div class='mc-panel'><div class='mc-head'>圖解</div><div class='mc-stage'>
<svg data-mc-steps viewBox='0 0 600 280' role='img' aria-label='最後一步完整圖'>
  <g data-step='1'><rect x='10' y='30' width='100' height='46' rx='8' fill='var(--card)' stroke='var(--border)'/><text x='60' y='58' text-anchor='middle' font-size='13' fill='var(--foreground)'>A</text></g>
  <g data-step='2'><path d='M110 53 H128 M123 49 L128 53 L123 57' fill='none' stroke='var(--muted-foreground)'/></g>
  <g data-step='3-3'><rect x='6' y='26' width='108' height='54' rx='10' fill='none' stroke='var(--accent)' stroke-width='1.6'/></g>
  <g data-say='1'><text x='20' y='150' font-size='13' fill='var(--foreground)'>第 1 步說的一句完整的話。</text></g>
  <g data-say='2'><text x='20' y='176' font-size='13' fill='var(--foreground)'>第 2 步說的一句完整的話。</text></g>
  <g data-say='3'><text x='20' y='202' font-size='13' fill='var(--foreground)'>第 3 步說的一句完整的話。</text></g>
</svg></div></div>
```
