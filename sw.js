/* Emendas Agroecologia — guarda o sistema no aparelho para abrir e lançar sem internet (o que se lança vai pela fila quando a conexão volta).
   Suba VERSAO a cada mudança em js/, css/ ou index.html (o montar.js põe a mesma no ?v= da página). */
const VERSAO = 'ea-v65';
const ARQUIVOS = [
  './',
  'index.html',
  'css/app.css?v=' + VERSAO,
  'js/config.js?v=' + VERSAO,
  'js/aparencia-cedo.js?v=' + VERSAO,
  'js/tudo.js?v=' + VERSAO,
  'js/api-demo.js?v=' + VERSAO,
  'js/vendor/supabase-2.117.2.js',
  'assets/app-192.png',
  'assets/icone.svg',
  'assets/app-apple-180.png',
  'manifest.webmanifest?v=2',
  'assets/fontes/atkinson-hyperlegible-next-latin-400-normal.woff2',
  'assets/fontes/atkinson-hyperlegible-next-latin-600-normal.woff2',
  'assets/fontes/algarismos-bricolage-400.woff2',
  'assets/fontes/algarismos-bricolage-600.woff2',
  'assets/fontes/bricolage-grotesque-latin-600-normal.woff2',
  'assets/fontes/barlow-latin-400-normal.woff2',
  'assets/fontes/barlow-latin-600-normal.woff2',
  'assets/rn-pontos.svg',
  'assets/simbolo-mineiro.svg',
  'assets/simbolo-bonavides.svg'
];
self.addEventListener('install', e =>
  e.waitUntil(
    caches
      .open(VERSAO)
      .then(c => c.addAll(ARQUIVOS.map(u => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  )
);
self.addEventListener('activate', e =>
  e.waitUntil(
    caches
      .keys()
      .then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  )
);
/* só guarda resposta de verdade do próprio site (portal de wi-fi de hotel ou praça redireciona e ficaria no lugar da página) */
const guardar = (req, r) => {
  if (r && r.ok && !r.redirected && r.type === 'basic') {
    const c = r.clone();
    caches.open(VERSAO).then(x => x.put(req, c));
  }
  return r;
};
/* a página só fica guardada se for desta versão: a página de uma versão nova, guardada pelo service worker antigo, pedia arquivos que o
   cache antigo não tem, e sem internet o sistema ficava em "Abrindo…" para sempre (auditoria de 26/12). A página nova fica para o
   service worker novo guardar quando ele se instalar. O config.js não tem versão: guarda como antes. */
const guardarPagina = (req, r) => {
  if (!(r && r.ok && !r.redirected && r.type === 'basic')) return r;
  if (/\/js\/config\.js$/.test(new URL(req.url).pathname)) return guardar(req, r);
  const c = r.clone();
  c.text()
    .then(t => {
      if (t.indexOf('?v=' + VERSAO) >= 0)
        caches.open(VERSAO).then(x => x.put(req, new Response(t, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
    })
    .catch(() => {});
  return r;
};
/* a página: internet com prazo de 3 s (pega versão nova); sem sinal, abre a guardada */
const comPrazo = (req, ms) =>
  new Promise((ok, falha) => {
    let feito = false;
    const t = setTimeout(
      () =>
        caches.match(req).then(r => {
          if (r && !feito) {
            feito = true;
            ok(r);
          }
        }),
      ms
    );
    fetch(req)
      .then(r => {
        clearTimeout(t);
        guardarPagina(req, r);
        if (!feito) {
          feito = true;
          ok(r);
        }
      })
      .catch(() => {
        clearTimeout(t);
        caches.match(req).then(r => {
          if (!feito) {
            feito = true;
            r ? ok(r) : falha();
          }
        });
      });
  });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return; /* o banco (Supabase) passa direto: nunca guarda resposta com dado */
  if (e.request.mode === 'navigate') {
    /* a simulação sem internet não cai no sistema de verdade: avisa (13/12/2026) */
    const sim = /simulacao\.html$/.test(new URL(e.request.url).pathname);
    e.respondWith(
      comPrazo(e.request, sim ? 8000 : 3000).catch(() =>
        sim
          ? caches.match(e.request).then(r => r || new Response('<!doctype html><meta charset="utf-8"><title>Simulação</title><p>A simulação precisa de internet. <a href="./">Voltar ao sistema</a></p>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } }))
          : caches.match('index.html')
      )
    );
    return;
  }
  /* a configuração (endereço e chave do banco) também pela internet primeiro: trocar o config.js sem subir a versão deixava o aparelho
     preso na demonstração (segunda auditoria, 23/11) */
  if (/\/js\/config\.js$/.test(u.pathname)) {
    e.respondWith(comPrazo(e.request, 3000).catch(() => caches.match(e.request)));
    return;
  }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(x => guardar(e.request, x))));
});

/* avisos no celular (04_aparelhos_avisos_posicao.sql + função "avisos"): o servidor manda só { titulo, corpo, tag }, sem nome nem valor.
   Tocar no aviso abre o sistema (ou traz para a frente a janela já aberta). */
self.addEventListener('push', e => {
  let d = {};
  try {
    d = e.data ? e.data.json() : {};
  } catch (x) {
    d = { corpo: e.data ? e.data.text() : '' };
  }
  const op = {
    body: String(d.corpo || '').slice(0, 200),
    icon: 'assets/app-192.png',
    badge: 'assets/app-192.png',
    data: { url: './' },
    lang: 'pt-BR'
  };
  if (d.tag) {
    op.tag = String(d.tag).slice(0, 60);
    op.renotify = true;
  } /* o mesmo assunto troca o aviso anterior em vez de empilhar */
  const titulo = String(d.titulo || 'Emendas Agroecologia').slice(0, 60);
  e.waitUntil(
    self.registration
      .showNotification(titulo, op)
      .then(() => self.clients.matchAll({ type: 'window', includeUncontrolled: true }))
      .then(l => l.forEach(c => c.postMessage({ chegouAviso: true, titulo, corpo: op.body, tag: op.tag || '' })))
  );
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
      const j = l.find(c => c.url.startsWith(self.registration.scope));
      if (j) return j.focus();
      return self.clients.openWindow((e.notification.data && e.notification.data.url) || './');
    })
  );
});
