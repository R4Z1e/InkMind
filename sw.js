/* Inkmind — service worker
   - /_blob/<id>: imagens enviadas, do cache ou do Firestore (via a página aberta)
   - app instalável: index.html pela rede primeiro (cai no cache sem internet); arquivos do app no cache, atualizando em segundo plano */
const CACHE = 'ink-blobs-v1';
const APP = 'ink-app-v58';
const SHELL = ['./', 'index.html', 'inkmind-fb.js', 'js/lib/purify.min.js', 'manifest.webmanifest', 'css/inkmind.css?v=58', 'js/00-pena.js?v=58', 'js/01-base.js?v=58', 'js/02-estante.js?v=58', 'js/03-editor.js?v=58', 'js/04-mesa.js?v=58', 'js/05-mesa-extras.js?v=58', 'js/06-aparencia.js?v=58', 'js/07-mestre.js?v=58', 'js/08-tela-de-jogo.js?v=58', 'js/09-combate.js?v=58', 'js/10-aprender.js?v=58', 'js/11-mecanicas.js?v=58', 'js/12-backup.js?v=58', 'js/13-escrita-organizar.js?v=58', 'js/14-paginacao.js?v=58', 'js/15-menus.js?v=58', 'js/16-ferramentas-word.js?v=58', 'js/17-online.js?v=58', 'js/18-site-publico.js?v=58', 'js/19-mapa-secreto.js?v=58', 'js/20-painel-mover.js?v=58', 'js/21-coautoria.js?v=58', 'js/22-economia.js?v=58', 'js/23-celular-dados.js?v=58', 'js/24-livro-rpg.js?v=58', 'js/25-dicionario.js?v=58', 'js/26-revisor.js?v=58', 'js/lib/spell-worker.js?v=58', 'js/27-relatos.js?v=58', 'js/28-zoom.js?v=58', 'js/29-telao.js?v=58', 'js/30-rotulo.js?v=58', 'js/31-previa-celular.js?v=58', 'js/32-modificacoes.js?v=58', 'js/33-lojas.js?v=58', 'js/34-cyberpunk.js?v=58', 'js/35-offline.js?v=58', 'js/36-layout.js?v=58', 'js/37-layout-modelos.js?v=58', 'js/38-layout-editor.js?v=58', 'js/39-apresentacao.js?v=58', 'js/40-ambientes.js?v=58', 'js/41-icones.js?v=58', 'js/42-descobrir.js?v=58', 'js/43-painel.js?v=58', 'js/44-leitor.js?v=58', 'js/45-estudio.js?v=58', 'js/46-contexto.js?v=58', 'js/47-mundos.js?v=58', 'js/48-comunidade.js?v=58', 'js/49-rpg.js?v=58', 'js/50-carregar.js?v=58', 'js/51-sincronia.js?v=58', 'js/52-do-livro-a-mesa.js?v=58', 'js/53-celular.js?v=58','js/54-seriado.js?v=58','js/55-publicar.js?v=58','js/56-inkbook.js?v=58','js/57-leitura.js?v=58','js/58-livraria.js?v=58','js/59-vinhetas.js?v=58','css/fontes.css?v=58','fonts/ornamentos-1.woff2','fonts/ornamentos-2.woff2','fonts/ornamentos-3.woff2','fonts/literata-l400.woff2','fonts/literata-l700.woff2','fonts/literata-l400i.woff2','img/g-aventura.svg','img/g-drama.svg','img/g-fantasia.svg','img/g-ficcao.svg','img/g-historico.svg','img/g-misterio.svg','img/g-outro.svg','img/g-poesia.svg','img/g-romance.svg','img/g-suspense.svg','img/g-terror.svg','img/papel.webp','img/papel-velho.webp', 'js/99-inicio.js?v=58', 'img/icon-192.png', 'img/wordmark.webp', 'img/logo.webp', 'img/mark.webp', 'img/wm-word.webp', 'img/faixa.webp', 'img/pena.webp', 'img/pena-nome.webp'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(APP).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))));
});
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('ink-app-') && k !== APP) await caches.delete(k);
  await self.clients.claim();
})()));

function ask(client, id) {
  return new Promise(res => {
    const ch = new MessageChannel(); const t = setTimeout(() => res(null), 15000);
    ch.port1.onmessage = e => { clearTimeout(t); res(e.data); };
    client.postMessage({ t: 'ink-blob', id }, [ch.port2]);
  });
}
async function serveBlob(e, id) {
  const key = self.location.origin + '/_blob/' + id;
  const c = await caches.open(CACHE);
  const hit = await c.match(key);
  if (hit) return hit;
  let client = e.clientId ? await self.clients.get(e.clientId) : null;
  if (!client) client = (await self.clients.matchAll({ type: 'window' }))[0];
  if (!client) return new Response('', { status: 404 });
  const r = await ask(client, id);
  if (!r || !r.ok) return new Response('', { status: 404 });
  const resp = new Response(new Blob([r.buf], { type: r.type }), { headers: { 'Content-Type': r.type, 'Cache-Control': 'max-age=31536000' } });
  try { await c.put(key, resp.clone()); } catch {}
  return resp;
}
// rede primeiro, mas sem ficar preso: sem internet (ou internet ruim por mais de 3,5 s) usa a cópia guardada
async function networkFirst(req) {
  const c = await caches.open(APP);
  const cached = () => c.match(req, { ignoreSearch: true }).then(h => h || (req.mode === 'navigate' ? c.match('index.html').then(i => i || c.match('./')) : null));
  const net = fetch(req).then(r => { if (r && r.ok) c.put(req, r.clone()).catch(() => {}); return r; });
  try {
    const slow = new Promise(res => setTimeout(() => res('slow'), 3500));
    const r = await Promise.race([net, slow]);
    if (r !== 'slow') return r;
    const h = await cached(); if (h) return h;
    return await net;
  } catch { return (await cached()) || new Response('Sem conexão', { status: 503 }); }
}
// bibliotecas e fontes de fora (Word, PDF, fontes…): guarda na primeira vez e usa a cópia depois
const LIBS = 'ink-libs-v1';
async function cacheFirstCross(e, req) {
  const c = await caches.open(LIBS);
  const hit = await c.match(req);
  if (hit) return hit;
  try { const r = await fetch(req); if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()).catch(() => {}); return r; }
  catch { return new Response('', { status: 504 }); }
}
async function staleWhileRevalidate(e, req) {
  const c = await caches.open(APP);
  const hit = await c.match(req);
  const net = fetch(req).then(r => { if (r && r.ok) c.put(req, r.clone()).catch(() => {}); return r; }).catch(() => null);
  if (hit) { e.waitUntil(net); return hit; }
  return (await net) || new Response('', { status: 504 });
}
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== self.location.origin) {
    if (/^(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com|unpkg\.com)$/.test(u.hostname)) e.respondWith(cacheFirstCross(e, req));
    return;
  }
  const m = /\/_blob\/([A-Za-z0-9_-]+)$/.exec(u.pathname);
  if (m) { e.respondWith(serveBlob(e, m[1])); return; }
  if (req.mode === 'navigate' || /\/(index\.html)?$/.test(u.pathname)) { e.respondWith(networkFirst(req)); return; }
  if (/\.(js|css)$/.test(u.pathname)) { e.respondWith(networkFirst(req)); return; }   // código: sempre a versão nova quando há internet
  if (/\.(webp|png|svg|webmanifest|woff2?)$/.test(u.pathname)) e.respondWith(staleWhileRevalidate(e, req));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => { const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); if (cs[0]) return cs[0].focus(); return self.clients.openWindow('./'); })());
});
