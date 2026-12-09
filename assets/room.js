(function () {
  'use strict';
  var room = document.getElementById('room');
  if (!room) return;
  var stage = document.getElementById('roomStage');
  var tip = document.getElementById('roomTip'), tipText = tip.querySelector('span');
  var dot = document.getElementById('roomDot'), hint = document.getElementById('roomHint');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mobile = window.matchMedia('(max-width:760px)');
  var inner = document.getElementById('roomInner');
  var WIN = 1050, OFF = 280;
  function fitInner() {
    if (!inner) return;
    if (!mobile.matches) { inner.style.transform = ''; return; }
    var w = stage.clientWidth || window.innerWidth || 390;
    var s = w / WIN;
    inner.style.transform = 'translate(' + (-OFF * s).toFixed(2) + 'px,0) scale(' + s.toFixed(5) + ')';
  }
  fitInner();
  window.addEventListener('resize', fitInner);
  if (mobile.addEventListener) mobile.addEventListener('change', fitInner);
  var layers = Array.prototype.slice.call(stage.querySelectorAll('[data-obj]'));
  var man = stage.querySelector('.rl-man'), head = stage.querySelector('.rl-head');
  var objs = []; // top-most first
  var order = ['cup', 'phone', 'lamp', 'laptop', 'head', 'man', 'notebook', 'papers', 'books'];


  /* alpha hit testing: one offscreen canvas per layer */
  function prep(img, name) {
    var o = { name: name, img: img, c: null, ctx: null, ok: false };
    function build() {
      try {
        var c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
        var ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0);
        ctx.getImageData(0, 0, 1, 1); o.c = c; o.ctx = ctx; o.ok = true;
      } catch (e) { o.ok = false; }
    }
    if (img.complete && img.naturalWidth) build(); else img.addEventListener('load', build);
    return o;
  }
  var map = {};
  order.forEach(function (n) {
    var el = stage.querySelector('.rl-' + n); if (!el) return;
    var o = prep(el, n); map[n] = o; objs.push(o);
  });
  function group(n) { return (n === 'head' || n === 'man') ? ['man', 'head'] : [n]; }
  function hitAt(px, py) {
    for (var i = 0; i < objs.length; i++) {
      var o = objs[i], el = o.img, r = el.getBoundingClientRect();
      if (px < r.left || px > r.right || py < r.top || py > r.bottom) continue;
      if (!o.ok) return o;
      var ix = Math.floor((px - r.left) / r.width * o.c.width), iy = Math.floor((py - r.top) / r.height * o.c.height);
      if (ix < 0 || iy < 0 || ix >= o.c.width || iy >= o.c.height) continue;
      if (o.ctx.getImageData(ix, iy, 1, 1).data[3] > 60) return o;
    }
    return null;
  }

  var current = null, toastTimer = 0, busy = false;
  var tipFor = { man: 'أهلاً بيك', head: 'أهلاً بيك' };
  function bboxTop(o) {
    var el = o.name === 'man' || o.name === 'head' ? head : o.img;
    var sr = stage.getBoundingClientRect(), r = el.getBoundingClientRect();
    return { x: (r.left + r.width / 2 - sr.left) / sr.width * 100, y: (r.top - sr.top) / sr.height * 100 };
  }
  function show(o) {
    var names = group(o.name);
    names.forEach(function (n) { if (map[n]) map[n].img.classList.add('is-hover'); });
    var p = bboxTop(o);
    var txt = o.img.getAttribute('data-tip') || tipFor[o.name] || '';
    if (o.name === 'man' || o.name === 'head') txt = 'أهلاً بيك';
    tipText.textContent = txt;
    var sr = stage.getBoundingClientRect();
    var tw = tip.offsetWidth || 150, th = tip.offsetHeight || 30;
    var px = p.x / 100 * sr.width, py = p.y / 100 * sr.height;
    px = Math.max(tw / 2 + 8, Math.min(sr.width - tw / 2 - 8, px));
    if (py - th - 8 < 2) py = th + 10;
    tip.style.left = (px / sr.width * 100) + '%'; tip.style.top = (py / sr.height * 100) + '%';
    dot.style.left = p.x + '%'; dot.style.top = p.y + '%';
    tip.classList.add('on'); dot.classList.add('on');
    stage.style.cursor = 'pointer';
    if (hint) hint.classList.add('off');
  }
  function hide() {
    if (current) group(current.name).forEach(function (n) { if (map[n]) map[n].img.classList.remove('is-hover'); });
    tip.classList.remove('on'); dot.classList.remove('on'); stage.style.cursor = '';
    current = null;
  }
  function setHover(o) {
    if (busy) return;
    if (o === current) return;
    hide(); if (o) { current = o; show(o); }
  }
  function toast(txt, ms, o) {
    clearTimeout(toastTimer); tipText.textContent = txt; tip.classList.add('on');
    if (o) { var p = bboxTop(o); tip.style.left = p.x + '%'; tip.style.top = p.y + '%'; }
    toastTimer = setTimeout(function () { if (!current) tip.classList.remove('on'); else tipText.textContent = current.img.getAttribute('data-tip') || 'أهلاً بيك'; }, ms || 2400);
  }

  /* head follows the cursor within a small range */
  var tx = 0, cx = 0, raf = 0;
  function loopHead() {
    cx += (tx - cx) * 0.08; head.style.setProperty('--hr', (cx * 1.6).toFixed(3) + 'deg');
    if (Math.abs(tx - cx) > 0.01) raf = requestAnimationFrame(loopHead); else raf = 0;
  }
  stage.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    var o = hitAt(e.clientX, e.clientY); setHover(o);
    if (!reduce && head) {
      var r = stage.getBoundingClientRect(); var nx = ((e.clientX - r.left) / r.width - 0.58) * 2.2;
      tx = Math.max(-1, Math.min(1, nx)); if (!raf) raf = requestAnimationFrame(loopHead);
    }
  });
  stage.addEventListener('pointerleave', function () { setHover(null); tx = 0; if (!raf) raf = requestAnimationFrame(loopHead); });

  /* click / tap */
  var cupLines = ['القهوة رقم تلاتة النهارده.', 'قهوة تانية؟ ماشي.', 'آخر واحدة. غالبًا لأ.'], cupN = 0;
  function activate(o) {
    if (!o) return;
    var n = o.name;
    if (n === 'lamp') { setMode(room.getAttribute('data-mode') === 'night' ? 'day' : 'night', true); return; }
    if (n === 'cup') {
      var el = map.cup.img; el.classList.remove('is-wiggle'); void el.offsetWidth; el.classList.add('is-wiggle');
      toast(cupLines[cupN++ % cupLines.length], 2600, o); return;
    }
    if (n === 'man' || n === 'head') {
      man.classList.remove('is-nod'); void man.offsetWidth; man.classList.add('is-nod');
      toast('نورت الأوضة، اتفضل بص حواليك.', 2800, o); return;
    }
    var go = o.img.getAttribute('data-go');
    if (go && window.openScene) {
      busy = true; hide(); toast(o.img.getAttribute('data-tip'), 500, o);
      setTimeout(function () { busy = false; tip.classList.remove('on'); window.openScene(go); }, reduce ? 0 : 420);
    }
  }
  stage.addEventListener('click', function (e) {
    var o = hitAt(e.clientX, e.clientY);
    if (e.pointerType === 'touch' || (e.detail === 0)) { }
    if (mobile.matches && o && o !== current) { setHover(o); clearTimeout(window.__rmT); window.__rmT = setTimeout(function () { if (current === o) activate(o); }, 0); return; }
    if (o) activate(o);
  });
  stage.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'touch') return;
    var o = hitAt(e.clientX, e.clientY); if (o) setHover(o);
  });

  /* keyboard / button access */
  Array.prototype.forEach.call(room.querySelectorAll('.rm-keys [data-go]'), function (b) {
    b.addEventListener('click', function () { if (window.openScene) window.openScene(b.getAttribute('data-go')); });
  });
  var modeBtn = document.getElementById('modeBtn');
  modeBtn.addEventListener('click', function () { setMode(room.getAttribute('data-mode') === 'night' ? 'day' : 'night', true); });

  /* day / night, persisted */
  function setMode(m, save) {
    room.setAttribute('data-mode', m); modeBtn.setAttribute('aria-pressed', m === 'night' ? 'true' : 'false');
    if (save) { try { localStorage.setItem('room-mode', m); } catch (e) {} }
    if (m === 'night') toast('اتقفل النور، الأوضة بالليل.', 1800); else if (save) toast('نهار.', 1400);
  }
  var saved = null; try { saved = localStorage.getItem('room-mode'); } catch (e) {}
  if (saved === 'night' || saved === 'day') { room.setAttribute('data-mode', saved); modeBtn.setAttribute('aria-pressed', saved === 'night' ? 'true' : 'false'); }

  /* dust */
  var dust = stage.querySelector('.rm-dust');
  if (dust && !reduce) {
    for (var i = 0; i < 16; i++) {
      var b = document.createElement('b');
      b.style.left = (10 + Math.random() * 34) + '%'; b.style.top = (14 + Math.random() * 62) + '%';
      b.style.animationDuration = (9 + Math.random() * 12) + 's'; b.style.animationDelay = (-Math.random() * 14) + 's';
      b.style.width = b.style.height = (1.5 + Math.random() * 2.2) + 'px';
      dust.appendChild(b);
    }
  }
  /* pause work when the room is hidden */
  var home = document.getElementById('scene-home');
  if (home && 'MutationObserver' in window) {
    new MutationObserver(function () {
      var on = home.classList.contains('is-active');
      room.style.setProperty('--run', on ? 'running' : 'paused');
      Array.prototype.forEach.call(stage.querySelectorAll('.rl-man,.rl-head,.cl,.rm-steam i,.rm-dust b'), function (el) { el.style.animationPlayState = on ? 'running' : 'paused'; });
    }).observe(home, { attributes: true, attributeFilter: ['class'] });
  }
})();
