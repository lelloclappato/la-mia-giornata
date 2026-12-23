/* La mia giornata: avvio della pagina, schede in alto, stile e aggiornamento dei dati.
   Ogni sezione sta in js/viste/. Movimento: molle senza rimbalzo per tutto, un filo di rimbalzo solo quando
   una spunta viene messa. Ogni movimento parte dal valore attuale sullo schermo, quindi si può interrompere. */
import { $, $$, animate, stagger, molla, mollaViva, durata, fermo, modoEsempio, q, esc } from './nucleo.js';
import * as F from './fonti.js';
import * as A from './archivio.js';
import { S, ricalcola, cambiato, quandoCambia } from './stato.js';
import { chiaveGiorno } from './modello.js';
import * as Oggi from './viste/oggi.js';
import * as Calendario from './viste/calendario.js';
import * as Studio from './viste/studio.js';
import * as Pasti from './viste/pasti.js';
import * as Routine from './viste/routine.js';
import * as Allenamento from './viste/allenamento.js';
import * as Quaderno from './viste/quaderno.js';
import * as Soldi from './viste/soldi.js';

const radice = document.documentElement;
const VISTE = { oggi: Oggi, calendario: Calendario, studio: Studio, pasti: Pasti, routine: Routine, allenamento: Allenamento, quaderno: Quaderno, soldi: Soldi };
let vista = 'oggi';
const statoDrive = { fase: modoEsempio ? 'esempio' : 'attesa', ora: null, errore: '' };

/* ---------- Ridisegno: solo la sezione che si vede ---------- */
// Se stai scrivendo in un campo che il ridisegno cancellerebbe, si aspetta che tu abbia finito.
let inAttesa = false;
const scrivendo = () => { const a = document.activeElement; return !!(a && a.matches('input,textarea,select') && a.closest('[data-fragile]')); };
function disegna(da) {
  if (scrivendo() && !da) { inAttesa = true; return; }
  if (VISTE[vista].disegna) VISTE[vista].disegna(da);
}
quandoCambia(disegna);
document.addEventListener('focusout', () => { if (inAttesa) setTimeout(() => { if (!scrivendo()) { inAttesa = false; disegna(null); } }, 0); });

/* ---------- Fonti: da dove arrivano i dati ---------- */
function disegnaFonti() {
  const el = $('#fonti'), daUnire = Object.keys(F.APP).filter(F.soloLettura);
  const ora = statoDrive.ora ? statoDrive.ora.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) : '';
  let testo, bottone = '';
  if (statoDrive.fase === 'esempio') testo = 'Dati di esempio: niente viene salvato';
  else if (statoDrive.fase === 'collegato') {
    testo = `Dati da questo dispositivo e da Google Drive${F.accesso.email() ? ` (${esc(F.accesso.email())})` : ''}${ora ? ` · aggiornati alle ${ora}` : ''}`;
    bottone = '<button class="bottone" id="aggiorna">Aggiorna</button>';
  } else if (statoDrive.fase === 'in-corso') testo = 'Aggiorno i dati con Google Drive…';
  else {
    testo = 'Dati di questo dispositivo. Collega Google per vedere gli stessi dati su telefono e computer';
    bottone = '<button class="bottone" id="collega">Collega Google</button>';
  }
  el.innerHTML = `<p>${testo}${daUnire.map(id => `<br>Per modificare da qui i dati di <a href="${F.APP[id].url}">${esc(F.APP[id].nome)}</a> aprila una volta su questo dispositivo: deve unirli con quelli dell’account`).join('')}${statoDrive.errore ? `<br><span class="errore">${esc(statoDrive.errore)}</span>` : ''}</p>${bottone}`;
  const c = $('#collega', el), a = $('#aggiorna', el);
  if (c) c.addEventListener('click', async () => {
    try { await F.accesso.token({ interattivo: true }); await caricaDaDrive(); }
    catch (e) { statoDrive.errore = e.message; disegnaFonti(); }
  });
  if (a) a.addEventListener('click', () => ricarica(true));
}

