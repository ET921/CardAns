/*! mc-kit.js v2.5 | MIT | https://github.com/ET921/html-ans/tree/v2 */
(function () {
  'use strict';
  var VERSION = '2.5';
  var LABELS = {
    'zh-Hant': { prev: '上一步', next: '下一步', show: '顯示答案', know: '會', miss: '不會', score: '會 {k} · 不會 {m}', done: '完成：會 {k} 題，不會 {m} 題', missed: '不會的題目', retry: '只練不會的', restart: '打亂重來' },
    'zh-Hans': { prev: '上一步', next: '下一步', show: '显示答案', know: '会', miss: '不会', score: '会 {k} · 不会 {m}', done: '完成：会 {k} 题，不会 {m} 题', missed: '不会的题目', retry: '只练不会的', restart: '打乱重来' },
    en: { prev: 'Back', next: 'Next', show: 'Show answer', know: 'Got it', miss: 'Not yet', score: '{k} known · {m} missed', done: 'Done: {k} known, {m} missed', missed: 'Missed', retry: 'Practice missed', restart: 'Shuffle and restart' }
  };
  var stepsPos = [];
  var quizModel = [];
  var quizPriv = [];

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

  function fmt(t, k, m) {
    return t.replace('{k}', k).replace('{m}', m);
  }

  function labelsFor(el, extra) {
    var host = el.closest('[lang]');
    var lang = host ? host.getAttribute('lang') || '' : '';
    if (/^zh-(hans|cn|sg)/i.test(lang)) return LABELS['zh-Hans'];
    if (/^zh/i.test(lang)) return LABELS['zh-Hant'];
    if (/^en/i.test(lang)) return LABELS.en;
    var card = el.closest('.mc-root') || el;
    return /[\u3400-\u9fff]/.test((card.textContent || '') + (extra || '')) ? LABELS['zh-Hant'] : LABELS.en;
  }

  function host() {
    return typeof window.minimax !== 'undefined' && window.minimax ? window.minimax : null;
  }

  function current() {
    var m = host();
    var ws = m && m.widgetState ? m.widgetState : null;
    return { model: (ws && ws.modelContent) || {}, priv: (ws && ws.privateContent) || {} };
  }

  function save() {
    var m = host();
    if (!m || typeof m.setWidgetState !== 'function') return;
    var cur = current();
    var model = Object.assign({}, cur.model);
    var priv = Object.assign({}, cur.priv);
    if (quizModel.length) model.mcQuiz = quizModel;
    if (stepsPos.length) priv.mcSteps = stepsPos;
    if (quizPriv.length) priv.mcQuizUi = quizPriv;
    try {
      var p = m.setWidgetState({ privateContent: priv, modelContent: model });
      if (p && typeof p.catch === 'function') p.catch(function () {});
    } catch (e) {
      return;
    }
  }

  function validIdx(arr, n) {
    return Array.isArray(arr) && arr.every(function (x) {
      return typeof x === 'number' && x >= 0 && x < n && x % 1 === 0;
    });
  }

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i];
      a[i] = a[j];
      a[j] = t;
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
    var saved = (current().priv.mcSteps || [])[idx];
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
    if (stage) {
      bar.classList.add('mc-pad');
    } else {
      bar.style.marginTop = '8px';
    }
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
      save();
    });
    next.addEventListener('click', function () {
      step = Math.min(total, step + 1);
      show();
      save();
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
    var saved = (current().priv.mcQuizUi || [])[idx];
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
      scorePill.textContent = fmt(L.score, known.length, missed.length);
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
        Array.prototype.forEach.call(item.el.childNodes, function (c) { aBox.appendChild(c.cloneNode(true)); });
      } else {
        while (summary.firstChild) summary.removeChild(summary.firstChild);
        summary.appendChild(make('p', 'text-sm font-medium', fmt(L.done, known.length, missed.length)));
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
      save();
    }

    function restart(next) {
      order = next;
      pos = 0;
      known = [];
      missed = [];
      revealed = false;
      render();
      save();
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
    Array.prototype.forEach.call(el.querySelectorAll('[data-step],[data-say],[data-q]'), function (g) {
      g.style.display = '';
      g.style.opacity = '';
    });
    var scope = el.closest('.mc-panel') || el.parentNode;
    if (scope) {
      Array.prototype.forEach.call(scope.querySelectorAll('[data-mc-kit-ui]'), function (u) {
        u.parentNode.removeChild(u);
      });
    }
  }

  function init(root) {
    var scope = root || document;
    Array.prototype.forEach.call(scope.querySelectorAll('svg[data-mc-steps]'), function (svg, i) {
      if (svg.getAttribute('data-mc-ready')) return;
      svg.setAttribute('data-mc-ready', '1');
      try {
        initSteps(svg, i);
      } catch (e) {
        undo(svg);
      }
    });
    Array.prototype.forEach.call(scope.querySelectorAll('[data-mc-quiz]'), function (box, i) {
      if (box.getAttribute('data-mc-ready')) return;
      box.setAttribute('data-mc-ready', '1');
      try {
        initQuiz(box, i);
      } catch (e) {
        undo(box);
      }
    });
    document.documentElement.setAttribute('data-mc-kit', VERSION);
    try {
      window.dispatchEvent(new CustomEvent('mc-kit:ready', { detail: { version: VERSION } }));
    } catch (e) {
      return;
    }
  }

  window.mcKit = { version: VERSION, init: init };
  init();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { init(); });
  }
})();
