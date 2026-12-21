# 自繪圖解（vibe-learning 模式，本機擴充）

`html-ans`（fork 自 QingYunA/answer-me-with-html）的繪圖指南；改編自 Tasihi89/vibe-learning 的 answer-spec（MIT）。目標不是「把文字放進方框」，而是幫讀者在腦中搭出一個模型：**有哪些東西、它們怎麼連、背後是哪條規律**。有了模型，他能自己往下推、預測換個情況會怎樣。

圖由你設計（SVG 或 three.js）。版面、配色、深淺主題交給頁面的主題變數。am 的現成組件（flow、state、sequence、timeline、chart、table…）仍然好用；但講原理、講過程時，自繪圖通常更清楚。

## 1. 什麼時候畫、用哪種

高頻模式（always-on）下，**每頁至少一幅圖解**。選法：

| 要講的內容 | 用哪種 | 草稿裡寫在哪 |
|---|---|---|
| 有先後的事：一個過程、一段程式怎麼跑、東西一路怎麼走 | `vibe-steps` 邊講邊畫（3–7 步） | ` ```svg ` 區塊 |
| 一組東西的關係、前後對比、一個模型 | `vibe-draw` 靜態圖 | ` ```svg ` 區塊 |
| 本質是三維的：分子、立體幾何、天體、機構 | `vibe-3d`（three.js，可有可無） | ` ```html ` 區塊 |
| 現成組件剛好合適（時間線、對照表、數列圖、程式碼） | 照舊用 am 組件 | 同原規則 |

能用 SVG 講清楚就用 SVG。3D 只在「不看立體就看不出來」時才用。

## 2. 先想清楚（不用寫進頁面）

1. 讀者現在缺哪一塊？最容易想錯哪裡？看這頁的其他面板與使用者前面的問法。
2. 最少需要哪幾樣東西、哪一條規律？東西越少越好。列出這段該學會的真術語，每個想好一句白話。
3. 模型長什麼樣：誰在左、誰包著誰、什麼在動、往哪動、誰大誰小、前後怎麼變。
4. 用模型推一步：「所以，如果……就會……」。能畫進圖裡最好，例如前後兩個狀態並排。
5. 同一頁用過的比喻、畫過的場景，接著用，在上面加東西，不要每次換一套。

## 3. 語法

### 3.1 靜態圖：vibe-draw

````markdown
```svg
<figure class="vibe-draw">
<svg viewBox="0 0 720 300" role="img" aria-label="一句話：畫了什麼、用的什麼比喻">
  …圖…
</svg>
<figcaption>可選：一句圖說</figcaption>
</figure>
```
````

- `viewBox` 寬 720，高按需要（一般 240–520）。
- 一張圖講一個模型。確實講不清才畫第二張（最多兩張）。

### 3.2 分步圖：vibe-steps（邊講邊畫）

````markdown
```svg
<figure class="vibe-steps" data-vibe-steps="4">
<svg viewBox="0 0 600 400" role="img" aria-label="最後一步的完整圖畫了什麼">
  <g data-step="1">…第 1 步就有的東西…</g>
  <g data-step="2">…第 2 步起一直在的東西…</g>
  <g data-step="3-3">…只在第 3 步出現（例如重點圈）…</g>
  <g data-say="1"><text …>第 1 步說的一句話</text></g>
  <g data-say="2"><text …>第 2 步說的一句話</text></g>
