// SEZIONE CALENDARIO: il mese da Google Calendar e il dettaglio del giorno scelto.
import { $, $$, animate, molla, durata, fermo, esc, modoEsempio, oraDi, nomeGiorno, inOre, avviso } from '../nucleo.js';
import { S, cambiato } from '../stato.js';
import * as Cal from '../calendario.js';
import { eventiEsempio } from '../esempio.js';

// in modalità esempio: eventi finti e un collegamento sempre valido
const cal = modoEsempio
  ? { valido: () => true, usato: () => true, collega: async () => {}, eventi: async () => eventiEsempio(S.oggi) }
  : Cal.creaCalendario();
const statoCal = { inCorso: false, errore: '' };
export const calendarioUsato = () => cal.usato();
export const calendarioValido = () => cal.valido();

const GIORNO_MS = 86400000;
const inizioGriglia = m => { const d = new Date(m.getFullYear(), m.getMonth(), 1); d.setDate(1 - ((d.getDay() + 6) % 7)); return d; };
const stessoGiorno = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const statoMese = { mese: new Date(S.oggi.getFullYear(), S.oggi.getMonth(), 1), scelto: new Date(S.oggi.getFullYear(), S.oggi.getMonth(), S.oggi.getDate()) };
let calendarioAperto = false;

function salvaCopia() {
  if (modoEsempio) return;
  try { localStorage.setItem(Cal.CHIAVE_COPIA, JSON.stringify(S.eventi)); } catch (e) {}
}

// legge da Google le 6 settimane del mese mostrato (e quindi anche oggi, se è nel mese corrente)
export async function aggiornaEventi() {
  if (statoCal.inCorso || !cal.valido()) { disegnaStatoCal(); return; }
  const da = inizioGriglia(statoMese.mese).getTime();
  const a = da + 42 * GIORNO_MS;
  // se il mese mostrato non contiene oggi, si legge anche la settimana di oggi per la scheda Oggi
  const oggi0 = new Date(S.oggi.getFullYear(), S.oggi.getMonth(), S.oggi.getDate()).getTime();
  const intervalli = [[da, a]];
  if (oggi0 < da || oggi0 + 8 * GIORNO_MS > a) intervalli.push([oggi0, oggi0 + 8 * GIORNO_MS]);
  statoCal.inCorso = true; statoCal.errore = ''; disegnaStatoCal();
  try {
    for (const [x, y] of intervalli) S.eventi = Cal.aggiornaCopia(S.eventi, x, y, await cal.eventi(x, y));
    salvaCopia();
  } catch (e) { statoCal.errore = e.message; }
  statoCal.inCorso = false;
  cambiato();
  if (calendarioAperto) disegnaMese(0);
  disegnaStatoCal();
}

export async function collegaCalendario() {
  statoCal.errore = '';
  try { await cal.collega(); }
  catch (e) { statoCal.errore = e.message; disegnaStatoCal(); avviso(e.message); return; }
  await aggiornaEventi();
}

