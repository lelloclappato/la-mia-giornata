// LE AZIONI: come si modificano i dati delle app. Funzioni pure sui dati (d), con le stesse regole delle app:
// se un'app cambia una regola, va cambiata anche qui. Si provano in tests/azioni.test.mjs.
import { chiaveGiorno } from './modello.js';

const tondo = n => Math.round((Number(n) || 0) * 100) / 100;

/* ---------- Le mie abitudini (js/dati.js: setVal, setJournal) ---------- */
export function segnaAbitudine(d, id, k, valore) {
  const v = Math.max(0, tondo(valore));
  if (!d.logs[k]) d.logs[k] = {};
  if (v === 0) { delete d.logs[k][id]; if (!Object.keys(d.logs[k]).length) delete d.logs[k]; }
  else d.logs[k][id] = v;
}
export function segnaDiario(d, k, campo, v) {
  if (!d.journal || typeof d.journal !== 'object') d.journal = {};
  const g = { ...(d.journal[k] || {}) };
  if (v === null || v === '' || v === undefined) delete g[campo]; else g[campo] = v;
  if (Object.keys(g).length) d.journal[k] = g; else delete d.journal[k];
}

/* ---------- Hexis (js/app.js: spunta, timerDopoSpunta, fineSeCompleto) ---------- */
const chiusa = v => !!v.saltato || (v.serie.length > 0 && v.serie.every(s => s.fatta));
function spunta(s, fatta) {
  s.fatta = fatta;
  if (!fatta) return;
  // segnata senza scrivere niente: vale il carico in programma (e le ripetizioni, se erano fisse)
  if ((s.kg ?? null) === null && (s.kgTarget ?? null) !== null) s.kg = s.kgTarget;
  if ((s.rip ?? null) === null && (s.ripMin ?? null) !== null && s.ripMin === s.ripMax) s.rip = s.ripMin;
}
// Il cronometro dell'allenamento parte alla prima serie (solo nell'ultima settimana) e si ferma quando tutto è chiuso.
function cronometro(d, voce, adesso) {
  if (!Array.isArray(d.sessioni)) d.sessioni = [];
  const { settimana, giorno } = voce;
  const ultima = Math.max(...d.programma.map(v => v.settimana));
  let x = d.sessioni.find(s => s.settimana === settimana && s.giorno === giorno);
  if (!x && settimana === ultima) d.sessioni.push(x = { settimana, giorno, inizio: adesso, fine: null });
  if (x && x.fine === null && d.programma.filter(v => v.settimana === settimana && v.giorno === giorno).every(chiusa)) x.fine = Math.max(adesso, x.inizio);
}
export function segnaSerie(d, voceId, i, fatta, adesso = Date.now()) {
  const voce = d.programma.find(v => v.id === voceId);
  if (!voce || !voce.serie[i]) return;
  spunta(voce.serie[i], fatta);
  if (fatta) cronometro(d, voce, adesso);
}
export function segnaEsercizio(d, voceId, fatta, adesso = Date.now()) {
  const voce = d.programma.find(v => v.id === voceId);
  if (!voce) return;
  if (!fatta) voce.saltato = false;
  for (const s of voce.serie) if (s.fatta !== fatta) spunta(s, fatta);
  if (fatta) cronometro(d, voce, adesso);
}
export function scriviSerie(d, voceId, i, campo, valore) {
  const voce = d.programma.find(v => v.id === voceId);
  if (voce && voce.serie[i] && ['kg', 'rip', 'rir'].includes(campo)) voce.serie[i][campo] = valore;
}
export function saltaEsercizio(d, voceId, salta, adesso = Date.now()) {
  const voce = d.programma.find(v => v.id === voceId);
  if (!voce) return;
  voce.saltato = salta;
  const x = (d.sessioni || []).find(s => s.settimana === voce.settimana && s.giorno === voce.giorno);
  if (salta && x && x.fine === null) cronometro(d, voce, adesso);
}
export function notaEsercizio(d, voceId, testo) {
  const voce = d.programma.find(v => v.id === voceId);
  if (voce) voce.notaAtleta = String(testo || '').slice(0, 500);
}

