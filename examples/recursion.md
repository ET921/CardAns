---
template: sheet
theme: auto
lang: zh-Hant
title: 遞迴是怎麼一回事
subtitle: 用 factorial(3) 看呼叫堆疊怎麼疊上去、再一層層收回來
file: recursion-factorial
cols: 2
---
遞迴不是「自己呼叫自己」這句口訣。它是一疊還沒算完的算式：最內層先給出數字，再一層層乘回去。

## A 邊講邊畫：factorial(3) 的五個變化 {span=2}
```svg
<figure class="vibe-steps" data-vibe-steps="5">
<svg viewBox="0 0 600 430" role="img" aria-label="遞迴呼叫堆疊：factorial(3) 往下呼叫到 factorial(1)，再一層層回傳相乘">
<defs>
  <marker id="rec-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 z" fill="var(--ink-3)"/></marker>
</defs>
<text x="20" y="28" font-size="13" fill="var(--ink-3)">呼叫堆疊（越往下，越晚被呼叫）</text>

<g data-step="1">
  <rect x="20" y="44" width="240" height="74" rx="10" fill="var(--fill)" stroke="var(--line-2)" stroke-width="1.5"/>
  <text x="36" y="72" font-size="15.5" font-weight="600" fill="var(--ink)">factorial(3)</text>
  <text x="36" y="96" font-size="13.5" fill="var(--ink-2)" data-step="1-4">n = 3：要先算 factorial(2)</text>
  <text x="36" y="96" font-size="15" font-weight="700" fill="var(--ink)" data-step="5">3 × 2 = 6，回傳 6</text>
</g>
<rect x="20" y="44" width="240" height="74" rx="10" fill="none" stroke="var(--mark)" stroke-width="2.5" data-step="5-5"/>

<g data-step="2">
  <line x1="140" y1="119" x2="140" y2="137" stroke="var(--ink-3)" stroke-width="1.5" marker-end="url(#rec-arr)"/>
  <text x="148" y="133" font-size="13" fill="var(--ink-2)">呼叫</text>
  <rect x="20" y="140" width="240" height="74" rx="10" fill="var(--fill)" stroke="var(--line-2)" stroke-width="1.5"/>
  <text x="36" y="168" font-size="15.5" font-weight="600" fill="var(--ink)">factorial(2)</text>
  <text x="36" y="192" font-size="13.5" fill="var(--ink-2)" data-step="2-3">n = 2：要先算 factorial(1)</text>
  <text x="36" y="192" font-size="15" font-weight="700" fill="var(--ink)" data-step="4-5">2 × 1 = 2，回傳 2</text>
</g>
<rect x="20" y="140" width="240" height="74" rx="10" fill="none" stroke="var(--mark)" stroke-width="2.5" data-step="4-4"/>

<g data-step="3">
  <line x1="140" y1="215" x2="140" y2="233" stroke="var(--ink-3)" stroke-width="1.5" marker-end="url(#rec-arr)"/>
  <text x="148" y="229" font-size="13" fill="var(--ink-2)">呼叫</text>
  <rect x="20" y="236" width="240" height="74" rx="10" fill="var(--fill)" stroke="var(--line-2)" stroke-width="1.5"/>
  <text x="36" y="264" font-size="15.5" font-weight="600" fill="var(--ink)">factorial(1)</text>
  <text x="36" y="288" font-size="13.5" fill="var(--ink-2)">n = 1：邊界條件，直接回傳 1</text>
</g>

<g data-say="1" fill="var(--ink)" font-size="15">
  <text x="300" y="64"><tspan x="300" dy="0">從 factorial(3) 開始：n = 3，</tspan><tspan x="300" dy="22">要先算出 factorial(2)，再乘 3。</tspan></text>
</g>
<g data-say="2" fill="var(--ink)" font-size="15">
  <text x="300" y="146"><tspan x="300" dy="0">呼叫 factorial(2)：n = 2，</tspan><tspan x="300" dy="22">一樣要先算出 factorial(1)，再乘 2。</tspan></text>
</g>
<g data-say="3" fill="var(--ink)" font-size="15">
  <text x="300" y="228"><tspan x="300" dy="0">呼叫 factorial(1)：n = 1，</tspan><tspan x="300" dy="22">碰到邊界條件，不用再呼叫，直接回傳 1。</tspan></text>
</g>
<g data-say="4" fill="var(--ink)" font-size="15">
  <text x="300" y="312"><tspan x="300" dy="0">factorial(1) 回傳 1，輪到 factorial(2)。</tspan><tspan x="300" dy="22">它把 2 乘上 1，回傳 2。</tspan></text>
</g>
<g data-say="5" fill="var(--ink)" font-size="15">
  <text x="300" y="384"><tspan x="300" dy="0">最後輪到 factorial(3)，</tspan><tspan x="300" dy="22">它把 3 乘上 2，回傳 6，這就是答案。</tspan></text>
</g>
</svg>
</figure>
```

## B 一句話
```callout ok 遞迴 = 兩個階段
**往下呼叫**：把同一個問題縮小，直到碰到**邊界條件**。  
**往上回傳**：每一層把回傳的值代回自己的算式。
```

## C 三個名詞
```kv
遞迴: 函式在還沒算完之前，再呼叫自己一次。
邊界條件: 不用再呼叫就能直接回答的情況。factorial 的邊界是 n = 1。
呼叫堆疊: 還沒算完的呼叫，一層一層疊起來。最內層先回傳，再輪到外面。
```
