/* La mia giornata: la scheda Oggi con i dati veri delle mie app.
   Movimento: molle senza rimbalzo per tutto, un filo di rimbalzo solo quando una spunta viene messa.
   Ogni movimento parte dal valore attuale sullo schermo, quindi si può interrompere. */
import { locali, daDrive, accesso, APP } from './fonti.js';
import * as M from './modello.js';
import * as Routine from './routine.js';
import { esempio } from './esempio.js';

const { animate, spring, stagger } = anime;
const radice = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const q = new URLSearchParams(location.search);
const fermo = matchMedia('(prefers-reduced-motion: reduce)').matches || q.has('statico');
const molla = spring({ bounce: 0, duration: 420 });
const mollaViva = spring({ bounce: 0.28, duration: 380 });
const durata = ms => (fermo ? 0 : ms);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- Dati ---------- */
const adesso = new Date();
const modoEsempio = q.has('esempio');
let fonti = modoEsempio ? esempio(adesso) : locali();
// in modalità esempio la routine vive solo in memoria
const memoria = new Map();
const depositoRoutine = modoEsempio
  ? { getItem: k => memoria.get(k) ?? null, setItem: (k, v) => memoria.set(k, v) }
  : localStorage;
const routineDati = Routine.carica(depositoRoutine);
if (modoEsempio) { routineDati.fatte[M.chiaveGiorno(adesso)] = ['mattina']; }
const statoDrive = { fase: modoEsempio ? 'esempio' : 'attesa', ora: null, errore: '' };

/* ---------- Pezzi di interfaccia ---------- */
const FRECCIA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="m9 6 6 6-6 6"/></svg>';
const SPUNTA = '<span class="spunta"><span class="riempi"></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5.5 12.5 4.5 4.5 8.5-9.5"/></svg></span>';

function testa({ area, titolo, conta, url, link }) {
  return `<div class="carta-testa">
    ${area ? `<i class="punto" style="background:var(--${area})"></i>` : ''}<h2>${esc(titolo)}</h2>
    ${conta ? `<span class="conta">${esc(conta)}</span>` : ''}
    ${url ? `<a class="apri" href="${url}">${esc(link)}${FRECCIA}</a>` : ''}
  </div>`;
}
function riga({ titolo, dettaglio = '', lato = '', fatta = false, quota = null, colore = '', href = '', id = '' }) {
  const tag = href ? 'a' : 'li';
  const attr = href ? `href="${href}"` : `role="checkbox" aria-checked="${fatta}" tabindex="0" data-id="${esc(id)}"`;
  return `<${tag} class="voce tocca${fatta ? ' fatta' : ''}" ${attr}>${SPUNTA}
    <div class="testo-voce"><div class="titolo">${esc(titolo)}</div>${dettaglio ? `<div class="dettaglio">${esc(dettaglio)}</div>` : ''}
    ${quota !== null ? `<div class="barretta"><i style="background:${colore};transform:scaleX(${quota})" data-quota="${quota}"></i></div>` : ''}</div>
    <span class="lato">${esc(lato)}</span></${tag}>`;
}
function vuoto(testo, app) {
  return `<div class="vuoto-carta"><p>${esc(testo)}</p>${app ? `<a class="bottone" href="${app.url}">Apri ${esc(app.nome)}${FRECCIA}</a>` : ''}</div>`;
}
const NESSUN_DATO = 'Su questo dispositivo non ci sono ancora dati. Aprila qui una volta, oppure collega Google in fondo alla pagina.';

/* ---------- Carte ---------- */
const giorno = { oggi: adesso };
let modello = {};

function calcola() {
  modello = {
    abitudini: M.abitudiniDelGiorno(fonti.abitudini, giorno.oggi),
    allenamento: M.allenamentoDiOggi(fonti.hexis),
    routine: Routine.delGiorno(routineDati, giorno.oggi),
    soldi: M.soldiDelMese(fonti.finanze, giorno.oggi),
    libro: M.libroInLettura(fonti.libri, giorno.oggi)
  };
}

