/*! mc-kit.js v2.8 | MIT | https://github.com/ET921/html-ans/tree/v2 */
(function () {
  'use strict';
  var VERSION = '2.8';
  var KATEX_VERSION = '0.16.11';
  var KATEX_BASE = 'https://cdn.jsdelivr.net/npm/katex@' + KATEX_VERSION + '/dist/';
  var katexState = { loading: false, failed: false, queue: [] };
  var prior = window.mcKit;
  if (prior && prior.booted && parseFloat(prior.version) >= parseFloat(VERSION)) return;

  var LABELS = {
    'zh-Hant': { prev: '上一步', next: '下一步', show: '顯示答案', know: '會', miss: '不會', score: '會 {k} · 不會 {m}', done: '完成：會 {k} 題，不會 {m} 題', missed: '不會的題目', retry: '只練不會的', restart: '打亂重來', play: '播放', pause: '暫停' },
    'zh-Hans': { prev: '上一步', next: '下一步', show: '显示答案', know: '会', miss: '不会', score: '会 {k} · 不会 {m}', done: '完成：会 {k} 题，不会 {m} 题', missed: '不会的题目', retry: '只练不会的', restart: '打乱重来', play: '播放', pause: '暂停' },
    en: { prev: 'Back', next: 'Next', show: 'Show answer', know: 'Got it', miss: 'Not yet', score: '{k} known · {m} missed', done: 'Done: {k} known, {m} missed', missed: 'Missed', retry: 'Practice missed', restart: 'Shuffle and restart', play: 'Play', pause: 'Pause' }
  };

  var cache = { model: {}, priv: {} };
  var values = {};
  var fields = [];
  var binders = [];
  var stepsPos = [];
  var quizModel = [];
  var quizPriv = [];
  var started = false;

  function each(list, fn) {
    Array.prototype.forEach.call(list, fn);
  }

  function make(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function button(label, kind) {
    var b = make('button', 'btn btn-sm' + (kind ? ' ' + kind : ''), label);
    b.type = 'button';
    return b;
  }

  function vis(el, on) {
    el.style.display = on ? '' : 'none';
  }

  var SVGNS = 'http://www.w3.org/2000/svg';

  function svgNode(tag, attrs, text) {
    var n = document.createElementNS(SVGNS, tag);
    if (attrs) {
      for (var k in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, k) && attrs[k] != null) n.setAttribute(k, String(attrs[k]));
      }
    }
    if (text != null) n.textContent = text;
    return n;
  }

  function parseList(raw) {
    if (raw == null || raw === '') return [];
    if (Object.prototype.toString.call(raw) === '[object Array]') return raw;
    var s = String(raw).trim();
    if (s.charAt(0) === '[') {
      try {
        var a = JSON.parse(s);
        if (Object.prototype.toString.call(a) === '[object Array]') return a;
      } catch (e) {}
    }
    return s.split(',').map(function (x) { return x.trim(); }).filter(function (x) { return x !== ''; });
  }

  function drawChart(el, opts) {
    var o = opts || {};
    var kind = String(o.kind || el.getAttribute('data-mc-chart') || 'bar').toLowerCase();
    var rawValues = o.values !== undefined ? o.values : parseList(el.getAttribute('data-mc-values'));
    var values = rawValues.map(function (v) { return Number(v); }).filter(function (n) { return isFinite(n); });
    var labels = (o.labels !== undefined ? o.labels : parseList(el.getAttribute('data-mc-labels'))).map(String);
    while (el.firstChild) el.removeChild(el.firstChild);
    if (!values.length) return;
    if (o.values !== undefined) el.setAttribute('data-mc-values', JSON.stringify(values));
    if (o.labels !== undefined) el.setAttribute('data-mc-labels', JSON.stringify(labels));
    if (o.highlight !== undefined) el.setAttribute('data-mc-highlight', String(o.highlight));
    if (o.max !== undefined) el.setAttribute('data-mc-max', String(o.max));
    if (o.format !== undefined) el.setAttribute('data-mc-format', o.format);
    if (o.unit !== undefined) el.setAttribute('data-mc-unit', o.unit);
    var W = 600;
    var H = Math.max(120, Math.min(360, Number(el.getAttribute('data-mc-height')) || 190));
    var padL = 44, padR = 14, padT = 22, padB = 30;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;
    var n = values.length;
    var minV = Math.min.apply(null, values.concat([0]));
    var maxV = Math.max.apply(null, values.concat([0]));
    var explicitMax = Number(o.max !== undefined ? o.max : el.getAttribute('data-mc-max'));
    if (isFinite(explicitMax) && explicitMax > 0) maxV = explicitMax;
    if (maxV === minV) maxV = minV + 1;
    var head = maxV > 0 ? (maxV - Math.min(0, minV)) * 0.08 : 0;
    var topV = maxV + head;
    var span = topV - minV || 1;
    function y(v) { return padT + (topV - v) / span * plotH; }
    var zeroY = y(0);
    var hl = o.highlight !== undefined ? o.highlight : el.getAttribute('data-mc-highlight');
    hl = hl === null || hl === '' || hl === undefined ? -1 : Number(hl);
    if (!isFinite(hl)) hl = -1;
    var spec = o.format || el.getAttribute('data-mc-format') || 'num:0';
    var unit = o.unit !== undefined ? o.unit : (el.getAttribute('data-mc-unit') || '');
    var label = o.label || el.getAttribute('data-mc-label') || '';
    var svg = svgNode('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': label || ('圖表：' + n + ' 個數值') });
    svg.appendChild(svgNode('line', { x1: padL, y1: zeroY, x2: W - padR, y2: zeroY, stroke: 'var(--border)' }));
    if (n > 1 && topV > 0 && minV >= 0) {
      svg.appendChild(svgNode('line', { x1: padL, y1: padT, x2: W - padR, y2: padT, stroke: 'var(--border)', 'stroke-dasharray': '3 4', opacity: '0.7' }));
    }
    var showVals = n <= 10;
    var labelStep = n > 8 ? Math.ceil(n / 8) : 1;
    if (kind === 'line') {
      var pts = values.map(function (v, i) {
        var cx = padL + (n === 1 ? plotW / 2 : plotW * i / (n - 1));
        return [cx, y(v)];
      });
      var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
      svg.appendChild(svgNode('path', { d: d, fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
      pts.forEach(function (p, i) {
        var on = i === hl;
        svg.appendChild(svgNode('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: on ? 4.5 : 3, fill: on ? 'var(--accent)' : 'var(--card)', stroke: 'var(--accent)', 'stroke-width': 1.5 }));
        if (showVals || on) {
          svg.appendChild(svgNode('text', { x: p[0].toFixed(1), y: (p[1] - 9).toFixed(1), 'text-anchor': 'middle', 'font-size': 12, 'font-weight': on ? 600 : 400, fill: on ? 'var(--foreground)' : 'var(--muted-foreground)' }, fmt(values[i], spec, '')));
        }
        if (labels[i] != null && (i % labelStep === 0 || on)) {
          svg.appendChild(svgNode('text', { x: p[0].toFixed(1), y: H - 8, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': on ? 600 : 400, fill: on ? 'var(--foreground)' : 'var(--muted-foreground)' }, labels[i]));
        }
      });
    } else {
      var slot = plotW / n;
      var barW = Math.min(46, slot * 0.58);
      values.forEach(function (v, i) {
        var cx = padL + slot * i + slot / 2;
        var x = cx - barW / 2;
        var yv = y(v);
        var top = Math.min(yv, zeroY);
        var h = Math.max(1, Math.abs(yv - zeroY));
        var on = i === hl;
        svg.appendChild(svgNode('rect', { x: x.toFixed(1), y: top.toFixed(1), width: barW.toFixed(1), height: h.toFixed(1), rx: 3, fill: on ? 'var(--accent)' : 'var(--muted)', stroke: on ? 'var(--accent)' : 'var(--border)' }));
        if (showVals || on) {
          svg.appendChild(svgNode('text', { x: cx.toFixed(1), y: (top - 5).toFixed(1), 'text-anchor': 'middle', 'font-size': 12, 'font-weight': on ? 600 : 400, fill: on ? 'var(--foreground)' : 'var(--muted-foreground)' }, fmt(v, spec, '')));
        }
        if (labels[i] != null && (i % labelStep === 0 || on)) {
          svg.appendChild(svgNode('text', { x: cx.toFixed(1), y: H - 8, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': on ? 600 : 400, fill: on ? 'var(--foreground)' : 'var(--muted-foreground)' }, labels[i]));
        }
      });
    }
    el.appendChild(svg);
  }

  function chart(sel, data) {
    var el = typeof sel === 'string' ? document.querySelector(sel) : sel;
    if (!el) return null;
    drawChart(el, data || {});
    return el;
  }

  function metric(sel, value, opts) {
    var el = typeof sel === 'string' ? document.querySelector(sel) : sel;
    if (!el) return '';
    var o = opts || {};
    var numEl = el.querySelector('.mc-num') || el;
    var spec = o.format || el.getAttribute('data-fmt') || 'num:0';
    var unit = o.unit !== undefined ? o.unit : (el.getAttribute('data-unit') || '');
    var text = fmt(value, spec, unit);
    numEl.textContent = text;
    if (o.tone) el.setAttribute('data-tone', o.tone);
    return text;
  }

  function fill(t, k, m) {
    return t.replace('{k}', k).replace('{m}', m);
  }

  function report(e) {
    if (window.console && console.error) console.error('[mc-kit]', e);
  }

  function hostApi() {
    return window.minimax || null;
  }

  function labelsFor(el, extra) {
    var holder = el && el.closest ? el.closest('[lang]') : null;
    var lang = holder ? holder.getAttribute('lang') || '' : '';
    if (/^zh-(hans|cn|sg)/i.test(lang)) return LABELS['zh-Hans'];
    if (/^zh/i.test(lang)) return LABELS['zh-Hant'];
    if (/^en/i.test(lang)) return LABELS.en;
    var card = (el && el.closest && el.closest('.mc-root')) || document.body;
    return /[\u3400-\u9fff]/.test(((card && card.textContent) || '') + (extra || '')) ? LABELS['zh-Hant'] : LABELS.en;
  }

  function loadCache() {
    var m = hostApi();
    var ws = m && m.widgetState;
    cache.model = Object.assign({}, (ws && ws.modelContent) || {});
    cache.priv = Object.assign({}, (ws && ws.privateContent) || {});
  }

  function flush() {
    if (quizModel.length) cache.model.mcQuiz = quizModel.slice();
    if (stepsPos.length) cache.priv.mcSteps = stepsPos.slice();
    if (quizPriv.length) cache.priv.mcQuizUi = quizPriv.slice();
    var m = hostApi();
    if (!m || typeof m.setWidgetState !== 'function') return;
    try {
      var p = m.setWidgetState({ privateContent: Object.assign({}, cache.priv), modelContent: Object.assign({}, cache.model) });
      if (p && typeof p.catch === 'function') p.catch(function () {});
    } catch (e) {
      report(e);
    }
  }

  function locale() {
    var m = hostApi();
    return (m && m.locale) || document.documentElement.getAttribute('lang') || undefined;
  }

  function nf(opts) {
    try {
      return new Intl.NumberFormat(locale(), opts);
    } catch (e) {
      try {
        return new Intl.NumberFormat(undefined, opts);
      } catch (e2) {
        return { format: function (n) { return String(n); } };
      }
    }
  }

  function digits(d, dflt) {
    var n = parseInt(d, 10);
    return isFinite(n) && n >= 0 && n <= 20 ? n : dflt;
  }

  function num(v, d) {
    var n = Number(v);
    if (!isFinite(n)) return '—';
    return nf({ maximumFractionDigits: digits(d, 2) }).format(n);
  }

  function delta(v, d) {
    var n = Number(v);
    if (!isFinite(n)) return '—';
    return nf({ maximumFractionDigits: digits(d, 2), signDisplay: 'exceptZero' }).format(n);
  }

  function pct(v, d) {
    var n = Number(v);
    if (!isFinite(n)) return '—';
    return nf({ style: 'percent', maximumFractionDigits: digits(d, 1) }).format(n);
  }

  function money(v, cur, d) {
    var n = Number(v);
    if (!isFinite(n)) return '—';
    var c = /^[A-Za-z]{3}$/.test(cur || '') ? String(cur).toUpperCase() : 'USD';
    return nf({ style: 'currency', currency: c, minimumFractionDigits: 0, maximumFractionDigits: digits(d, 0) }).format(n);
  }

  function clamp(v, lo, hi, fb) {
    var n = v === '' || v === null || v === undefined ? NaN : Number(v);
    if (!isFinite(n)) n = Number(fb);
    if (!isFinite(n)) n = 0;
    if (typeof lo === 'number' && isFinite(lo)) n = Math.max(lo, n);
    if (typeof hi === 'number' && isFinite(hi)) n = Math.min(hi, n);
    return n;
  }

  function fmt(v, spec, unit) {
    var s;
    var parts = String(spec || '').split(':');
    var kind = parts[0];
    if (typeof v === 'number') {
      if (kind === 'pct') s = pct(v, parts[1]);
      else if (kind === 'money') s = money(v, parts[1], parts[2]);
      else if (kind === 'delta') s = delta(v, parts[1]);
      else if (kind === 'raw') s = String(v);
      else s = num(v, parts[1]);
    } else if (typeof v === 'boolean') {
      s = v ? '✓' : '✗';
    } else {
      s = v == null ? '' : String(v);
    }
    if (unit) s += (/^[\u3400-\u9fff%°‰]/.test(unit) ? '' : ' ') + unit;
    return s;
  }

  function toVal(s) {
    return typeof s === 'string' && /^-?\d+(\.\d+)?$/.test(s.trim()) ? Number(s) : s;
  }

  function runBinders() {
    var snap = Object.assign({}, values);
    binders.forEach(function (fn) {
      try {
        fn(snap);
      } catch (e) {
        report(e);
      }
    });
  }

  function bind(fn) {
    if (typeof fn !== 'function') return;
    binders.push(fn);
    if (started) {
      try {
        fn(Object.assign({}, values));
      } catch (e) {
        report(e);
      }
    }
  }

  function readField(f) {
    var el = f.el;
    if (f.kind === 'choice') return f.value;
    if (f.kind === 'checkbox') return !!el.checked;
    if (f.kind === 'range' || f.kind === 'number') {
      var lo = el.min !== '' ? Number(el.min) : -Infinity;
      var hi = el.max !== '' ? Number(el.max) : Infinity;
      var dv = el.getAttribute('value');
      var fb = dv !== null && dv !== '' ? Number(dv) : (isFinite(lo) ? lo : 0);
      return clamp(el.value, lo, hi, fb);
    }
    if (f.kind === 'select') return toVal(el.value);
    return el.value;
  }

  function outputFor(el) {
    var holder = el.closest('label, .form-label');
    var out = holder ? holder.querySelector('output') : null;
    if (!out) {
      var sib = el.nextElementSibling;
      if (sib && sib.tagName === 'OUTPUT') out = sib;
    }
    return out;
  }

  function showReadout(f) {
    if (!f.out) return;
    var text;
    if (f.kind === 'select') {
      var opt = f.el.options[f.el.selectedIndex];
      text = opt ? opt.text : '';
    } else {
      text = fmt(values[f.key], f.el.getAttribute('data-fmt'), f.el.getAttribute('data-unit'));
    }
    f.out.textContent = text;
    if (f.kind === 'range') f.el.setAttribute('aria-valuetext', text);
  }

  function commit(f) {
    cache.model[f.key] = values[f.key];
    flush();
  }

  function onField(f, save) {
    values[f.key] = readField(f);
    if (save && f.kind === 'number' && String(values[f.key]) !== f.el.value) f.el.value = String(values[f.key]);
    showReadout(f);
    runBinders();
    if (save) commit(f);
  }

  function applyFilter(f) {
    var sel = f.el.getAttribute('data-mc-filter');
    if (!sel) return;
    var scope = f.el.closest('.mc-root') || document;
    var all = f.el.getAttribute('data-all') || 'all';
    var items;
    try {
      items = scope.querySelectorAll(sel);
    } catch (e) {
      report(e);
      return;
    }
    each(items, function (it) {
      var ks = (it.getAttribute('data-k') || '').split(/\s+/);
      vis(it, String(f.value) === all || ks.indexOf(String(f.value)) >= 0);
    });
    markEdges(scope);
  }

  function markEdges(scope) {
    each(scope.querySelectorAll('table'), function (t) {
      each(t.rows, function (row) {
        var shownCells = [];
        each(row.cells, function (c) {
          c.classList.remove('mc-edge-l', 'mc-edge-r');
          if (c.style.display !== 'none') shownCells.push(c);
        });
        if (shownCells.length) {
          shownCells[0].classList.add('mc-edge-l');
          shownCells[shownCells.length - 1].classList.add('mc-edge-r');
        }
      });
    });
  }

  function setChoice(f, v) {
    var hit = null;
    f.buttons.forEach(function (b) {
      if (!hit && b.getAttribute('data-v') === String(v)) hit = b;
    });
    if (!hit) hit = f.buttons[0] || null;
    f.buttons.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b === hit));
    });
    f.value = hit ? toVal(hit.getAttribute('data-v')) : undefined;
    values[f.key] = f.value;
    applyFilter(f);
  }

  function initField(el) {
    var key = el.getAttribute('data-mc-key');
    if (!key) return;
    var tag = el.tagName;
    var f = { key: key, el: el };
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') {
      var type = (el.getAttribute('type') || '').toLowerCase();
      f.kind = tag === 'SELECT' ? 'select' : (type === 'range' || type === 'number' || type === 'checkbox' ? type : 'text');
      var saved = cache.model[key];
      if (saved !== undefined && saved !== null) {
        if (f.kind === 'checkbox') el.checked = !!saved;
        else el.value = String(saved);
      }
      f.out = outputFor(el);
      values[key] = readField(f);
      if (f.kind === 'range' || f.kind === 'number' || f.kind === 'text') {
        el.addEventListener('input', function () { onField(f, false); });
      }
      el.addEventListener('change', function () { onField(f, true); });
      showReadout(f);
    } else {
      f.kind = 'choice';
      f.buttons = Array.prototype.slice.call(el.querySelectorAll('[data-v]'));
      f.buttons.forEach(function (b) {
        if (b.tagName === 'BUTTON' && !b.getAttribute('type')) b.type = 'button';
        b.addEventListener('click', function () {
          setChoice(f, b.getAttribute('data-v'));
          runBinders();
          commit(f);
        });
      });
      var pressed = null;
      f.buttons.forEach(function (b) {
        if (!pressed && b.getAttribute('aria-pressed') === 'true') pressed = b;
      });
      var startVal = cache.model[key] !== undefined ? cache.model[key] : (pressed ? pressed.getAttribute('data-v') : null);
      setChoice(f, startVal);
    }
    fields.push(f);
  }

  function initAsk(b) {
    var m = hostApi();
    if (!m || typeof m.sendFollowUpMessage !== 'function') {
      vis(b, false);
      return;
    }
    if (b.tagName === 'BUTTON' && !b.getAttribute('type')) b.type = 'button';
    if (!b.textContent.trim()) b.textContent = (b.getAttribute('data-mc-ask') || '').slice(0, 24);
    b.addEventListener('click', function () {
      var prompt = (b.getAttribute('data-mc-ask') || '').trim();
      if (!prompt) return;
      try {
        var p = m.sendFollowUpMessage({ prompt: prompt });
        if (p && typeof p.catch === 'function') p.catch(function () { b.disabled = true; });
      } catch (e) {
        b.disabled = true;
      }
    });
  }

  function loop(fn, opts) {
    var o = opts || {};
    var btn = o.button || document.querySelector('[data-mc-play]');
    var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var playing = !reduce && !o.paused;
    var raf = 0;
    var last = 0;
    var t = 0;
    var L = labelsFor(btn || document.body);
    function sync() {
      if (!btn) return;
      btn.textContent = playing ? L.pause : L.play;
      btn.setAttribute('aria-pressed', String(playing));
    }
    function frame(now) {
      raf = 0;
      if (!playing) return;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      t += dt;
      try {
        fn(dt, t);
      } catch (e) {
        report(e);
        pause();
        return;
      }
      raf = requestAnimationFrame(frame);
    }
    function play() {
      playing = true;
      sync();
      if (!raf) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    }
    function pause() {
      playing = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      sync();
    }
    if (btn) {
      if (btn.tagName === 'BUTTON' && !btn.getAttribute('type')) btn.type = 'button';
      if (!btn.className) btn.className = 'btn btn-sm';
      btn.addEventListener('click', function () {
        if (playing) pause();
        else play();
      });
    }
    try {
      fn(0, 0);
    } catch (e) {
      report(e);
    }
    sync();
    if (playing) raf = requestAnimationFrame(frame);
    return { play: play, pause: pause, playing: function () { return playing; } };
  }

  function validIdx(arr, n) {
    return Array.isArray(arr) && arr.every(function (x) {
      return typeof x === 'number' && x >= 0 && x < n && x % 1 === 0;
    });
  }

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function initSteps(svg, idx) {
    var parts = Array.prototype.slice.call(svg.querySelectorAll('[data-step],[data-say]'));
    var total = 1;
    parts.forEach(function (g) {
      var v = g.hasAttribute('data-say') ? g.getAttribute('data-say') : g.getAttribute('data-step');
      String(v).split('-').forEach(function (s) {
        var x = parseInt(s, 10);
        if (x > total) total = x;
      });
    });
    if (total < 2) return;
    var L = labelsFor(svg);
    var saved = (cache.priv.mcSteps || [])[idx];
    var step = typeof saved === 'number' ? Math.min(total, Math.max(1, saved | 0)) : 1;
    var bar = make('div', 'mc-controls row items-center gap-2');
    var prev = button(L.prev, '');
    var next = button(L.next, 'btn-primary');
    var pos = make('span', 'mc-pill tabular-nums');
    pos.setAttribute('aria-live', 'polite');
    bar.setAttribute('data-mc-kit-ui', '');
    bar.appendChild(prev);
    bar.appendChild(next);
    bar.appendChild(pos);
    var stage = svg.closest('.mc-stage');
    var anchor = stage || svg;
    if (stage) bar.classList.add('mc-pad');
    else bar.style.marginTop = '8px';
    anchor.parentNode.insertBefore(bar, anchor.nextSibling);

    function show() {
      parts.forEach(function (g) {
        if (g.hasAttribute('data-say')) {
          var k = parseInt(g.getAttribute('data-say'), 10) || 1;
          vis(g, step >= k);
          g.style.opacity = step === k ? '1' : '0.42';
        } else {
          var r = String(g.getAttribute('data-step')).split('-');
          var a = parseInt(r[0], 10) || 1;
          var b = r.length > 1 && r[1] !== '' ? parseInt(r[1], 10) || total : total;
          vis(g, step >= a && step <= b);
        }
      });
      pos.textContent = step + ' / ' + total;
      prev.disabled = step <= 1;
      next.disabled = step >= total;
      stepsPos[idx] = step;
    }

    prev.addEventListener('click', function () {
      step = Math.max(1, step - 1);
      show();
      flush();
    });
    next.addEventListener('click', function () {
      step = Math.min(total, step + 1);
      show();
      flush();
    });
    show();
  }

  function initQuiz(box, idx) {
    var items = Array.prototype.slice.call(box.querySelectorAll('[data-q]'));
    if (!items.length) return;
    var data = items.map(function (el) {
      return { q: el.getAttribute('data-q') || '', el: el };
    });
    var L = labelsFor(box, data.map(function (d) { return d.q; }).join(' '));
    var headEl = box.querySelector('.mc-head');
    var title = headEl ? headEl.textContent.trim().slice(0, 40) : '';
    var n = data.length;
    var all = data.map(function (d, i) { return i; });
    var order = all.slice();
    var pos = 0;
    var known = [];
    var missed = [];
    var revealed = false;
    var saved = (cache.priv.mcQuizUi || [])[idx];
    if (saved && validIdx(saved.o, n) && saved.o.length && validIdx(saved.k || [], n) && validIdx(saved.m || [], n)) {
      order = saved.o.slice();
      known = (saved.k || []).slice();
      missed = (saved.m || []).slice();
      pos = Math.min(order.length, Math.max(0, saved.p | 0));
    }
    var first = items[0];
    var ui = make('div', 'mc-body');
    ui.setAttribute('data-mc-kit-ui', '');
    if (first.parentNode === box && box.classList.contains('mc-panel')) ui.classList.add('mc-pad');
    var top = make('div', 'row items-center gap-2');
    var posPill = make('span', 'mc-pill tabular-nums');
    var scorePill = make('span', 'mc-pill tabular-nums');
    posPill.setAttribute('aria-live', 'polite');
    top.appendChild(posPill);
    top.appendChild(scorePill);
    var qText = make('p', 'text-sm font-medium');
    var aBox = make('div', 'text-sm');
    var summary = make('div', 'mc-body');
    var bar = make('div', 'mc-controls row items-center gap-2');
    var showBtn = button(L.show, 'btn-primary');
    var knowBtn = button(L.know, 'btn-primary');
    var missBtn = button(L.miss, '');
    var retryBtn = button(L.retry, 'btn-primary');
    var restartBtn = button(L.restart, 'btn-ghost');
    [showBtn, knowBtn, missBtn, retryBtn, restartBtn].forEach(function (b) { bar.appendChild(b); });
    [top, qText, aBox, summary, bar].forEach(function (c) { ui.appendChild(c); });
    first.parentNode.insertBefore(ui, first);
    items.forEach(function (el) { vis(el, false); });

    function record() {
      quizModel[idx] = {
        title: title,
        total: n,
        answered: known.length + missed.length,
        known: known.length,
        missed: missed.map(function (i) { return data[i].q.slice(0, 60); })
      };
      quizPriv[idx] = { o: order, p: pos, k: known, m: missed };
    }

    function render() {
      var done = pos >= order.length;
      posPill.textContent = Math.min(pos + 1, order.length) + ' / ' + order.length;
      scorePill.textContent = fill(L.score, known.length, missed.length);
      vis(qText, !done);
      vis(aBox, !done && revealed);
      vis(summary, done);
      vis(showBtn, !done && !revealed);
      vis(knowBtn, !done && revealed);
      vis(missBtn, !done && revealed);
      vis(retryBtn, done && missed.length > 0);
      if (!done) {
        var item = data[order[pos]];
        qText.textContent = item.q;
        while (aBox.firstChild) aBox.removeChild(aBox.firstChild);
        each(item.el.childNodes, function (c) { aBox.appendChild(c.cloneNode(true)); });
      } else {
        while (summary.firstChild) summary.removeChild(summary.firstChild);
        summary.appendChild(make('p', 'text-sm font-medium', fill(L.done, known.length, missed.length)));
        if (missed.length) {
          summary.appendChild(make('p', 'text-xs text-muted', L.missed));
          var ul = make('ul', 'text-sm');
          missed.forEach(function (i) { ul.appendChild(make('li', '', data[i].q)); });
          summary.appendChild(ul);
        }
      }
      record();
    }

    function mark(list) {
      list.push(order[pos]);
      pos += 1;
      revealed = false;
      render();
      flush();
    }

    function restart(nextOrder) {
      order = nextOrder;
      pos = 0;
      known = [];
      missed = [];
      revealed = false;
      render();
      flush();
    }

    showBtn.addEventListener('click', function () {
      revealed = true;
      render();
    });
    knowBtn.addEventListener('click', function () { mark(known); });
    missBtn.addEventListener('click', function () { mark(missed); });
    retryBtn.addEventListener('click', function () { restart(shuffle(missed.slice())); });
    restartBtn.addEventListener('click', function () { restart(shuffle(all.slice())); });
    render();
  }

  function undo(el) {
    each(el.querySelectorAll('[data-step],[data-say],[data-q]'), function (g) {
      g.style.display = '';
      g.style.opacity = '';
    });
    var scope = el.closest('.mc-panel') || el.parentNode;
    if (scope) {
      each(scope.querySelectorAll('[data-mc-kit-ui]'), function (u) {
        u.parentNode.removeChild(u);
      });
    }
  }

  function once(el, fn, undoFn) {
    if (el.getAttribute('data-mc-ready')) return;
    el.setAttribute('data-mc-ready', '1');
    try {
      fn();
    } catch (e) {
      report(e);
      if (undoFn) undoFn(el);
    }
  }

  function ensureKaTeX(done) {
    if (window.katex && typeof window.katex.render === 'function') {
      done(true);
      return;
    }
    katexState.queue.push(done);
    if (katexState.loading || katexState.failed) return;
    katexState.loading = true;
    function flush(ok) {
      katexState.loading = false;
      if (!ok) katexState.failed = true;
      var q = katexState.queue;
      katexState.queue = [];
      each(q, function (fn) {
        try {
          fn(ok);
        } catch (e) {
          report(e);
        }
      });
    }
    try {
      if (!document.querySelector('link[data-mc-katex]')) {
        var css = document.createElement('link');
        css.rel = 'stylesheet';
        css.href = KATEX_BASE + 'katex.min.css';
        css.setAttribute('data-mc-katex', '');
        document.head.appendChild(css);
      }
      var script = document.createElement('script');
      script.src = KATEX_BASE + 'katex.min.js';
      script.async = true;
      script.setAttribute('data-mc-katex', '');
      script.onload = function () {
        flush(!!(window.katex && typeof window.katex.render === 'function'));
      };
      script.onerror = function () {
        flush(false);
      };
      document.head.appendChild(script);
    } catch (e) {
      flush(false);
    }
  }

  function initMath(scope) {
    var items = [];
    each((scope || document).querySelectorAll('[data-mc-math]'), function (el) {
      if (el.getAttribute('data-mc-math-done')) return;
      el.setAttribute('data-mc-math-done', '1');
      if (!el.hasAttribute('data-mc-tex')) el.setAttribute('data-mc-tex', el.textContent || '');
      items.push(el);
    });
    if (!items.length) return;
    ensureKaTeX(function (ok) {
      var rendered = 0;
      var failed = 0;
      each(items, function (el) {
        var tex = el.getAttribute('data-mc-tex') || '';
        var mode = (el.getAttribute('data-mc-math') || '').toLowerCase();
        var display = mode === 'block' || mode === 'display';
        if (!ok) {
          failed += 1;
          el.setAttribute('data-mc-math-error', 'load');
          return;
        }
        try {
          window.katex.render(tex, el, { displayMode: display, throwOnError: true, strict: 'ignore', trust: false });
          el.removeAttribute('data-mc-math-error');
          rendered += 1;
        } catch (e) {
          failed += 1;
          el.textContent = tex;
          el.setAttribute('data-mc-math-error', 'parse');
        }
      });
      try {
        window.dispatchEvent(new CustomEvent('mc-kit:math', { detail: { ok: failed === 0, rendered: rendered, failed: failed, version: KATEX_VERSION } }));
      } catch (e) {
        report(e);
      }
    });
  }

  function init(root) {
    var scope = root || document;
    each(scope.querySelectorAll('svg[data-mc-steps]'), function (svg, i) {
      once(svg, function () { initSteps(svg, i); }, undo);
    });
    each(scope.querySelectorAll('[data-mc-quiz]'), function (box, i) {
      once(box, function () { initQuiz(box, i); }, undo);
    });
    each(scope.querySelectorAll('[data-mc-key]'), function (el) {
      once(el, function () { initField(el); });
    });
    each(scope.querySelectorAll('[data-mc-ask]'), function (b) {
      once(b, function () { initAsk(b); });
    });
    each(scope.querySelectorAll('[data-mc-chart]'), function (el) {
      once(el, function () { drawChart(el); }, function () { while (el.firstChild) el.removeChild(el.firstChild); });
    });
    initMath(scope);
    if (started) runBinders();
  }

  function onGlobals(e) {
    var g = e && e.detail && e.detail.globals;
    var ws = g && g.widgetState;
    if (!ws) return;
    var model = ws.modelContent || {};
    cache.model = Object.assign({}, model);
    cache.priv = Object.assign({}, ws.privateContent || {});
    var dirty = false;
    fields.forEach(function (f) {
      var v = model[f.key];
      if (v === undefined || v === values[f.key]) return;
      if (f.kind === 'choice') {
        setChoice(f, v);
      } else {
        if (f.kind === 'checkbox') f.el.checked = !!v;
        else f.el.value = String(v);
        values[f.key] = readField(f);
        showReadout(f);
      }
      dirty = true;
    });
    if (dirty) runBinders();
  }

  function runQueued(fn) {
    if (typeof fn !== 'function') return;
    try {
      fn(api);
    } catch (e) {
      report(e);
    }
  }

  var api = {
    version: VERSION,
    booted: true,
    init: init,
    bind: bind,
    values: function () { return Object.assign({}, values); },
    get: function (key, fallback) {
      var v = cache.model[key];
      return v === undefined ? fallback : v;
    },
    set: function (key, value) {
      cache.model[key] = value;
      flush();
    },
    clamp: clamp,
    num: num,
    pct: pct,
    money: money,
    delta: delta,
    fmt: fmt,
    loop: loop,
    chart: chart,
    metric: metric,
    math: initMath,
    katexVersion: KATEX_VERSION
  };

  loadCache();
  window.mcKit = api;
  init();
  started = true;
  var queued = window.mcq && typeof window.mcq.length === 'number' ? Array.prototype.slice.call(window.mcq) : [];
  window.mcq = {
    push: function () {
      for (var i = 0; i < arguments.length; i++) runQueued(arguments[i]);
      return 0;
    }
  };
  queued.forEach(runQueued);
  window.addEventListener('minimax:set_globals', onGlobals);
  document.documentElement.setAttribute('data-mc-kit', VERSION);
  try {
    window.dispatchEvent(new CustomEvent('mc-kit:ready', { detail: { version: VERSION } }));
  } catch (e) {
    report(e);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { init(); });
  }
})();