</svg>
</figure>
```
````

| 屬性 | 意思 |
|---|---|
| `data-step="k"` | 第 k 步起出現，之後一直在 |
| `data-step="k-m"` | 只在第 k 到第 m 步出現（用完就消失，例如重點圈） |
| `data-say="k"` | 第 k 步出現；翻到下一步後變淡（透明度 0.42），仍留在圖上 |
| 沒有標 | 每一步都在 |

- 頁面會自動在圖下加「← 上一步／下一步 →」、步數（2 / 5）與圓點；鍵盤 ← → Home End 也能翻。沒有 JavaScript、列印、輸出 PDF 時，顯示完整的最後一張圖（所有步驟都在）。
- `data-vibe-steps` 寫總步數（等於 data-step / data-say 的最大值）。
- 圖上所有元素在同一個 SVG 裡，最後一步就是完整圖。先出來的放左邊或上面，翻頁時眼睛往右、往下走。不寫「第 1 步」這類編號，翻頁本身就是順序。

### 3.3 three.js 3D：vibe-3d

````markdown
```html
<div class="vibe-3d" id="scene-earth" style="aspect-ratio: 16 / 10"></div>
<script>
Vibe3D.mount('#scene-earth', ({ THREE, scene, camera, onFrame, color }) => {
  camera.position.set(0, 4.5, 8.5);
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 32, 24),
    new THREE.MeshStandardMaterial({ color: color('--accent') })
  );
  scene.add(ball);
  onFrame((t, dt) => { ball.rotation.y += dt * 0.6; });
});
</script>
```
````

- `Vibe3D.mount(selector, build)`：建立透明背景的 WebGL canvas、環境光 + 方向光、拖曳繞原點旋轉、滾輪縮放、自動 resize；`prefers-reduced-motion` 時不跑動畫迴圈，只畫一幀。
- `build` 拿到：`THREE`、`scene`、`camera`（預設在 (0, 2.2, 6.5) 看向原點）、`renderer`、`host`、`onFrame(fn)`（每幀呼叫 `fn(t, dt)`，單位秒）、`spin(speed)`（相機自動環繞）、`color('--accent')`（主題色 → `THREE.Color`）、`cssVar(name)`、`requestRender()`。
- `vibe-3d` 的 div 要有高度：用 `style="aspect-ratio: 16 / 10"` 或 `style="height: 360px"`。放在自己的面板裡（`span` 整行）。
- 場景程式放在同一個 ` ```html ` 區塊、div 之後。`<script>` 裡不能出現 `</script>` 字串。
- 3D 圖旁邊仍要有文字：圖說、callout 或 kv 面板講清楚這張圖在看什麼。
- 用 `color('--accent')`、`color('--warn')`、`color('--ink-3')` 這類主題色，深淺主題都看得清。
- 版本：three.js r149（已內嵌在頁面，離線可用，不需網路）。

## 4. 畫圖規則（最重要）

1. **圖要表示模型**：位置、大小、包含、箭頭、顏色都要有意思。不要把一句句文字裝進一排方框，那只是換了排版的文字，不是圖。
2. **真名字 + 白話小注**：用真術語當標籤（例如「預設閘道」），下面跟一句白話小注（「家裡路由器，往外送的第一站」）。不要只寫比喻（「電話簿」）頂替真名。第一次出現的術語用 `<tspan font-weight="bold">` 加粗。
3. **寫完整句子，不要暗號**：寫「目的 IP 不在區域網路裡，交給預設閘道」，不要寫「其他 → 路由器」。不要用 →、/、= 這類符號表示關係；關係用圖裡真的箭頭和位置畫出來。
4. **會做決定的東西讓它開口**：在它旁邊畫個對話氣泡，寫它心裡那句話（完整句子，照樣用真術語）。
5. **只畫已經講過的東西**：圖上不要突然冒出前面沒提過的新東西。
6. **一個重點**：最重要的一處用 `var(--mark-bg)` 填滿、`var(--mark)` 描邊（或 `var(--warn-bg)` / `var(--warn)` 黃色系）點出來。
7. **字號**：720 寬圖：標籤 15–16、小注 13–14、大字標題 18。600 寬（steps）：say 文字 15–15.5、小字 13。中文一個字寬 ≈ 字號，先算好位置：字不壓字、不壓線、不出邊界，框要比裡面的字寬。
8. **換行**：SVG 不會自動換行。用多個 `<text>` 或 `<tspan x="…" dy="…">`。
9. **顏色用頁面主題變數**（深淺主題自動切換）：`--ink` 正文、`--ink-2` 次要字、`--ink-3` 淡字／細線、`--line` 深線、`--line-2` 淺線、`--paper` 面板底、`--bg` 頁底、`--fill` 淺灰塊、`--accent` 主色、`--accent-bg` 淺主色塊、`--ok`／`--ok-bg`、`--warn`／`--warn-bg`（黃）、`--err`／`--err-bg`（紅）、`--mark`／`--mark-bg`（主題的重點色）。注意：blueprint 主題的 `--ok` 跟 `--accent` 同色，別靠 `--ok` 表示「對」。
10. **箭頭**：用 `<marker>`。`id` 要在整頁唯一（多張圖同在一頁），加前綴例如 `arr1-`。
11. **禁止**：`<style>`、`<foreignObject>`、`<image>`、`<a>`、外部網址、事件屬性（onclick 等）。SVG 不超過 12KB。
12. 常用零件：圓角框 `<rect rx="8" fill="var(--fill)" stroke="var(--line-2)">`、氣泡、`<circle>`、`<path>` 曲線、虛線 `stroke-dasharray="4 4"`。

