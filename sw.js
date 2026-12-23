// Fa funzionare la dashboard anche senza rete: i file della pagina restano in memoria.
// Prima si prova la rete (così gli aggiornamenti arrivano subito), poi la copia salvata.
// VERSION la scrive la pubblicazione (codice del commit): ogni versione ha la sua cache.
const VERSION = 'dev';
const VERSIONE = 'giornata-' + VERSION;
const FILE = [
  './',
  './index.html',
  './css/stile.css',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './js/app.js',
  './js/archivio.js',
  './js/azioni.js',
  './js/calendario.js',
  './js/esempio.js',
  './js/fonti.js',
  './js/formato.js',
  './js/modello.js',
  './js/notifiche-abitudini.js',
  './js/nucleo.js',
  './js/routine.js',
  './js/sincro/drive.js',
  './js/sincro/google.js',
  './js/sincro/registro.js',
  './js/sincro/sincro.js',
  './js/spesa.js',
  './js/stato.js',
  './js/studio.js',
  './js/suoni.js',
  './js/timer.js',
  './js/viste/allenamento.js',
  './js/viste/calendario.js',
  './js/viste/oggi.js',
  './js/viste/pasti.js',
  './js/viste/quaderno.js',
  './js/viste/routine.js',
  './js/viste/soldi.js',
  './js/viste/studio.js',
  './js/viste/visioni.js',
  './js/visioni.js',
  './vendor/anime.umd.min.js',
  './fonts/fraunces-latin-600.woff2',
  './fonts/plus-jakarta-sans-latin-variabile.woff2'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSIONE).then(c => c.addAll(FILE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSIONE).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  // solo i file di questa dashboard: Google, Drive e le altre app passano senza toccarli
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location).pathname)) return;
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) { const copia = r.clone(); caches.open(VERSIONE).then(c => c.put(e.request, copia)); }
      return r;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
// tocco sulla notifica del timer: torna sulla sezione Studio
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(l => {
    const c = l.find(x => new URL(x.url).pathname.startsWith(new URL('./', location).pathname));
    return c ? c.focus() : self.clients.openWindow(new URL('./', location).href + '#studio');
  }));
});
