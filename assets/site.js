/* פלאפל של פעם - hero entrance, reveals, ticker, split-flap prices, open-now status,
   mobile drawer, map on demand, mobile call bar, refresh-at-top. Transform/opacity only. */
(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var motionOff = function () {
    return root.getAttribute('data-motion') === 'off' ||
      (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  };

  /* refresh always opens at the top; a hash link lands once, then the hash is dropped */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  var navEntry = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  if (navEntry && navEntry.type === 'reload') window.scrollTo(0, 0);
  if (location.hash) {
    var target = document.getElementById(location.hash.slice(1));
    if (target) setTimeout(function () { target.scrollIntoView(); }, 30);
    history.replaceState(null, '', location.pathname + location.search);
  }

  setTimeout(function () { document.body.classList.add('is-live'); root.setAttribute('data-ready', '1'); }, 60);
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* reveals */
  var rvs = $$('.rv');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rvs.forEach(function (el) {
      var sib = el.parentElement ? $$(':scope > .rv', el.parentElement).indexOf(el) : 0;
      el.style.transitionDelay = Math.min(Math.max(sib, 0), 4) * 90 + 'ms';
      io.observe(el);
    });
  } else {
    rvs.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* nav state + mobile call bar (only touch the DOM when the state changes) */
  var navEl = $('#nav');
  var hero = $('.hero');
  var stuck = null, bar = null, ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.scrollY;
    var s = y > 10, b = y > hero.offsetHeight * 0.7;
    if (s !== stuck) { stuck = s; navEl.classList.toggle('is-stuck', s); }
    if (b !== bar) { bar = b; document.body.classList.toggle('mcta-on', b); }
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* open-now status (Asia/Jerusalem): Sun-Thu 11:00-21:00, Fri-Sat closed */
  try {
    var parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
    var get = function (t) { return (parts.filter(function (x) { return x.type === t; })[0] || {}).value; };
    var day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
    var mins = parseInt(get('hour'), 10) % 24 * 60 + parseInt(get('minute'), 10);
    var open = day <= 4 && mins >= 660 && mins < 1260;
    var txt;
    if (open) txt = 'פתוח עכשיו · עד 21:00';
    else if (day <= 4 && mins < 660) txt = 'סגור עכשיו · נפתח היום ב-11:00';
    else if (day <= 3) txt = 'סגור עכשיו · נפתח מחר ב-11:00';
    else txt = 'סגור עכשיו · נפתח ביום א׳ ב-11:00';
    var s1 = $('#openNow'), s2 = $('#openNow2');
    if (s1) { s1.textContent = txt; s1.parentElement.classList.toggle('is-open', open); }
    if (s2) s2.textContent = txt;
  } catch (e) { /* keep the static hours */ }

  /* mobile drawer */
  var burger = $('.nav__burger');
  var drawer = $('#drawer');
  function setDrawer(o) {
    burger.setAttribute('aria-expanded', o ? 'true' : 'false');
    burger.setAttribute('aria-label', o ? 'סגירת תפריט' : 'פתיחת תפריט');
    navEl.classList.toggle('is-open', o);
    drawer.hidden = !o;
    document.body.style.overflow = o ? 'hidden' : '';
  }
  if (burger && drawer) {
    burger.addEventListener('click', function () { setDrawer(drawer.hidden); });
    $$('a', drawer).forEach(function (a) { a.addEventListener('click', function () { setDrawer(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !drawer.hidden) { setDrawer(false); burger.focus(); } });
  }

  /* in-page links: smooth scroll, no hash left in the URL */
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href').slice(1);
      var el = id === 'top' ? document.body : document.getElementById(id);
      if (!el) return;
      e.preventDefault();
      var top = id === 'top' ? 0 : el.getBoundingClientRect().top + window.scrollY - navEl.offsetHeight + 1;
      window.scrollTo({ top: top, behavior: motionOff() ? 'auto' : 'smooth' });
    });
  });

  /* ticker: one exact set width, so the loop never jumps */
  var track = $('.ticker__track');
  if (track) {
    var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    var w = track.scrollWidth + gap;
    track.innerHTML += track.innerHTML;
    track.style.setProperty('--d', w.toFixed(1) + 'px');
  }

  /* the price board: digits flip in like an old split-flap sign */
  var board = $('#board');
  function flipDigit(b, target, flips, delay) {
    var n = 0;
    function step() {
      var last = n >= flips;
      b.textContent = last ? target : String(Math.floor(Math.random() * 10));
      b.animate([{ transform: 'rotateX(88deg)' }, { transform: 'rotateX(0deg)' }],
                { duration: last ? 190 : 75, easing: last ? 'cubic-bezier(.3,1.6,.5,1)' : 'linear' });
      n++;
      if (!last) setTimeout(step, 78);
    }
    setTimeout(step, delay);
  }
  if (board && 'IntersectionObserver' in window && board.animate) {
    var bo = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      bo.disconnect();
      if (motionOff()) return;
      $$('.fl', board).forEach(function (fl, i) {
        $$('b', fl).forEach(function (b, j) { flipDigit(b, b.textContent, 4 + j * 2 + (i % 3), 260 + i * 70); });
      });
    }, { threshold: 0.22 });
    bo.observe(board);
  }

  /* Google map: loaded only when asked for */
  var map = $('#map');
  var mapBtn = map && $('.map__open', map);
  if (mapBtn) {
    mapBtn.addEventListener('click', function () {
      var f = document.createElement('iframe');
      f.src = map.getAttribute('data-src');
      f.title = 'מפה: פלאפל של פעם, רשב״י 17, אשדוד';
      f.referrerPolicy = 'no-referrer-when-downgrade';
      map.appendChild(f);
      mapBtn.remove();
    });
  }
})();
