#!/usr/bin/env node
// vibe.mjs — html-ans render wrapper (answer-me-with-html fork) with vibe-learning style figures.
//
// Every argument is forwarded to am.mjs (render, list, help, config ...). After a successful
// `render`, the page is patched in place when it contains:
//   <figure class="vibe-steps" data-vibe-steps="N"> …data-step / data-say… </figure>  -> step runtime + styles
//   <figure class="vibe-draw"> … </figure>                                           -> styles
//   <div class="vibe-3d"> + <script>Vibe3D.mount(…)</script>                          -> vendored three.js + helper
// The sha256 of every inline script that is not yet allowed by the page's CSP is added to
// script-src, so inline scene scripts run (am's "this script will not run" warning is resolved).
//
// Guide: ../references/vibe-diagrams.md
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const AM = path.join(HERE, 'am.mjs');
const ASSETS = path.join(HERE, 'vibe');

const HELP = `vibe.mjs — am render 的包裝：把 vibe-learning 風格的自繪圖解加進 HTML 頁面

用法：子命令與選項原樣交給 am.mjs，stdin 的草稿也一樣。
  node vibe.mjs render - --no-open <<'AM_EOF'   …草稿…   AM_EOF
  node vibe.mjs render draft.md --no-open -o /path/page.html
  node vibe.mjs --version | list | help format | config …

草稿裡可以放三種 vibe 圖解（放在 \`\`\`svg 或 \`\`\`html 區塊裡；規則見 references/vibe-diagrams.md）：

1. 分步圖（邊講邊畫）：渲染後有「上一步／下一步」、步數與圓點，鍵盤 ← → Home End 可翻頁。
   <figure class="vibe-steps" data-vibe-steps="5">
   <svg viewBox="0 0 600 420" role="img" aria-label="…">…<g data-step="2">…</g><g data-say="2">…</g>…</svg>
   </figure>
   data-step="2"：第 2 步起出現；data-step="2-3"：只在第 2–3 步出現；
   data-say="3"：第 3 步出現，翻過去後變淡。沒有 data-step / data-say 的元素一直都在。

2. 靜態自繪圖：
   <figure class="vibe-draw"><svg viewBox="0 0 720 300" role="img" aria-label="…">…</svg></figure>

3. three.js 3D（頁面會內嵌 three.js r149 + Vibe3D helper；拖曳旋轉、滾輪縮放）：
   <div class="vibe-3d" id="scene" style="aspect-ratio: 16 / 10"></div>
   <script>
   Vibe3D.mount('#scene', ({ THREE, scene, camera, onFrame, color }) => {
     camera.position.set(0, 2, 6);
     const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: color('--accent') }));
     scene.add(mesh);
     onFrame((t, dt) => { mesh.rotation.y += dt * 0.6; });
   });
   </script>
`;

const args = process.argv.slice(2);
if (!args.length || args[0] === '-h' || args[0] === '--help' || (args.length === 1 && args[0] === 'help')) {
  console.log(HELP);
  process.exit(0);
}

const res = spawnSync(process.execPath, [AM, ...args], {
  stdio: ['inherit', 'pipe', 'pipe'],
  encoding: 'utf8',
  maxBuffer: 256 * 1024 * 1024,
});
let out = res.stdout || '';
if (res.stderr) process.stderr.write(res.stderr);

const okLine = /(?:^|\n)✓\s+(.+?)\s*(?=\n|$)/.exec(out);
if (res.status !== 0 || !okLine) {
  process.stdout.write(out);
  process.exit(res.status || 1);
}

let note = null;
try {
  note = patchPage(okLine[1].trim());
} catch (e) {
  console.error('vibe: 無法處理頁面：' + (e && e.message ? e.message : e));
  process.stdout.write(out);
  process.exit(1);
}

if (/this script will not run/.test(out)) {
  out = out.replace(/^(.*this script will not run.*)$/gm, '$1\n  vibe: 頁面內聯 script 的 hash 已由 vibe.mjs 加入 CSP，這些 script 會正常執行。');
}
process.stdout.write(out);
if (note) console.log('  ' + note);

// ---------------------------------------------------------------------------

function assertInlinable(name, text) {
  if (/<\/script/i.test(text)) throw new Error(name + ' 內含 </scr' + 'ipt>，不能直接內嵌');
  return text;
}