function disegnaStatoCal() {
  const el = $('#cal-stato');
  let testo = '', bottone = '';
  if (statoCal.inCorso) testo = 'Leggo Google Calendar…';
  else if (modoEsempio) testo = 'Eventi di esempio';
  else if (cal.valido()) {
    const t = S.eventi.aggiornato ? new Date(S.eventi.aggiornato).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) : '';
    testo = `Google Calendar${t ? ` · aggiornato alle ${t}` : ''}`;
    bottone = '<button class="bottone" data-cal="aggiorna">Aggiorna</button>';
  } else if (cal.usato()) {
    testo = S.eventi.aggiornato ? `Copia salvata alle ${new Date(S.eventi.aggiornato).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : '';
    bottone = '<button class="bottone" data-cal="collega">Aggiorna da Google</button>';
  } else bottone = '<button class="bottone" data-cal="collega">Collega Google Calendar</button>';
  el.innerHTML = `${testo ? `<span>${esc(testo)}</span>` : ''}${statoCal.errore ? `<span class="errore">${esc(statoCal.errore)}</span>` : ''}${bottone}`;
  const b = $('[data-cal]', el);
  if (b) b.addEventListener('click', () => (b.dataset.cal === 'collega' ? collegaCalendario() : aggiornaEventi()));
}

function htmlMese() {
  const primo = inizioGriglia(statoMese.mese), oggi = new Date();
  const giorniMese = new Date(statoMese.mese.getFullYear(), statoMese.mese.getMonth() + 1, 0).getDate();
  const celle = Math.ceil((((statoMese.mese.getDay() + 6) % 7) + giorniMese) / 7) * 7; // 5 o 6 settimane, senza righe vuote
  let html = '';
  for (let i = 0; i < celle; i++) {
    const g = new Date(primo.getFullYear(), primo.getMonth(), primo.getDate() + i);
    const ev = Cal.delGiorno(S.eventi.eventi, g);
    const fuori = g.getMonth() !== statoMese.mese.getMonth();
    const cls = ['cal-cella', fuori ? 'fuori' : '', stessoGiorno(g, oggi) ? 'oggi' : ''].filter(Boolean).join(' ');
    const etichetta = g.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }) + (ev.length ? `, ${ev.length} ${ev.length === 1 ? 'impegno' : 'impegni'}` : '');
    const chip = ev.slice(0, 3).map(e => `<span class="cal-ev${e.tutto ? ' tutto' : ''}${!e.tutto && e.fine < Date.now() ? ' passato' : ''}">${e.tutto ? '' : `<b>${oraDi(e.inizio)}</b>`}<span>${esc(e.titolo)}</span></span>`).join('');
    html += `<button class="${cls}" role="gridcell" data-giorno="${g.getTime()}" aria-selected="${stessoGiorno(g, statoMese.scelto)}" aria-label="${esc(etichetta)}">
      <span class="cal-num">${g.getDate()}</span>${chip}${ev.length > 3 ? `<span class="cal-altri">+${ev.length - 3} ${ev.length === 4 ? "altro" : "altri"}</span>` : ''}
      <span class="cal-punti" aria-hidden="true">${ev.slice(0, 4).map(() => '<i></i>').join('')}</span></button>`;
  }
  return html;
}

function disegnaGiorno() {
  const g = statoMese.scelto, ev = Cal.delGiorno(S.eventi.eventi, g);
  const titolo = nomeGiorno(g);
  const data = g.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
  const intestazione = ['Oggi', 'Domani', 'Ieri'].includes(titolo)
    ? `<h2>${titolo}</h2><p class="sotto">${data}</p>` : `<h2>${data}</h2><p class="sotto">${g.getFullYear() !== S.oggi.getFullYear() ? g.getFullYear() : ''}</p>`;
  const lista = ev.length ? ev.map(e => {
    const quando = e.tutto ? 'Tutto il giorno' : `${oraDi(e.inizio)} – ${oraDi(e.fine)}`;
    const det = [e.tutto ? '' : inOre(Math.round((e.fine - e.inizio) / 60000)), e.luogo].filter(Boolean).join(' · ');
    const tag = e.link ? 'a' : 'div';
    return `<${tag} class="evento${!e.tutto && e.fine < Date.now() ? ' passato' : ''}"${e.link ? ` href="${esc(e.link)}" target="_blank" rel="noopener"` : ''}>
      <span class="ora">${e.tutto ? 'Giorno' : oraDi(e.inizio)}</span>
      <span class="testo-voce"><span class="titolo">${esc(e.titolo)}</span><span class="dettaglio">${esc(e.tutto ? quando : [quando, det].filter(Boolean).join(' · '))}</span></span></${tag}>`;
  }).join('') : '<p class="cal-vuoto">Nessun impegno</p>';
  $('#cal-giorno').innerHTML = intestazione + lista
    + `<a class="bottone" href="${Cal.linkNuovo(g)}" target="_blank" rel="noopener">Nuovo evento in Google Calendar</a>`;
}

// verso: -1 mese prima, 1 mese dopo, 0 solo ridisegno
function disegnaMese(verso) {
  const titolo = statoMese.mese.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' });
  $('#cal-mese').textContent = titolo;
  const griglia = $('#cal-griglia');
  griglia.innerHTML = htmlMese();
  disegnaGiorno();
  if (verso) animate(griglia, { translateX: [verso * 40, 0], opacity: [0, 1], ease: molla, duration: durata(380) });
}

function cambiaMese(verso) {
  const m = statoMese.mese;
  statoMese.mese = new Date(m.getFullYear(), m.getMonth() + verso, 1);
  // il giorno scelto segue il mese: oggi se il mese lo contiene, altrimenti il primo
  const o = new Date();
  statoMese.scelto = o.getFullYear() === statoMese.mese.getFullYear() && o.getMonth() === statoMese.mese.getMonth()
    ? new Date(o.getFullYear(), o.getMonth(), o.getDate()) : new Date(statoMese.mese);
  disegnaMese(verso);
  if (cal.valido() && !modoEsempio) aggiornaEventi();
}

export function mostra() {
  const primaVolta = !calendarioAperto;
  calendarioAperto = true;
  disegnaMese(0);
  disegnaStatoCal();
  if (primaVolta && cal.valido() && !modoEsempio) aggiornaEventi();
}

export function avvia() {
  $('#cal-prima').addEventListener('click', () => cambiaMese(-1));
  $('#cal-dopo').addEventListener('click', () => cambiaMese(1));
  $('#cal-oggi').addEventListener('click', () => {
    const o = new Date();
    const verso = Math.sign(new Date(o.getFullYear(), o.getMonth(), 1) - statoMese.mese);
    statoMese.mese = new Date(o.getFullYear(), o.getMonth(), 1);
    statoMese.scelto = new Date(o.getFullYear(), o.getMonth(), o.getDate());
    disegnaMese(verso);
  });
  $('#cal-griglia').addEventListener('click', e => {
    const c = e.target.closest('.cal-cella');
    if (!c) return;
    const g = new Date(+c.dataset.giorno);
    if (g.getMonth() !== statoMese.mese.getMonth()) { statoMese.mese = new Date(g.getFullYear(), g.getMonth(), 1); statoMese.scelto = g; disegnaMese(g < statoMese.mese ? -1 : 1); return; }
    statoMese.scelto = g;
    $$('.cal-cella', $('#cal-griglia')).forEach(x => x.setAttribute('aria-selected', x === c));
    disegnaGiorno();
    animate('#cal-giorno', { opacity: [0.4, 1], translateY: [4, 0], ease: molla, duration: durata(260) });
    // sul telefono il dettaglio sta sotto il mese: lo si porta in vista
    if (matchMedia('(max-width: 900px)').matches) $('#cal-giorno').scrollIntoView({ block: 'nearest', behavior: fermo ? 'auto' : 'smooth' });
  });
  // scorrere col dito a destra o sinistra cambia mese
  (() => {
    const g = $('#cal-griglia');
    let x0 = null, y0 = 0;
    g.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { x0 = e.clientX; y0 = e.clientY; } });
    g.addEventListener('pointerup', e => {
      if (x0 === null) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) cambiaMese(dx < 0 ? 1 : -1);
    });
    g.addEventListener('pointercancel', () => { x0 = null; });
  })();
  addEventListener('keydown', e => {
    if (!calendarioAperto || $('#vista-calendario').hidden || e.target.closest('input,textarea')) return;
    if (e.key === 'ArrowLeft' && e.altKey) cambiaMese(-1);
    if (e.key === 'ArrowRight' && e.altKey) cambiaMese(1);
  });
}
