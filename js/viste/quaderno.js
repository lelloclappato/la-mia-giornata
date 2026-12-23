// SEZIONE QUADERNO: le note (si salvano da sole mentre scrivi) e il diario del giorno, che è quello dell'app Abitudini.
import { $, $$, esc, uid, testa, vuoto, ascoltaAzioni, avviso, ICONE, oraDi, nomeGiorno, dataCorta, giorniTra, NESSUN_DATO } from '../nucleo.js';
import { S, modificaArchivio, modificaApp } from '../stato.js';
import * as A from '../archivio.js';
import * as Az from '../azioni.js';
import { APP } from '../fonti.js';
import { chiaveGiorno } from '../modello.js';

const el = $('#vista-quaderno');
const UMORI = ['Pessima', 'Giù', 'Così così', 'Bene', 'Ottima']; // le stesse parole dell'app: si salva il numero da 1 a 5
const BOCCHE = ['M8 16.5c1.2-2 6.8-2 8 0', 'M8.5 16c1.2-1 5.8-1 7 0', 'M8.5 15.5h7', 'M8.5 14.8c1.2 1.2 5.8 1.2 7 0', 'M8 14c1.2 2.8 6.8 2.8 8 0'];
const faccia = i => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9 9.8v.4M15 9.8v.4M${BOCCHE[i].slice(1)}"/></svg>`;
let aperta = null, cerca = '', timer = null;

const quando = ms => { const d = new Date(ms), n = giorniTra(d, new Date()); return n === 0 ? oraDi(ms) : n < 7 ? nomeGiorno(d) : dataCorta(d); };
const ordinate = () => A.dati.note.filter(n => !cerca || `${n.titolo}\n${n.testo}`.toLowerCase().includes(cerca)).sort((a, b) => !!b.fissata - !!a.fissata || b.modificata - a.modificata);

function monta() {
  el.innerHTML = `<div class="titolo-vista"><h1>Quaderno</h1><span class="spazio"></span><button class="bottone" data-az="nuova">${ICONE.piu}Nuova nota</button></div>
  <div class="griglia quaderno">
    <section class="carta vetro c4 note-elenco"><label class="cerca">${ICONE.cerca}<input id="qd-cerca" type="search" placeholder="Cerca" aria-label="Cerca nelle note"></label><ul id="qd-lista"></ul></section>
    <section class="carta vetro c8 nota-aperta" id="qd-nota"></section>
    <section class="carta vetro c12" id="qd-diario"></section>
  </div>`;
}
function disegnaLista() {
  const l = ordinate();
  $('#qd-lista').innerHTML = l.map(n => `<li><button class="nota-voce" data-az="apri" data-id="${esc(n.id)}" aria-current="${n.id === aperta}">
    <b>${n.fissata ? ICONE.spillo : ''}${esc(n.titolo || n.testo.split('\n')[0] || 'Senza titolo')}</b><span>${esc(quando(n.modificata))} · ${esc((n.titolo ? n.testo : n.testo.split('\n').slice(1).join(' ')).replace(/\s+/g, ' ').slice(0, 80) || 'Nessun altro testo')}</span></button></li>`).join('')
    || `<li class="cal-vuoto">${cerca ? 'Nessuna nota trovata.' : 'Ancora nessuna nota.'}</li>`;
}
function disegnaNota() {
  const n = A.dati.note.find(x => x.id === aperta), c = $('#qd-nota');
  $('.quaderno').classList.toggle('in-nota', !!n);
  if (!n) { aperta = null; c.dataset.id = ''; c.innerHTML = '<p class="cal-vuoto">Scegli una nota o creane una nuova. Si salva da sola mentre scrivi.</p>'; return; }
  if (c.dataset.id === n.id) {
    // stessa nota: si aggiorna solo se il testo è cambiato altrove e qui non stai scrivendo
    for (const k of ['titolo', 'testo']) { const x = $(`[name=${k}]`, c); if (x !== document.activeElement && x.value !== n[k] && !timer) x.value = n[k]; }
    $('[data-az=fissa]', c).setAttribute('aria-pressed', String(!!n.fissata));
    return;
  }
  c.dataset.id = n.id;
  c.innerHTML = `<div class="nota-testa"><button class="tondo-piccolo torna" data-az="chiudi" aria-label="Torna all’elenco">${ICONE.indietro}</button><input name="titolo" maxlength="120" placeholder="Titolo" aria-label="Titolo" value="${esc(n.titolo)}" autocomplete="off">
    <button class="tondo-piccolo" data-az="fissa" aria-pressed="${!!n.fissata}" aria-label="Tieni in alto">${ICONE.spillo}</button><button class="tondo-piccolo" data-az="elimina" aria-label="Elimina la nota">${ICONE.via}</button></div>
    <textarea name="testo" placeholder="Scrivi qui" aria-label="Testo della nota">${esc(n.testo)}</textarea>`;
}
function disegnaDiario() {
  const c = $('#qd-diario'), d = S.fonti.abitudini, t = testa({ titolo: 'Com’è andata oggi', url: APP.abitudini.url, link: 'Diario completo' });
  if (!d) { c.innerHTML = t + vuoto(NESSUN_DATO, APP.abitudini); return; }
  const g = (d.journal || {})[chiaveGiorno(S.oggi)] || {}, nota = $('textarea', c);
  if (nota && nota === document.activeElement) return;
  c.innerHTML = `${t}<div class="umori" role="group" aria-label="Umore della giornata">${UMORI.map((nome, i) => `<button data-az="umore" data-v="${i + 1}" aria-pressed="${g.mood === i + 1}">${faccia(i)}<span>${nome}</span></button>`).join('')}</div>
    <textarea id="qd-diario-nota" rows="3" placeholder="Due righe sulla giornata" aria-label="Nota del giorno">${esc(g.note || '')}</textarea><p class="nota-carta">Finisce nel diario dell’app Le mie abitudini.</p>`;
}
export function disegna() { if (el.firstChild) { disegnaLista(); disegnaNota(); disegnaDiario(); } }
export function mostra() {
  if (!el.firstChild) monta();
  // sul computer si apre subito l'ultima nota, sul telefono si parte dall'elenco
  if (!aperta && matchMedia('(min-width: 721px)').matches && A.dati.note.length) aperta = ordinate()[0]?.id ?? null;
  disegna();
}
function salvaNota() {
  clearTimeout(timer); timer = null;
  const c = $('#qd-nota'), id = c && c.dataset.id;
  if (!id) return;
  const titolo = $('[name=titolo]', c).value, testo = $('[name=testo]', c).value, n = A.dati.note.find(x => x.id === id);
  if (n && (n.titolo !== titolo || n.testo !== testo)) modificaArchivio(d => { Object.assign(d.note.find(x => x.id === id), { titolo, testo, modificata: Date.now() }); });
}
let timerDiario = null;
function salvaDiario() {
  clearTimeout(timerDiario); timerDiario = null;
  const x = $('#qd-diario-nota');
  if (x) modificaApp('abitudini', d => Az.segnaDiario(d, chiaveGiorno(S.oggi), 'note', x.value.trim() ? x.value : ''));
}
// Prima di lasciare la sezione o la pagina si salva quello che sta aspettando
export function salvaTutto() { if (timer) salvaNota(); if (timerDiario) salvaDiario(); }

