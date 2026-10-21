// Daily ECB rates (base EUR) via frankfurter, proxied because it has no CORS headers.
const { send, getJson } = require('./_util');
let cache = { at: 0, data: null };
module.exports = async (req, res) => {
  try {
    if (!cache.data || Date.now() - cache.at > 6 * 3600e3) {
      const d = await getJson('https://api.frankfurter.app/latest?from=EUR&to=USD,SEK,GBP');
      cache = { at: Date.now(), data: { EUR: 1, ...d.rates } };
    }
    send(res, 200, cache.data);
  } catch (e) {
    send(res, 200, { EUR: 1, USD: 1.08, SEK: 11.3, GBP: 0.85, fallback: true });
  }
};
