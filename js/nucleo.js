// NUCLEO: i pezzi comuni a tutte le sezioni (animazioni, righe con la spunta, avvisi, foglio per i moduli).
const { animate, spring, stagger } = anime;
export { animate, stagger };

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const q = new URLSearchParams(location.search);
export const modoEsempio = q.has('esempio');
export const fermo = matchMedia('(prefers-reduced-motion: reduce)').matches || q.has('statico');
export const molla = spring({ bounce: 0, duration: 420 });
export const mollaViva = spring({ bounce: 0.28, duration: 380 });
export const durata = ms => (fermo ? 0 : ms);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const plurale = (n, uno, tanti) => `${n} ${n === 1 ? uno : tanti}`;
export const maiuscola = s => s.charAt(0).toUpperCase() + s.slice(1);
export const vibra = x => { if (navigator.vibrate) navigator.vibrate(x); };
// "62,5" o "62.5" → 62.5; null se vuoto o non è un numero
export function leggiNumero(t) {
  let s = String(t ?? '').trim().replace(/\s|€/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/* ---------- Icone ---------- */
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICONE = {
  freccia: svg('<path d="m9 6 6 6-6 6"/>'),
  indietro: svg('<path d="m15 6-6 6 6 6"/>'),
  piu: svg('<path d="M12 5v14M5 12h14"/>'),
  meno: svg('<path d="M5 12h14"/>'),
  via: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  matita: svg('<path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/>'),
  avanti: svg('<path d="M6 5l9 7-9 7zM18 5v14"/>'),
  stop: svg('<rect x="6" y="6" width="12" height="12" rx="2"/>'),
  schermo: svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
  opzioni: svg('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'),
  spillo: svg('<path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7"/>'),
  cerca: svg('<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>'),
  su: svg('<path d="m6 15 6-6 6 6"/>'),
  giu: svg('<path d="m6 9 6 6 6-6"/>')
};

/* ---------- Pezzi di interfaccia ---------- */
export function testa({ area, titolo, conta, url, link, vista, extra = '' }) {
  const apri = url ? `<a class="apri" href="${url}">${esc(link)}${ICONE.freccia}</a>`
    : vista ? `<button class="apri" data-vai="${vista}">${esc(link)}${ICONE.freccia}</button>` : '';
  return `<div class="carta-testa">
    ${area ? `<i class="punto" style="background:var(--${area})"></i>` : ''}<h2>${esc(titolo)}</h2>
    <span class="conta">${esc(conta || '')}</span><span class="spazio"></span>${extra}${apri}
  </div>`;
}
export const SEGNO = '<span class="riempi"></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5.5 12.5 4.5 4.5 8.5-9.5"/></svg>';
// Una riga che si spunta: si tocca ovunque, tranne sui pulsanti a destra (lato = HTML già pronto).
export function riga({ id, titolo, dettaglio = '', lato = '', fatta = false, quota = null, colore = '', az = 'spunta' }) {
  return `<li class="voce tocca${fatta ? ' fatta' : ''}" data-az="${az}" data-id="${esc(id)}">
    <button class="spunta" role="checkbox" aria-checked="${fatta}" aria-label="${esc(titolo)}">${SEGNO}</button>
    <div class="testo-voce"><div class="titolo">${esc(titolo)}</div><div class="dettaglio">${esc(dettaglio)}</div>
    ${quota !== null ? `<div class="barretta"><i style="background:${colore};transform:scaleX(${quota})" data-quota="${quota}"></i></div>` : ''}</div>
    <div class="lato">${lato}</div></li>`;
}
export function vuoto(testo, app) {
  return `<div class="vuoto-carta"><p>${esc(testo)}</p>${app ? `<a class="bottone" href="${app.url}">Apri ${esc(app.nome)}${ICONE.freccia}</a>` : ''}</div>`;
}
export const NESSUN_DATO = 'Su questo dispositivo non ci sono ancora dati. Apri l’app qui una volta, oppure collega Google in fondo alla scheda Oggi.';

// La spunta si riempie (o si svuota) partendo da dov'è: si può ritoccare anche a metà.
export function segna(voce, fatta) {
  voce.classList.toggle('fatta', fatta);
  const s = $('.spunta', voce);
  s.setAttribute('aria-checked', String(fatta));
  const riempi = $('.riempi', s), segno = $('path', s);
  if (fatta) {
    vibra(8);
    animate(riempi, { scale: [0, 1], ease: mollaViva, duration: durata(380) });
    animate(segno, { strokeDashoffset: [24, 0], ease: 'out(3)', duration: durata(260), delay: durata(90) });
  } else {
    animate(segno, { strokeDashoffset: 24, ease: 'out(3)', duration: durata(160) });
    animate(riempi, { scale: 0, ease: molla, duration: durata(300) });
  }
}

/* ---------- Tocchi: un ascoltatore solo per sezione ---------- */
// azioni = { nome: (elemento, evento) => … } per gli elementi con data-az="nome"
export function ascoltaAzioni(el, azioni) {
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-az]');
    if (!b || !el.contains(b) || b.tagName === 'FORM') return;
    const f = azioni[b.dataset.az];
    if (f) f(b, e);
  });
  el.addEventListener('submit', e => {
    const f = azioni[e.target.dataset.az];
    if (!f) return;
    e.preventDefault();
    f(e.target, e);
  });
}

