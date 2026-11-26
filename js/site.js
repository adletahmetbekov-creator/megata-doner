// MegAta Doner · site.js — работает без библиотек и без интернета.
// 1) Фото-заглушки: пока файла нет, видна заглушка .v-ph; есть файл — фото поверх.
// 2) Шапка: тень при прокрутке и подсветка текущего раздела в меню-«таблетке».
// 3) Меню для телефона (бургер).
// 4) Сцена первого экрана: карусель размеров донера (стрелки, клик по соседу, свайп, автосмена).
// 5) Сборщик заказа: размер, мясо, количество -> готовое сообщение в WhatsApp.
(function () {
  'use strict';
  var doc = document;
  var root = doc.documentElement;
  var WA = 'https://wa.me/77781081654';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SITE = (window.SITE = window.SITE || {});

  /* ---------- 1. Фото ---------- */
  doc.querySelectorAll('.s-photo').forEach(function (box) {
    var img = box.querySelector('img');
    if (!img) return;
    function ok() { box.classList.add('is-loaded'); box.classList.remove('is-missing'); }
    function bad() { box.classList.add('is-missing'); box.classList.remove('is-loaded'); }
    img.addEventListener('load', ok);
    img.addEventListener('error', bad);
    if (img.complete) { img.naturalWidth > 0 ? ok() : bad(); }
  });

  /* ---------- 2. Шапка ---------- */
  var header = doc.querySelector('[data-header]');
  var navLinks = Array.prototype.slice.call(doc.querySelectorAll('.s-pillnav a'));
  var sections = navLinks.map(function (a) { return doc.querySelector(a.getAttribute('href')); });
  var ticking = false;
  var onScroll = function () {
    ticking = false;
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 10);
    var mid = window.innerHeight * 0.4, current = -1;
    sections.forEach(function (s, i) { if (s && s.getBoundingClientRect().top < mid) current = i; });
    navLinks.forEach(function (a, i) { a.classList.toggle('is-current', i === current); });
  };
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ---------- 3. Меню для телефона ---------- */
  var burger = doc.querySelector('[data-burger]');
  var mnav = doc.querySelector('[data-mnav]');
  if (burger && mnav) {
    var setOpen = function (open) {
      mnav.classList.toggle('is-open', open);
      mnav.setAttribute('aria-hidden', open ? 'false' : 'true');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      root.classList.toggle('menu-open', open);
      doc.dispatchEvent(new CustomEvent('mnav:toggle', { detail: { open: open } }));
      if (open) {
        var first = mnav.querySelector('a');
        if (first) setTimeout(function () { first.focus(); }, 200);
      } else {
        burger.focus({ preventScroll: true });
      }
    };
    burger.addEventListener('click', function () { setOpen(!mnav.classList.contains('is-open')); });
    mnav.querySelector('[data-mnav-close]').addEventListener('click', function () { setOpen(false); });
    mnav.querySelectorAll('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function () { setOpen(false); });
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mnav.classList.contains('is-open')) setOpen(false);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 900 && mnav.classList.contains('is-open')) setOpen(false);
    });
  }

  /* ---------- 4. Сцена: карусель размеров ---------- */
  var stage = doc.querySelector('[data-stage]');
  if (stage) {
    var slides = Array.prototype.slice.call(stage.querySelectorAll('[data-slide]'));
    var nameEl = stage.querySelector('[data-stage-name]');
    var metaEl = stage.querySelector('[data-stage-meta]');
    var priceEl = stage.querySelector('[data-stage-price]');
    var countEl = stage.querySelector('[data-stage-count]');
    var cta = stage.querySelector('[data-stage-cta]');
    var n = slides.length, active = 0, timer = null, moveT = null;

    var paint = function () {
      slides.forEach(function (s, i) {
        var rel = (i - active + n) % n;
        s.classList.toggle('is-active', rel === 0);
        s.classList.toggle('is-next', rel === 1);
        s.classList.toggle('is-prev', rel === n - 1);
        s.setAttribute('aria-hidden', rel === 0 ? 'false' : 'true');
      });
      var s = slides[active];
      stage.setAttribute('data-active', String(active));
      nameEl.textContent = s.getAttribute('data-name');
      metaEl.textContent = s.getAttribute('data-meta');
      priceEl.textContent = s.getAttribute('data-price');
      countEl.textContent = (active + 1) + ' / ' + n;
      cta.href = WA + '?text=' + encodeURIComponent('Здравствуйте! Хочу заказать донер «' + s.getAttribute('data-size') + '» навынос. Мясо: ');
      doc.dispatchEvent(new CustomEvent('stage:change', { detail: { index: active } }));
    };

    var go = function (dir) {
      active = (active + dir + n) % n;
      stage.classList.remove('is-moving', 'is-back');
      void stage.offsetWidth; // перезапуск CSS-анимации «шлейфа»
      stage.classList.add('is-moving');
      if (dir < 0) stage.classList.add('is-back');
      clearTimeout(moveT);
      moveT = setTimeout(function () { stage.classList.remove('is-moving', 'is-back'); }, 1000);
      paint();
    };
    SITE.stageGo = go;

    var stop = function () { clearInterval(timer); timer = null; };
    var start = function () {
      if (reduce || timer) return;
      timer = setInterval(function () { if (!doc.hidden) go(1); }, 5200);
    };

    stage.querySelector('[data-stage-next]').addEventListener('click', function () { stop(); go(1); });
    stage.querySelector('[data-stage-prev]').addEventListener('click', function () { stop(); go(-1); });
    slides.forEach(function (s) {
      s.addEventListener('click', function () {
        if (s.classList.contains('is-next')) { stop(); go(1); }
        else if (s.classList.contains('is-prev')) { stop(); go(-1); }
      });
    });
    stage.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { stop(); go(1); }
      if (e.key === 'ArrowLeft') { stop(); go(-1); }
    });

    // Свайп на телефоне
    var x0 = null;
    stage.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) { stop(); go(dx < 0 ? 1 : -1); }
      x0 = null;
    }, { passive: true });

    stage.addEventListener('pointerenter', stop);
    stage.addEventListener('pointerleave', start);
    paint();
    start();
  }

  /* ---------- 5. Сборщик заказа в WhatsApp ---------- */
  var form = doc.querySelector('[data-builder]');
  if (form) {
    var qty = 1;
    var out = form.querySelector('[data-qty-out]');
    var totalEl = form.querySelector('[data-total]');
    var fmt = function (v) { return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₸'; };
    var picked = function (name) { return form.querySelector('input[name="' + name + '"]:checked'); };

    var message = function (kind) {
      var size = picked('size'), meat = picked('meat');
      var line = 'Донер ' + meat.value + ', ' + size.value + ' — ' + qty + ' шт.';
      var sum = 'Примерно ' + fmt(Number(size.getAttribute('data-price')) * qty).replace(/ /g, ' ') + ' по меню.';
      return kind === 'delivery'
        ? 'Здравствуйте! Хочу заказать: ' + line + ' ' + sum + ' Есть ли доставка? Мой адрес: '
        : 'Здравствуйте! Хочу заказать навынос: ' + line + ' ' + sum + ' Когда можно забрать?';
    };

    var update = function () {
      var size = picked('size');
      var total = Number(size.getAttribute('data-price')) * qty;
      out.textContent = qty;
      if (typeof SITE.countTo === 'function') SITE.countTo(totalEl, total, fmt);
      else totalEl.textContent = fmt(total);
      form.querySelectorAll('[data-send]').forEach(function (a) {
        a.href = WA + '?text=' + encodeURIComponent(message(a.getAttribute('data-send')));
      });
    };
    SITE.updateBuilder = update;

    form.querySelectorAll('[data-qty]').forEach(function (b) {
      b.addEventListener('click', function () {
        qty = Math.max(1, Math.min(20, qty + Number(b.getAttribute('data-qty'))));
        update();
      });
    });
    form.addEventListener('change', update);
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    update();
  }
})();
