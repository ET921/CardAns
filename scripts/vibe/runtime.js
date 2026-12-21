/* Step-by-step reveal for [data-vibe-steps] figures (vibe-learning style). Injected by vibe.mjs. */
(() => {
  'use strict';
  const RANGE = /^\s*(\d+)\s*(?:-\s*(\d+)\s*)?$/;

  const init = (fig) => {
    const stepEls = Array.prototype.slice.call(fig.querySelectorAll('[data-step]'));
    const sayEls = Array.prototype.slice.call(fig.querySelectorAll('[data-say]'));
    let total = parseInt(fig.getAttribute('data-vibe-steps'), 10) || 0;
    stepEls.forEach((el) => {
      const r = RANGE.exec(el.getAttribute('data-step') || '');
      if (r) total = Math.max(total, +r[2] || +r[1]);
    });
    sayEls.forEach((el) => {
      const n = parseInt(el.getAttribute('data-say'), 10);
      if (n) total = Math.max(total, n);
    });
    if (total < 2) return;

    let k = 0;
    const bar = document.createElement('div');
    bar.className = 'vibe-bar';

    const prev = document.createElement('button');
    prev.type = 'button'; prev.className = 'vibe-btn'; prev.textContent = '← 上一步';
    const next = document.createElement('button');
    next.type = 'button'; next.className = 'vibe-btn'; next.textContent = '下一步 →';
    const count = document.createElement('span');
    count.className = 'vibe-count'; count.setAttribute('aria-live', 'polite');
    const dots = document.createElement('span');
    dots.className = 'vibe-dots';
    const dotEls = [];
    for (let i = 0; i < total; i++) {
      const d = document.createElement('button');
      d.type = 'button'; d.className = 'vibe-dot';
      d.setAttribute('aria-label', '第 ' + (i + 1) + ' 步');
      d.addEventListener('click', () => go(i));
      dotEls.push(d); dots.appendChild(d);
    }
    bar.appendChild(prev); bar.appendChild(count); bar.appendChild(next); bar.appendChild(dots);
    fig.appendChild(bar);

    const apply = (n) => {
      k = Math.max(0, Math.min(total - 1, n));
      stepEls.forEach((el) => {
        const r = RANGE.exec(el.getAttribute('data-step') || '');
        if (!r) return;
        const a = +r[1], b = r[2] != null ? +r[2] : Infinity;
        el.classList.toggle('vibe-off', k + 1 < a || k + 1 > b);
      });
      sayEls.forEach((el) => {
        const n0 = parseInt(el.getAttribute('data-say'), 10);
        if (!n0) return;
        el.classList.toggle('vibe-off', k + 1 < n0);
        el.classList.toggle('vibe-said', k + 1 > n0);
      });
      count.textContent = (k + 1) + ' / ' + total;
      prev.disabled = k === 0;
      next.disabled = k === total - 1;
      dotEls.forEach((d, i) => {
        d.classList.toggle('on', i === k);
        if (i === k) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current');
      });
      fig.setAttribute('data-vibe-at', String(k + 1));
    };
    const go = (n) => apply(n);

    prev.addEventListener('click', () => go(k - 1));
    next.addEventListener('click', () => go(k + 1));
    fig.tabIndex = 0;
    fig.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      let to = null;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') to = k + 1;
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') to = k - 1;
      else if (e.key === 'Home') to = 0;
      else if (e.key === 'End') to = total - 1;
      if (to === null) return;
      e.preventDefault();
      e.stopPropagation();
      go(to);
    });
    apply(0);
  };

  const run = () => { document.querySelectorAll('[data-vibe-steps]').forEach(init); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();
