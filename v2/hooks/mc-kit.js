/*! mc-kit.js v3.1 | MIT | https://github.com/ET921/html-ans/tree/v2 */
(function () {
  'use strict';
  var VERSION = '3.1';
  var KATEX_VERSION = '0.16.11';
  var KATEX_BASE = 'https://cdn.jsdelivr.net/npm/katex@' + KATEX_VERSION + '/dist/';
  var katexState = { loading: false, failed: false, queue: [] };
  var prior = window.mcKit;
  if (prior && prior.booted && parseFloat(prior.version) >= parseFloat(VERSION)) return;

  var LABELS = {
    'zh-Hant': { prev: '上一步', next: '下一步', prevSlide: '上一張', nextSlide: '下一張', show: '顯示答案', know: '會', miss: '不會', score: '會 {k} · 不會 {m}', done: '完成：會 {k} 題，不會 {m} 題', missed: '不會的題目', retry: '只練不會的', restart: '打亂重來', play: '播放', pause: '暫停', audit: '查看原始資料', hideAudit: '收起原始資料', reset: '重設預設值', resetDone: '已重設為預設值', rawTitle: '原始資料與假設', rawItem: '項目', rawValue: '數值', metricTitle: '指標讀值', metricLabel: '指標', metricValue: '目前讀值', chartFallback: '圖表', progressFallback: '進度', ringFallback: '環形進度', unitsFallback: '單位格', sourcePrefix: '假設與公式：', openSheet: '打開', closeSheet: '收起', copy: '複製卡片內容', copied: '已複製', copyFail: '複製失敗，請手動選取', refTitle: '引用卡片', refNotice: '重新載入時未能還原完整卡片；按「重新產生」可讓模型重出完整卡片。', refRegen: '重新產生' },
    'zh-Hans': { prev: '上一步', next: '下一步', prevSlide: '上一张', nextSlide: '下一张', show: '显示答案', know: '会', miss: '不会', score: '会 {k} · 不会 {m}', done: '完成：会 {k} 题，不会 {m} 题', missed: '不会的题目', retry: '只练不会的', restart: '打乱重来', play: '播放', pause: '暂停', audit: '查看原始数据', hideAudit: '收起原始数据', reset: '重置默认值', resetDone: '已重置为默认值', rawTitle: '原始数据与假设', rawItem: '项目', rawValue: '数值', metricTitle: '指标读数', metricLabel: '指标', metricValue: '当前读数', chartFallback: '图表', progressFallback: '进度', ringFallback: '环形进度', unitsFallback: '单位格', sourcePrefix: '假设与公式：', openSheet: '打开', closeSheet: '收起', copy: '复制卡片内容', copied: '已复制', copyFail: '复制失败，请手动选取', refTitle: '引用卡片', refNotice: '重新载入时未能还原完整卡片；按「重新生成」可让模型重新输出完整卡片。', refRegen: '重新生成' },
    en: { prev: 'Back', next: 'Next', prevSlide: 'Previous', nextSlide: 'Next', show: 'Show answer', know: 'Got it', miss: 'Not yet', score: '{k} known · {m} missed', done: 'Done: {k} known, {m} missed', missed: 'Missed', retry: 'Practice missed', restart: 'Shuffle and restart', play: 'Play', pause: 'Pause', audit: 'View raw data', hideAudit: 'Hide raw data', reset: 'Reset defaults', resetDone: 'Reset to defaults', rawTitle: 'Raw data and assumptions', rawItem: 'Item', rawValue: 'Value', metricTitle: 'Metric values', metricLabel: 'Metric', metricValue: 'Current value', chartFallback: 'Chart', progressFallback: 'Progress', ringFallback: 'Ring', unitsFallback: 'Units', sourcePrefix: 'Assumptions and formulas: ', openSheet: 'Open', closeSheet: 'Close', copy: 'Copy card', copied: 'Copied', copyFail: 'Copy failed — select and copy manually', refTitle: 'Referenced card', refNotice: 'The full card could not be restored after reload. Press Regenerate to ask the model for the full card.', refRegen: 'Regenerate' }
  };

  var cache = { model: {}, priv: {} };
  var values = {};
  var fields = [];
  var binders = [];
  var stepsPos = [];
  var quizModel = [];
  var quizPriv = [];
  var started = false;
  var auditOpen = false;
  var auditRefs = null;
  var initialOverrides = {};
  var bootHtml = '';
  var bootRefFrom = '';
  var bootContainer = null;
  var SNAP_JSON_LIMIT = 15000;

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

  
  function resolve(sel) {
    return typeof sel === 'string' ? document.querySelector(sel) : sel;
  }

  function drawProgress(el, value, max) {
    if (!el) return;
    var mx = Number(max !== undefined ? max : el.getAttribute('data-mc-max'));
    if (!isFinite(mx) || mx <= 0) mx = 100;
    var v = value !== undefined ? Number(value) : Number(el.getAttribute('data-mc-progress'));
    if (!isFinite(v)) v = 0;
    if (value !== undefined) el.setAttribute('data-mc-progress', String(value));
    if (max !== undefined) el.setAttribute('data-mc-max', String(max));
    var p = Math.max(0, Math.min(1, v / mx));
    while (el.firstChild) el.removeChild(el.firstChild);
    var fill = make('span', 'mc-progress-fill');
    fill.style.width = (p * 100).toFixed(1) + '%';
    el.appendChild(fill);
    el.setAttribute('role', 'progressbar');
    el.setAttribute('aria-valuemin', '0');
    el.setAttribute('aria-valuemax', String(mx));
    el.setAttribute('aria-valuenow', String(v));
  }

  function progress(sel, value, max) {
    drawProgress(resolve(sel), value, max);
  }

  function drawRing(el, value, max) {
    if (!el) return;
    var mx = Number(max !== undefined ? max : el.getAttribute('data-mc-max'));
    if (!isFinite(mx) || mx <= 0) mx = 100;
    var v = value !== undefined ? Number(value) : Number(el.getAttribute('data-mc-ring'));
    if (!isFinite(v)) v = 0;
    if (value !== undefined) el.setAttribute('data-mc-ring', String(value));
    if (max !== undefined) el.setAttribute('data-mc-max', String(max));
    var p = Math.max(0, Math.min(1, v / mx));
    var r = 38;
    var C = 2 * Math.PI * r;
    while (el.firstChild) el.removeChild(el.firstChild);
    var svg = svgNode('svg', { viewBox: '0 0 96 96', class: 'mc-ring-svg', role: 'img', 'aria-label': el.getAttribute('data-mc-label') || ('進度 ' + Math.round(p * 100) + '%') });
    svg.appendChild(svgNode('circle', { cx: 48, cy: 48, r: r, fill: 'none', stroke: 'var(--border)', 'stroke-width': 8 }));
    svg.appendChild(svgNode('circle', { cx: 48, cy: 48, r: r, fill: 'none', stroke: 'var(--accent)', 'stroke-width': 8, 'stroke-linecap': 'round', 'stroke-dasharray': C.toFixed(2), 'stroke-dashoffset': (C * (1 - p)).toFixed(2), transform: 'rotate(-90 48 48)' }));
    var spec = el.getAttribute('data-mc-format');
    var unit = el.getAttribute('data-mc-unit');
    var label = spec || unit ? fmt(v, spec || 'num:0', unit || '') : (mx === 100 ? Math.round(p * 100) + '%' : num(v, 0));
    svg.appendChild(svgNode('text', { x: 48, y: 53, 'text-anchor': 'middle', class: 'mc-ring-text' }, label));
    el.appendChild(svg);
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', (el.getAttribute('data-mc-label') || '進度') + ' ' + label);
  }

  function ring(sel, value, max) {
    drawRing(resolve(sel), value, max);
  }

  function drawUnits(el, value, max, cols) {
    if (!el) return;
    var mx = Number(max !== undefined ? max : el.getAttribute('data-mc-max'));
    if (!isFinite(mx) || mx <= 0) mx = 100;
    mx = Math.min(400, Math.round(mx));
    cols = Math.max(1, Math.min(20, Number(cols !== undefined ? cols : el.getAttribute('data-mc-cols')) || 10));
    var v = value !== undefined ? Number(value) : Number(el.getAttribute('data-mc-units'));
    if (!isFinite(v)) v = 0;
    v = Math.max(0, Math.min(mx, v));
    if (value !== undefined) el.setAttribute('data-mc-units', String(value));
    if (max !== undefined) el.setAttribute('data-mc-max', String(max));
    if (cols !== undefined) el.setAttribute('data-mc-cols', String(cols));
    var rows = Math.ceil(mx / cols);
    var cell = 22;
    var W = cols * cell;
    var H = rows * cell;
    while (el.firstChild) el.removeChild(el.firstChild);
    var svg = svgNode('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'mc-units-svg', role: 'img', 'aria-label': (el.getAttribute('data-mc-label') || '單位格') + '：' + Math.round(v) + ' / ' + mx });
    var filled = Math.round(v);
    for (var i = 0; i < mx; i++) {
      svg.appendChild(svgNode('rect', { x: (i % cols) * cell + 2, y: Math.floor(i / cols) * cell + 2, width: cell - 4, height: cell - 4, rx: 3, fill: i < filled ? 'var(--accent)' : 'var(--muted)' }));
    }
    el.appendChild(svg);
  }

  function units(sel, value, max, cols) {
    drawUnits(resolve(sel), value, max, cols);
  }

  function setChips(f, list) {
    var arr = [];
    if (Object.prototype.toString.call(list) === '[object Array]') {
      arr = list.map(function (x) { return String(x); });
    } else if (list !== undefined && list !== null) {
      arr = String(list).split(/\s+/).filter(function (x) { return x !== ''; });
    }
    f.buttons.forEach(function (b) {
      var on = arr.indexOf(b.getAttribute('data-v')) >= 0;
      b.setAttribute('aria-pressed', String(on));
      if (on) b.setAttribute('data-tone', 'on');
      else b.removeAttribute('data-tone');
    });
    f.value = arr;
    values[f.key] = arr.slice();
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
      if (p && typeof p.catch === 'function') p.catch(function () {
        if (cache.priv.mcSnap) {
          delete cache.priv.mcSnap;
          try {
            var q = m.setWidgetState({ privateContent: Object.assign({}, cache.priv), modelContent: Object.assign({}, cache.model) });
            if (q && typeof q.catch === 'function') q.catch(function () {});
          } catch (e2) { report(e2); }
        }
      });
    } catch (e) {
      report(e);
    }
  }

  function cardRoot() {
    return document.querySelector('.mc-root');
  }

  function hasOverride(key) {
    return Object.prototype.hasOwnProperty.call(initialOverrides, key);
  }

  function loadOverrides() {
    initialOverrides = {};
    var root = cardRoot();
    var raw = root && root.getAttribute('data-mc-initial');
    if (!raw) return;
    try {
      var o = JSON.parse(raw);
      if (o && typeof o === 'object' && Object.prototype.toString.call(o) !== '[object Array]') initialOverrides = o;
    } catch (e) {
      report(e);
    }
  }

  function byteLen(str) {
    try {
      return new TextEncoder().encode(str).length;
    } catch (e) {
      try { return unescape(encodeURIComponent(str)).length; } catch (e2) { return str.length * 3; }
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
    if (auditOpen) refreshAudit();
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
    if (el.hasAttribute('data-mc-chips')) {
      f.kind = 'chips';
      f.buttons = Array.prototype.slice.call(el.querySelectorAll('[data-v]'));
      f.initial = [];
      f.buttons.forEach(function (b) {
        if (b.tagName === 'BUTTON' && !b.getAttribute('type')) b.type = 'button';
        if (b.getAttribute('aria-pressed') === 'true') f.initial.push(b.getAttribute('data-v'));
      });
      if (hasOverride(key)) {
        delete cache.model[key];
        var ovArr = initialOverrides[key];
        var allowed = [];
        f.buttons.forEach(function (b) { allowed.push(b.getAttribute('data-v')); });
        var arr = (Array.isArray(ovArr) ? ovArr : String(ovArr).split(/\s+/)).map(String).filter(function (x) { return allowed.indexOf(x) >= 0; });
        f.initial = arr.slice();
        setChips(f, arr);
      } else {
        var preset = cache.model[key];
        setChips(f, Array.isArray(preset) ? preset : f.initial);
      }
      f.buttons.forEach(function (b) {
        b.addEventListener('click', function () {
          var cur = (values[key] || []).slice();
          var v = b.getAttribute('data-v');
          var i = cur.indexOf(v);
          if (i >= 0) cur.splice(i, 1);
          else cur.push(v);
          setChips(f, cur);
          runBinders();
          commit(f);
        });
      });
      fields.push(f);
      return;
    }
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') {
      var type = (el.getAttribute('type') || '').toLowerCase();
      f.kind = tag === 'SELECT' ? 'select' : (type === 'range' || type === 'number' || type === 'checkbox' ? type : 'text');
      f.initial = f.kind === 'checkbox' ? !!el.checked : el.value;
      if (hasOverride(key)) {
        delete cache.model[key];
        var ovRaw = initialOverrides[key];
        if (f.kind === 'checkbox') el.checked = !!ovRaw;
        else el.value = String(ovRaw);
        f.initial = f.kind === 'checkbox' ? !!el.checked : el.value;
      } else {
        var saved = cache.model[key];
        if (saved !== undefined && saved !== null) {
          if (f.kind === 'checkbox') el.checked = !!saved;
          else el.value = String(saved);
        }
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
      f.initial = pressed ? pressed.getAttribute('data-v') : (f.buttons[0] ? f.buttons[0].getAttribute('data-v') : null);
      var startVal;
      if (hasOverride(key)) {
        delete cache.model[key];
        var ovs = String(initialOverrides[key]);
        var ovBtn = null;
        f.buttons.forEach(function (b) { if (!ovBtn && b.getAttribute('data-v') === ovs) ovBtn = b; });
        if (ovBtn) f.initial = ovBtn.getAttribute('data-v');
        startVal = f.initial;
      } else {
        startVal = cache.model[key] !== undefined ? cache.model[key] : f.initial;
      }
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

  function initCarousel(el, idx) {
    var slides = Array.prototype.filter.call(el.children, function (c) {
      return c.hasAttribute('data-mc-slide') || c.classList.contains('mc-carousel-slide');
    });
    if (slides.length < 2) return;
    var L = labelsFor(el);
    var bar = make('div', 'mc-controls row items-center gap-2');
    bar.setAttribute('data-mc-kit-ui', '');
    var prev = button(L.prevSlide, '');
    var next = button(L.nextSlide, 'btn-primary');
    var pos = make('span', 'mc-pill tabular-nums');
    pos.setAttribute('aria-live', 'polite');
    bar.appendChild(prev);
    bar.appendChild(next);
    bar.appendChild(pos);
    el.parentNode.insertBefore(bar, el.nextSibling);
    var saved = (cache.priv.mcCarousel || [])[idx];
    var at = typeof saved === 'number' ? Math.min(slides.length - 1, Math.max(0, saved | 0)) : 0;
    function show() {
      slides.forEach(function (s, i) { vis(s, i === at); });
      pos.textContent = (at + 1) + ' / ' + slides.length;
      prev.disabled = at <= 0;
      next.disabled = at >= slides.length - 1;
      cache.priv.mcCarousel = cache.priv.mcCarousel || [];
      cache.priv.mcCarousel[idx] = at;
    }
    prev.addEventListener('click', function () { if (at > 0) { at -= 1; show(); flush(); } });
    next.addEventListener('click', function () { if (at < slides.length - 1) { at += 1; show(); flush(); } });
    show();
  }

  function initSheet(btn) {
    var sel = btn.getAttribute('data-mc-sheet-toggle');
    if (!sel) return;
    var scope = btn.closest('.mc-root') || document;
    var target = null;
    try { target = scope.querySelector(sel); } catch (e) { return; }
    if (!target) return;
    var L = labelsFor(btn);
    if (btn.tagName === 'BUTTON' && !btn.getAttribute('type')) btn.type = 'button';
    function sync() {
      var open = !target.hidden;
      btn.setAttribute('aria-expanded', String(open));
      if (!btn.textContent.trim()) btn.textContent = open ? L.closeSheet : L.openSheet;
    }
    btn.addEventListener('click', function () { target.hidden = !target.hidden; sync(); });
    sync();
  }

  function initPoints(el) {
    var n = Math.max(4, Math.min(300, Number(el.getAttribute('data-mc-points')) || 48));
    var svg = svgNode('svg', { viewBox: '0 0 300 160', class: 'mc-points-svg', role: 'img', 'aria-label': el.getAttribute('data-mc-label') || '旋轉點雲' });
    svg.setAttribute('style', 'width:100%;height:auto;display:block');
    var dots = [];
    for (var i = 0; i < n; i++) {
      var c = svgNode('circle', { r: 2, fill: 'var(--accent)' });
      svg.appendChild(c);
      var y = (i / (n - 1)) * 2 - 1;
      dots.push({ el: c, th: i * 2.399963, y: y, rr: Math.sqrt(Math.max(0, 1 - y * y)) });
    }
    while (el.firstChild) el.removeChild(el.firstChild);
    el.appendChild(svg);
    var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var t = 0, last = 0;
    function draw(tt) {
      for (var j = 0; j < dots.length; j++) {
        var p = dots[j];
        var a = p.th + tt * 0.6;
        var x = Math.cos(a) * p.rr;
        var z = Math.sin(a) * p.rr;
        var s = 1 + z * 0.3;
        p.el.setAttribute('cx', (150 + x * 80 * s).toFixed(1));
        p.el.setAttribute('cy', (80 + p.y * 55 * s).toFixed(1));
        p.el.setAttribute('r', (1.4 + (z + 1) * 0.9).toFixed(2));
        p.el.setAttribute('opacity', (0.25 + (z + 1) * 0.35).toFixed(2));
      }
    }
    function frame(now) {
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      t += dt;
      draw(t);
      if (!reduce) requestAnimationFrame(frame);
    }
    draw(0);
    if (!reduce) requestAnimationFrame(frame);
  }

  function auditTable(items, L) {
    var wrap = make('div', 'mc-tablewrap');
    var table = make('table', 'table table-sm mc-table');
    var thead = make('thead');
    var trh = make('tr');
    trh.appendChild(make('th', '', L.rawItem));
    trh.appendChild(make('th', '', L.rawValue));
    thead.appendChild(trh);
    table.appendChild(thead);
    var tb = make('tbody');
    items.forEach(function (it) {
      var tr = make('tr');
      tr.appendChild(make('td', 'wrap', it[0]));
      tr.appendChild(make('td', 'tabular-nums', it[1]));
      tb.appendChild(tr);
    });
    table.appendChild(tb);
    wrap.appendChild(table);
    return wrap;
  }

  function refreshAudit() {
    if (!auditRefs || !auditOpen) return;
    var root = auditRefs.root;
    var body = auditRefs.body;
    var L = auditRefs.L;
    while (body.firstChild) body.removeChild(body.firstChild);
    var has = false;
    each(root.querySelectorAll('[data-mc-chart]'), function (el) {
      var vals = parseList(el.getAttribute('data-mc-values')).map(Number).filter(function (n) { return isFinite(n); });
      if (!vals.length) return;
      var labs = parseList(el.getAttribute('data-mc-labels')).map(String);
      has = true;
      body.appendChild(make('p', 'text-sm font-medium', el.getAttribute('data-mc-label') || L.chartFallback));
      var rows = vals.map(function (v, i) {
        return [labs[i] != null ? labs[i] : String(i + 1), fmt(v, el.getAttribute('data-mc-format') || 'num:0', el.getAttribute('data-mc-unit') || '')];
      });
      body.appendChild(auditTable(rows, L));
    });
    each(root.querySelectorAll('[data-mc-progress]'), function (el) {
      has = true;
      var mx = Number(el.getAttribute('data-mc-max')) || 100;
      var v = Number(el.getAttribute('data-mc-progress')) || 0;
      body.appendChild(make('p', 'text-sm font-medium', el.getAttribute('data-mc-label') || L.progressFallback));
      body.appendChild(auditTable([[L.rawValue, num(v, 0) + ' / ' + num(mx, 0)]], L));
    });
    each(root.querySelectorAll('[data-mc-ring]'), function (el) {
      has = true;
      var mx2 = Number(el.getAttribute('data-mc-max')) || 100;
      var v2 = Number(el.getAttribute('data-mc-ring')) || 0;
      body.appendChild(make('p', 'text-sm font-medium', el.getAttribute('data-mc-label') || L.ringFallback));
      body.appendChild(auditTable([[L.rawValue, num(v2, 0) + ' / ' + num(mx2, 0)]], L));
    });
    each(root.querySelectorAll('[data-mc-units]'), function (el) {
      has = true;
      var mx3 = Number(el.getAttribute('data-mc-max')) || 100;
      var v3 = Number(el.getAttribute('data-mc-units')) || 0;
      body.appendChild(make('p', 'text-sm font-medium', el.getAttribute('data-mc-label') || L.unitsFallback));
      body.appendChild(auditTable([[L.rawValue, num(v3, 0) + ' / ' + num(mx3, 0)]], L));
    });
    var stats = root.querySelectorAll('.mc-metrics .mc-stat');
    if (stats.length) {
      has = true;
      body.appendChild(make('p', 'text-sm font-medium', L.metricTitle));
      var rows2 = [];
      each(stats, function (st) {
        var labEl = st.querySelector('.text-xs') || st.firstElementChild;
        var valEl = st.querySelector('.mc-num');
        rows2.push([labEl ? labEl.textContent.trim() : '', valEl ? valEl.textContent.trim() : '']);
      });
      body.appendChild(auditTable(rows2, L));
    }
    var sources = [];
    var src = root.getAttribute('data-mc-source');
    if (src) sources.push(src);
    each(root.querySelectorAll('[data-mc-source]'), function (el) {
      var t = el.getAttribute('data-mc-source');
      if (t && t !== src) sources.push(t);
    });
    if (sources.length) {
      has = true;
      body.appendChild(make('p', 'text-xs text-muted wrap', L.sourcePrefix + sources.join('；')));
    }
    if (!has) body.appendChild(make('p', 'text-xs text-muted', L.sourcePrefix + '—'));
  }

  function resetDefaults() {
    fields.forEach(function (f) {
      if (f.kind === 'chips') {
        setChips(f, f.initial || []);
      } else if (f.kind === 'choice') {
        setChoice(f, f.initial);
      } else if (f.kind === 'checkbox') {
        f.el.checked = !!f.initial;
        values[f.key] = readField(f);
        showReadout(f);
      } else {
        f.el.value = f.initial == null ? '' : String(f.initial);
        values[f.key] = readField(f);
        showReadout(f);
      }
      delete cache.model[f.key];
    });
    flush();
    runBinders();
    if (auditOpen) refreshAudit();
  }

  function iconSvg(kind) {
    var svg = svgNode('svg', { viewBox: '0 0 24 24', width: '16', height: '16', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' });
    if (kind === 'check') {
      svg.appendChild(svgNode('path', { d: 'M5 12.5l4.2 4.2L19 7' }));
    } else {
      svg.appendChild(svgNode('rect', { x: '9', y: '9', width: '11', height: '11', rx: '2' }));
      svg.appendChild(svgNode('path', { d: 'M5 15V5a2 2 0 0 1 2-2h10' }));
    }
    return svg;
  }

  function extractCardText(root) {
    if (!root) return '';
    var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, LINK: 1, TEMPLATE: 1, NOSCRIPT: 1, HEAD: 1, INPUT: 1, SELECT: 1, OPTION: 1, TEXTAREA: 1 };
    var BLOCK_TAGS = { DIV: 1, P: 1, LI: 1, UL: 1, OL: 1, SECTION: 1, ARTICLE: 1, HEADER: 1, FOOTER: 1, H1: 1, H2: 1, H3: 1, H4: 1, H5: 1, H6: 1, SUMMARY: 1, BLOCKQUOTE: 1, FIGCAPTION: 1, FIGURE: 1, DT: 1, DD: 1, TR: 1, TABLE: 1, THEAD: 1, TBODY: 1, DETAILS: 1 };
    var buf = '';
    function nl() {
      if (buf && buf.charAt(buf.length - 1) !== '\n') buf += '\n';
    }
    function walk(node) {
      if (node.nodeType === 3) {
        var t = node.nodeValue.replace(/\u00a0/g, ' ');
        if (t.trim()) buf += t.replace(/\s+/g, ' ');
        else if (t && buf && buf.charAt(buf.length - 1) !== ' ' && buf.charAt(buf.length - 1) !== '\n') buf += ' ';
        return;
      }
      if (node.nodeType !== 1) return;
      var el = node;
      var tag = el.tagName;
      if (SKIP_TAGS[tag]) return;
      if (el.hidden) return;
      if (el.getAttribute && el.getAttribute('aria-hidden') === 'true') return;
      if (el.getAttribute && el.getAttribute('data-mc-kit-ui') !== null) return;
      if (el.getAttribute && el.getAttribute('data-mc-copy-ignore') !== null) return;
      var cls = el.classList;
      if (cls && (cls.contains('mc-copy') || cls.contains('mc-copy-live') || cls.contains('katex-mathml') || cls.contains('sr-only'))) return;
      var cs = window.getComputedStyle ? window.getComputedStyle(el) : null;
      if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) return;
      if (tag === 'DETAILS' && !el.open) {
        var sm = el.querySelector('summary');
        if (sm) walk(sm);
        nl();
        return;
      }
      if (tag === 'BR') { nl(); return; }
      if (tag === 'text' && el.namespaceURI === SVGNS) {
        var tv = (el.textContent || '').trim();
        if (tv) { nl(); buf += tv; nl(); }
        return;
      }
      var isBlock = !!BLOCK_TAGS[tag];
      if (isBlock) nl();
      if (el.getAttribute && el.getAttribute('aria-pressed') === 'true' && cls && (cls.contains('mc-pill') || (el.closest && (el.closest('.segmented') || el.closest('.mc-chips'))))) buf += '✓ ';
      for (var child = el.firstChild; child; child = child.nextSibling) walk(child);
      if (tag === 'TD' || tag === 'TH') buf += '\t';
      if (isBlock || tag === 'TR') nl();
    }
    walk(root);
    var lines = buf.replace(/\r/g, '').split('\n').map(function (line) {
      return line.replace(/ {2,}/g, ' ').replace(/\t+/g, '\t').replace(/[ \t]+$/g, '').replace(/^ +/g, '');
    });
    var text = lines.join('\n').replace(/\n{3,}/g, '\n\n').replace(/^\n+|\n+$/g, '');
    if (text.length > 32000) text = text.slice(0, 32000) + '\n…（已截斷）';
    return text;
  }

  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '0';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok ? Promise.resolve() : Promise.reject(new Error('execCommand failed'));
  }

  function copyFallback(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        var p = navigator.clipboard.writeText(text);
        if (p && typeof p.catch === 'function') return p.catch(function () { return legacyCopy(text); });
        return Promise.resolve(p);
      } catch (e) {}
    }
    return legacyCopy(text);
  }

  function copyText(text) {
    var m = hostApi();
    if (m && typeof m.copyText === 'function') {
      var p;
      try { p = Promise.resolve(m.copyText(text)); } catch (e) { p = Promise.reject(e); }
      return p.catch(function () { return copyFallback(text); });
    }
    return copyFallback(text);
  }

  function makeCopyButton(target, root, L, live) {
    var btn = make('button', 'mc-copy');
    btn.type = 'button';
    btn.setAttribute('data-mc-kit-ui', '');
    btn.setAttribute('data-mc-copy-ignore', '');
    btn.setAttribute('aria-label', L.copy);
    btn.setAttribute('title', L.copy);
    btn.setAttribute('data-state', 'idle');
    btn.appendChild(iconSvg('copy'));
    var timer = null;
    function resetTimer(ms) {
      if (timer) { window.clearTimeout(timer); timer = null; }
      timer = window.setTimeout(function () { timer = null; setState('idle', L.copy); }, ms);
    }
    function setState(state, label) {
      btn.setAttribute('data-state', state);
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
      while (btn.firstChild) btn.removeChild(btn.firstChild);
      btn.appendChild(iconSvg(state === 'ok' ? 'check' : 'copy'));
      if (live) live.textContent = state === 'idle' ? '' : label;
    }
    btn.addEventListener('click', function () {
      if (btn.getAttribute('data-state') === 'busy') return;
      if (timer) { window.clearTimeout(timer); timer = null; }
      var text = extractCardText(target);
      btn.setAttribute('data-state', 'busy');
      copyText(text).then(function () {
        setState('ok', L.copied);
        try { window.dispatchEvent(new CustomEvent('mc-kit:copy', { detail: { ok: true, chars: text.length, scope: target === root ? 'card' : 'panel' } })); } catch (e) {}
        resetTimer(1600);
      }).catch(function () {
        setState('fail', L.copyFail);
        try { window.dispatchEvent(new CustomEvent('mc-kit:copy', { detail: { ok: false, chars: text.length, scope: target === root ? 'card' : 'panel' } })); } catch (e) {}
        resetTimer(2400);
      });
    });
    return btn;
  }

  function copyTargets(root) {
    var panels = Array.prototype.slice.call(root.querySelectorAll('.mc-panel')).filter(function (p) {
      if (p.hasAttribute('data-mc-kit-ui')) return false;
      if (p.closest && p.closest('[data-mc-kit-ui]')) return false;
      if (p.parentElement && p.parentElement.closest('.mc-panel')) return false;
      return true;
    });
    return panels.length ? panels : [root];
  }

  function initCopy() {
    var root = cardRoot();
    if (!root) return null;
    if (document.querySelector('.mc-copy')) return null;
    if (root.getAttribute('data-mc-copy') === 'off') return null;
    var L = labelsFor(root);
    var live = root.querySelector('.mc-copy-live');
    if (!live) {
      live = make('span', 'mc-copy-live');
      live.setAttribute('aria-live', 'polite');
      live.setAttribute('data-mc-kit-ui', '');
      live.setAttribute('data-mc-copy-ignore', '');
      root.appendChild(live);
    }
    var targets = copyTargets(root);
    var first = null;
    targets.forEach(function (target) {
      if (target !== root && target.getAttribute('data-mc-copy') === 'off') return;
      if (target.querySelector(':scope > .mc-copy')) return;
      var btn = makeCopyButton(target, root, L, live);
      target.appendChild(btn);
      if (!first) first = btn;
    });
    if (targets.length === 1 && targets[0] === root) root.classList.add('mc-root-copy');
    return first;
  }

  function saveSnapshot() {
    if (!bootRefFrom || !bootHtml) return;
    var r = cardRoot();
    var id = r && r.getAttribute('data-mc-card-id');
    if (!id) return;
    var html = bootHtml;
    try {
      var sc = bootContainer ? Array.prototype.slice.call(bootContainer.querySelectorAll('script')) : [];
      var k = (html.match(/<script\b/gi) || []).length;
      for (var i = k; i < sc.length; i++) html += sc[i].outerHTML;
    } catch (e) {}
    var snap = { v: 1, id: id, html: html, at: Date.now() };
    try {
      var total = JSON.stringify({ privateContent: { mcSnap: snap }, modelContent: cache.model });
      if (byteLen(total) > SNAP_JSON_LIMIT) return;
    } catch (e) { return; }
    cache.priv.mcSnap = snap;
    flush();
  }

  function runScriptQueue(scripts, idx, done) {
    if (idx >= scripts.length) { done(); return; }
    var info = scripts[idx];
    var next = function () { runScriptQueue(scripts, idx + 1, done); };
    if (info.src && info.src.indexOf('mc-kit.js') >= 0) { next(); return; }
    var s = document.createElement('script');
    info.attrs.forEach(function (pair) {
      var low = pair[0].toLowerCase();
      if (low === 'src' || low === 'type') s.setAttribute(pair[0], pair[1]);
    });
    if (info.src) {
      s.async = false;
      s.onload = next;
      s.onerror = next;
      document.body.appendChild(s);
    } else {
      s.textContent = info.text;
      document.body.appendChild(s);
      next();
    }
  }

  function restoreFromSnapshot(html) {
    try {
      var container = bootContainer;
      if (!container) return false;
      while (container.firstChild) container.removeChild(container.firstChild);
      var tpl = document.createElement('template');
      tpl.innerHTML = html;
      var holder = document.createElement('div');
      holder.appendChild(tpl.content.cloneNode(true));
      var scripts = [];
      var list = Array.prototype.slice.call(holder.querySelectorAll('script'));
      list.forEach(function (s) {
        scripts.push({
          src: s.getAttribute('src'),
          attrs: Array.prototype.slice.call(s.attributes).map(function (a) { return [a.name, a.value]; }),
          text: s.textContent
        });
        s.parentNode.removeChild(s);
      });
      while (holder.firstChild) container.appendChild(holder.firstChild);
      runScriptQueue(scripts, 0, function () {
        started = true;
        loadOverrides();
        api.init();
        window.addEventListener('minimax:set_globals', onGlobals);
        try {
          window.dispatchEvent(new CustomEvent('mc-kit:ready', { detail: { version: VERSION, restored: true } }));
          window.dispatchEvent(new CustomEvent('mc-kit:card', { detail: api.card() }));
        } catch (e) { report(e); }
      });
      return true;
    } catch (e) {
      report(e);
      return false;
    }
  }

  function renderStubPlaceholder(stub) {
    var L = labelsFor(stub);
    var summary = stub.getAttribute('data-mc-summary') || L.refTitle;
    var refId = stub.getAttribute('data-mc-ref') || '';
    var cardId = stub.getAttribute('data-mc-card-id') || '';
    var setAttr = stub.getAttribute('data-mc-set');
    var root = make('div', 'mc-root stack');
    root.setAttribute('data-mc-card-id', cardId);
    root.setAttribute('data-mc-ref-from', refId);
    var panel = make('div', 'mc-panel');
    panel.appendChild(make('div', 'mc-head', summary));
    var body = make('div', 'mc-pad mc-body');
    if (refId || cardId) body.appendChild(make('p', 'text-xs text-muted', (refId ? '引用 ' + refId : '') + (cardId ? ' → ' + cardId : '')));
    body.appendChild(make('p', 'text-sm', L.refNotice));
    if (setAttr) body.appendChild(make('p', 'text-xs text-muted', 'data-mc-set: ' + setAttr));
    var askPrompt = '請重新產生完整卡片 ' + (cardId || '') + '（它是對 ' + (refId || '') + ' 的引用更新' + (setAttr ? '，data-mc-set=' + setAttr : '') + '）。請直接輸出完整的新卡 HTML，不要只寫 mc-card-ref。';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-sm';
    btn.setAttribute('data-mc-ask', askPrompt);
    btn.textContent = L.refRegen;
    body.appendChild(btn);
    panel.appendChild(body);
    root.appendChild(panel);
    if (stub.parentNode) stub.parentNode.replaceChild(root, stub);
    if (bootContainer) {
      Array.prototype.slice.call(bootContainer.children || []).forEach(function (child) {
        if (child.tagName === 'SCRIPT') bootContainer.removeChild(child);
      });
    }
    initAsk(btn);
    initCopy();
    started = true;
    runBinders();
    try { window.dispatchEvent(new CustomEvent('mc-kit:ready', { detail: { version: VERSION, placeholder: true } })); } catch (e) {}
  }

  function mountStub(stub, container) {
    var snap = cache.priv && cache.priv.mcSnap;
    var wantId = stub.getAttribute('data-mc-card-id') || '';
    var ok = false;
    if (snap && snap.v === 1 && typeof snap.html === 'string' && snap.id === wantId && byteLen(snap.html) <= 16384) {
      ok = restoreFromSnapshot(snap.html);
    }
    if (ok) {
      document.documentElement.setAttribute('data-mc-kit-ref', 'restored');
      return;
    }
    document.documentElement.setAttribute('data-mc-kit-ref', 'placeholder');
    renderStubPlaceholder(stub);
  }

  function initAudit() {
    if (document.querySelector('[data-mc-audit-bar]')) return;
    var root = document.querySelector('.mc-root');
    if (!root) return;
    if (!root.querySelector('[data-mc-chart],[data-mc-progress],[data-mc-ring],[data-mc-units],.mc-metrics,[data-mc-key],[data-mc-audit]') && !root.hasAttribute('data-mc-audit')) return;
    var L = labelsFor(root);
    var bar = make('div', 'mc-audit-bar');
    bar.setAttribute('data-mc-kit-ui', '');
    bar.setAttribute('data-mc-audit-bar', '');
    var toggle = button(L.audit, '');
    toggle.setAttribute('aria-expanded', 'false');
    var reset = button(L.reset, 'btn-ghost');
    var note = make('span', 'text-xs text-muted');
    bar.appendChild(toggle);
    bar.appendChild(reset);
    bar.appendChild(note);
    var panel = make('div', 'mc-panel');
    panel.setAttribute('data-mc-kit-ui', '');
    panel.setAttribute('data-mc-audit-panel', '');
    panel.hidden = true;
    panel.appendChild(make('div', 'mc-head', L.rawTitle));
    var body = make('div', 'mc-pad mc-body');
    panel.appendChild(body);
    root.appendChild(bar);
    root.appendChild(panel);
    auditRefs = { root: root, body: body, bar: bar, panel: panel, note: note, L: L };
    toggle.addEventListener('click', function () {
      auditOpen = !auditOpen;
      panel.hidden = !auditOpen;
      toggle.textContent = auditOpen ? L.hideAudit : L.audit;
      toggle.setAttribute('aria-expanded', String(auditOpen));
      if (auditOpen) refreshAudit();
    });
    reset.addEventListener('click', function () {
      resetDefaults();
      note.textContent = L.resetDone;
      setTimeout(function () { note.textContent = ''; }, 2400);
    });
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
    each(scope.querySelectorAll('[data-mc-progress]'), function (el) {
      once(el, function () { drawProgress(el); });
    });
    each(scope.querySelectorAll('[data-mc-ring]'), function (el) {
      once(el, function () { drawRing(el); });
    });
    each(scope.querySelectorAll('[data-mc-units]'), function (el) {
      once(el, function () { drawUnits(el); });
    });
    each(scope.querySelectorAll('[data-mc-carousel]'), function (el, i) {
      once(el, function () { initCarousel(el, i); }, undo);
    });
    each(scope.querySelectorAll('[data-mc-sheet-toggle]'), function (b) {
      once(b, function () { initSheet(b); });
    });
    each(scope.querySelectorAll('[data-mc-points]'), function (el) {
      once(el, function () { initPoints(el); });
    });
    initAudit();
    initCopy();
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
      if (f.kind === 'chips') {
        setChips(f, Array.isArray(v) ? v : f.initial);
      } else if (f.kind === 'choice') {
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
    progress: progress,
    ring: ring,
    units: units,
    reset: resetDefaults,
    audit: refreshAudit,
    card: function () {
      var r = cardRoot();
      return { id: (r && r.getAttribute('data-mc-card-id')) || null, refFrom: (r && r.getAttribute('data-mc-ref-from')) || null };
    },
    cardText: function () { return extractCardText(cardRoot()); },
    math: initMath,
    katexVersion: KATEX_VERSION
  };

  bootContainer = document.getElementById('minimax-gen-ui-root') || document.body;
  var bootRoot = cardRoot();
  bootRefFrom = (bootRoot && bootRoot.getAttribute('data-mc-ref-from')) || '';
  bootHtml = bootRefFrom && bootContainer ? bootContainer.innerHTML : '';
  var queued = window.mcq && typeof window.mcq.length === 'number' ? Array.prototype.slice.call(window.mcq) : [];
  window.mcq = {
    push: function () {
      for (var i = 0; i < arguments.length; i++) runQueued(arguments[i]);
      return 0;
    }
  };
  loadCache();
  window.mcKit = api;
  var stub = document.querySelector('.mc-root.mc-card-ref') || document.querySelector('.mc-card-ref');
  if (stub) {
    document.documentElement.setAttribute('data-mc-kit', VERSION);
    try {
      mountStub(stub, bootContainer);
    } catch (e) {
      report(e);
      try { document.documentElement.setAttribute('data-mc-kit-ref', 'placeholder'); } catch (e2) {}
    }
  } else {
    loadOverrides();
    init();
    started = true;
    queued.forEach(runQueued);
    window.addEventListener('minimax:set_globals', onGlobals);
    document.documentElement.setAttribute('data-mc-kit', VERSION);
    try {
      window.dispatchEvent(new CustomEvent('mc-kit:ready', { detail: { version: VERSION } }));
    } catch (e) {
      report(e);
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { init(); saveSnapshot(); });
    } else {
      saveSnapshot();
    }
  }
})();
