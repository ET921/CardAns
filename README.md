# html-ans

把「回答」變成一頁看得懂的 HTML 圖解。fork 自 [QingYunA/answer-me-with-html](https://github.com/QingYunA/answer-me-with-html)（v0.6.5），並融入 [Tasihi89/vibe-learning](https://github.com/Tasihi89/vibe-learning) 的「邊講邊畫」圖解方法：圖不是排版的裝飾，而是一個模型——有哪些東西、它們怎麼連、背後是哪條規律。

- 一句話、或一個 Markdown 草稿，生成一頁單檔 HTML（主題、深淺色、目錄、圖表、公式、影片全部自帶）。
- 新增三種自繪圖解：`vibe-steps`（分步SVG，邊講邊畫）、`vibe-draw`（靜態模型圖）、`vibe-3d`（three.js 立體圖，離線內嵌）。
- 適合在 [MiniMax Code](https://code.minimax.io) 或 Claude Code 等支援 Agent Skill 的環境裡使用；需要 Node.js 20+。

> 這個 fork 把技能改名為 **html-ans**，並把 3D、分步揭示的控制與樣式、CSP 處理放進獨立的 `scripts/vibe.mjs` 包裝器；上游的 `scripts/am.mjs` 保持原樣。

## 截圖

以下用 [`examples/`](examples/) 的兩份草稿在本機 Chrome 實際渲染（藍圖主題、1280px 寬、Retina 2x，已縮至 1600px 高）。

**分步圖 `vibe-steps`（`examples/recursion.md` 的 factorial(3)）**

第 1 步：只有第一個變化出現，圖下是上一步／下一步、步數與圓點：

![遞迴分步圖，第 1 步](docs/images/demo-recursion-step1.png)

第 5 步：五個變化全部出現，最外層結果被黃框標出，先前的說明變淡：

![遞迴分步圖，第 5 步](docs/images/demo-recursion-step5.png)

**three.js 3D `vibe-3d`（`examples/earth-seasons.md` 的地球四季）**

![地球四季 three.js 3D，附四季對照表與常見誤解](docs/images/demo-earth-3d.png)

## 安裝

```bash
# MiniMax Code（全域技能）
git clone https://github.com/ET921/html-ans.git ~/.minimax/skills/html-ans

# Claude Code / 其他使用 ~/.claude/skills 的 agent
mkdir -p ~/.claude/skills
git clone https://github.com/ET921/html-ans.git ~/.claude/skills/html-ans
```

安裝後開新對話，技能清單會出現 `html-ans`。也可以直接手動複製整個資料夾到你的技能目錄。

## 高頻模式（always-on，可選）

把下面這條規則加進全域指令檔（MiniMax Code 是 `~/.minimax/AGENTS.md`；Claude Code 可用 `CLAUDE.md` 或 `AGENTS.md`），之後每次有結論、方案、對比或講解的回覆都會自動附上一頁圖解（不自動彈出瀏覽器）：

```
[html-ans always-on] 只要回覆中給出結論、總結、方案、對比、評審或講解，就同時用 html-ans skill 生成一頁 HTML（日常結論用 2～4 個面板），先渲染頁面，再寫文字回覆，回覆最後附上頁面連結，不要先寫文字再渲染。即使回覆很短也要生成。渲染時加 --no-open，不要彈出瀏覽器。閒聊、沒有結論的一兩句話、純命令輸出、使用者要求純文字時除外。
```

## 用法

直接提出問題，或使用 `/html-ans`。技能會把內容寫成 Markdown 草稿，再交給內建 CLI 排版。

- 一般草稿（上游組件：flow、state、sequence、timeline、chart、table、formula…）：
  ```bash
  node ~/.minimax/skills/html-ans/scripts/am.mjs render draft.md --no-open
  ```
- 含自繪圖解的草稿（`vibe-draw`、`vibe-steps`、`vibe-3d`）要改用包裝器，它會轉發給 `am render`、注入樣式與腳本，並把內聯 script 的 sha256 加進頁面 CSP：
  ```bash
  node ~/.minimax/skills/html-ans/scripts/vibe.mjs render draft.md --no-open -o ~/.answer-me-with-html/pages/my-page.html
  ```

頁面預設輸出到 `~/.answer-me-with-html/pages/`（沿用上游資料目錄）。

### 分步圖：`vibe-steps`

寫在 ```svg 區塊裡，頁面會自動加上「上一步／下一步」、步數與圓點，也支援鍵盤 ← → Home End；無 JavaScript 或列印時顯示完整最終圖。

```svg
<figure class="vibe-steps" data-vibe-steps="3">
<svg viewBox="0 0 600 220" role="img" aria-label="三步示意圖">
  <g data-step="1"><rect x="20" y="20" width="160" height="56" rx="10" fill="var(--accent-bg)" stroke="var(--accent)"/><text x="36" y="54" font-size="16" fill="var(--ink)">第一步的東西</text></g>
  <g data-step="2"><rect x="220" y="20" width="160" height="56" rx="10" fill="var(--accent-bg)" stroke="var(--accent)"/><text x="236" y="54" font-size="16" fill="var(--ink)">第二步的東西</text></g>
  <g data-step="3"><rect x="420" y="20" width="160" height="56" rx="10" fill="var(--accent-bg)" stroke="var(--accent)"/><text x="436" y="54" font-size="16" fill="var(--ink)">第三步的東西</text></g>
  <g data-say="1"><text x="20" y="120" font-size="15" fill="var(--ink)">第一句話寫在圖裡。</text></g>
  <g data-say="2"><text x="20" y="150" font-size="15" fill="var(--ink)">第二句話寫在圖裡。</text></g>
  <g data-say="3"><text x="20" y="180" font-size="15" fill="var(--ink)">第三句話寫在圖裡。</text></g>
</svg>
</figure>
```

- `data-step="k"`：第 k 步起出現，之後一直在；`data-step="k-m"`：只在第 k 到第 m 步出現。
- `data-say="k"`：第 k 步出現，翻到下一步後變淡，仍留在圖上。
- 一頁就是一個變化，建議 3–7 步；每步的話放在新東西旁邊。詳細規則見 [`references/vibe-diagrams.md`](references/vibe-diagrams.md)。

### 3D：`vibe-3d`（three.js r149，離線內嵌）

```html
<div class="vibe-3d" id="scene" style="aspect-ratio: 16 / 10"></div>
<script>
Vibe3D.mount('#scene', ({ THREE, scene, camera, onFrame, color }) => {
  camera.position.set(0, 2, 6);
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: color('--accent') })
  );
  scene.add(mesh);
  onFrame((t, dt) => { mesh.rotation.y += dt * 0.6; });
});
</script>
```

`Vibe3D.mount` 加上透明背景 canvas、燈光、拖曳旋轉、滾輪縮放、自動縮放與動畫迴圈；尊重 `prefers-reduced-motion`。只有頁面用到 `vibe-3d` 時才會注入 three.js（約 600KB）。完整範例見 [`examples/earth-seasons.md`](examples/earth-seasons.md)。

## 專案結構

```
SKILL.md                     技能入口（frontmatter 的 name: html-ans）
references/
  vibe-diagrams.md           自繪圖解繪圖指南（vibe-learning 模式）
  settings.md, video.md, codebase.md   上游參考文件
