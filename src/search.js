// Ricerca prodotti (Google Shopping tramite Serper.dev). Funziona solo se è configurata la chiave SERPER_API_KEY.
const clean = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const httpsOnly = (u) => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : ''; } catch { return ''; } };

export function normalizeResults(data) {
  const items = Array.isArray(data?.shopping) ? data.shopping : [];
  const out = [];
  for (const it of items) {
    const title = clean(it.title, 200);
    const url = httpsOnly(it.link);
    if (!title || !url) continue;
    out.push({ title, url, site: clean(it.source, 60), price: clean(it.price, 30), image: httpsOnly(it.imageUrl) });
    if (out.length >= 20) break;
  }
  return out;
}

export async function searchProducts(query, apiKey, fetchImpl = fetch) {
  const q = clean(query, 100);
  if (q.length < 2) throw new Error('Scrivi cosa cerchi');
  let res;
  try {
    res = await fetchImpl('https://google.serper.dev/shopping', {
      method: 'POST',
      headers: { 'X-API-KEY': apiKey, 'content-type': 'application/json' },
      body: JSON.stringify({ q, gl: 'it', hl: 'it', num: 20 }),
      signal: AbortSignal.timeout(8000),
    });
  } catch { throw new Error('Ricerca non raggiungibile, riprova'); }
  if (!res.ok) throw new Error(res.status === 401 || res.status === 403 ? 'Chiave di ricerca non valida' : 'Ricerca non disponibile ora');
  return normalizeResults(await res.json().catch(() => null));
}
