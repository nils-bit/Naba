/* Purasu Design 3 — the hero audit object.
   Ported verbatim from design/purasu-home-v3.html:842-919, with one addition:
   a guard, because this file is loaded only by the home template but the object
   is a module and a page can be built without it. Everything else is unchanged.

   The five steps and the marked stages are addressed by position, so the markup
   in modules/hero-audit.module is fixed. Change one and change the other. */
(function () {
  if (!document.getElementById('obj') || !document.getElementById('sys-n')) return;

    const steps = Array.from(document.querySelectorAll('#steps li'));
    const stages = Array.from(document.querySelectorAll('#stages li'));
    const outs = stages.filter((s) => s.hasAttribute('data-out'));
    const n = document.getElementById('sys-n');
    const from = document.getElementById('sys-from');
    const status = document.getElementById('obj-status');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

    function finish() {
      steps.forEach((s) => s.classList.add('is-done'));
      outs.forEach((s) => s.classList.add('is-gone'));
      n.textContent = '7'; from.style.display = ''; status.textContent = 'Done';
    }
    if (still) { finish(); return; }

    function reset() {
      steps.forEach((s) => s.classList.remove('is-on', 'is-done'));
      stages.forEach((s) => s.classList.remove('is-gone', 'is-marked'));
      n.textContent = '11'; from.style.display = 'none'; status.textContent = 'Running';
    }
    const T = [
      [400,  () => steps[0].classList.add('is-on')],
      [1500, () => { steps[0].classList.replace('is-on', 'is-done'); steps[1].classList.add('is-on'); }],
      [2400, () => [outs[0], outs[3]].forEach((s) => s.classList.add('is-marked'))],
      [3300, () => { steps[1].classList.replace('is-on', 'is-done'); steps[2].classList.add('is-on'); }],
      [4200, () => [outs[1], outs[2]].forEach((s) => s.classList.add('is-marked'))],
      [5100, () => { steps[2].classList.replace('is-on', 'is-done'); steps[3].classList.add('is-on'); }],
      [6300, () => { steps[3].classList.replace('is-on', 'is-done'); steps[4].classList.add('is-on'); }],
      [6600, () => { outs.forEach((s, i) => setTimeout(() => { s.classList.add('is-gone'); n.textContent = String(11 - i - 1); }, i * 260)); }],
      [7900, () => { steps[4].classList.replace('is-on', 'is-done'); from.style.display = ''; status.textContent = 'Done · 11 → 7'; }],
      [11500, reset],
      [12000, run]
    ];
    function run() { T.forEach(([t, f]) => setTimeout(f, t)); }

    // Scroll-driven version. The hero stage is sticky inside a 190vh track;
    // progress through the track drives the same sequence of states, so the
    // reader performs the audit by scrolling. Falls back to the timer on small
    // screens or when the track can't be measured.
    const hero = document.querySelector('.hero');
    const track = hero && hero.querySelector('.hero-track');
    const useScroll = track && matchMedia('(min-width: 961px)').matches;
    if (!useScroll) { run(); }
    else {
      hero.classList.add('scrolled');
      const STAGES = [
        (p) => p > 0.06, (p) => p > 0.20, (p) => p > 0.30, (p) => p > 0.42, (p) => p > 0.50, (p) => p > 0.60, (p) => p > 0.70, (p) => p > 0.78, (p) => p > 0.92
      ];
      let last = -1;
      function apply(k) {
        reset();
        if (k >= 0) steps[0].classList.add('is-on');
        if (k >= 1) { steps[0].classList.replace('is-on', 'is-done'); steps[1].classList.add('is-on'); }
        if (k >= 2) [outs[0], outs[3]].forEach((s) => s.classList.add('is-marked'));
        if (k >= 3) { steps[1].classList.replace('is-on', 'is-done'); steps[2].classList.add('is-on'); }
        if (k >= 4) [outs[1], outs[2]].forEach((s) => s.classList.add('is-marked'));
        if (k >= 5) { steps[2].classList.replace('is-on', 'is-done'); steps[3].classList.add('is-on'); }
        if (k >= 6) { steps[3].classList.replace('is-on', 'is-done'); steps[4].classList.add('is-on'); }
        if (k >= 7) { outs.forEach((s) => s.classList.add('is-gone')); n.textContent = '7'; }
        if (k >= 8) { steps[4].classList.replace('is-on', 'is-done'); from.style.display = ''; status.textContent = 'Done · 11 → 7'; hero.classList.add('audit-done'); }
        else { hero.classList.remove('audit-done'); status.textContent = k < 0 ? 'Scroll to run' : 'Running'; }
      }
      function onScroll() {
        const r = track.getBoundingClientRect();
        const total = r.height - window.innerHeight;
        const p = Math.min(1, Math.max(0, -r.top / Math.max(1, total)));
        let k = -1; STAGES.forEach((f, i) => { if (f(p)) k = i; });
        if (k !== last) { last = k; apply(k); }
      }
      addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();
      // Clicking the status re-runs the timed version once, for anyone who wants to see it play.
      status.addEventListener('click', () => { removeEventListener('scroll', onScroll); last = -2; reset(); T.slice(0, -2).forEach(([t, f]) => setTimeout(f, t)); setTimeout(() => { hero.classList.add('audit-done'); addEventListener('scroll', onScroll, { passive: true }); }, 8200); });
    }
})();