function patchPage(file) {
  if (!file || !/\.html?$/i.test(file) || !fs.existsSync(file)) return null;
  let html = fs.readFileSync(file, 'utf8');
  // Match real start tags only, so code samples in a panel (escaped text) never trigger an injection.
  const TAG = '<[a-z][a-z0-9-]*\\b[^>]*';
  const hasSteps = new RegExp(TAG + '\\bdata-vibe-steps\\s*=', 'i').test(html);
  const hasVibeClass = new RegExp(TAG + '\\bclass\\s*=\\s*"[^"]*\\bvibe-(?:steps|draw|3d)\\b', 'i').test(html);
  const has3D = new RegExp(TAG + '\\bclass\\s*=\\s*"[^"]*\\bvibe-3d\\b', 'i').test(html);
  if (!hasSteps && !hasVibeClass && !has3D) return null;

  const before = html;
  const isScriptWarningFree = !/this script will not run/.test(html);

  if (has3D) {
    const three = assertInlinable('three.min.js', fs.readFileSync(path.join(ASSETS, 'vendor', 'three.min.js'), 'utf8'));
    const helper = assertInlinable('three-helper.js', fs.readFileSync(path.join(ASSETS, 'three-helper.js'), 'utf8'));
    const inject = '<script id="vibe-three">' + three + '</script>\n<script id="vibe-three-helper">' + helper + '</script>\n';
    const i = html.indexOf('</head>');
    if (i < 0) throw new Error('頁面沒有 </head>');
    html = html.slice(0, i) + inject + html.slice(i);
  }

  const tail = [];
  tail.push('<style id="vibe-style">\n' + fs.readFileSync(path.join(ASSETS, 'runtime.css'), 'utf8') + '</style>');
  if (hasSteps) {
    tail.push('<script id="vibe-runtime">\n' + assertInlinable('runtime.js', fs.readFileSync(path.join(ASSETS, 'runtime.js'), 'utf8')) + '</script>');
  }
  const j = html.lastIndexOf('</body>');
  if (j < 0) throw new Error('頁面沒有 </body>');
  html = html.slice(0, j) + tail.join('\n') + '\n' + html.slice(j);

  html = addInlineScriptHashes(html);
  if (html === before) return null;
  fs.writeFileSync(file, html, 'utf8');

  const bits = [];
  if (hasSteps) bits.push('分步揭示 ' + countMatches(html, /\bclass\s*=\s*"[^"]*\bvibe-steps\b/g) + ' 幅');
  if (/\bclass\s*=\s*"[^"]*\bvibe-draw\b/.test(html)) bits.push('靜態圖 ' + countMatches(html, /\bclass\s*=\s*"[^"]*\bvibe-draw\b/g) + ' 幅');
  if (has3D) bits.push('three.js 3D ' + countMatches(html, /\bclass\s*=\s*"[^"]*\bvibe-3d\b/g) + ' 個');
  bits.push('已注入樣式與腳本並更新 CSP');
  if (!isScriptWarningFree) bits.push('內聯 script 可執行');
  return 'vibe ✓ ' + bits.join(' · ');
}

function countMatches(s, re) {
  const m = s.match(re);
  return m ? m.length : 0;
}

// Allow every inline script of the page in the CSP meta (sha256 hashes), skipping ones already listed.
function addInlineScriptHashes(html) {
  const metaRe = /(<meta\s+http-equiv="Content-Security-Policy"\s+content=")([^"]*)(")/i;
  const m = metaRe.exec(html);
  if (!m) return html;

  const need = [];
  const scriptRe = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
  let sm;
  while ((sm = scriptRe.exec(html))) {
    const attrs = sm[1] || '';
    const body = sm[2] || '';
    if (!body || /\bsrc\s*=/i.test(attrs)) continue;
    const type = /\btype\s*=\s*["']([^"']+)["']/i.exec(attrs);
    if (type && !/^(?:module|text\/javascript|application\/javascript)$/i.test(type[1].trim())) continue;
    const h = "sha256-" + crypto.createHash('sha256').update(body, 'utf8').digest('base64');
    need.push(h);
  }

  const policy = m[2];
  const newPolicy = policy.replace(/script-src\b([^;]*)/, (all, list) => {
    const tokens = list.trim().split(/\s+/).filter(Boolean);
    for (const h of need) {
      if (!tokens.includes("'" + h + "'")) tokens.push("'" + h + "'");
    }
    return 'script-src ' + tokens.join(' ');
  });
  if (newPolicy === policy) return html;
  return html.slice(0, m.index) + m[1] + newPolicy + m[3] + html.slice(m.index + m[0].length);
}
