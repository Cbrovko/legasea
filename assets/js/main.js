/* ============================================================
   LEGASEA — main.js
   Source of truth. build.mjs copies this to /assets/js/main.js
   ============================================================ */

(function () {
  'use strict';

  document.body.dataset.js = '1';

  /* ---------- reveal on scroll ---------- */

  var revealables = Array.prototype.slice.call(document.querySelectorAll('.reveal'));

  function show(el) {
    el.classList.add('in');
  }

  if ('IntersectionObserver' in window && revealables.length) {
    document.documentElement.classList.add('js-reveal');

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          show(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0, rootMargin: '0px 0px -40px 0px' });

    revealables.forEach(function (el) { io.observe(el); });

    /* Failsafe: if the observer never fired at all, reveal everything.
       Prevents the invisible-grid failure for good. */
    window.setTimeout(function () {
      if (!document.querySelector('.reveal.in')) {
        revealables.forEach(show);
      }
    }, 1200);
  } else {
    revealables.forEach(show);
  }

  /* ---------- sticky header shadow ---------- */

  var topbar = document.querySelector('.topbar');
  if (topbar) {
    var ticking = false;
    var onScroll = function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        topbar.classList.toggle('scrolled', window.scrollY > 8);
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- enquiry form ---------- */

  document.querySelectorAll('form[data-enquiry]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var btn = form.querySelector('button[type="submit"]');
      var ok = form.querySelector('.enq-ok');
      var err = form.querySelector('.enq-err');
      var trap = form.querySelector('input[name="_gotcha"]');

      if (ok) ok.hidden = true;
      if (err) err.hidden = true;

      if (trap && trap.value) return;

      if (btn) {
        btn.disabled = true;
        btn.dataset.label = btn.textContent;
      }

      window.setTimeout(function () {
        form.reset();
        if (ok) ok.hidden = false;
        if (btn) {
          btn.disabled = false;
          if (btn.dataset.label) btn.textContent = btn.dataset.label;
        }
      }, 500);
    });
  });

  /* ---------- smooth in-page anchors ---------- */

  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (!id || id === '#' || id.length < 2) return;

      var target = document.querySelector(id);
      if (!target) return;

      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  /* ---------- current nav item ---------- */

  var here = window.location.pathname;
  document.querySelectorAll('.nav a').forEach(function (a) {
    var href = a.getAttribute('href');
    if (!href) return;
    if (here === href || (href !== '/' && here.indexOf(href) === 0)) {
      a.setAttribute('aria-current', 'page');
    }
  });

  /* ---------- mobile nav ---------- */

  var navToggle = document.querySelector('.nav-toggle');
  if (navToggle && topbar) {
    var setNav = function (open) {
      topbar.classList.toggle('nav-open', open);
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    };

    navToggle.addEventListener('click', function () {
      setNav(!topbar.classList.contains('nav-open'));
    });

    document.querySelectorAll('#site-nav a').forEach(function (a) {
      a.addEventListener('click', function () { setNav(false); });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setNav(false);
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 1000) setNav(false);
    });
  }
})();