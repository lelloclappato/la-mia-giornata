// SEZIONE STUDIO: timer (pomodoro o cronometro), compiti, esami, carte da ripassare, statistiche e diario delle sessioni.
import { $, $$, animate, molla, durata, fermo, esc, uid, testa, riga, segna, ascoltaAzioni, avviso, apriFoglio, campo, scelta, ICONE, oraDi, nomeGiorno, dataCorta, daChiave, giorniTra, inOre, plurale, modoEsempio, vibra } from '../nucleo.js';
import { S, modificaArchivio } from '../stato.js';
import { chiaveGiorno } from '../modello.js';
import * as A from '../archivio.js';
import * as T from '../timer.js';
import * as Studio from '../studio.js';
import * as Suoni from '../suoni.js';
import { scadenzaDi } from './oggi.js';

const el = $('#vista-studio');
const GIRO = 2 * Math.PI * 132;
const NOMI_FASE = { lavoro: 'Concentrazione', pausa: 'Pausa', lunga: 'Pausa lunga' };
const mmss = ms => { const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return `${h ? `${h}:` : ''}${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const opz = () => A.dati.studio;
const materia = id => A.dati.materie.find(m => m.id === id);

/* ---------- Stato del timer (solo di questo dispositivo) ---------- */
let t = (() => { try { return { ...T.nuovo(), ...JSON.parse((!modoEsempio && localStorage.getItem(T.CHIAVE)) || 'null') }; } catch (e) { return T.nuovo(); } })();
function metti(nuovo) {
  t = nuovo;
  if (!modoEsempio) try { localStorage.setItem(T.CHIAVE, JSON.stringify(t)); } catch (e) {}
  inMoto(); disegnaTimer();
}
export const corre = () => t.da !== null;

// Il battito arriva da un "worker": nelle schede in secondo piano il browser rallenta i timer normali, questo no.
let battito = null, blocco = null;
function inMoto() {
  if (corre() && !battito) {
    try {
      battito = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 500)'], { type: 'text/javascript' })));
      battito.onmessage = batti;
    } catch (e) { const id = setInterval(batti, 500); battito = { terminate: () => clearInterval(id) }; }
  } else if (!corre() && battito) { battito.terminate(); battito = null; }
  Suoni.sottofondo(corre() && t.fase === 'lavoro' ? opz().sottofondo : '');
  schermoAcceso(corre() && t.fase === 'lavoro');
}
async function schermoAcceso(si) {
  try {
    if (si && !blocco && navigator.wakeLock && document.visibilityState === 'visible') { blocco = await navigator.wakeLock.request('screen'); blocco.addEventListener('release', () => { blocco = null; }); }
    else if (!si && blocco) { blocco.release(); blocco = null; }
  } catch (e) { blocco = null; }
}
function batti() {
  if (corre() && T.resto(t, opz(), Date.now()) <= 0) finita();
  else disegnaTimer();
}

function registra(sessione) {
  if (!sessione) return;
  modificaArchivio(d => { if (!d.sessioni.some(s => s.id === sessione.id)) d.sessioni.push(sessione); });
}
// Il tempo della fase è finito da solo
function finita() {
  const fineVera = t.da + (T.durataFase(t, opz()) - t.passato), lavoro = t.fase === 'lavoro', appena = Date.now() - fineVera < 90000;
  registra(T.sessioneDi(t, opz(), fineVera, chiaveGiorno));
  let dopo = T.faseDopo(t, opz(), true);
  // se la pagina era chiusa o addormentata la fase nuova non parte da sola: chissà da quanto è finita
  if (appena && opz().avvioAutomatico) dopo = T.avvia(dopo, Date.now());
  metti(dopo);
  if (!appena) return;
  if (opz().suono) Suoni.rintocco();
  vibra([60, 80, 60]);
  const testo = lavoro ? `Pomodoro finito. ${NOMI_FASE[t.fase]} di ${opz()[t.fase]} minuti.` : 'Pausa finita: si riprende.';
  avviso(testo, { dura: 7000 });
  notifica(testo);
}
async function notifica(testo) {
  if (!opz().notifiche || !('Notification' in window) || Notification.permission !== 'granted' || document.visibilityState === 'visible') return;
  const opzioni = { body: testo, icon: 'icon-192.png', tag: 'studio' };
  try { const r = await navigator.serviceWorker.getRegistration(); if (r) return r.showNotification('Studio', opzioni); } catch (e) {}
  try { new Notification('Studio', opzioni); } catch (e) {}
}
export function avviaOPausa() {
  if (corre()) return metti(T.pausa(t, Date.now()));
  Suoni.prepara();
  metti(T.avvia(t, Date.now()));
}
// Chiude in anticipo la fase in corso, tenendo il tempo fatto (se è almeno un minuto)
function chiudi() {
  const s = T.sessioneDi(t, opz(), Date.now(), chiaveGiorno), lavoro = t.fase === 'lavoro';
  registra(s);
  metti(t.modo === 'pomodoro' && lavoro && !s ? { ...t, primo: null, da: null, passato: 0 } : T.faseDopo(t, opz(), false));
  if (lavoro) avviso(s ? `Sessione salvata: ${inOre(s.minuti)}` : 'Meno di un minuto: non l’ho salvata.');
}

/* ---------- Struttura della pagina (si crea una volta) ---------- */
function monta() {
  el.innerHTML = `
  <div class="griglia studio">
    <div class="colonna c7">
    <section class="carta vetro timer-carta" id="st-timer">
      <div class="timer-testa">
        <div class="selettore interno" role="group" aria-label="Tipo di timer">
          <button data-az="modo" data-modo="pomodoro">Pomodoro</button><button data-az="modo" data-modo="libera">Cronometro</button>
        </div><span class="spazio"></span>
        <button class="tondo-piccolo" data-az="schermo" aria-label="Solo il timer">${ICONE.schermo}</button>
        <button class="tondo-piccolo" data-az="opzioni" aria-label="Opzioni del timer">${ICONE.opzioni}</button>
      </div>
      <div class="quadrante">
        <svg viewBox="0 0 280 280" aria-hidden="true"><circle cx="140" cy="140" r="132" fill="none" stroke="var(--traccia)" stroke-width="10"/>
          <circle id="st-arco" cx="140" cy="140" r="132" fill="none" stroke="var(--studio)" stroke-width="10" stroke-linecap="round" transform="rotate(-90 140 140)" style="stroke-dasharray:${GIRO}"/></svg>
        <div class="quadrante-testo"><span id="st-fase"></span><strong id="st-tempo" role="timer"></strong><span class="pallini" id="st-pallini"></span></div>
      </div>
      <div class="timer-tasti">
        <button class="tondo-medio" data-az="chiudi" id="st-chiudi">${ICONE.stop}</button>
        <button class="bottone pieno grande" data-az="avvia" id="st-avvia"></button>
        <button class="tondo-medio" data-az="salta" id="st-salta" aria-label="Passa alla fase dopo">${ICONE.avanti}</button>
      </div>
      <div class="timer-scelte"><div class="chips" id="st-materie"></div><p class="su-cosa" id="st-compito"></p></div>
      <form class="aggiungi" data-az="pensiero"><input name="testo" autocomplete="off" maxlength="300" placeholder="Ti è venuto in mente altro? Scrivilo qui e torna a studiare" aria-label="Pensiero da parcheggiare"><button class="tondo-piccolo" aria-label="Parcheggia">${ICONE.piu}</button></form>
      <ul class="pensieri" id="st-pensieri"></ul>
    </section>
    <section class="carta vetro" id="st-statistiche"></section>
    </div>
    <div class="colonna c5">
      <section class="carta vetro" id="st-oggi"></section>
      <section class="carta vetro" id="st-lista">
        ${testa({ area: 'studio', titolo: 'Compiti' })}
        <form class="aggiungi doppio" data-az="nuovo-compito"><input name="testo" autocomplete="off" maxlength="200" placeholder="Nuovo compito" aria-label="Nuovo compito" required><input name="scadenza" type="date" aria-label="Scadenza"><button class="tondo-piccolo" aria-label="Aggiungi">${ICONE.piu}</button></form>
        <ul id="st-compiti"></ul>
      </section>
      <section class="carta vetro" id="st-esami"></section>
      <section class="carta vetro" id="st-carte"></section>
      <section class="carta vetro" id="st-sessioni"></section>
    </div>
  </div>`;
  ascoltaAzioni(el, azioni);
}

/* ---------- Disegno ---------- */
let ultimoTesto = '';
export function disegnaTimer() {
  const ora = Date.now(), libera = t.modo === 'libera', r = libera ? T.trascorso(t, ora) : T.resto(t, opz(), ora), testo = mmss(r);
  const quota = libera ? (r % 3600000) / 3600000 : 1 - r / T.durataFase(t, opz());
  // l'orologio in alto, visibile da ogni sezione
  $('#timer-tempo').textContent = testo;
  $('#timer-arco').style.strokeDashoffset = 78.54 * (1 - quota);
  $('#timer-arco').style.opacity = quota ? 1 : 0;
  $('#timer-icona').innerHTML = corre() ? '<path d="M3 2h2v8H3zM7 2h2v8H7z" fill="currentColor"/>' : '<path d="M3 1.8v8.4L10 6z" fill="currentColor"/>';
  $('#timer').setAttribute('aria-label', corre() ? 'Metti in pausa' : 'Avvia il timer di studio');
  $('.etichetta-chip').textContent = t.fase === 'lavoro' ? 'Studio' : 'Pausa';
  document.title = corre() ? `${testo} · ${t.fase === 'lavoro' ? 'Studio' : 'Pausa'}` : 'La mia giornata';
  if (!el.firstChild) return;
  $('#st-tempo').textContent = testo;
  $('#st-tempo').classList.toggle('lungo', testo.length > 5);
  $('#st-arco').style.opacity = quota > .001 ? 1 : 0;
  $('#st-arco').style.strokeDashoffset = GIRO * (1 - quota);
  const chiave = JSON.stringify([t.modo, t.fase, t.giro, corre(), t.primo !== null, opz().ogni]);
  if (chiave === ultimoTesto) return; // il resto cambia solo quando cambia lo stato
  ultimoTesto = chiave;
  $('#st-fase').textContent = libera ? 'Cronometro' : NOMI_FASE[t.fase];
  $('#st-arco').style.stroke = t.fase === 'lavoro' ? 'var(--studio)' : 'var(--fatto)';
  $('#st-avvia').innerHTML = corre() ? 'Pausa' : t.primo === null ? (t.fase === 'lavoro' ? 'Inizia' : 'Inizia la pausa') : 'Riprendi';
  $('#st-chiudi').disabled = t.primo === null;
  $('#st-chiudi').setAttribute('aria-label', t.fase === 'lavoro' ? 'Termina e salva' : 'Termina la pausa');
  $('#st-salta').style.visibility = libera ? 'hidden' : '';
  $('#st-pallini').innerHTML = libera ? '' : Array.from({ length: opz().ogni }, (_, i) => `<i class="${i < t.giro ? 'pieno' : i === t.giro && t.fase === 'lavoro' ? 'ora' : ''}"></i>`).join('');
  $$('.interno button', el).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.modo === t.modo)));
}
function disegnaScelte() {
  $('#st-materie').innerHTML = A.dati.materie.map(m => `<button class="chip-scelta" data-az="materia" data-id="${esc(m.id)}" aria-pressed="${m.id === t.materiaId}"><i class="punto" style="background:${esc(m.colore)}"></i><span>${esc(m.nome)}</span></button>`).join('')
    + `<button class="chip-scelta aggiunta" data-az="nuova-materia">${ICONE.piu}Materia</button>${t.materiaId && materia(t.materiaId) ? `<button class="chip-scelta aggiunta" data-az="modifica-materia">${ICONE.matita}Modifica</button>` : ''}`;
  const c = A.dati.compiti.find(x => x.id === t.compitoId);
  $('#st-compito').innerHTML = c ? `Stai lavorando a <b>${esc(c.testo)}</b> <button data-az="lascia-compito">lascia</button>` : A.dati.compiti.some(x => !x.fatto) ? 'Tocca il triangolo accanto a un compito per lavorarci sopra.' : '';
  $('#st-pensieri').innerHTML = A.dati.pensieri.map(p => `<li><span>${esc(p.testo)}</span><button class="tondo-piccolo" data-az="via-pensiero" data-id="${esc(p.id)}" aria-label="Fatto, togli">${ICONE.via}</button></li>`).join('');
}
function disegnaOggi() {
  const s = S.modello.studio, quota = Math.min(1, s.oggi / opz().obiettivo);
  $('#st-oggi').innerHTML = `<div class="numeri">
      <div><strong>${inOre(s.oggi)}</strong><span>oggi, su ${inOre(opz().obiettivo)}</span></div>
      <div><strong>${s.pomodori}</strong><span>${s.pomodori === 1 ? 'pomodoro' : 'pomodori'}</span></div>
      <div><strong>${s.serie}</strong><span>${s.serie === 1 ? 'giorno di fila' : 'giorni di fila'}</span></div></div>
    <div class="avanza"><i style="background:var(--studio);transform:scaleX(${quota})"></i></div>`;
}
function disegnaCompiti() {
  const l = S.modello.compiti;
  $('#st-compiti').innerHTML = l.length ? l.map(c => riga({
    id: c.id, titolo: c.testo, fatta: c.fatta, az: 'compito',
    dettaglio: [(materia(c.materiaId) || {}).nome, scadenzaDi(c), c.stima || c.pomodori ? `${c.pomodori}${c.stima ? ` di ${c.stima}` : ''} ${c.stima === 1 || (!c.stima && c.pomodori === 1) ? 'pomodoro' : 'pomodori'}` : ''].filter(Boolean).join(' · '),
    lato: `<button class="piu${c.id === t.compitoId ? ' scelto' : ''}" data-az="lavoraci" data-id="${esc(c.id)}" aria-label="Lavora a ${esc(c.testo)}"><svg viewBox="0 0 12 12"><path d="M3.4 2v8L10 6z" fill="currentColor"/></svg></button><button class="piu" data-az="modifica-compito" data-id="${esc(c.id)}" aria-label="Modifica ${esc(c.testo)}">${ICONE.matita}</button>`
  })).join('') : '<li class="cal-vuoto">Niente da fare, per ora.</li>';
}
function disegnaStatistiche() {
  const s = S.modello.studio, max = Math.max(opz().obiettivo, ...s.ultimi7.map(x => x.minuti)), tot = s.settimana || 1;
  $('#st-statistiche').innerHTML = testa({ titolo: 'Ultimi 7 giorni', conta: s.settimana ? inOre(s.settimana) : '' }) + `
    <div class="barre" role="img" aria-label="${esc(s.ultimi7.map(x => `${dataCorta(x.giorno)}: ${inOre(x.minuti)}`).join(', '))}">
      <span class="soglia" style="bottom:${(opz().obiettivo / max) * 100}%"></span>
      ${s.ultimi7.map((x, i) => `<div class="barra${i === 6 ? ' oggi' : ''}"><i style="height:${(x.minuti / max) * 100}%"></i>${x.minuti ? `<b style="bottom:${(x.minuti / max) * 100}%">${x.minuti >= 60 ? `${Math.floor(x.minuti / 60)}h${x.minuti % 60 ? String(x.minuti % 60).padStart(2, '0') : ''}` : `${x.minuti}′`}</b>` : ''}</div>`).join('')}
    </div>
    <div class="barre-nomi">${s.ultimi7.map((x, i) => `<span>${i === 6 ? 'Oggi' : x.giorno.toLocaleDateString('it-IT', { weekday: 'short' })}</span>`).join('')}</div>
    <div class="due">
      <div><h3>Per materia</h3>${s.perMateria.length ? `<ul class="materie-tempo">${s.perMateria.map(m => `<li><span>${esc(m.nome)}</span><div class="barretta"><i style="background:${esc(m.colore)};transform:scaleX(${m.minuti / tot})"></i></div><b>${inOre(m.minuti)}</b></li>`).join('')}</ul>` : '<p class="cal-vuoto">Finita la prima sessione, qui vedi dove va il tempo.</p>'}</div>
      <div><h3>Ultimi quattro mesi</h3><div class="calore">${Studio.griglia(A.dati, S.oggi).map(c => `<div>${c.map(g => (g ? `<i data-l="${g.livello}" title="${esc(`${dataCorta(g.giorno)}: ${g.minuti ? inOre(g.minuti) : 'niente'}`)}"></i>` : '<i class="nulla"></i>')).join('')}</div>`).join('')}</div></div>
    </div>`;
}
function disegnaEsami() {
  const k = chiaveGiorno(S.oggi), l = A.dati.esami.filter(e => e.data >= k).sort((a, b) => (a.data < b.data ? -1 : 1));
  $('#st-esami').innerHTML = testa({ titolo: 'Esami e verifiche', extra: `<button class="bottone piccolo" data-az="nuovo-esame">${ICONE.piu}Aggiungi</button>` })
    + (l.length ? `<ul>${l.map(e => {
      const n = giorniTra(S.oggi, daChiave(e.data)), da14 = chiaveGiorno(new Date(S.oggi.getTime() - 13 * 86400000));
      const min = e.materiaId ? A.dati.sessioni.filter(s => s.materiaId === e.materiaId && s.giorno >= da14).reduce((x, s) => x + s.minuti, 0) : 0;
      return `<li class="voce tocca esame" data-az="modifica-esame" data-id="${esc(e.id)}"><div class="fra"><strong>${n}</strong><span>${n === 1 ? 'giorno' : 'giorni'}</span></div><div class="testo-voce"><div class="titolo">${esc(e.nome)}</div><div class="dettaglio">${esc([daChiave(e.data).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }), min ? `${inOre(min)} in due settimane` : ''].filter(Boolean).join(' · '))}</div></div></li>`;
    }).join('')}</ul>` : '<p class="cal-vuoto">Aggiungi una data e vedi quanti giorni mancano.</p>');
}
let ripasso = null; // { coda: [id], girata: bool }
function disegnaCarte() {
  const c = $('#st-carte'), pronte = Studio.daRipassare(A.dati, S.oggi), tot = A.dati.carte.length;
  const nuova = `<button class="bottone piccolo" data-az="nuova-carta">${ICONE.piu}Carta</button>`;
  if (ripasso) {
    const x = A.dati.carte.find(y => y.id === ripasso.coda[0]);
    if (x) {
      c.innerHTML = testa({ titolo: 'Ripasso', conta: `${ripasso.coda.length} ${ripasso.coda.length === 1 ? 'rimasta' : 'rimaste'}`, extra: '<button class="bottone piccolo" data-az="fine-ripasso">Basta così</button>' }) + `
        <button class="carta-studio" data-az="gira"><small>${esc((materia(x.materiaId) || {}).nome || '')}</small><span>${esc(x.fronte)}</span>${ripasso.girata ? `<hr><span class="retro">${esc(x.retro)}</span>` : '<em>Tocca per vedere la risposta</em>'}</button>
        ${ripasso.girata ? '<div class="risposte"><button class="bottone" data-az="non-sapevo">Non la sapevo</button><button class="bottone pieno" data-az="sapevo">La sapevo</button></div>' : ''}`;
      return;
    }
    ripasso = null;
    avviso('Ripasso finito.');
  }
  c.innerHTML = testa({ titolo: 'Carte da ripassare', conta: tot ? `${tot} in tutto` : '', extra: nuova }) + (tot
    ? `<p class="riga-ripasso">${pronte.length ? `<strong>${pronte.length}</strong> da ripassare oggi` : 'Per oggi hai ripassato tutto.'}</p><div class="risposte">${pronte.length ? '<button class="bottone pieno" data-az="ripassa">Ripassa</button>' : ''}<button class="bottone" data-az="tutte-carte">Vedi tutte</button></div>`
    : '<p class="cal-vuoto">Scrivi una domanda e la sua risposta. Quelle che sai tornano sempre più di rado, quelle che sbagli tornano subito.</p>');
}
let tutteSessioni = false;
function disegnaSessioni() {
  const l = [...A.dati.sessioni].sort((a, b) => b.inizio - a.inizio), mostrate = tutteSessioni ? l.slice(0, 200) : l.slice(0, 5);
  $('#st-sessioni').innerHTML = testa({ titolo: 'Sessioni', conta: l.length ? `${inOre(l.reduce((x, s) => x + s.minuti, 0))} in tutto` : '', extra: `<button class="bottone piccolo" data-az="nuova-sessione">${ICONE.piu}A mano</button>` })
    + (l.length ? `<ul class="sessioni">${mostrate.map(s => {
      const m = materia(s.materiaId), c = A.dati.compiti.find(x => x.id === s.compitoId);
      return `<li class="voce tocca sessione" data-az="modifica-sessione" data-id="${esc(s.id)}"><i class="punto" style="background:${esc(m ? m.colore : 'var(--spento)')}"></i><div class="testo-voce"><div class="titolo">${esc([m ? m.nome : 'Senza materia', c ? c.testo : ''].filter(Boolean).join(' · '))}</div><div class="dettaglio">${esc([`${nomeGiorno(daChiave(s.giorno), S.oggi)}${giorniTra(daChiave(s.giorno), S.oggi) > 6 ? ` ${dataCorta(daChiave(s.giorno))}` : ''}${s.tipo === 'mano' ? '' : ` dalle ${oraDi(s.inizio)}`}`, s.nota].filter(Boolean).join(' · '))}</div></div><span class="lato">${inOre(s.minuti)}</span></li>`;
    }).join('')}</ul>${l.length > 5 ? `<button class="bottone" data-az="altre-sessioni">${tutteSessioni ? 'Mostra meno' : 'Mostra tutte'}</button>` : ''}` : '<p class="cal-vuoto">Ogni sessione finita resta scritta qui, con materia e durata.</p>');
}
export function disegna(da = null) {
  if (!el.firstChild) return;
  if (!materia(t.materiaId)) t.materiaId = '';
  disegnaTimer(); disegnaScelte(); disegnaOggi(); disegnaStatistiche(); disegnaEsami(); disegnaCarte(); disegnaSessioni();
  if (da !== 'compiti-studio') disegnaCompiti();
}
export function mostra() {
  if (!el.firstChild) monta();
  disegna();
  if (!fermo) {
    $$('#st-statistiche .barra i').forEach((b, i) => animate(b, { scaleY: [0, 1], ease: molla, duration: 700, delay: 120 + i * 35 }));
  }
}

/* ---------- Moduli ---------- */
const sceltaMateria = (attuale, nome = 'materiaId') => campo('Materia', scelta(nome, [['', 'Nessuna'], ...A.dati.materie.map(m => [m.id, m.nome])], attuale));
const togli = (elenco, id, testo) => {
  const copia = A.dati[elenco].find(x => x.id === id);
  modificaArchivio(d => { d[elenco] = d[elenco].filter(x => x.id !== id); });
  avviso(testo, { azione: 'Annulla', fai: () => modificaArchivio(d => { d[elenco].push(copia); }) });
};
const mettiIn = (elenco, x) => modificaArchivio(d => { const i = d[elenco].findIndex(y => y.id === x.id); if (i < 0) d[elenco].push(x); else d[elenco][i] = { ...d[elenco][i], ...x }; });

function foglioMateria(m = null) {
  const colore = m ? m.colore : Studio.COLORI[A.dati.materie.length % Studio.COLORI.length];
  apriFoglio({
    titolo: m ? 'Modifica materia' : 'Nuova materia',
    corpo: campo('Nome', `<input name="nome" maxlength="40" value="${esc(m ? m.nome : '')}" autocomplete="off">`)
      + `<fieldset class="colori"><legend>Colore</legend>${Studio.COLORI.map((c, i) => `<label><input type="radio" name="colore" value="${c}" aria-label="Colore ${i + 1}"${c === colore ? ' checked' : ''}><i style="background:${c}"></i></label>`).join('')}</fieldset>`,
    salva(f) {
      const nome = f.get('nome').trim();
      if (!nome) return 'Scrivi il nome della materia.';
      const x = { id: m ? m.id : uid(), nome, colore: f.get('colore') };
      mettiIn('materie', x);
      metti({ ...t, materiaId: x.id }); disegnaScelte();
    },
    elimina: m ? () => togli('materie', m.id, `${m.nome} tolta. Le sessioni restano.`) : null
  });
}
function foglioCompito(c) {
  apriFoglio({
    titolo: 'Modifica compito',
    corpo: campo('Cosa', `<input name="testo" maxlength="200" value="${esc(c.testo)}">`) + sceltaMateria(c.materiaId)
      + `<div class="campi">${campo('Entro', `<input name="scadenza" type="date" value="${esc(c.scadenza || '')}">`)}${campo('Pomodori previsti', `<input name="stima" inputmode="numeric" value="${c.stima || ''}">`)}</div>`,
    salva(f) {
      const testo = f.get('testo').trim();
      if (!testo) return 'Scrivi cosa devi fare.';
      mettiIn('compiti', { id: c.id, testo, materiaId: f.get('materiaId'), scadenza: f.get('scadenza'), stima: Math.min(99, parseInt(f.get('stima'), 10) || 0) });
    },
    elimina: () => togli('compiti', c.id, 'Compito tolto')
  });
}
function foglioEsame(e = null) {
  apriFoglio({
    titolo: e ? 'Modifica data' : 'Nuovo esame o verifica',
    corpo: campo('Nome', `<input name="nome" maxlength="80" value="${esc(e ? e.nome : '')}" autocomplete="off">`) + `<div class="campi">${campo('Quando', `<input name="data" type="date" value="${esc(e ? e.data : '')}">`)}${sceltaMateria(e ? e.materiaId : t.materiaId)}</div>`,
    salva(f) {
      if (!f.get('nome').trim()) return 'Scrivi il nome.';
      if (!f.get('data')) return 'Scegli la data.';
      mettiIn('esami', { id: e ? e.id : uid(), nome: f.get('nome').trim(), data: f.get('data'), materiaId: f.get('materiaId') });
    },
    elimina: e ? () => togli('esami', e.id, `${e.nome} tolto`) : null
  });
}
function foglioCarta(c = null) {
  apriFoglio({
    titolo: c ? 'Modifica carta' : 'Nuova carta',
    corpo: campo('Domanda', `<textarea name="fronte" rows="2" maxlength="600">${esc(c ? c.fronte : '')}</textarea>`) + campo('Risposta', `<textarea name="retro" rows="3" maxlength="1500">${esc(c ? c.retro : '')}</textarea>`) + sceltaMateria(c ? c.materiaId : t.materiaId),
    salva(f) {
      const fronte = f.get('fronte').trim(), retro = f.get('retro').trim();
      if (!fronte || !retro) return 'Servono sia la domanda sia la risposta.';
      mettiIn('carte', { ...(c || { id: uid(), livello: 0, ripassi: 0, prossima: chiaveGiorno(S.oggi) }), fronte, retro, materiaId: f.get('materiaId') });
    },
    elimina: c ? () => togli('carte', c.id, 'Carta tolta') : null
  });
}
function foglioTutteCarte() {
  const d = apriFoglio({
    titolo: 'Tutte le carte', bottone: 'Chiudi', salva: () => {},
    corpo: `<ul class="elenco-carte">${A.dati.carte.map(c => `<li><button type="button" data-id="${esc(c.id)}"><b>${esc(c.fronte)}</b><span>${esc([(materia(c.materiaId) || {}).nome, c.prossima <= chiaveGiorno(S.oggi) ? 'da ripassare' : `torna il ${dataCorta(daChiave(c.prossima))}`].filter(Boolean).join(' · '))}</span></button></li>`).join('')}</ul>`
  });
  d.addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) { d.close(); d.remove(); foglioCarta(A.dati.carte.find(c => c.id === b.dataset.id)); } });
}
function foglioSessione(s = null) {
  apriFoglio({
    titolo: s ? 'Modifica sessione' : 'Sessione a mano',
    corpo: `<div class="campi">${campo('Giorno', `<input name="giorno" type="date" max="${chiaveGiorno(S.oggi)}" value="${esc(s ? s.giorno : chiaveGiorno(S.oggi))}">`)}${campo('Minuti', `<input name="minuti" inputmode="numeric" value="${s ? s.minuti : ''}">`)}</div>` + sceltaMateria(s ? s.materiaId : t.materiaId)
      + campo('Nota', `<input name="nota" maxlength="300" value="${esc(s ? s.nota : '')}" placeholder="Cosa hai fatto, cosa resta da rivedere">`),
    salva(f) {
      const minuti = parseInt(f.get('minuti'), 10), giorno = f.get('giorno');
      if (!(minuti > 0 && minuti <= 1440)) return 'Scrivi i minuti.';
      if (!giorno || giorno > chiaveGiorno(S.oggi)) return 'Scegli un giorno non futuro.';
      const inizio = s && s.giorno === giorno ? s.inizio : daChiave(giorno).getTime() + 12 * 3600000;
      mettiIn('sessioni', { ...(s || { id: uid(), tipo: 'mano', intera: false, compitoId: '' }), giorno, minuti, inizio, fine: inizio + minuti * 60000, materiaId: f.get('materiaId'), nota: f.get('nota').trim() });
    },
    elimina: s ? () => togli('sessioni', s.id, 'Sessione tolta') : null
  });
}
function foglioOpzioni() {
  const o = opz(), num = (n, et) => campo(et, `<input name="${n}" inputmode="numeric" value="${o[n]}">`), si = (n, et) => `<label class="interruttore"><input type="checkbox" name="${n}"${o[n] ? ' checked' : ''}><i></i><span>${et}</span></label>`;
  apriFoglio({
    titolo: 'Opzioni del timer',
    corpo: `<div class="campi tre">${num('lavoro', 'Concentrazione')}${num('pausa', 'Pausa')}${num('lunga', 'Pausa lunga')}</div><div class="campi">${num('ogni', 'Pausa lunga ogni')}${num('obiettivo', 'Obiettivo al giorno')}</div>
      <p class="nota-carta">Tempi in minuti. La pausa lunga arriva dopo il numero di pomodori che scegli.</p>
      ${campo('Sottofondo mentre studi', scelta('sottofondo', Suoni.SOTTOFONDI, o.sottofondo))}
      ${si('avvioAutomatico', 'Pause e pomodori partono da soli')}${si('suono', 'Rintocco alla fine')}${si('notifiche', 'Notifica se sono in un’altra scheda')}`,
    salva(f) {
      const nuovo = {};
      for (const [n, min, max] of [['lavoro', 1, 180], ['pausa', 1, 60], ['lunga', 1, 90], ['ogni', 2, 8], ['obiettivo', 5, 960]]) {
        const v = parseInt(f.get(n), 10);
        if (!(v >= min && v <= max)) return { lavoro: 'La concentrazione va da 1 a 180 minuti.', pausa: 'La pausa va da 1 a 60 minuti.', lunga: 'La pausa lunga va da 1 a 90 minuti.', ogni: 'La pausa lunga va ogni 2–8 pomodori.', obiettivo: 'L’obiettivo va da 5 a 960 minuti.' }[n];
        nuovo[n] = v;
      }
      for (const n of ['avvioAutomatico', 'suono', 'notifiche']) nuovo[n] = f.has(n);
      nuovo.sottofondo = f.get('sottofondo');
      if (nuovo.notifiche && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission();
      if (nuovo.notifiche && 'Notification' in window && Notification.permission === 'denied') avviso('Le notifiche sono bloccate nelle impostazioni del browser per questo sito.');
      modificaArchivio(d => { d.studio = { ...d.studio, ...nuovo }; });
      inMoto();
    }
  });
}

/* ---------- Azioni ---------- */
const prendi = (elenco, b) => A.dati[elenco].find(x => x.id === b.dataset.id);
const azioni = {
  avvia: avviaOPausa,
  chiudi,
  salta() { if (t.primo !== null) return chiudi(); metti(T.faseDopo(t, opz(), t.fase === 'lavoro' ? false : true)); },
  modo(b) {
    if (b.dataset.modo === t.modo) return;
    if (t.primo !== null) return avviso('Prima termina la sessione in corso.');
    metti({ ...t, modo: b.dataset.modo, fase: 'lavoro' });
  },
  materia(b) { metti({ ...t, materiaId: b.dataset.id === t.materiaId ? '' : b.dataset.id }); disegnaScelte(); },
  'nuova-materia': () => foglioMateria(),
  'modifica-materia': () => foglioMateria(materia(t.materiaId)),
  opzioni: foglioOpzioni,
  schermo() {
    const si = document.body.classList.toggle('concentrato');
    animate('#st-timer', { scale: [.97, 1], opacity: [.4, 1], ease: molla, duration: durata(420) });
    if (si && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen();
  },
  pensiero(form) {
    const testo = form.elements.testo.value.trim();
    if (!testo) return;
    form.reset();
    modificaArchivio(d => { d.pensieri.push({ id: uid(), testo, creato: Date.now() }); });
  },
  'via-pensiero'(b) { togli('pensieri', b.dataset.id, 'Tolto'); },
  'nuovo-compito'(form) {
    const f = new FormData(form), testo = f.get('testo').trim();
    if (!testo) return;
    form.reset();
    modificaArchivio(d => { d.compiti.push({ id: uid(), testo, materiaId: t.materiaId, scadenza: f.get('scadenza') || '', stima: 0, fatto: null, creato: Date.now() }); });
  },
  compito(li) {
    const fatta = !li.classList.contains('fatta');
    if (modificaArchivio(d => { const c = d.compiti.find(x => x.id === li.dataset.id); if (c) c.fatto = fatta ? chiaveGiorno(S.oggi) : null; }, 'compiti-studio')) segna(li, fatta);
    if (fatta && t.compitoId === li.dataset.id) { metti({ ...t, compitoId: '' }); disegnaScelte(); }
  },
  lavoraci(b) {
    const c = prendi('compiti', b);
    metti({ ...t, compitoId: t.compitoId === c.id ? '' : c.id, materiaId: c.materiaId || t.materiaId });
    disegnaScelte(); disegnaCompiti();
  },
  'lascia-compito'() { metti({ ...t, compitoId: '' }); disegnaScelte(); disegnaCompiti(); },
  'modifica-compito': b => foglioCompito(prendi('compiti', b)),
  'nuovo-esame': () => foglioEsame(),
  'modifica-esame': b => foglioEsame(prendi('esami', b)),
  'nuova-carta': () => foglioCarta(),
  'tutte-carte': foglioTutteCarte,
  ripassa() { ripasso = { coda: Studio.daRipassare(A.dati, S.oggi).map(c => c.id), girata: false }; disegnaCarte(); },
  'fine-ripasso'() { ripasso = null; disegnaCarte(); },
  gira() { if (ripasso.girata) return; ripasso.girata = true; disegnaCarte(); animate('.retro', { opacity: [0, 1], translateY: [6, 0], ease: molla, duration: durata(320) }); },
  sapevo: () => rispondi(true),
  'non-sapevo': () => rispondi(false),
  'nuova-sessione': () => foglioSessione(),
  'modifica-sessione': b => foglioSessione(prendi('sessioni', b)),
  'altre-sessioni'() { tutteSessioni = !tutteSessioni; disegnaSessioni(); }
};
function rispondi(laSapevo) {
  const id = ripasso.coda.shift();
  if (!laSapevo) ripasso.coda.push(id); // quella sbagliata torna in fondo, finché non la sai
  ripasso.girata = false;
  // una carta sbagliata poco fa e poi azzeccata riparte comunque dal primo gradino
  modificaArchivio(d => { const i = d.carte.findIndex(c => c.id === id); if (i >= 0) d.carte[i] = Studio.ripassata(d.carte[i], laSapevo, S.oggi); });
  if ($('.carta-studio')) animate('.carta-studio', { opacity: [0, 1], translateX: [16, 0], ease: molla, duration: durata(320) });
}

export function avvia() {
  $('#timer').addEventListener('click', avviaOPausa);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { batti(); inMoto(); } });
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) document.body.classList.remove('concentrato'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') document.body.classList.remove('concentrato'); });
  // un'altra finestra della dashboard ha mosso il timer
  window.addEventListener('storage', e => { if (e.key === T.CHIAVE && e.newValue) { try { t = { ...T.nuovo(), ...JSON.parse(e.newValue) }; inMoto(); disegnaTimer(); } catch (x) {} } });
  batti(); inMoto();
}
