// PC stores via CheapShark (Steam, Epic, GOG, Humble, Fanatical, GMG, Gamesplanet ...). Prices in USD.
const { send, query, getJson } = require('./_util');

const BASE = 'https://www.cheapshark.com/api/1.0';
let storeCache = null;

async function stores() {
  if (!storeCache) {
    const list = await getJson(`${BASE}/stores`);
    storeCache = Object.fromEntries(list.map(s => [s.storeID, { name: s.storeName, active: s.isActive === 1, logo: `https://www.cheapshark.com${s.images.logo}` }]));
  }
  return storeCache;
}

module.exports = async (req, res) => {
  const { q } = query(req);
  const title = (q || '').trim().slice(0, 100);
  if (!title) return send(res, 400, { error: 'Missing q' });
  try {
    const [games, storeMap] = await Promise.all([
      getJson(`${BASE}/games?title=${encodeURIComponent(title)}&limit=8`),
      stores(),
    ]);
    const picked = games.slice(0, 5);
    const detailed = await Promise.all(picked.map(g => getJson(`${BASE}/games?id=${g.gameID}`).catch(() => null)));
    const results = picked.map((g, i) => {
      const d = detailed[i];
      const offers = (d ? d.deals : []).map(deal => {
        const st = storeMap[deal.storeID] || { name: `Store ${deal.storeID}` };
        return {
          store: st.name,
          logo: st.logo,
          price: Number(deal.price),
          retail: Number(deal.retailPrice),
          currency: 'USD',
          url: `https://www.cheapshark.com/redirect?dealID=${deal.dealID}`,
          platform: 'PC',
        };
      }).filter(o => o.price >= 0);
      return {
        id: g.gameID,
        title: g.external,
        thumb: g.thumb,
        steamAppID: g.steamAppID || null,
        lowestEver: d && d.cheapestPriceEver ? { price: Number(d.cheapestPriceEver.price), currency: 'USD', date: d.cheapestPriceEver.date } : null,
        offers,
      };
    });
    send(res, 200, { source: 'cheapshark', results });
  } catch (e) {
    send(res, 502, { error: String(e.message || e) });
  }
};