function cartaAbitudini() {
  const v = modello.abitudini, app = APP.abitudini;
  const conta = v && v.length ? `${v.filter(x => x.fatta).length}/${v.length}` : '';
  let corpo;
  if (!v) corpo = vuoto(NESSUN_DATO.replace('Aprila', 'Apri l’app'), app);
  else if (!v.length) corpo = vuoto('Oggi nessuna abitudine in programma.', null);
  else corpo = `<ul>${v.map(h => riga({ titolo: h.nome, dettaglio: h.dettaglio, lato: h.ora, fatta: h.fatta, quota: h.quantita && !h.fatta ? h.quota : null, colore: 'var(--abitudini)', href: app.url })).join('')}</ul>`;
  return testa({ area: 'abitudini', titolo: 'Abitudini', conta, url: app.url, link: 'Apri' }) + corpo;
}
function cartaAllenamento() {
  const a = modello.allenamento, app = APP.hexis;
  let corpo, conta = '';
  if (!a) corpo = vuoto(fonti.hexis ? 'Nella scheda non ci sono ancora allenamenti.' : NESSUN_DATO.replace('Aprila', 'Apri l’app'), app);
  else {
    conta = `${a.voci.filter(x => x.fatta).length}/${a.voci.length}`;
    corpo = `<span class="etichetta">Settimana ${esc(a.settimana)} · ${esc(a.nomeGiorno)}</span>
      <ul>${a.voci.map(x => riga({ titolo: x.nome, dettaglio: x.saltato ? 'Saltato' : x.dettaglio, fatta: x.fatta, href: app.url })).join('')}</ul>`;
  }
  return testa({ area: 'allenamento', titolo: 'Allenamento', conta, url: app.url, link: 'Hexis' }) + corpo;
}
function cartaRoutine() {
  const r = modello.routine;
  return testa({ area: 'routine', titolo: 'Routine', conta: `${r.filter(x => x.fatta).length}/${r.length}` }) +
    `<ul>${r.map(x => riga({ titolo: x.nome, dettaglio: x.dettaglio, lato: x.ora, fatta: x.fatta, id: x.id })).join('')}</ul>
     <p class="nota-carta">Si modifica nella sezione Routine, in arrivo.</p>`;
}
function cartaSoldi() {
  const s = modello.soldi, app = APP.finanze;
  if (!s) return testa({ titolo: 'Soldi del mese', url: app.url, link: 'Le mie finanze' }) + vuoto(NESSUN_DATO.replace('Aprila', 'Apri l’app'), app);
  const tot = s.categorie.reduce((x, c) => x + c.tot, 0) || 1;
  const col = c => c.altro || !c.colore ? 'var(--traccia)' : c.colore;
  const punto = c => c.altro || !c.colore ? 'var(--spento)' : c.colore;
  const segno = s.rimasti < 0 ? '−' : '';
  return testa({ titolo: `Soldi di ${s.nomeMese}`, url: app.url, link: 'Le mie finanze' }) + `
    <div class="cifra${s.rimasti < 0 ? ' negativa' : ''}">${segno}${M.euro(Math.abs(s.rimasti))}</div>
    <p class="cifra-sotto">${s.rimasti < 0 ? 'oltre le entrate' : 'rimasti'} questo mese · entrate ${M.euro(s.entrate)}, spese ${M.euro(s.uscite)}</p>
    ${s.categorie.length ? `<div class="barra-spese" aria-hidden="true">${s.categorie.map(c => `<i style="flex:${c.tot / tot};background:${col(c)}"></i>`).join('')}</div>
    <ul class="voci-spese">${s.categorie.map(c => `<li><i class="punto" style="background:${punto(c)}"></i>${esc(c.nome)} ${M.euro(c.tot)}</li>`).join('')}</ul>` : ''}
    <div class="bollette">${s.scadenze.length
      ? s.scadenze.map(b => `<div class="bolletta"><span>${esc(b.nome)} · ${b.oggi ? 'scade oggi' : `scade il ${b.giorno}`}</span><span>${M.euroCent(b.importo)}</span></div>`).join('')
      : '<div class="bolletta"><span>Nessun pagamento nei prossimi 14 giorni</span><span></span></div>'}</div>`;
}
function cartaLibro() {
  const l = modello.libro, app = APP.libri;
  const t = testa({ titolo: 'In lettura', url: app.url, link: 'I miei libri' });
  if (!l) return t + vuoto(NESSUN_DATO.replace('Aprila', 'Apri l’app'), app);
  if (l.nessuno) return t + vuoto('Nessun libro in lettura in questo momento.', app);
  const copertina = l.copertina
    ? `<img class="copertina" src="${esc(l.copertina)}" alt="" loading="lazy" referrerpolicy="no-referrer">`
    : `<div class="copertina" aria-hidden="true">${esc(l.titolo)}</div>`;
  const extra = [l.capitoli ? `${l.capitoli} ${l.capitoli === 1 ? 'capitolo riassunto' : 'capitoli riassunti'}` : '', l.parole ? `${l.parole} ${l.parole === 1 ? 'parola nuova' : 'parole nuove'} questa settimana` : ''].filter(Boolean).join(' · ');
  return t + `<a class="libro" href="${app.url}">${copertina}
    <div style="min-width:0"><h3>${esc(l.titolo)}</h3><p>${esc(l.autore)}</p>
      ${l.pagine ? `<div class="avanza"><i style="transform:scaleX(${l.quota})" data-quota="${l.quota}"></i></div><p>Pagina ${l.pagina} di ${l.pagine}</p>` : `<p>Pagina ${l.pagina}</p>`}
      ${extra ? `<p>${esc(extra)}</p>` : ''}${l.altri ? `<p>e altri ${l.altri} in lettura</p>` : ''}
    </div></a>`;
}

