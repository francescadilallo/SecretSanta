import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeResults, searchProducts } from '../src/search.js';

const sample = { shopping: [
  { title: '  Cuffie   Sony ', source: 'Amazon.it', price: '€ 279,00', link: 'https://shop.example/p1', imageUrl: 'https://img.example/1.jpg' },
  { title: 'Senza link', source: 'X' },
  { title: 'Link http', link: 'http://insecure.example/x', price: '1 €' },
  { title: 'javascript', link: 'javascript:alert(1)' },
  { title: 'Immagine strana', link: 'https://shop.example/p2', imageUrl: 'javascript:alert(1)' },
] };

test('normalizeResults: pulisce, scarta link non https e immagini pericolose', () => {
  const r = normalizeResults(sample);
  assert.equal(r.length, 2);
  assert.equal(r[0].title, 'Cuffie Sony');
  assert.equal(r[0].price, '€ 279,00');
  assert.equal(r[1].image, '');
  assert.deepEqual(normalizeResults(null), []);
});

test('searchProducts: chiama Serper con chiave e query, gestisce errori', async () => {
  let seen;
  const ok = async (url, init) => { seen = { url, init }; return new Response(JSON.stringify(sample), { status: 200 }); };
  const r = await searchProducts('cuffie', 'KEY', ok);
  assert.equal(r.length, 2);
  assert.equal(seen.url, 'https://google.serper.dev/shopping');
  assert.equal(seen.init.headers['X-API-KEY'], 'KEY');
  assert.equal(JSON.parse(seen.init.body).q, 'cuffie');
  await assert.rejects(() => searchProducts('c', 'KEY', ok), /cosa cerchi/);
  await assert.rejects(() => searchProducts('cuffie', 'K', async () => new Response('', { status: 403 })), /non valida/);
  await assert.rejects(() => searchProducts('cuffie', 'K', async () => { throw new Error('x'); }), /raggiungibile/);
});