export function avvia() {
  ascoltaAzioni(el, {
    nuova() {
      salvaTutto();
      const n = { id: uid(), titolo: '', testo: '', fissata: false, creata: Date.now(), modificata: Date.now() };
      cerca = ''; $('#qd-cerca').value = '';
      aperta = n.id;
      modificaArchivio(d => {
        d.note = d.note.filter(x => x.titolo.trim() || x.testo.trim()); // le note lasciate vuote non restano
        d.note.push(n);
      });
      $('[name=titolo]', el).focus();
    },
    apri(b) { salvaTutto(); aperta = b.dataset.id; disegnaLista(); disegnaNota(); },
    chiudi() { salvaTutto(); aperta = null; disegnaLista(); disegnaNota(); },
    fissa() { salvaTutto(); modificaArchivio(d => { const n = d.note.find(x => x.id === aperta); n.fissata = !n.fissata; }); },
    elimina() {
      salvaTutto();
      const n = A.dati.note.find(x => x.id === aperta);
      aperta = null;
      modificaArchivio(d => { d.note = d.note.filter(x => x.id !== n.id); });
      if (n.titolo.trim() || n.testo.trim()) avviso('Nota eliminata', { azione: 'Annulla', fai: () => { aperta = n.id; modificaArchivio(d => { d.note.push(n); }); }, dura: 7000 });
    },
    umore(b) {
      const v = Number(b.dataset.v), via = b.getAttribute('aria-pressed') === 'true';
      if (timerDiario) salvaDiario();
      if (modificaApp('abitudini', d => Az.segnaDiario(d, chiaveGiorno(S.oggi), 'mood', via ? null : v))) $$('.umori button', el).forEach(x => x.setAttribute('aria-pressed', String(!via && x === b)));
    }
  });
  el.addEventListener('input', e => {
    if (e.target.id === 'qd-cerca') { cerca = e.target.value.trim().toLowerCase(); disegnaLista(); }
    else if (e.target.id === 'qd-diario-nota') { clearTimeout(timerDiario); timerDiario = setTimeout(salvaDiario, 900); }
    else if (e.target.closest('#qd-nota')) { clearTimeout(timer); timer = setTimeout(salvaNota, 600); }
  });
  el.addEventListener('focusout', salvaTutto);
}