async function caricaDaDrive() {
  if (modoEsempio || !F.accesso.valido()) { if (!modoEsempio) statoDrive.fase = 'spento'; disegnaFonti(); return; }
  statoDrive.fase = 'in-corso'; disegnaFonti();
  const r = await F.daDrive();
  if (!r) { statoDrive.fase = 'spento'; disegnaFonti(); return; }
  S.fonti = { ...F.locali(), ...r.dati };
  // l'accesso può scadere proprio durante la lettura: allora si propone di ricollegarsi
  const scaduto = !F.accesso.valido();
  statoDrive.fase = scaduto ? 'spento' : 'collegato'; statoDrive.ora = new Date(); statoDrive.errore = scaduto ? 'Il collegamento a Google è scaduto.' : r.errore;
  aggiornaDaFuori();
  disegnaFonti();
}

/* ---------- Dati cambiati altrove: un'app in un'altra finestra, un altro dispositivo ---------- */
function aggiornaDaFuori() {
  A.riallinea();
  cambiato();
}
let foto = '';
function rileggi() {
  if (modoEsempio) return;
  // si ridisegna solo se qualcosa è cambiato davvero
  const adesso = [A.CHIAVE, ...Object.values(F.APP).map(a => a.chiave)].map(k => localStorage.getItem(k)).join('\u0000');
  if (adesso === foto) return;
  foto = adesso;
  const nuovi = F.locali();
  // le app che qui si possono solo leggere tengono l'anteprima già unita con l'account
  for (const id of Object.keys(nuovi)) if (F.soloLettura(id) && S.fonti[id]) nuovi[id] = S.fonti[id];
  S.fonti = nuovi;
  aggiornaDaFuori();
}
window.addEventListener('storage', e => { if (e.key === A.CHIAVE || Object.values(F.APP).some(a => a.chiave === e.key)) rileggi(); });
if (A.sincro) A.sincro.ascolta(s => { if (s.fase === 'pronto') rileggi(); });

// tornando sulla pagina si rileggono i dati; con Drive al massimo una volta al minuto
let ultimaLettura = Date.now();
function ricarica(forza) {
  if (modoEsempio) return;
  rileggi();
  if (!forza && Date.now() - ultimaLettura < 60000) return;
  ultimaLettura = Date.now();
  caricaDaDrive();
  if (A.sincro) A.sincro.sincronizza();
  if (Calendario.calendarioValido()) Calendario.aggiornaEventi();
}
// passata la mezzanotte la pagina riparte sul giorno nuovo, se non stai scrivendo
function nuovoGiorno() {
  if (chiaveGiorno(new Date()) === chiaveGiorno(S.oggi)) return false;
  const a = document.activeElement;
  if ((a && a.matches('input,textarea')) || $('dialog[open]')) return false;
  Quaderno.salvaTutto();
  location.reload();
  return true;
}
setInterval(nuovoGiorno, 60000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (!nuovoGiorno()) ricarica(false); } else Quaderno.salvaTutto(); });
window.addEventListener('pageshow', e => { if (e.persisted) ricarica(false); });
window.addEventListener('pagehide', () => Quaderno.salvaTutto());

/* ---------- Schede in alto: la pillola scorre e il testo cambia colore mentre passa ---------- */
const fila = $('#schede');
const copia = $('#schede-attiva');
$$('button', fila).forEach(b => { const s = document.createElement('span'); s.textContent = b.textContent; copia.append(s); });
const taglio = { l: 0, r: 0 };
const posa = () => { copia.style.clipPath = `inset(0 ${taglio.r}px 0 ${taglio.l}px round 999px)`; };
function vaiA(btn, subito) {
  copia.style.left = fila.offsetLeft + 'px';
  copia.style.top = fila.offsetTop + 'px';
  const L = btn.offsetLeft, W = btn.offsetWidth, tot = fila.scrollWidth;
  if (subito || fermo) { taglio.l = L; taglio.r = tot - L - W; posa(); return; }
  animate(taglio, { l: L, r: tot - L - W, ease: molla, duration: 420, onUpdate: posa, onComplete: posa });
}
function mostraVista(id) {
  Quaderno.salvaTutto();
  vista = id;
  $$('main > .vista').forEach(v => { v.hidden = v.id !== `vista-${id}`; });
  (VISTE[id].mostra || VISTE[id].disegna)();
  animate(`#vista-${id}`, { opacity: [0, 1], translateY: [8, 0], ease: molla, duration: durata(360), onComplete: () => { $(`#vista-${id}`).style.transform = ''; } });
  history.replaceState(null, '', id === 'oggi' ? location.pathname + location.search : '#' + id);
}
function vaiVista(id) {
  const b = $(`button[data-vista="${id}"]`, fila);
  if (!b || id === vista) return;
  $$('button', fila).forEach(x => x.removeAttribute('aria-current'));
  b.setAttribute('aria-current', 'page');
  vaiA(b);
  b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: fermo ? 'auto' : 'smooth' });
  mostraVista(id);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-vista],[data-vai]');
  if (b) { vaiVista(b.dataset.vista || b.dataset.vai); if (b.dataset.vai) scrollTo({ top: 0 }); return; }
  if (e.target.closest('[data-collega-calendario]')) Calendario.collegaCalendario();
});
const avviaSchede = () => vaiA($('[aria-current="page"]', fila), true);