function disegnaCarte() {
  $('#carta-abitudini').innerHTML = cartaAbitudini();
  $('#carta-allenamento').innerHTML = cartaAllenamento();
  $('#carta-routine').innerHTML = cartaRoutine();
  $('#carta-soldi').innerHTML = cartaSoldi();
  $('#carta-libro').innerHTML = cartaLibro();
  const a = modello.allenamento;
  $('#giorno-allenamento').textContent = a && !a.completo ? ` · ${a.nomeGiorno}` : '';
  collegaRoutine();
}

/* ---------- Routine: l'unica cosa che si spunta qui ---------- */
function segna(voce, fatta) {
  voce.classList.toggle('fatta', fatta);
  voce.setAttribute('aria-checked', String(fatta));
  const riempi = $('.riempi', voce), segno = $('.spunta path', voce);
  if (fatta) {
    animate(riempi, { scale: [0, 1], ease: mollaViva, duration: durata(380) });
    animate(segno, { strokeDashoffset: [24, 0], ease: 'out(3)', duration: durata(260), delay: durata(90) });
  } else {
    animate(segno, { strokeDashoffset: 24, ease: 'out(3)', duration: durata(160) });
    animate(riempi, { scale: 0, ease: molla, duration: durata(300) });
  }
}
function collegaRoutine() {
  $$('#carta-routine .voce').forEach(v => {
    const cambia = () => {
      const fatta = Routine.cambia(routineDati, giorno.oggi, v.dataset.id);
      Routine.salva(routineDati, depositoRoutine);
      segna(v, fatta);
      if (fatta && navigator.vibrate) navigator.vibrate(8);
      modello.routine = Routine.delGiorno(routineDati, giorno.oggi);
      const r = modello.routine;
      $('#carta-routine .conta').textContent = `${r.filter(x => x.fatta).length}/${r.length}`;
      aggiornaRiepilogo();
    };
    v.addEventListener('click', cambia);
    v.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); cambia(); } });
  });
}

/* ---------- Anelli della giornata ---------- */
const AREE = [
  { id: 'abitudini', nome: 'Abitudini', conta: () => modello.abitudini && modello.abitudini.length ? modello.abitudini : null },
  { id: 'allenamento', nome: 'Allenamento', conta: () => modello.allenamento ? modello.allenamento.voci : null },
  { id: 'routine', nome: 'Routine', conta: () => modello.routine.length ? modello.routine : null }
];
const quoteDisegnate = new Map();
const statoPercento = { v: 0 };
let primoGiro = true;
const NS = 'http://www.w3.org/2000/svg';

