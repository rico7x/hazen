(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var motionOK = function () { return !reduceMotion.matches; };
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  /* ---------- Navbar state & scroll progress (rAF throttled) ---------- */
  var navbar = $('#navbar');
  var progressBar = $('.scroll-progress');
  var scrollTicking = false;

  function renderScrollUI() {
    scrollTicking = false;
    var y = window.scrollY || document.documentElement.scrollTop || 0;
    if (navbar) navbar.classList.toggle('scrolled', y > 10);
    if (progressBar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var ratio = max > 0 ? Math.min(Math.max(y / max, 0), 1) : 0;
      progressBar.style.transform = 'scaleX(' + ratio + ')';
    }
  }

  function requestScrollUI() {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(renderScrollUI);
  }

  window.addEventListener('scroll', requestScrollUI, { passive: true });
  window.addEventListener('resize', requestScrollUI, { passive: true });
  renderScrollUI();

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

    document.addEventListener('focusin', function (event) {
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

  /* ---------- Scroll reveal (one-shot) ---------- */
  var revealEls = $$('[data-reveal]');

  if ('IntersectionObserver' in window && motionOK()) {
    var revealObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });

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

  /* ---------- Accessible Program Tabs (WAI-ARIA pattern) ---------- */
  var programTablist = $('.program-tabs');
  var programTabs = programTablist ? $$('[role="tab"]', programTablist) : [];
  var programPanels = $$('.program-panel[role="tabpanel"]');

  function activateProgramTab(targetTab, moveFocus) {
    if (!targetTab) return;
    var panelId = targetTab.getAttribute('aria-controls');

    programTabs.forEach(function (tab) {
      var selected = tab === targetTab;
      tab.setAttribute('aria-selected', String(selected));
      tab.setAttribute('tabindex', selected ? '0' : '-1');
    });

    programPanels.forEach(function (panel) {
      panel.hidden = panel.id !== panelId;
    });

    if (moveFocus) targetTab.focus();
  }

  if (programTabs.length && programPanels.length) {
    programTabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () {
        activateProgramTab(tab, false);
      });

      tab.addEventListener('keydown', function (event) {
        var nextIndex = null;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
          nextIndex = (index + 1) % programTabs.length;
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
          nextIndex = (index - 1 + programTabs.length) % programTabs.length;
        } else if (event.key === 'Home') {
          nextIndex = 0;
        } else if (event.key === 'End') {
          nextIndex = programTabs.length - 1;
        }
        if (nextIndex !== null) {
          event.preventDefault();
          activateProgramTab(programTabs[nextIndex], true);
        }
      });
    });

    var hash = (window.location.hash || '').replace('#', '');
    var hashMap = {
      'program-reguler': 'tab-reguler',
      'program-privat': 'tab-privat',
      'program-calistung': 'tab-calistung',
      'program-utbk': 'tab-utbk'
    };
    if (hashMap[hash]) {
      var initialTab = document.getElementById(hashMap[hash]);
      if (initialTab) activateProgramTab(initialTab, false);
    }
  }

  /* ---------- Testimonials toggle ---------- */
  var testimonialsToggle = $('.testimonials-toggle');
  var extraTestimonials = $$('.testimonial-card.is-extra');

  if (testimonialsToggle && extraTestimonials.length) {
    testimonialsToggle.addEventListener('click', function () {
      var expanded = testimonialsToggle.getAttribute('aria-expanded') === 'true';

      extraTestimonials.forEach(function (card) {
        card.hidden = expanded;
      });

      testimonialsToggle.setAttribute('aria-expanded', String(!expanded));
      var label = $('.toggle-label', testimonialsToggle);
      if (label) {
        label.textContent = expanded ? 'Lihat 4 testimoni lainnya' : 'Sembunyikan 4 testimoni';
      }

      if (expanded) {
        var section = $('#testimoni');
        if (section && section.getBoundingClientRect().top < 0) {
          section.scrollIntoView({ behavior: motionOK() ? 'smooth' : 'auto', block: 'start' });
        }
      }
    });
  }
})();