/* ---------- Stile e tema ---------- */
const COLORI_BARRA = { 'morbido-chiaro': '#ebebee', 'morbido-scuro': '#0e0e11', 'vetro-chiaro': '#efe2d3', 'vetro-scuro': '#1f1610' };
const meta = $('meta[name="theme-color"]');
const selettore = $('.selettore'), cursore = $('#cursore-stile');
const posCursore = { x: 0, w: 0 };
function segnaStile(subito) {
  $$('button', selettore).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.stile === radice.dataset.stile)));
  const b = $(`button[data-stile="${radice.dataset.stile}"]`, selettore);
  const metti = () => { cursore.style.transform = `translateX(${posCursore.x}px)`; cursore.style.width = posCursore.w + 'px'; };
  if (subito || fermo) { posCursore.x = b.offsetLeft - 4; posCursore.w = b.offsetWidth; metti(); return; }
  animate(posCursore, { x: b.offsetLeft - 4, w: b.offsetWidth, ease: molla, duration: 380, onUpdate: metti });
}
function applica(cambio) {
  const fai = () => {
    cambio();
    localStorage.setItem('dashboard-stile', radice.dataset.stile);
    localStorage.setItem('dashboard-tema', radice.dataset.tema);
    meta.content = COLORI_BARRA[`${radice.dataset.stile}-${radice.dataset.tema}`];
    segnaStile();
  };
  if (document.startViewTransition && !fermo) document.startViewTransition(fai); else fai();
}
$$('button', selettore).forEach(b => b.addEventListener('click', () => {
  if (radice.dataset.stile !== b.dataset.stile) applica(() => { radice.dataset.stile = b.dataset.stile; });
}));
$('#tema').addEventListener('click', () => applica(() => { radice.dataset.tema = radice.dataset.tema === 'scuro' ? 'chiaro' : 'scuro'; }));
meta.content = COLORI_BARRA[`${radice.dataset.stile}-${radice.dataset.tema}`];

/* ---------- Avvio ---------- */
ricalcola();
for (const v of Object.values(VISTE)) if (v.avvia) v.avvia();
Oggi.disegna();
avviaSchede(); segnaStile(true);
document.fonts.ready.then(() => { avviaSchede(); segnaStile(true); });
addEventListener('resize', () => { avviaSchede(); segnaStile(true); });
disegnaFonti();

// Entrata: una sola, breve, dall'alto verso il basso; poi barre e spunte si riempiono
if (radice.classList.contains('entra')) {
  animate('[data-entra]', { opacity: [0, 1], translateY: [12, 0], ease: molla, duration: 520, delay: stagger(35) });
  $$('#vista-oggi .barretta i, #vista-oggi .avanza i').forEach((b, i) => animate(b, { scaleX: [0, +b.dataset.quota], ease: molla, duration: 900, delay: 380 + i * 40 }));
  const segni = $$('#vista-oggi .voce.fatta');
  if (segni.length) {
    animate(segni.map(v => $('.riempi', v)), { scale: [0, 1], ease: mollaViva, duration: 380, delay: stagger(30, { start: 300 }) });
    animate(segni.map(v => $('.spunta path', v)), { strokeDashoffset: [24, 0], ease: 'out(3)', duration: 260, delay: stagger(30, { start: 390 }) });
  }
}
caricaDaDrive();
if (A.sincro) A.sincro.sincronizza();
// il calendario si aggiorna da solo se il collegamento di Google è ancora valido
if (!modoEsempio && Calendario.calendarioValido()) Calendario.aggiornaEventi();
// link diretto a una scheda (es. .../#calendario)
const daLink = location.hash.slice(1);
if (VISTE[daLink]) vaiVista(daLink);
addEventListener('hashchange', () => { const id = location.hash.slice(1) || 'oggi'; if (VISTE[id]) vaiVista(id); });

// Installabile come app (funziona anche senza rete con i dati già salvati)
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