function aggiornaRiepilogo() {
  const presenti = AREE.map(a => ({ ...a, voci: a.conta() })).filter(a => a.voci);
  const svg = $('#anelli');
  const chiave = presenti.map(a => a.id).join();
  // se cambiano le aree presenti (es. arrivano i dati da Drive) gli anelli si ridisegnano
  if (svg.dataset.aree !== chiave) {
    svg.dataset.aree = chiave;
    svg.innerHTML = '';
    const spessore = presenti.length > 3 ? 10 : 12, spazio = 4;
    let r = 60 - spessore / 2;
    for (const a of presenti) {
      const giro = 2 * Math.PI * r;
      const traccia = document.createElementNS(NS, 'circle'), arco = document.createElementNS(NS, 'circle');
      for (const c of [traccia, arco]) {
        c.setAttribute('cx', 60); c.setAttribute('cy', 60); c.setAttribute('r', r);
        c.setAttribute('fill', 'none'); c.setAttribute('stroke-width', spessore); c.style.stroke = `var(--${a.id})`;
      }
      traccia.style.strokeOpacity = '.16';
      arco.setAttribute('stroke-linecap', 'round'); arco.setAttribute('transform', 'rotate(-90 60 60)');
      arco.style.strokeDasharray = giro;
      arco.style.strokeDashoffset = giro * (1 - (quoteDisegnate.get(a.id) || 0));
      arco.dataset.area = a.id; arco.dataset.giro = giro;
      svg.append(traccia, arco);
      r -= spessore + spazio;
    }
    $('#legenda').innerHTML = presenti.map(a => `<li><i class="punto" style="background:var(--${a.id})"></i>${a.nome}<b data-area="${a.id}"></b></li>`).join('');
  }
  let fatte = 0, totale = 0;
  presenti.forEach((a, i) => {
    const f = a.voci.filter(x => x.fatta).length, t = a.voci.length;
    fatte += f; totale += t;
    $(`#legenda b[data-area="${a.id}"]`).textContent = `${f}/${t}`;
    const arco = $(`#anelli circle[data-area="${a.id}"]`);
    quoteDisegnate.set(a.id, f / t);
    animate(arco, {
      strokeDashoffset: arco.dataset.giro * (1 - f / t), ease: molla,
      duration: durata(primoGiro ? 900 : 420), delay: primoGiro && !fermo ? 260 + i * 70 : 0
    });
  });
  const p = totale ? Math.round((fatte / totale) * 100) : 0;
  $('#percentuale-sotto').textContent = totale ? `${fatte} di ${totale} cose fatte oggi` : 'Niente in programma oggi';
  animate(statoPercento, {
    v: p, ease: molla, duration: durata(primoGiro ? 900 : 420), delay: primoGiro && !fermo ? 260 : 0, modifier: Math.round,
    onUpdate: () => { $('#percentuale').textContent = `${statoPercento.v}%`; },
    onComplete: () => { $('#percentuale').textContent = `${p}%`; }
  });
  if (arcoOggi) animate(arcoOggi, { strokeDashoffset: GIRO_G * (1 - (totale ? fatte / totale : 0)), ease: molla, duration: durata(420) });
  primoGiro = false;
}

/* ---------- Settimana ---------- */
const lunedi = new Date(adesso); lunedi.setHours(12, 0, 0, 0); lunedi.setDate(lunedi.getDate() - ((lunedi.getDay() + 6) % 7));
const NOMI = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];
const GIRO_G = 2 * Math.PI * 13;
let arcoOggi = null;
function disegnaSettimana() {
  const ab = M.settimanaAbitudini(fonti.abitudini, lunedi, adesso);
  const sett = $('#settimana');
  const nuova = !sett.children.length;
  NOMI.forEach((n, i) => {
    const g = new Date(lunedi); g.setDate(lunedi.getDate() + i);
    const oggi = M.chiaveGiorno(g) === M.chiaveGiorno(adesso);
    const passato = !oggi && g < adesso;
    // quota di un giorno passato: media di abitudini e routine (dove ci sono)
    const parti = [ab[i], Routine.quotaDelGiorno(routineDati, g)].filter(x => x !== null && x !== undefined);
    const quota = passato && parti.length ? parti.reduce((s, x) => s + x, 0) / parti.length : 0;
    let d = sett.children[i];
    if (nuova) {
      d = document.createElement('div');
      d.className = 'giorno vetro' + (oggi ? ' oggi' : passato ? '' : ' futuro');
      d.setAttribute('data-entra', '');
      d.setAttribute('aria-label', `${n} ${g.getDate()}${oggi ? ', oggi' : ''}`);
      d.innerHTML = `<span class="nome">${n}</span>
        <svg viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="13" fill="none" stroke="currentColor" stroke-opacity=".16" stroke-width="3.5"/>
        <circle class="arco" cx="17" cy="17" r="13" fill="none" stroke="${oggi ? 'currentColor' : 'var(--fatto)'}" stroke-width="3.5" stroke-linecap="round" style="stroke-dasharray:${GIRO_G};stroke-dashoffset:${GIRO_G}"/></svg>
        <span class="num">${g.getDate()}</span>`;
      sett.append(d);
      if (oggi) arcoOggi = $('.arco', d);
    }
    if (!oggi) animate($('.arco', d), { strokeDashoffset: GIRO_G * (1 - quota), ease: molla, duration: durata(nuova ? 800 : 420), delay: nuova && !fermo ? 300 + i * 40 : 0 });
  });
}

