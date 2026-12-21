/* Vibe3D — mount a three.js scene into a .vibe-3d host (injected by vibe.mjs).
 *
 * Page side (inside a draft html block, after the host div):
 *   Vibe3D.mount('#scene', ({ THREE, scene, camera, onFrame, color }) => {
 *     camera.position.set(0, 2, 6);
 *     const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: color('--accent') }));
 *     scene.add(mesh);
 *     onFrame((t, dt) => { mesh.rotation.y += dt * 0.6; });
 *   });
 *
 * The helper adds the WebGL canvas, resize handling, one ambient + one directional light,
 * drag-to-orbit (rotates around the origin, wheel zooms) and an animation loop.
 * With prefers-reduced-motion the loop is off: onFrame runs once with t=0, dt=0.
 * NOTE: this file is inlined into a script element; never write a script close tag in it.
 */
(() => {
  'use strict';
  const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const ZH = /^(zh|ja|ko)/i.test(document.documentElement.lang || navigator.language || '');

  const mount = (target, build) => {
    const host = typeof target === 'string' ? document.querySelector(target) : target;
    if (!host) { console.warn('Vibe3D: host not found:', target); return null; }
    const THREE = window.THREE;
    if (!THREE) { console.warn('Vibe3D: three.js is not loaded'); return null; }

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch (e) {
      console.warn('Vibe3D: WebGL is not available', e);
      host.textContent = ZH ? '這個瀏覽器無法顯示 3D 圖形。' : 'WebGL is not available in this browser.';
      return null;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    if ('outputEncoding' in renderer && THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;
    const el = renderer.domElement;
    el.style.position = 'absolute';
    el.style.inset = '0';
    el.style.width = '100%';
    el.style.height = '100%';
    el.style.touchAction = 'none';
    host.appendChild(el);

    const hasHint = host.querySelector('.vibe-3d-hint');
    if (!hasHint) {
      const hint = document.createElement('span');
      hint.className = 'vibe-3d-hint';
      hint.textContent = ZH ? '拖曳旋轉 · 滾輪縮放' : 'Drag to rotate · Scroll to zoom';
      host.appendChild(hint);
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 500);
    camera.position.set(0, 2.2, 6.5);
    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const key = new THREE.DirectionalLight(0xffffff, 0.85);
    key.position.set(4, 6, 5);
    scene.add(key);

    const callbacks = [];
    const onFrame = (fn) => { if (typeof fn === 'function') callbacks.push(fn); };

    // ---- orbit state: drag rotates the camera around the origin, wheel zooms ----
    const pivot = new THREE.Vector3(0, 0, 0);
    const sph = { theta: 0, phi: 1.2, radius: 6.5 };
    let synced = false;
    let spinSpeed = 0;
    const readCamera = () => {
      const off = camera.position.clone().sub(pivot);
      sph.radius = Math.max(off.length(), 0.001);
      sph.theta = Math.atan2(off.x, off.z);
      sph.phi = Math.acos(Math.min(1, Math.max(-1, off.y / sph.radius)));
      synced = true;
    };
    const writeCamera = () => {
      const sp = Math.sin(sph.phi), cp = Math.cos(sph.phi);
      camera.position.set(
        pivot.x + sph.radius * sp * Math.sin(sph.theta),
        pivot.y + sph.radius * cp,
        pivot.z + sph.radius * sp * Math.cos(sph.theta)
      );
      camera.lookAt(pivot);
    };

    const api = {
      THREE, scene, camera, renderer, host, onFrame, cssVar,
      color: (name) => new THREE.Color(cssVar(name)),
      spin: (speed) => { spinSpeed = Number(speed) || 0; },
      requestRender: () => { if (reduced) draw(performance.now()); },
    };

    try { build(api); } catch (e) { console.error('Vibe3D: scene build failed', e); return null; }
    // aim the camera at the origin from wherever build() put it
    readCamera();
    writeCamera();

    let drag = null;
    el.addEventListener('pointerdown', (e) => {
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      try { el.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
    });
    el.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY;
      if (!synced) readCamera();
      sph.theta -= dx * 0.0065;
      sph.phi = Math.min(Math.PI - 0.08, Math.max(0.08, sph.phi - dy * 0.0065));
      writeCamera();
      if (reduced) draw(performance.now());
    });
    const endDrag = (e) => { if (drag && e.pointerId === drag.id) drag = null; };
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (!synced) readCamera();
      sph.radius = Math.min(80, Math.max(1.2, sph.radius * Math.exp(e.deltaY * 0.0012)));
      writeCamera();
      if (reduced) draw(performance.now());
    }, { passive: false });

    // ---- render loop ----
    const reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const start = performance.now();
    let last = start;
    const draw = (now) => {
      const t = (now - start) / 1000;
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      for (const fn of callbacks) {
        try { fn(t, dt); } catch (e) { console.error('Vibe3D: onFrame failed', e); }
      }
      if (spinSpeed && !drag) {
        if (!synced) readCamera();
        sph.theta += spinSpeed * dt;
        writeCamera();
      }
      renderer.render(scene, camera);
    };
    const tick = (now) => { draw(now); requestAnimationFrame(tick); };
    const resize = () => {
      const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (reduced) draw(performance.now());
    };
    if (window.ResizeObserver) new ResizeObserver(resize).observe(host);
    else window.addEventListener('resize', resize);
    resize();
    if (reduced) {
      for (const fn of callbacks) { try { fn(0, 0); } catch (e) { console.error(e); } }
      if (spinSpeed) { if (!synced) readCamera(); writeCamera(); }
      renderer.render(scene, camera);
    } else {
      requestAnimationFrame(tick);
    }
    return api;
  };

  window.Vibe3D = {
    mount: (target, build) => {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => mount(target, build), { once: true });
        return null;
      }
      return mount(target, build);
    },
    cssVar: (name) => cssVar(name),
  };
})();