## 5. 分步圖怎麼講（vibe-steps）

- **一頁是一個變化**：一句話說得完的「發生了什麼」（「呼叫 times(3)，3 填進了 n」）。要用「然後」「同時」「另外」才說得完的，是兩個變化，分兩頁。
- **為這個變化服務的東西一起出**：箭頭、它帶來的數、被改掉的那一格、新出現的結果，同一步出。別把一個框、一根箭頭單獨佔一步。
- **新的慢走，熟的快走**：第一次見的東西，一個變化一步；同樣套路再出現，一步走完，旁邊點明「和……同一條規則」。
- **3 到 7 步**。再長就是這次講太多：少講幾樣。
- **話寫在圖裡、挨著那個變化**：每步的話一兩句，放在右側或下方，先留好位置。包在 `<g data-say="k">` 裡（第 k 步出現，之後變淡）。各步的 say 由上往下讀，就是完整講解。
- **同一句話只說一次**：箭頭、框上的小字只寫動作或名字（「把 5 填進 x」「先算右邊」）；say 講它「是什麼、為什麼、叫什麼」。開頭和收尾的文字也不把圖裡的話再說一遍。
- **真術語在第一次講它的那一步加粗**（`<tspan font-weight="bold">`）。
- **讓眼睛落到新東西**：給它一個只在這一頁出現的重點圈，如 `<rect … fill="none" stroke="var(--mark)" stroke-width="2.5" data-step="3-3"/>`。
- **從熟的接到新的**：先說它和前面哪樣一樣，再說它新在哪。只用已經講過的詞：一個詞在哪一步講，從那一步起才用。
- **規律放到最後**：先一步步走，走完在收尾的文字裡一句話收起來。

## 6. 頁面其餘文字

- 第一句就是答案。整頁文字（不含圖裡的 say）加起來不超過四句，其餘交給圖。
- 文字說答案，圖講圖上那樣東西，同一件事不講兩遍。
- 不寫開場白（「下面我來介紹」），不寫過程回顧，不寫結尾寒暄。
- 不確定的就說不確定，並說可以怎麼查。
- 建議版面（sheet）：A 面板放主圖（`{span=2}` 或整行）；B 面板 `callout` 放一句話結論或最容易想錯的點；C 面板用 `kv` 或表格列出真術語與白話。不需要就不加面板。

## 7. 渲染

```bash
node "${CLAUDE_SKILL_DIR}/scripts/vibe.mjs" render - --no-open <<'AM_EOF'
---
title: …
lang: zh-Hant
cols: 2
---
…
AM_EOF
```

- `vibe.mjs` 是 `am render` 的包裝：選項、STE 檢查、草稿存檔全部相同。成功後會自動注入樣式、分步 runtime，有 3D 時注入 three.js 與 helper，並把頁面內聯 script 的 hash 加進 CSP。輸出的最後多一行 `vibe ✓ …`。
- 草稿裡沒有 vibe 圖解時，結果與 `am render` 相同。
- am 對 ` ```html ` 區塊裡的 `<script>` 會警告 `html 1 warning … this script will not run`：這是預期的，`vibe.mjs` 已處理，不要因此刪掉 script。
- 分步圖要放進 ` ```svg ` 區塊；3D 方塊放進 ` ```html ` 區塊。草稿語言用使用者語言（`lang: zh-Hant` 等）。

## 8. 交付前檢查

- [ ] 圖上每一處字單獨念一遍：沒學過的人讀得懂嗎？
- [ ] 字有沒有壓字、壓線、出界？框夠寬嗎？
- [ ] 分步圖：每步只有一個變化，3–7 步，各步的 say 由上往下讀得通。
- [ ] 沒有用 →、=、/ 代替關係；沒有只寫比喻不寫真名。
- [ ] 重點只有一處；SVG ≤ 12KB；`marker id` 頁內唯一。
- [ ] 3D 只用在本質三維的主題，旁邊有文字說明，div 有高度。