/* ---------- Fonti: da dove arrivano i dati ---------- */
function disegnaFonti() {
  const el = $('#fonti');
  const ora = statoDrive.ora ? statoDrive.ora.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) : '';
  let testo, bottone = '';
  if (statoDrive.fase === 'esempio') testo = 'Dati di esempio: niente viene salvato';
  else if (statoDrive.fase === 'collegato') {
    testo = `Dati da questo dispositivo e da Google Drive${accesso.email() ? ` (${esc(accesso.email())})` : ''}${ora ? ` · aggiornati alle ${ora}` : ''}`;
    bottone = '<button class="bottone" id="aggiorna">Aggiorna</button>';
  } else if (statoDrive.fase === 'in-corso') testo = 'Leggo i dati da Google Drive…';
  else {
    testo = 'Dati di questo dispositivo. Collega Google per vedere gli stessi dati su telefono e computer';
    bottone = '<button class="bottone" id="collega">Collega Google</button>';
  }
  el.innerHTML = `<p>${testo}${statoDrive.errore ? `<br><span class="errore">${esc(statoDrive.errore)}</span>` : ''}</p>${bottone}`;
  const c = $('#collega', el), a = $('#aggiorna', el);
  if (c) c.addEventListener('click', async () => {
    try { await accesso.token({ interattivo: true }); await caricaDaDrive(); }
    catch (e) { statoDrive.errore = e.message; disegnaFonti(); }
  });
  if (a) a.addEventListener('click', () => ricarica(true));
}

async function caricaDaDrive() {
  if (modoEsempio || !accesso.valido()) { if (!modoEsempio) statoDrive.fase = 'spento'; disegnaFonti(); return; }
  statoDrive.fase = 'in-corso'; disegnaFonti();
  const r = await daDrive(locali());
  if (!r) { statoDrive.fase = 'spento'; disegnaFonti(); return; }
  fonti = { ...locali(), ...r.dati };
  statoDrive.fase = 'collegato'; statoDrive.ora = new Date(); statoDrive.errore = r.errore;
  aggiornaTutto();
  disegnaFonti();
}

function aggiornaTutto() {
  calcola();
  disegnaCarte();
  disegnaSettimana();
  aggiornaRiepilogo();
}

// tornando sulla pagina (es. dopo aver usato un'app) si rileggono i dati, al massimo una volta al minuto
let ultimaLettura = Date.now();
function ricarica(forza) {
  if (modoEsempio || (!forza && Date.now() - ultimaLettura < 60000)) return;
  ultimaLettura = Date.now();
  fonti = locali();
  aggiornaTutto();
  caricaDaDrive();
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') ricarica(false); });

/* ---------- Data e saluto ---------- */
const ora = adesso.getHours();
$('#saluto').innerHTML = `${ora < 5 ? 'Buonanotte' : ora < 13 ? 'Buongiorno' : ora < 18 ? 'Buon pomeriggio' : 'Buonasera'},<br>Gabriele`;
const data = adesso.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
$('#data-oggi').textContent = data.charAt(0).toUpperCase() + data.slice(1);

/* ---------- Schede in alto: la pillola scorre e il testo cambia colore mentre passa ---------- */
const riga_ = $('#schede');
const copia = $('#schede-attiva');
$$('button', riga_).forEach(b => { const s = document.createElement('span'); s.textContent = b.textContent; copia.append(s); });
const taglio = { l: 0, r: 0 };
const posa = () => { copia.style.clipPath = `inset(0 ${taglio.r}px 0 ${taglio.l}px round 999px)`; };
function vaiA(btn, subito) {
  copia.style.left = riga_.offsetLeft + 'px';
  copia.style.top = riga_.offsetTop + 'px';
  const L = btn.offsetLeft, W = btn.offsetWidth, tot = riga_.scrollWidth;
  if (subito || fermo) { taglio.l = L; taglio.r = tot - L - W; posa(); return; }
  animate(taglio, { l: L, r: tot - L - W, ease: molla, duration: 420, onUpdate: posa, onComplete: posa });
}
const NOMI_VISTE = { calendario: 'Calendario', pasti: 'Spesa e pasti', routine: 'Routine', allenamento: 'Allenamento', quaderno: 'Quaderno', soldi: 'Soldi', timer: 'Timer' };
function mostraVista(id) {
  const oggi = $('#vista-oggi'), altro = $('#vista-altro');
  const entra = id === 'oggi' ? oggi : altro;
  if (id !== 'oggi') $('#altro-titolo').textContent = NOMI_VISTE[id];
  (id === 'oggi' ? altro : oggi).hidden = true;
  entra.hidden = false;
  animate(entra, { opacity: [0, 1], translateY: [8, 0], ease: molla, duration: durata(360) });
}
$$('button', riga_).forEach(b => b.addEventListener('click', () => {
  $$('button', riga_).forEach(x => x.removeAttribute('aria-current'));
  b.setAttribute('aria-current', 'page');
  vaiA(b);
  b.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: fermo ? 'auto' : 'smooth' });
  mostraVista(b.dataset.vista);
}));
const avviaSchede = () => vaiA($('[aria-current="page"]', riga_), true);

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

