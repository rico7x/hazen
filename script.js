(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var motionOK = function () { return !reduceMotion.matches; };
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  /* ---------- Navbar state & scroll progress ---------- */
  var navbar = $('#navbar');
  var progressBar = $('.scroll-progress');

  function updateScrollUI() {
    var y = window.scrollY || document.documentElement.scrollTop || 0;
    if (navbar) navbar.classList.toggle('scrolled', y > 10);
    if (progressBar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var ratio = max > 0 ? Math.min(Math.max(y / max, 0), 1) : 0;
      progressBar.style.transform = 'scaleX(' + ratio + ')';
    }
  }

  window.addEventListener('scroll', updateScrollUI, { passive: true });
  window.addEventListener('resize', updateScrollUI);
  updateScrollUI();

  /* ---------- Mobile menu ---------- */
  var menuToggle = $('#menuToggle');
  var navMenu = $('#navMenu');

  function setMenu(open) {
    if (!menuToggle || !navMenu) return;
    navMenu.classList.toggle('open', open);
    menuToggle.classList.toggle('active', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Tutup menu navigasi' : 'Buka menu navigasi');
  }

  if (menuToggle && navMenu) {
    menuToggle.addEventListener('click', function (event) {
      event.stopPropagation();
      setMenu(!navMenu.classList.contains('open'));
    });

    $$('a', navMenu).forEach(function (link) {
      link.addEventListener('click', function () { setMenu(false); });
    });

    document.addEventListener('click', function (event) {
      if (!navMenu.classList.contains('open')) return;
      if (!navMenu.contains(event.target) && !menuToggle.contains(event.target)) setMenu(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && navMenu.classList.contains('open')) {
        setMenu(false);
        menuToggle.focus();
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 960) setMenu(false);
    });
  }

  /* ---------- Scrollspy ---------- */
  var navLinks = $$('.nav-link');

  function setActive(id) {
    navLinks.forEach(function (link) {
      var active = link.getAttribute('href') === '#' + id;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  navLinks.forEach(function (link) {
    link.addEventListener('click', function () {
      setActive((link.getAttribute('href') || '').replace('#', ''));
    });
  });

  var spySections = navLinks
    .map(function (link) { return document.querySelector(link.getAttribute('href')); })
    .filter(Boolean);

  if ('IntersectionObserver' in window && spySections.length) {
    var spyObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    }, { rootMargin: '-40% 0px -55% 0px', threshold: 0 });

    spySections.forEach(function (section) { spyObserver.observe(section); });
  }

  /* ---------- Scroll reveal ---------- */
  var revealEls = $$('[data-reveal]');

  revealEls.forEach(function (el) {
    var grid = el.closest('.features-grid, .programs-grid, .testimonial-grid');
    if (!grid) return;
    var siblings = $$('[data-reveal]', grid);
    var index = siblings.indexOf(el);
    if (index > 0) el.style.setProperty('--reveal-delay', (index * 80) + 'ms');
  });

  if ('IntersectionObserver' in window && motionOK()) {
    var revealObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

    revealEls.forEach(function (el) { revealObserver.observe(el); });

    var onMotionChange = function () {
      if (!reduceMotion.matches) return;
      revealEls.forEach(function (el) { el.classList.add('is-visible'); });
      revealObserver.disconnect();
    };
    if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', onMotionChange);
    else if (reduceMotion.addListener) reduceMotion.addListener(onMotionChange);
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------- Animated counters ---------- */
  var counters = $$('[data-count]');

  function animateCount(el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    if (isNaN(target)) return;

    if (!motionOK()) {
      el.textContent = String(target);
      return;
    }

    var duration = 900;
    var start = null;

    function tick(now) {
      if (start === null) start = now;
      var t = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - t, 3);
      el.textContent = String(Math.round(target * eased));
      if (t < 1) window.requestAnimationFrame(tick);
    }

    el.textContent = '0';
    window.requestAnimationFrame(tick);
  }

  if ('IntersectionObserver' in window && counters.length && motionOK()) {
    counters.forEach(function (el) { el.textContent = '0'; });
    var countObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        animateCount(entry.target);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.4 });

    counters.forEach(function (el) { countObserver.observe(el); });
  }

  /* ---------- Program cards ---------- */
  var programCards = $$('.program-card');

  function setCardOpen(card, open) {
    card.classList.toggle('is-open', open);

    var btn = $('.toggle-btn', card);
    var detail = $('.program-detail', card);
    if (btn) {
      var label = $('.toggle-label', btn);
      btn.setAttribute('aria-expanded', String(open));
      if (label) label.textContent = open ? 'Tutup' : 'Selengkapnya';
    }
    if (detail) detail.inert = !open;
  }

  programCards.forEach(function (card) {
    var detail = $('.program-detail', card);
    var btn = $('.toggle-btn', card);
    if (detail) detail.inert = true;
    if (!btn) return;

    btn.addEventListener('click', function () {
      var willOpen = !card.classList.contains('is-open');

      programCards.forEach(function (other) { setCardOpen(other, false); });

      if (willOpen) {
        setCardOpen(card, true);
        window.setTimeout(function () {
          card.scrollIntoView({ behavior: motionOK() ? 'smooth' : 'auto', block: 'start' });
        }, 140);
      }
    });
  });

  /* ---------- Testimonials toggle ---------- */
  var testimonialsToggle = $('.testimonials-toggle');
  var extraTestimonials = $$('.testimonial-card.is-extra');

  if (testimonialsToggle && extraTestimonials.length) {
    testimonialsToggle.addEventListener('click', function () {
      var expanded = testimonialsToggle.getAttribute('aria-expanded') === 'true';

      extraTestimonials.forEach(function (card, index) {
        card.hidden = expanded;
        if (!expanded) card.style.animationDelay = (index * 70) + 'ms';
      });

      testimonialsToggle.setAttribute('aria-expanded', String(!expanded));
      var label = $('.toggle-label', testimonialsToggle);
      if (label) label.textContent = expanded ? 'Lihat semua testimoni' : 'Sembunyikan testimoni';

      if (expanded) {
        var section = $('#testimoni');
        if (section) {
          window.setTimeout(function () {
            section.scrollIntoView({ behavior: motionOK() ? 'smooth' : 'auto', block: 'start' });
          }, 30);
        }
      }
    });
  }

  /* ---------- Fancybox lightbox ---------- */
  if (window.Fancybox) {
    window.Fancybox.bind('[data-fancybox="program"]', {});
  }
})();
