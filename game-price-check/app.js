(() => {
  const $ = s => document.querySelector(s);
  const form = $('#search'), input = $('#q'), status = $('#status'), results = $('#results');
  const currencySel = $('#currency'), regionSel = $('#region');
  const REGION_LANG = { SE: 'en', GB: 'en', DE: 'de', US: 'en' };
  const KEY_STORES = new Set(['Fanatical', 'Humble Store', 'GreenManGaming', 'Gamesplanet', 'GameBillet', 'WinGameStore', 'IndieGala', 'Gamesload', 'GamersGate', 'DreamGame', 'Voidu', 'AllYouPlay', '2Game']);
  const NICE = { GreenManGaming: 'Green Man Gaming', 'Humble Store': 'Humble', 'Epic Games Store': 'Epic Games' };
  let rates = null; // base EUR

  try { currencySel.value = localStorage.getItem('gpc-cur') || 'SEK'; regionSel.value = localStorage.getItem('gpc-region') || 'SE'; } catch {}
  currencySel.onchange = () => { try { localStorage.setItem('gpc-cur', currencySel.value); } catch {} rerender(); };
  regionSel.onchange = () => { try { localStorage.setItem('gpc-region', regionSel.value); } catch {} if (lastQuery) search(lastQuery); };

  async function loadRates() {
    if (rates) return rates;
    try {
      const r = await fetch('/api/rates');
      rates = await r.json();
    } catch { rates = { EUR: 1, USD: 1.08, SEK: 11.3, GBP: 0.85 }; }
    return rates;
  }
  const convert = (amount, from, to) => (!from || from === to) ? amount : amount / rates[from] * rates[to];
  const fmt = (amount, cur) => new Intl.NumberFormat(undefined, { style: 'currency', currency: cur, maximumFractionDigits: amount >= 100 ? 0 : 2 }).format(amount);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => s.toLowerCase().replace(/ps4 & ps5|ps5|ps4|standard edition|™|®/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

  let lastQuery = '', lastData = null, filter = 'all';
  const filtersEl = $('#filters');
  filtersEl.onclick = e => { const b = e.target.closest('button'); if (!b) return; filter = b.dataset.f; filtersEl.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); rerender(); };
  const matches = o => filter === 'all' || (filter === 'key' && o.kind === 'key') || (filter === 'ps' && o.kind === 'ps') || (filter === 'steam' && o.store === 'Steam') || (filter === 'epic' && o.store === 'Epic Games Store');

  form.onsubmit = e => { e.preventDefault(); search(input.value.trim()); };
  $('#suggestions').onclick = e => { const b = e.target.closest('button'); if (b) { input.value = b.dataset.q; search(b.dataset.q); } };

  async function search(q) {
    if (q.length < 2) return;
    lastQuery = q;
    history.replaceState(null, '', `?q=${encodeURIComponent(q)}`);
    status.hidden = false; status.className = 'status';
    status.innerHTML = `<span class="spinner"></span>Checking stores for “${esc(q)}”…`;
    results.innerHTML = '';
    const region = regionSel.value;
    try {
      const [pc, ps] = await Promise.all([
        fetch(`/api/pc?q=${encodeURIComponent(q)}`).then(r => r.json()),
        fetch(`/api/ps?q=${encodeURIComponent(q)}&country=${region}&lang=${REGION_LANG[region] || 'en'}`).then(r => r.json()).catch(() => ({ results: [] })),
        loadRates(),
      ]);
      if (pc.error) throw new Error(pc.error);
      lastData = merge(pc.results || [], ps.results || [], q);
      if (!lastData.length) { status.className = 'status'; status.textContent = `No store has “${q}”. Try a shorter title.`; return; }
      status.hidden = true; filtersEl.hidden = false;
      rerender();
    } catch (e) {
      status.className = 'status error';
      status.textContent = `Could not fetch prices: ${e.message}`;
    }
  }

  // Group PC games and PlayStation products under one title where names match.
  function merge(pcGames, psProducts, q) {
    const groups = pcGames.map(g => ({ key: norm(g.title), title: g.title, thumb: g.thumb, lowestEver: g.lowestEver, offers: g.offers.map(o => ({ ...o, kind: KEY_STORES.has(o.store) ? 'key' : 'pc' })) }));
    const words = norm(q).split(' ').filter(Boolean);
    for (const p of psProducts) {
      if (p.type && !/full game|game bundle|spel/i.test(p.type)) continue;
      const k = norm(p.title);
      if (!words.every(w => k.includes(w))) continue;
      let g = groups.find(x => x.key === k || k.startsWith(x.key) && k.length - x.key.length < 12);
      const offer = { store: 'PlayStation Store', logo: null, price: p.price, retail: p.retail, currency: p.currency || 'SEK', url: p.url, platform: p.platforms.join(' / ') || 'PS5', kind: 'ps', note: p.subscription ? 'PS Plus price' : p.discount, title: p.title };
      if (g) g.offers.push(offer);
      else groups.push({ key: k, title: p.title, thumb: p.thumb, lowestEver: null, offers: [offer] });
    }
    const nq = norm(q);
    groups.sort((a, b) => (b.key === nq) - (a.key === nq) || b.offers.length - a.offers.length);
    return groups.filter(g => g.offers.length);
  }

  function rerender() {
    if (!lastData) return;
    const cur = currencySel.value;
    const shown = lastData.map(g => ({ ...g, offers: g.offers.filter(matches) })).filter(g => g.offers.length);
    results.innerHTML = shown.length ? shown.map(g => renderGame(g, cur)).join('') : '<p class="status">No offers of that kind for this game.</p>';
    results.querySelectorAll('.more button').forEach(b => b.onclick = () => { b.closest('.game').classList.add('open'); b.remove(); });
  }

  function renderGame(g, cur) {
    const offers = g.offers.map(o => ({ ...o, conv: convert(o.price, o.currency, cur) })).sort((a, b) => a.conv - b.conv);
    const best = offers[0];
    const rows = offers.map((o, i) => {
      const save = o.retail > o.price ? Math.round((1 - o.price / o.retail) * 100) : 0;
      const tag = o.kind === 'ps' ? `<span class="tag ps">${esc(o.platform)}</span>` : o.kind === 'key' ? `<span class="tag key">Steam key</span>` : `<span class="tag">${o.store === 'Steam' ? 'Steam' : o.store === 'Epic Games Store' ? 'Epic' : 'PC'}</span>`;
      return `<tr class="${i === 0 ? 'win' : ''} ${i >= 6 ? 'extra' : ''}">
        <td><div class="store">${o.logo ? `<img src="${esc(o.logo)}" alt="">` : `<span class="store-dot" style="width:22px;height:22px;border-radius:6px;background:var(--ps);display:inline-block"></span>`}
          <span>${esc(NICE[o.store] || o.store)}${tag}${o.note ? `<span class="tag">${esc(o.note)}</span>` : ''}</span></div></td>
        <td class="num"><strong>${fmt(o.conv, cur)}</strong>${o.currency !== cur ? `<span class="orig">${fmt(o.price, o.currency)}</span>` : ''}</td>
        <td class="num">${save ? `<span class="was">${fmt(convert(o.retail, o.currency, cur), cur)}</span> <span class="save">−${save}%</span>` : ''}</td>
        <td class="num"><a class="buy" href="${esc(o.url)}" target="_blank" rel="noopener nofollow">Go to store ↗</a></td>
      </tr>`;
    }).join('');
    const extra = offers.length - 6;
    return `<article class="game">
      <div class="game-head">
        ${g.thumb ? `<img src="${esc(g.thumb)}" alt="">` : ''}
        <h2>${esc(g.title)}</h2>
        <div class="best"><small>Cheapest</small><strong>${fmt(best.conv, cur)}</strong><span>${esc(NICE[best.store] || best.store)} · ${esc(best.platform)}</span></div>
        ${g.lowestEver ? `<div class="lowest">Lowest PC price ever: ${fmt(convert(g.lowestEver.price, 'USD', cur), cur)} (${new Date(g.lowestEver.date * 1000).toLocaleDateString()})</div>` : ''}
      </div>
      <table><thead><tr><th>Store</th><th class="num">Price</th><th class="num">Was</th><th></th></tr></thead><tbody>${rows}</tbody></table>
      ${extra > 0 ? `<div class="more"><button type="button">Show ${extra} more stores</button></div>` : ''}
    </article>`;
  }

  const style = document.createElement('style');
  style.textContent = '.game:not(.open) tr.extra{display:none}';
  document.head.appendChild(style);

  const initial = new URLSearchParams(location.search).get('q');
  if (initial) { input.value = initial; search(initial); }
})();