/* ---------- Le mie finanze (app.js: ricalcolaSaldi, addTx, removeTx) ---------- */
// Saldo di un conto = saldo di partenza + entrate − uscite dei suoi movimenti.
export function ricalcolaSaldi(d) {
  d.accounts = (d.accounts || []).map(a => {
    const somma = (d.transactions || []).reduce((t, m) => (m.accountId === a.id ? t + (m.type === 'entrata' ? 1 : -1) * (Number(m.amount) || 0) : t), 0);
    const inizio = typeof a.startBalance === 'number' ? a.startBalance : tondo((Number(a.balance) || 0) - somma);
    return { ...a, startBalance: inizio, balance: tondo(inizio + somma) };
  });
}
let ultimoId = 0;
export function aggiungiMovimento(d, { tipo, importo, categoria, data, nota = '', conto = null }) {
  ricalcolaSaldi(d); // prima di aggiungere: così un conto senza saldo di partenza lo ricava dal saldo attuale
  const id = Math.max(Date.now() * 1000, ultimoId + 1);
  ultimoId = id;
  d.transactions = [...d.transactions, { id, category: categoria, amount: tondo(importo), type: tipo, date: data, note: nota, accountId: conto }];
  ricalcolaSaldi(d);
  return id;
}
export function cambiaMovimento(d, id, { tipo, importo, categoria, data, nota = '', conto = null }) {
  ricalcolaSaldi(d);
  d.transactions = d.transactions.map(t => (String(t.id) === String(id) ? { ...t, category: categoria, amount: tondo(importo), type: tipo, date: data, note: nota, accountId: conto } : t));
  ricalcolaSaldi(d);
}
export function togliMovimento(d, id) {
  ricalcolaSaldi(d);
  d.transactions = d.transactions.filter(t => String(t.id) !== String(id));
  ricalcolaSaldi(d);
}

/* ---------- I miei libri (js/dati.js: aggiornaPagina) ---------- */
// "Sono arrivato a pagina N". Restituisce true se il libro è finito (lo stato lo si cambia nell'app).
export function segnaPagina(d, libroId, nuova, uid, oggi = new Date()) {
  const l = d.libri.find(x => x.id === libroId);
  if (!l) return false;
  if (!Array.isArray(d.letture)) d.letture = [];
  const g = chiaveGiorno(oggi), prima = Number(l.pagina) || 0;
  if (l.pagine) nuova = Math.min(nuova, l.pagine);
  nuova = Math.max(0, Math.round(nuova));
  if (nuova > prima) {
    // le pagine già nel diario di questa lettura non si contano due volte
    let contate = 0;
    for (const s of d.letture) if (s.libroId === l.id && Number.isFinite(s.a) && (!l.iniziato || s.giorno >= l.iniziato)) contate = Math.max(contate, s.a);
    const da = Math.max(prima, Math.min(nuova, contate));
    if (nuova > da) {
      const stessa = d.letture.find(s => s.libroId === l.id && s.giorno === g && s.tipo === 'pagina' && s.a === da);
      if (stessa) stessa.a = nuova;
      else d.letture.push({ id: uid(), libroId: l.id, giorno: g, minuti: 0, da, a: nuova, tipo: 'pagina' });
    }
  } else if (nuova < prima) {
    const s = d.letture.find(x => x.libroId === l.id && x.giorno === g && x.tipo === 'pagina' && x.a === prima);
    if (s) { s.a = Math.max(s.da, nuova); if (s.a <= s.da) d.letture = d.letture.filter(x => x !== s); }
  }
  l.pagina = nuova;
  return !!l.pagine && nuova >= l.pagine && l.stato === 'leggendo';
}