/* ---------- Timer di concentrazione ---------- */
const TOTALE = 25 * 60, GIRO_T = 78.54;
let resto = TOTALE, intervallo = null;
const tempo = $('#timer-tempo'), arcoT = $('#timer-arco'), iconaT = $('#timer-icona'), bottoneT = $('#timer');
const mmss = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
function disegnaTimer() {
  tempo.textContent = mmss(resto);
  animate(arcoT, { strokeDashoffset: GIRO_T * (resto / TOTALE), ease: 'linear', duration: durata(900) });
}
bottoneT.addEventListener('click', () => {
  if (intervallo) {
    clearInterval(intervallo); intervallo = null;
    iconaT.innerHTML = '<path d="M3 1.8v8.4L10 6z" fill="currentColor"/>';
    bottoneT.setAttribute('aria-label', 'Riprendi concentrazione');
    return;
  }
  if (resto === 0) resto = TOTALE;
  iconaT.innerHTML = '<path d="M3 2h2v8H3zM7 2h2v8H7z" fill="currentColor"/>';
  bottoneT.setAttribute('aria-label', 'Metti in pausa');
  intervallo = setInterval(() => {
    resto = Math.max(resto - 1, 0);
    disegnaTimer();
    if (resto === 0) { clearInterval(intervallo); intervallo = null; if (navigator.vibrate) navigator.vibrate([60, 80, 60]); }
  }, 1000);
  disegnaTimer();
});

/* ---------- Avvio ---------- */
calcola();
disegnaCarte();
disegnaSettimana();
avviaSchede(); segnaStile(true);
document.fonts.ready.then(() => { avviaSchede(); segnaStile(true); });
addEventListener('resize', () => { avviaSchede(); segnaStile(true); });
disegnaFonti();

// Entrata: una sola, breve, dall'alto verso il basso; poi barre e spunte si riempiono
if (radice.classList.contains('entra')) {
  animate('[data-entra]', { opacity: [0, 1], translateY: [12, 0], ease: molla, duration: 520, delay: stagger(35) });
  $$('.barretta i, .avanza i').forEach((b, i) => animate(b, { scaleX: [0, +b.dataset.quota], ease: molla, duration: 900, delay: 380 + i * 40 }));
  const segni = $$('.voce.fatta');
  animate(segni.map(v => $('.riempi', v)), { scale: [0, 1], ease: mollaViva, duration: 380, delay: stagger(30, { start: 300 }) });
  animate(segni.map(v => $('.spunta path', v)), { strokeDashoffset: [24, 0], ease: 'out(3)', duration: 260, delay: stagger(30, { start: 390 }) });
  animate('.barra-spese', { scaleX: [0, 1], ease: molla, duration: 900, delay: 420 });
}
aggiornaRiepilogo();
caricaDaDrive();

// Installabile come app (funziona anche senza rete con i dati già salvati)
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
