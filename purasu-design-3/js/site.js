/* Purasu Design 3 — behaviour shared by every template.
   Ported from design/purasu-home-v3.html:921-957. Reveals, the clients row, the
   mobile menu and the margin index, plus the ticker. Every block already guards
   the element it needs, so this is safe on a page that carries none of them. */

  // One-shot reveals, the lit layer in 02, and the margin index.
  (function () {
    // Reduced motion switches off the scroll reveals only. In the reference this
    // was an early return for the whole block, which was safe there because the
    // script ran on one page; here site.js is shared by every template, and
    // returning would also take out the mobile menu, the clients-row arrows and
    // the margin index. CSS already shows .reveal/.stagger content under reduced
    // motion (main.css, home.css), so skipping the observer loses nothing.
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const io = still ? null : new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in-view'); io.unobserve(e.target); } }), { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    const els = still ? [] : Array.from(document.querySelectorAll('.reveal, .stagger'));
    els.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top > window.innerHeight) { el.classList.add('armed'); io.observe(el); }
    });
    // Nothing stays hidden: 2.5s after the reader first scrolls past the hero, anything unrevealed is shown.
    let armedFallback = false;
    if (!still) addEventListener('scroll', () => { if (!armedFallback && scrollY > innerHeight) { armedFallback = true; setTimeout(() => els.forEach((el) => el.classList.add('in-view')), 2500); } }, { passive: true });

    const cr = document.getElementById('clients-row'), cp = document.getElementById('clients-prev'), cn = document.getElementById('clients-next');
    if (cr) {
      const upd = () => { cp.disabled = cr.scrollLeft <= 2; cn.disabled = cr.scrollLeft + cr.clientWidth >= cr.scrollWidth - 2; };
      cp.addEventListener('click', () => cr.scrollBy({ left: -cr.clientWidth * 0.7 }));
      cn.addEventListener('click', () => cr.scrollBy({ left: cr.clientWidth * 0.7 }));
      cr.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
    }
    const menu = document.getElementById('menu-btn'), nav = document.querySelector('.nav');
    if (menu) {
      // Labels come from the nav module's fields so they translate with the page.
      const closedLabel = menu.dataset.labelClosed || 'Menu';
      const openLabel = menu.dataset.labelOpen || 'Close';
      menu.addEventListener('click', () => { const open = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', String(open)); menu.textContent = open ? openLabel : closedLabel; });
      document.querySelectorAll('.nav-links a').forEach((a) => a.addEventListener('click', () => { nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); menu.textContent = closedLabel; }));
    }

    const idx = Array.from(document.querySelectorAll('.index a[data-idx]'));
    if (idx.length) {
      const map = new Map(idx.map((a) => [a.getAttribute('href').slice(1), a]));
      const sio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { idx.forEach((a) => a.removeAttribute('aria-current')); const a = map.get(e.target.id); if (a) a.setAttribute('aria-current', 'true'); } }), { rootMargin: '-40% 0px -50% 0px' });
      map.forEach((a, id) => { const s = document.getElementById(id); if (s) sio.observe(s); });
    }
  })();

  // Ticker: duplicate the row so the loop is seamless.
  // Wrapped so the top-level binding cannot collide if this file is ever
  // evaluated twice; the ticker is its own module and a page may not carry it.
  (function () {
    const tk = document.getElementById('ticker');
    if (tk) tk.innerHTML += tk.innerHTML;
  })();
