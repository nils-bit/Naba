// PlayStation Store search (PS5 / PS4) via the store's public GraphQL persisted query.
const { send, query, getJson } = require('./_util');

const HASH = '4df6284f982e57bec70f23c77e2c219dc792eb19af7fb3d3a81767aa3f1958aa';

function parsePrice(str) {
  if (!str) return null;
  const s = String(str).replace(/ /g, ' ');
  if (/free/i.test(s)) return { amount: 0, currency: null, raw: s };
  const num = s.replace(/[^\d.,]/g, '');
  if (!num) return null;
  // "1 299,00" / "649.00" / "49,99"
  let n = num;
  if (n.includes(',') && n.includes('.')) n = n.lastIndexOf(',') > n.lastIndexOf('.') ? n.replace(/\./g, '').replace(',', '.') : n.replace(/,/g, '');
  else if (n.includes(',')) n = n.replace(',', '.');
  const amount = Number(n);
  if (!Number.isFinite(amount)) return null;
  const cur = /kr/i.test(s) ? 'SEK' : s.includes('€') ? 'EUR' : s.includes('£') ? 'GBP' : s.includes('$') ? 'USD' : null;
  return { amount, currency: cur, raw: s.trim() };
}

module.exports = async (req, res) => {
  const { q, country = 'SE', lang = 'en' } = query(req);
  const term = (q || '').trim().slice(0, 100);
  if (!term) return send(res, 400, { error: 'Missing q' });
  const cc = String(country).toUpperCase().slice(0, 2);
  const lc = String(lang).toLowerCase().slice(0, 2);
  const variables = { countryCode: cc, languageCode: lc, nextCursor: '', pageOffset: 0, pageSize: 24, searchTerm: term };
  const ext = { persistedQuery: { version: 1, sha256Hash: HASH } };
  const url = `https://web.np.playstation.com/api/graphql/v1/op?operationName=getSearchResults&variables=${encodeURIComponent(JSON.stringify(variables))}&extensions=${encodeURIComponent(JSON.stringify(ext))}`;
  try {
    const data = await getJson(url, {
      'content-type': 'application/json',
      'x-psn-store-locale-override': `${lc}-${cc}`,
      'apollographql-client-name': 'web',
    });
    const items = (((data.data || {}).universalSearch || {}).results) || [];
    const results = items
      .filter(p => p.__typename === 'Product' && p.price)
      .map(p => {
        const now = parsePrice(p.price.discountedPrice);
        const base = parsePrice(p.price.basePrice);
        const art = (p.media || []).find(m => m.role === 'MASTER' || m.role === 'GAMEHUB_COVER_ART' || m.role === 'PORTRAIT_BANNER');
        return {
          id: p.id,
          title: p.name,
          type: p.localizedStoreDisplayClassification,
          platforms: p.platforms || [],
          thumb: art ? art.url : null,
          price: now ? now.amount : null,
          retail: base ? base.amount : null,
          currency: now ? now.currency : null,
          raw: now ? now.raw : null,
          discount: p.price.discountText,
          subscription: p.price.isTiedToSubscription || false,
          url: `https://store.playstation.com/${lc}-${cc.toLowerCase()}/product/${p.id}`,
        };
      })
      .filter(p => p.price !== null);
    send(res, 200, { source: 'playstation-store', country: cc, results });
  } catch (e) {
    send(res, 502, { error: String(e.message || e) });
  }
};
