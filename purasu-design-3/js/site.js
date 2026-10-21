/* Purasu Design 3 — behaviour shared by every template.
   Reveals, the mobile menu, the margin index, the ticker, and the two pieces of
   scroll choreography the home page's reduction arc needs: the strike-outs in
   the brand moment and the "clear" stage that fades the margin index. Every
   block guards the element it needs, so this is safe on a page that carries
   none of them. Reduced motion switches off the scroll reveals only; content is
   never hidden without JS. */

  (function () {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

    // One-shot reveals.
    const io = still ? null : new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in-view'); io.unobserve(e.target); } }), { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    const els = still ? [] : Array.from(document.querySelectorAll('.reveal, .stagger'));
    els.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top > window.innerHeight) { el.classList.add('armed'); io.observe(el); }
    });
    // Nothing stays hidden: 2.5s after the reader first scrolls past the hero, anything unrevealed is shown.
    let armedFallback = false;
    if (!still) addEventListener('scroll', () => { if (!armedFallback && scrollY > innerHeight) { armedFallback = true; setTimeout(() => els.forEach((el) => el.classList.add('in-view')), 2500); } }, { passive: true });

    // Strike-outs (the brand moment). Final state immediately under reduced motion.
    const strikes = Array.from(document.querySelectorAll('[data-strike]'));
    if (strikes.length) {
      if (still) strikes.forEach((el) => el.classList.add('is-in'));
      else {
        const so = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); so.unobserve(e.target); } }), { threshold: 0.6 });
        strikes.forEach((el) => so.observe(el));
      }
    }

    // The clear stage: once the first "clear" section is in view the margin index goes.
    const clear = document.querySelector('[data-stage="clear"]');
    if (clear) {
      const co = new IntersectionObserver((es) => es.forEach((e) => document.body.classList.toggle('page-clear', e.isIntersecting || e.boundingClientRect.top < 0)), { rootMargin: '-30% 0px 0px 0px', threshold: 0 });
      co.observe(clear);
    }

    // Mobile menu. Labels come from the nav module's fields so they translate.
    const menu = document.getElementById('menu-btn'), nav = document.querySelector('.nav');
    if (menu) {
      const closedLabel = menu.dataset.labelClosed || 'Menu';
      const openLabel = menu.dataset.labelOpen || 'Close';
      menu.addEventListener('click', () => { const open = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', String(open)); menu.textContent = open ? openLabel : closedLabel; });
      document.querySelectorAll('.nav-links a').forEach((a) => a.addEventListener('click', () => { nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); menu.textContent = closedLabel; }));
      addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); menu.textContent = closedLabel; menu.focus(); } });
    }

    // Margin index.
    const idx = Array.from(document.querySelectorAll('.index a[data-idx]'));
    if (idx.length) {
      const map = new Map(idx.map((a) => [a.getAttribute('href').slice(1), a]));
      const sio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { idx.forEach((a) => a.removeAttribute('aria-current')); const a = map.get(e.target.id); if (a) a.setAttribute('aria-current', 'true'); } }), { rootMargin: '-40% 0px -50% 0px' });
      map.forEach((a, id) => { const s = document.getElementById(id); if (s) sio.observe(s); });
    }

    // Clients row (landing pages may still carry it).
    const cr = document.getElementById('clients-row'), cp = document.getElementById('clients-prev'), cn = document.getElementById('clients-next');
    if (cr && cp && cn) {
      const upd = () => { cp.disabled = cr.scrollLeft <= 2; cn.disabled = cr.scrollLeft + cr.clientWidth >= cr.scrollWidth - 2; };
      cp.addEventListener('click', () => cr.scrollBy({ left: -cr.clientWidth * 0.7 }));
      cn.addEventListener('click', () => cr.scrollBy({ left: cr.clientWidth * 0.7 }));
      cr.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
    }
  })();

  // Ticker: duplicate the row so the loop is seamless. Not under reduced motion,
  // where the row wraps and shows each item once.
  (function () {
    const tk = document.getElementById('ticker');
    if (tk && !matchMedia('(prefers-reduced-motion: reduce)').matches) tk.innerHTML += tk.innerHTML;
  })();
