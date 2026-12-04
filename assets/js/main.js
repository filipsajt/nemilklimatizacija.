/* NEMIL Klimatizacija — interakcije i animacije */
(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* ---------- Navigacija: stanje pri skrolu ---------- */
  const nav = $('[data-nav]');
  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 12);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Mobilni meni ---------- */
  const toggle = $('[data-menu-toggle]');
  const menu = $('[data-menu]');

  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Zatvori meni' : 'Otvori meni');
    menu.hidden = !open;
    nav.classList.toggle('is-open', open);
  };

  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) {
      setMenu(false);
      toggle.focus();
    }
  });
  window.matchMedia('(min-width: 961px)').addEventListener('change', (e) => {
    if (e.matches) setMenu(false);
  });

  /* ---------- Aktivna stavka u navigaciji ---------- */
  const navLinks = $$('.nav__links a');
  const sections = navLinks
    .map((a) => document.getElementById(a.getAttribute('href').slice(1)))
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${entry.target.id}`));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => spy.observe(s));
  }

  /* ---------- Otkrivanje elemenata pri skrolu ---------- */
  const revealEls = $$('[data-reveal]');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-in'));
  } else {
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        obs.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    revealEls.forEach((el) => io.observe(el));
  }

  /* ---------- Brojači ---------- */
  const formatRSD = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const counters = $$('[data-count]');

  const runCounter = (el) => {
    const target = Number(el.dataset.count);
    const duration = 1600;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 4);
      el.textContent = formatRSD(target * eased);
      if (t < 1) requestAnimationFrame(step);
      else el.textContent = formatRSD(target);
    };
    requestAnimationFrame(step);
  };

  if (!reduceMotion && 'IntersectionObserver' in window) {
    const co = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        runCounter(entry.target);
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.6 });
    counters.forEach((el) => {
      el.textContent = '0';
      co.observe(el);
    });
  }

  /* ---------- Svetlo koje prati kursor na karticama ---------- */
  if (!reduceMotion && window.matchMedia('(hover: hover)').matches) {
    $$('[data-spot]').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });
  }

  /* ---------- Česta pitanja (harmonika) ---------- */
  /* Najviše dva otvorena odjednom: otvaranje trećeg zatvara ono koje je prvo otvoreno */
  const MAX_OPEN = 2;
  const openOrder = [];

  const setAcc = (btn, open) => {
    btn.setAttribute('aria-expanded', String(open));
    btn.closest('.acc').classList.toggle('is-open', open);
    const i = openOrder.indexOf(btn);
    if (i !== -1) openOrder.splice(i, 1);
    if (open) openOrder.push(btn);
  };

  $$('.acc__btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      setAcc(btn, open);
      while (openOrder.length > MAX_OPEN) setAcc(openOrder[0], false);
    });
  });

  /* ---------- Mobilno dugme za poziv ---------- */
  const callBar = $('[data-callbar]');
  const hero = $('.hero__actions');
  const contact = $('#kontakt');
  const footer = $('.footer');

  if (callBar && 'IntersectionObserver' in window) {
    const state = { hero: true, end: false };
    const update = () => callBar.classList.toggle('is-visible', !state.hero && !state.end);
    new IntersectionObserver(([e]) => { state.hero = e.isIntersecting; update(); }).observe(hero);
    const endIO = new IntersectionObserver((entries) => {
      entries.forEach((e) => { e.target.dataset.visible = e.isIntersecting ? '1' : ''; });
      state.end = contact.dataset.visible === '1' || footer.dataset.visible === '1';
      update();
    });
    endIO.observe(contact);
    endIO.observe(footer);
  }

  /* ---------- Galerija / lightbox ---------- */
  const items = $$('[data-gallery] .gallery__item');
  const lb = $('[data-lightbox]');
  const lbImg = $('[data-lb-img]');
  const lbCap = $('[data-lb-cap]');
  let current = 0;
  let lastFocus = null;

  const show = (i) => {
    current = (i + items.length) % items.length;
    const item = items[current];
    const thumb = $('img', item);
    lbImg.classList.add('is-loading');
    lbImg.onload = () => lbImg.classList.remove('is-loading');
    lbImg.src = item.dataset.full;
    lbImg.alt = thumb.alt;
    lbCap.textContent = `${item.dataset.caption}  ·  ${current + 1} / ${items.length}`;
  };

  if (lb && typeof lb.showModal === 'function') {
    items.forEach((item, i) => {
      item.addEventListener('click', () => {
        lastFocus = item;
        show(i);
        lb.showModal();
        document.body.style.overflow = 'hidden';
      });
    });

    $('[data-lb-close]').addEventListener('click', () => lb.close());
    $('[data-lb-prev]').addEventListener('click', () => show(current - 1));
    $('[data-lb-next]').addEventListener('click', () => show(current + 1));

    lb.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') show(current - 1);
      if (e.key === 'ArrowRight') show(current + 1);
    });
    lb.addEventListener('click', (e) => {
      if (e.target === lb || e.target.classList.contains('lightbox__figure')) lb.close();
    });
    lb.addEventListener('close', () => {
      document.body.style.overflow = '';
      if (lastFocus) lastFocus.focus();
    });

    /* Prevlačenje na telefonu */
    let startX = null;
    lb.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', (e) => {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
      startX = null;
    });
  } else {
    /* Stariji pregledači: otvori sliku u novoj kartici */
    items.forEach((item) => item.addEventListener('click', () => window.open(item.dataset.full, '_blank', 'noopener')));
  }

  /* ---------- Godina u futeru ---------- */
  const year = $('[data-year]');
  if (year) year.textContent = new Date().getFullYear();
})();
