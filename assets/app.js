/* Mostafa Medhat — portfolio v2 */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- theme ---------------- */
  var themeBtn = $('#themeBtn');
  try {
    var saved = localStorage.getItem('mm-theme');
    if (saved === 'light' || saved === 'dark') root.setAttribute('data-theme', saved);
  } catch (e) {}
  function isLight() { return root.getAttribute('data-theme') === 'light'; }
  if (themeBtn) {
    themeBtn.setAttribute('aria-pressed', isLight() ? 'true' : 'false');
    themeBtn.addEventListener('click', function () {
      var next = isLight() ? 'dark' : 'light';
      root.setAttribute('data-theme', next);
      themeBtn.setAttribute('aria-pressed', next === 'light' ? 'true' : 'false');
      try { localStorage.setItem('mm-theme', next); } catch (e) {}
    });
  }

  /* ---------------- audio ---------------- */
  var ctx = null, ambient = null, soundOn = false;
  function audio() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function startAmbient() {
    var ac = audio(); if (!ac) return;
    var master = ac.createGain();
    master.gain.value = 0.0001;
    master.connect(ac.destination);
    var o1 = ac.createOscillator(), o2 = ac.createOscillator();
    o1.type = 'sine'; o2.type = 'sine';
    o1.frequency.value = 98; o2.frequency.value = 98.6;
    var pad = ac.createGain(); pad.gain.value = 0.05;
    o1.connect(pad); o2.connect(pad); pad.connect(master);
    var buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.3;
    var noise = ac.createBufferSource(); noise.buffer = buf; noise.loop = true;
    var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 480;
    var ng = ac.createGain(); ng.gain.value = 0.06;
    noise.connect(lp); lp.connect(ng); ng.connect(master);
    o1.start(); o2.start(); noise.start();
    master.gain.exponentialRampToValueAtTime(0.45, ac.currentTime + 1.4);
    ambient = { master: master, o1: o1, o2: o2, noise: noise };
  }
  function stopAmbient() {
    if (!ambient) return;
    var a = ambient; ambient = null;
    try {
      a.master.gain.cancelScheduledValues(ctx.currentTime);
      a.master.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
      setTimeout(function () { try { a.o1.stop(); a.o2.stop(); a.noise.stop(); } catch (e) {} }, 500);
    } catch (e) {}
  }
  var soundBtn = $('#soundBtn');
  if (soundBtn) {
    soundBtn.addEventListener('click', function () {
      soundOn = !soundOn;
      soundBtn.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
      soundBtn.setAttribute('aria-label', soundOn ? 'إيقاف الصوت المحيط' : 'تشغيل الصوت المحيط');
      if (soundOn) startAmbient(); else stopAmbient();
    });
  }
  function ringPhone() {
    if (!soundOn) return;
    var ac = audio(); if (!ac) return;
    var now = ac.currentTime;
    for (var k = 0; k < 3; k++) {
      [880, 1174].forEach(function (f, idx) {
        var o = ac.createOscillator(), g = ac.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        o.connect(g); g.connect(ac.destination);
        var t0 = now + k * 0.36 + idx * 0.005;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.05, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
        o.start(t0); o.stop(t0 + 0.32);
      });
    }
  }

  /* ---------------- scene ---------------- */
  var stage = $('#stage'), bubble = $('#bubble'), hint = $('#hint');
  var SCENE = {
    phone: { cls: ['act-hs', 'act-dial', 'act-rings'], msg: 'ألو؟ مين معايا؟ — لو عندك فكرة، كلّمني.', ring: true, go: 'contact' },
    him: { cls: ['act-head', 'act-arm'], msg: 'أهلاً، أنا مصطفى. خليني أحكيلك عني.', go: 'about' },
    monitor: { cls: ['act-screen'], msg: 'الشاشة دي فيها المشاريع. خدلك لفة.', go: 'works' },
    lamp: { cls: ['act-lamp'], msg: 'نوّر. أنا بشتغل بالليل أكتر.' },
    cup: { cls: ['act-cup'], msg: 'قهوة رقم ٣ النهاردة، ولسه في شغل.' },
    papers: { cls: ['act-papers'], msg: 'دي أفكار لسه على الورق.' },
    plant: { cls: ['act-plant'], msg: 'لسه عايش، مش عارف إزاي.' },
    window: { cls: ['act-window'], msg: 'القاهرة بالليل، والساعة بتعدّي.' }
  };
  var bubbleTimer = null, lastGroup = null;
  function hideBubble() { if (bubble) bubble.classList.remove('show'); }
  function react(el) {
    var key = el.getAttribute('data-react');
    var cfg = SCENE[key];
    if (!cfg) return;
    if (lastGroup) cfg.cls.concat(['act-hs','act-dial','act-rings','act-head','act-arm','act-screen','act-lamp','act-cup','act-papers','act-plant','act-window']).forEach(function (c) { lastGroup.classList.remove(c); });
    void el.getBoundingClientRect();
    cfg.cls.forEach(function (c) { el.classList.add(c); });
    lastGroup = el;
    setTimeout(function () { cfg.cls.forEach(function (c) { el.classList.remove(c); }); }, 1700);
    if (cfg.ring) ringPhone();
    if (bubble && stage) {
      bubble.textContent = cfg.msg;
      var bx = parseFloat(el.getAttribute('data-bx')) || 20;
      var by = parseFloat(el.getAttribute('data-by')) || 40;
      if (bx > 62) { bubble.style.left = 'auto'; bubble.style.right = (100 - bx) + '%'; }
      else { bubble.style.right = 'auto'; bubble.style.left = bx + '%'; }
      bubble.style.top = by + '%';
      bubble.classList.add('show');
      clearTimeout(bubbleTimer);
      bubbleTimer = setTimeout(hideBubble, 3600);
    }
    if (hint) hint.classList.add('gone');
    if (cfg.go) {
      setTimeout(function () {
        var target = document.getElementById(cfg.go);
        if (target) target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      }, 700);
    }
  }
  $$('.hit').forEach(function (el) {
    el.addEventListener('click', function () { react(el); });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); react(el); }
    });
  });

  /* ---------------- reveal on scroll ---------------- */
  var revealEls = $$('.reveal');
  $$('.hero .reveal').forEach(function (el) { el.classList.add('in'); });
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------------- dock + progress + nav ---------------- */
  var dock = $('#dock'), bar = $('#progressBar'), menuBtn = $('#menuBtn'), menu = $('#mobileMenu');
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (dock) dock.classList.toggle('shrunk', y > 40);
    if (bar) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (menuBtn && menu) {
    menuBtn.addEventListener('click', function () {
      var open = menu.hasAttribute('hidden');
      if (open) { menu.removeAttribute('hidden'); } else { menu.setAttribute('hidden', ''); }
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    $$('a', menu).forEach(function (a) {
      a.addEventListener('click', function () { menu.setAttribute('hidden', ''); menuBtn.setAttribute('aria-expanded', 'false'); });
    });
  }
  var navLinks = $$('[data-nav]');
  var sections = navLinks.map(function (a) { return document.getElementById(a.getAttribute('data-nav')); }).filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          navLinks.forEach(function (a) { a.classList.toggle('active', a.getAttribute('data-nav') === en.target.id); });
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { spy.observe(s); });
  }

  /* ---------------- project modal ---------------- */
  var PROJECTS = {
    rewind: {
      title: 'Rewind Video',
      tag: 'تجربة 3D',
      intro: 'محل فيديو قديم جوه المتصفح، مبني بالكامل بالكود بـ Three.js — من غير أي موديل أو صورة خارجية.',
      points: [
        'حوالي ٢٩٠٠ شريط فيديو، كلها متولّدة بالكود ومرسومة بـ InstancedMesh عشان تفضل سريعة.',
        'كاميرا بتلف بالسكرول والسحب، وكل شريط بتقدر تختاره بالـ raycast وتقرأ بياناته في كارت.',
        'مظبوط على الديسكتوب والموبايل، ومستضاف على Vercel.'
      ],
      stack: ['Three.js', 'JavaScript', 'Vercel'],
      url: 'https://rewind-video-3d.vercel.app/',
      repo: 'https://github.com/MostafaMedhat19/rewind-video-3d'
    },
    bacaloria: {
      title: 'Bacaloria Online',
      tag: 'منصة كاملة',
      intro: 'منصة تعليمية عربية شغالة على النت: كورسات، مدرسين، بث مباشر، محافظ، ولوحات تحكم لخمس أدوار.',
      points: [
        'الأدوار: طالب، مدرس، مساعد، دعم، وأدمن — كل واحد له لوحته وصلاحياته.',
        'الواجهة Angular والباك اند ASP.NET Core وقاعدة بيانات SQL Server.',
        'فيديوهات ومستندات بعرض داخلي، واختبارات، ومتابعة تقدّم الطالب.'
      ],
      stack: ['Angular', 'ASP.NET Core', 'SQL Server'],
      url: 'https://bacaloria-online.com/'
    },
    robinsons: {
      title: 'عيلة روبنسون',
      tag: 'موقع تفاعلي',
      intro: 'موقع بثلاث لغات (عربي ويوناني وإنجليزي) لشخصيات العيلة، وكل شخصية بتفتح صفحتها بمصطلح القرابة.',
      points: [
        'الشخصيات واقفة على سلم، والدوس على أي واحدة بيفتح صفحتها بانتقال ناعم.',
        'شغال أوفلاين كـ PWA، وبيتحمّل على الموبايل قبل أي حاجة.',
        'مستضاف على GitHub Pages.'
      ],
      stack: ['JavaScript', 'PWA', 'GitHub Pages'],
      url: 'https://mostafamedhat19.github.io/robinsons-family-tree/'
    }
  };
  var modal = $('#modal'), modalBody = $('#modalBody'), lastFocus = null;
  function openModal(id) {
    var p = PROJECTS[id]; if (!p || !modal) return;
    lastFocus = document.activeElement;
    var html = '<span class="tag m-tag">' + p.tag + '</span>' +
      '<h3 id="modalTitle">' + p.title + '</h3>' +
      '<p>' + p.intro + '</p>' +
      '<ul class="m-points">' + p.points.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' +
      '<ul class="chips">' + p.stack.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' +
      '<div class="m-actions">' +
        '<a class="btn btn-primary" href="' + p.url + '" target="_blank" rel="noopener">افتح الموقع</a>' +
        (p.repo ? '<a class="btn btn-ghost" href="' + p.repo + '" target="_blank" rel="noopener">الكود على GitHub</a>' : '') +
      '</div>';
    modalBody.innerHTML = html;
    modal.removeAttribute('hidden');
    document.body.style.overflow = 'hidden';
    var panel = $('.modal-panel', modal); if (panel) panel.scrollTop = 0;
    var closeBtn = $('.modal-close', modal); if (closeBtn) closeBtn.focus();
  }
  function closeModal() {
    if (!modal || modal.hasAttribute('hidden')) return;
    modal.setAttribute('hidden', '');
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  $$('[data-open]').forEach(function (b) {
    b.addEventListener('click', function () { openModal(b.getAttribute('data-open')); });
  });
  if (modal) {
    $$('[data-close]', modal).forEach(function (b) { b.addEventListener('click', closeModal); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeModal();
      if (e.key === 'Tab' && !modal.hasAttribute('hidden')) {
        var f = $$('a,button,[tabindex]:not([tabindex="-1"])', modal).filter(function (el) { return el.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ---------------- year ---------------- */
  var y = $('#year'); if (y) y.textContent = new Date().getFullYear();
})();
