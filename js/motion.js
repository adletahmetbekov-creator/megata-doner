/* MegAta Doner · motion.js — анимации по мотивам Soleva (kolpusites).
   Правило: каждый приём — один раз на странице, чтобы не было ощущения шаблона.
     1. Первый экран: буквы огромного слова «ДОНЕР» поднимаются из размытия, донер выезжает в центр.
     2. Прокрутка первого экрана: слово медленно разъезжается по буквам, сцена чуть уходит вглубь.
     3. Прайс: линии строк прочерчиваются слева направо, названия выезжают.
     4. Карточки «к донеру»: проявляются из размытия по очереди.
     5. Сумма в сборщике заказа «докручивается» до нового числа.
     6. Зал: фото медленно отъезжает (зум) пока панель проходит экран.
     7. Фасад: открывается из узкой щели по центру.
     8. Главный отзыв: слова «загораются» по одному, пока его прокручивают.
   Плюс плавная прокрутка Lenis. Без GSAP (нет интернета) или при reduced-motion —
   ничего не прячется, сайт работает на site.js. */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!gsap || !ScrollTrigger || reduce) return;

  gsap.registerPlugin(ScrollTrigger);
  root.classList.add('motion-ok');

  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var SITE = window.SITE || {};
  var lenis = null;
  var ST = function (el, extra) { var o = { trigger: el, start: 'top 82%', once: true }; for (var k in extra) o[k] = extra[k]; return o; };

  try {
    init();
  } catch (err) {
    console.warn('[motion] отключено:', err);
    ScrollTrigger.getAll().forEach(function (t) { t.kill(); });
    gsap.globalTimeline.clear();
    gsap.set($$('.s-char, .s-word, .s-slide, .s-stage, .s-row, .s-row::after, .s-extra, [data-banner-img], [data-facade]'), { clearProps: 'all' });
    if (lenis) lenis.destroy();
    root.classList.remove('motion-ok');
  }

  function init() {
    setupLenis();
    heroIntro();
    heroScroll();
    priceRows();
    extras();
    counter();
    banner();
    facade();
    quote();
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { ScrollTrigger.refresh(); });
    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  }

  /* ---------- Плавная прокрутка и якоря ---------- */
  function setupLenis() {
    if (typeof window.Lenis !== 'function') return;
    lenis = new window.Lenis({ duration: 1.1, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); } });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
    doc.addEventListener('mnav:toggle', function (e) { if (e.detail && e.detail.open) lenis.stop(); else lenis.start(); });
    doc.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a) return;
      var hash = a.getAttribute('href');
      if (hash.length < 2) return;
      var target = hash === '#top' ? 0 : doc.querySelector(hash);
      if (target === null) return;
      e.preventDefault();
      var header = $('[data-header]');
      lenis.start();
      lenis.scrollTo(target, { offset: target === 0 ? 0 : -(header ? header.offsetHeight : 0), duration: 1.4 });
      if (history.replaceState) history.replaceState(null, '', hash);
    });
  }

  /* ---------- 1. Первый экран: появление ---------- */
  function heroIntro() {
    var word = $('[data-stage-word] > span[aria-hidden]');
    var stage = $('[data-stage]');
    if (!word || !stage) return;
    var text = word.textContent;
    word.textContent = '';
    text.split('').forEach(function (ch) {
      var s = doc.createElement('span');
      s.className = 's-char';
      s.textContent = ch;
      word.appendChild(s);
    });
    // анимируем внутреннюю рамку, а не сам слайд: у слайда свои CSS-переходы карусели
    var active = $('.s-slide.is-active .v-ph', stage);
    var sides = $$('.s-slide.is-prev .v-ph, .s-slide.is-next .v-ph', stage);
    var tl = gsap.timeline({ delay: 0.15 });
    tl.from($$('.s-char', word), { yPercent: 60, opacity: 0, filter: 'blur(18px)', duration: 1.3, ease: 'expo.out', stagger: 0.07, clearProps: 'filter' }, 0)
      .from(active, { opacity: 0, xPercent: 40, filter: 'blur(20px)', duration: 1.4, ease: 'expo.out', clearProps: 'opacity,filter,transform' }, 0.25)
      .from(sides, { opacity: 0, duration: 1, ease: 'power2.out', clearProps: 'opacity' }, 0.7)
      .from($$('.s-stage__top, .s-stage__bottom', stage), { opacity: 0, duration: 0.9, ease: 'power2.out', clearProps: 'opacity' }, 0.6);
  }

  /* ---------- 2. Первый экран: при прокрутке ---------- */
  function heroScroll() {
    var hero = $('[data-hero]');
    var stage = $('[data-stage]');
    var word = $('[data-stage-word] > span[aria-hidden]');
    if (!hero || !stage || !word) return;
    gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.8 } })
      .to(word, { letterSpacing: '0.08em', yPercent: -18, opacity: 0.25, ease: 'none' }, 0)
      .to(stage, { scale: 0.95, borderRadius: '44px', ease: 'none' }, 0);
  }

  /* ---------- 3. Прайс: линии прочерчиваются ---------- */
  function priceRows() {
    var table = $('[data-rows]');
    if (!table) return;
    var rows = $$('.s-row', table);
    // линия строки — псевдоэлемент; анимируем через CSS-переменную
    rows.forEach(function (r) { r.style.setProperty('--line', 0); });
    var style = doc.createElement('style');
    style.textContent = '.motion-ok .s-row::after{transform:scaleX(var(--line,1))}';
    doc.head.appendChild(style);
    var tl = gsap.timeline({ scrollTrigger: ST(table) });
    tl.to(rows, { '--line': 1, duration: 1.1, ease: 'power3.inOut', stagger: 0.12 }, 0)
      .from($$('.s-row__name', table), { x: -40, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.12 }, 0.15)
      .from($$('.s-row__price', table), { opacity: 0, duration: 0.8, ease: 'power2.out', stagger: 0.12 }, 0.35);
  }

  /* ---------- 4. Карточки «к донеру»: из размытия ---------- */
  function extras() {
    var grid = $('[data-extras]');
    if (!grid) return;
    gsap.from($$('.s-extra', grid), {
      y: 60, opacity: 0, filter: 'blur(16px)', scale: 0.96,
      duration: 1.2, ease: 'expo.out', stagger: 0.14, clearProps: 'filter,transform,opacity',
      scrollTrigger: ST(grid, { start: 'top 85%' })
    });
  }

  /* ---------- 5. Сумма докручивается ---------- */
  function counter() {
    var tween = null;
    SITE.countTo = function (el, to, fmt) {
      var from = Number(el.getAttribute('data-value') || to);
      el.setAttribute('data-value', to);
      if (tween) tween.kill();
      var o = { v: from };
      tween = gsap.to(o, { v: to, duration: 0.6, ease: 'power3.out', onUpdate: function () { el.textContent = fmt(Math.round(o.v / 10) * 10); } });
    };
  }

  /* ---------- 6. Зал: медленный зум фото ---------- */
  function banner() {
    var img = $('[data-banner-img]');
    var panel = $('[data-banner]');
    if (!img || !panel) return;
    gsap.fromTo(img, { scale: 1.28 }, {
      scale: 1, ease: 'none',
      scrollTrigger: { trigger: panel, start: 'top bottom', end: 'center center', scrub: true }
    });
  }

  /* ---------- 7. Фасад: открывается из щели ---------- */
  function facade() {
    var box = $('[data-facade]');
    if (!box) return;
    gsap.fromTo(box, { clipPath: 'inset(0% 48% 0% 48% round 28px)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 28px)', duration: 1.5, ease: 'expo.inOut', clearProps: 'clipPath',
      scrollTrigger: ST(box, { start: 'top 80%' })
    });
  }

  /* ---------- 8. Главный отзыв: слова загораются при прокрутке ---------- */
  function quote() {
    var p = $('[data-quote] p');
    if (!p) return;
    var text = p.textContent.trim();
    p.setAttribute('aria-label', text);
    p.textContent = '';
    text.split(/\s+/).forEach(function (w, i) {
      if (i) p.appendChild(doc.createTextNode(' '));
      var s = doc.createElement('span');
      s.className = 's-word';
      s.setAttribute('aria-hidden', 'true');
      s.textContent = w;
      p.appendChild(s);
    });
    gsap.fromTo($$('.s-word', p), { opacity: 0.18 }, {
      opacity: 1, ease: 'none', stagger: 0.1,
      scrollTrigger: { trigger: p, start: 'top 85%', end: 'bottom 45%', scrub: true }
    });
  }
})();