/* ---------- Avviso in basso, con un'azione facoltativa (di solito "Annulla") ---------- */
let elAvviso = null, timerAvviso = null;
export function avviso(testo, { azione = '', fai = null, dura = 4500 } = {}) {
  if (!elAvviso) {
    elAvviso = document.createElement('div');
    elAvviso.className = 'avviso'; elAvviso.setAttribute('role', 'status');
    document.body.append(elAvviso);
  }
  elAvviso.innerHTML = `<span>${esc(testo)}</span>${azione ? `<button>${esc(azione)}</button>` : ''}`;
  const chiudi = () => { animate(elAvviso, { translateY: 24, opacity: 0, ease: 'out(3)', duration: durata(180), onComplete: () => { elAvviso.style.visibility = 'hidden'; } }); };
  if (azione) $('button', elAvviso).addEventListener('click', () => { clearTimeout(timerAvviso); chiudi(); fai(); });
  elAvviso.style.visibility = 'visible';
  animate(elAvviso, { translateY: [24, 0], opacity: [0, 1], ease: molla, duration: durata(320) });
  clearTimeout(timerAvviso);
  timerAvviso = setTimeout(chiudi, dura);
}

/* ---------- Foglio: il pannello per aggiungere o modificare qualcosa ---------- */
// salva(FormData, form) restituisce un testo se c'è un errore da mostrare; altrimenti il foglio si chiude.
// elimina, se c'è, mostra anche il pulsante per togliere l'elemento.
export function apriFoglio({ titolo, corpo, salva, bottone = 'Salva', elimina = null }) {
  const d = document.createElement('dialog');
  d.className = 'foglio';
  d.innerHTML = `<form method="dialog" novalidate>
    <div class="foglio-testa"><h2>${esc(titolo)}</h2><button type="button" class="tondo-piccolo" data-chiudi aria-label="Chiudi">${ICONE.via}</button></div>
    ${corpo}
    <p class="foglio-errore" role="alert"></p>
    <div class="foglio-fondo">${elimina ? '<button type="button" class="bottone" data-elimina>Elimina</button>' : ''}<span class="spazio"></span>
    <button class="bottone pieno">${esc(bottone)}</button></div></form>`;
  document.body.append(d);
  const chiudi = () => {
    if (d.dataset.chiude) return;
    d.dataset.chiude = '1';
    // chiusura breve e a tempo fisso (una molla finirebbe più tardi): alla fine il fuoco torna al pulsante che ha aperto il foglio
    animate(d, { translateY: 20, opacity: 0, ease: 'out(3)', duration: durata(160), onComplete: () => { d.close(); d.remove(); } });
  };
  const form = $('form', d);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const errore = salva(new FormData(form), form);
    if (typeof errore === 'string') { $('.foglio-errore', d).textContent = errore; return; }
    chiudi();
  });
  d.addEventListener('cancel', e => { e.preventDefault(); chiudi(); });
  d.addEventListener('pointerdown', e => { if (e.target === d) chiudi(); }); // tocco fuori dal foglio
  $('[data-chiudi]', d).addEventListener('click', chiudi);
  if (elimina) $('[data-elimina]', d).addEventListener('click', () => { chiudi(); elimina(); });
  d.showModal();
  animate(d, { translateY: [28, 0], opacity: [0, 1], ease: molla, duration: durata(360) });
  return d;
}
export const campo = (etichetta, dentro, nota = '') => `<label class="campo"><span>${esc(etichetta)}</span>${dentro}${nota ? `<small>${esc(nota)}</small>` : ''}</label>`;
export const scelta = (nome, voci, attuale) => `<select name="${nome}">${voci.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(attuale ?? '') ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;

/* ---------- Date e ore scritte ---------- */
export const oraDi = t => new Date(t).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
export const daChiave = k => { const [a, m, g] = k.split('-').map(Number); return new Date(a, m - 1, g); };
export const giorniTra = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000);
export function nomeGiorno(g, rif = new Date()) {
  const n = giorniTra(rif, g);
  return n === 0 ? 'Oggi' : n === 1 ? 'Domani' : n === -1 ? 'Ieri' : maiuscola(g.toLocaleDateString('it-IT', { weekday: 'long' }));
}
export const dataCorta = g => g.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
export const inOre = min => (min >= 60 ? `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}` : `${min} min`);