scripts/
  am.mjs                     上游 CLI（0.6.5，未修改）
  vibe.mjs                   包裝器：轉發 am render，注入樣式／runtime／three.js、更新 CSP hash
  vibe/
    runtime.js / runtime.css 分步揭示控制與樣式
    three-helper.js          Vibe3D helper
    vendor/three.min.js      three.js r149（MIT）＋授權
examples/
  recursion.md               分步 SVG 範例：factorial(3) 的呼叫堆疊
  earth-seasons.md           three.js 範例：地軸傾斜與四季
licenses/                    上游與 vibe-learning 的 MIT 授權、字型 OFL 授權
```

## 授權與致謝

本專案以 [MIT](LICENSE) 釋出。包含：

- [QingYunA/answer-me-with-html](https://github.com/QingYunA/answer-me-with-html) — MIT，`scripts/am.mjs` 與大部分技能內容的來源；授權見 `licenses/answer-me-with-html.LICENSE.txt`。
- [Tasihi89/vibe-learning](https://github.com/Tasihi89/vibe-learning) — MIT，繪圖方法與 `answer-spec.md` 規則的來源；授權見 `licenses/vibe-learning.LICENSE.txt`。
- [three.js](https://threejs.org) r149 — MIT，授權見 `scripts/vibe/vendor/three.LICENSE.txt`。
- KaTeX 字型（OFL）與其他內嵌開源資源的授權見 `licenses/` 與 `scripts/am.mjs` 內的標示。

這個 fork 不包含 vibe-learning 的 macOS App 或 Claude Code 呼叫程式；只採用它的圖解方法與互動點子。
