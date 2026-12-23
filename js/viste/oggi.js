// SEZIONE OGGI: tutto quello che c'è da fare oggi, da spuntare senza aprire le altre app.
import { $, animate, molla, durata, fermo, esc, uid, testa, riga, vuoto, segna, ascoltaAzioni, avviso, NESSUN_DATO, ICONE, oraDi, nomeGiorno, inOre, plurale, modoEsempio, dataCorta, daChiave } from '../nucleo.js';
import { S, modificaApp, modificaArchivio, fissaAllenamento } from '../stato.js';
import * as M from '../modello.js';
import * as Az from '../azioni.js';
import * as Routine from '../routine.js';
import * as A from '../archivio.js';
import { APP } from '../fonti.js';
import { aggiornaNotifiche } from '../notifiche-abitudini.js';
import { apriMovimento } from './soldi.js';
import { calendarioUsato } from './calendario.js';
import { cartaVisioni, azioniVisioni } from './visioni.js';

const conta = v => `${v.filter(x => x.fatta).length}/${v.length}`;

/* ---------- Carte ---------- */
const latoAbitudine = h => (h.quantita
  ? `<button class="piu" data-az="meno" data-id="${esc(h.id)}" aria-label="${esc(h.nome)}: togli ${h.passo}">${ICONE.meno}</button><button class="piu" data-az="piu" data-id="${esc(h.id)}" aria-label="${esc(h.nome)}: aggiungi ${h.passo}">${ICONE.piu}</button>`
  : esc(h.ora));
function cartaAbitudini() {
  const v = S.modello.abitudini, app = APP.abitudini;
  const corpo = !v ? vuoto(NESSUN_DATO, app) : !v.length ? vuoto('Oggi nessuna abitudine in programma.')
    : `<ul>${v.map(h => riga({ id: h.id, titolo: h.nome, dettaglio: h.dettaglio, lato: latoAbitudine(h), fatta: h.fatta, quota: h.quantita ? h.quota : null, colore: 'var(--abitudini)', az: 'abitudine' })).join('')}</ul>`;
  return testa({ area: 'abitudini', titolo: 'Abitudini', conta: v && v.length ? conta(v) : '', url: app.url, link: 'Apri' }) + corpo;
}
function cartaAllenamento() {
  const a = S.modello.allenamento;
  const corpo = !a ? vuoto(S.fonti.hexis ? 'Nella scheda non ci sono ancora allenamenti.' : NESSUN_DATO, APP.hexis)
    : `<span class="etichetta">Settimana ${esc(a.settimana)} · ${esc(a.nomeGiorno)}</span>
      <ul>${a.voci.map(x => riga({ id: x.id, titolo: x.nome, dettaglio: dettaglioEsercizio(x), fatta: x.fatta, az: 'esercizio' })).join('')}</ul>`;
  return testa({ area: 'allenamento', titolo: 'Allenamento', conta: a ? conta(a.voci) : '', vista: 'allenamento', link: 'Serie e pesi' }) + corpo;
}
const dettaglioEsercizio = x => {
  const n = x.serie.filter(s => s.fatta).length;
  return x.saltato ? 'Saltato' : n && !x.fatta ? `${x.dettaglio} · ${n} di ${x.serie.length} serie` : x.dettaglio;
};
const dettaglioRoutine = r => (r.fatti && !r.fatta ? `${r.fatti} di ${r.passi.length} · manca ${r.passi.filter(p => !p.fatta).map(p => p.nome.toLowerCase()).join(', ')}` : r.passi.map(p => p.nome).join(', '));
function cartaRoutine() {
  const r = S.modello.routine;
  return testa({ area: 'routine', titolo: 'Routine', conta: r.length ? conta(r) : '', vista: 'routine', link: 'Passi' }) +
    (r.length ? `<ul>${r.map(x => riga({ id: x.id, titolo: x.nome, dettaglio: dettaglioRoutine(x), lato: esc(x.ora), fatta: x.fatta, az: 'routine' })).join('')}</ul>` : vuoto('Oggi nessuna routine prevista.'));
}
function quandoDi(e) {
  const g = nomeGiorno(new Date(e.inizio));
  return e.tutto ? `${g} · tutto il giorno` : `${g} · ${inOre(Math.round((e.fine - e.inizio) / 60000))}${e.luogo ? ` · ${e.luogo}` : ''}`;
}
function cartaImpegni() {
  const t = testa({ area: 'impegni', titolo: 'Prossimi impegni', vista: 'calendario', link: 'Calendario' });
  if (!calendarioUsato() && !S.eventi.eventi.length) return t + '<div class="vuoto-carta"><p>Collega Google Calendar per vedere qui i tuoi impegni.</p><button class="bottone" data-collega-calendario>Collega Google Calendar</button></div>';
  const p = S.modello.prossimi;
  if (!p.length) return t + vuoto('Niente in programma nei prossimi 7 giorni.');
  return t + `<ul>${p.map(e => `<li class="voce impegno"><span class="ora">${e.tutto ? '' : oraDi(e.inizio)}</span>
    <div class="testo-voce"><div class="titolo">${esc(e.titolo)}</div><div class="dettaglio">${esc(quandoDi(e))}</div></div></li>`).join('')}</ul>`;
}
function cartaStudio() {
  const s = S.modello.studio, obiettivo = A.dati.studio.obiettivo, c = S.modello.compiti.slice(0, 4);
  const materia = id => (A.dati.materie.find(m => m.id === id) || {}).nome || '';
  return testa({ area: 'studio', titolo: 'Studio', conta: s.serie > 1 ? `${s.serie} giorni di fila` : '', vista: 'studio', link: 'Apri' }) + `
    <div class="cifra media">${inOre(s.oggi)}</div>
    <p class="cifra-sotto">oggi, su un obiettivo di ${inOre(obiettivo)}</p>
    <div class="avanza"><i style="background:var(--studio);transform:scaleX(${Math.min(1, s.oggi / obiettivo)})" data-quota="${Math.min(1, s.oggi / obiettivo)}"></i></div>
    ${c.length ? `<ul class="stacco">${c.map(x => riga({ id: x.id, titolo: x.testo, dettaglio: [materia(x.materiaId), scadenzaDi(x)].filter(Boolean).join(' · '), fatta: x.fatta, az: 'compito' })).join('')}</ul>`
      : '<p class="nota-carta">Nessun compito aperto. Li aggiungi nella sezione Studio.</p>'}`;
}
export const scadenzaDi = c => (!c.scadenza ? '' : c.inRitardo ? `scaduto il ${dataCorta(daChiave(c.scadenza))}` : `per ${nomeGiorno(daChiave(c.scadenza)).toLowerCase() === 'oggi' ? 'oggi' : nomeGiorno(daChiave(c.scadenza)) === 'Domani' ? 'domani' : `il ${dataCorta(daChiave(c.scadenza))}`}`);
function cartaPasti() {
  const p = A.dati.pasti[M.chiaveGiorno(S.oggi)] || {}, n = A.dati.spesa.filter(x => !x.preso).length;
  return testa({ titolo: 'Pasti di oggi', vista: 'pasti', link: 'Spesa e pasti' }) + `
    <div class="pasti">${[['colazione', 'Colazione'], ['pranzo', 'Pranzo'], ['cena', 'Cena']].map(([k, nome]) => `<div class="pasto"><span>${nome}</span>${p[k] ? `<span>${esc(p[k])}</span>` : '<button class="da-fare" data-vai="pasti">Da decidere</button>'}</div>`).join('')}</div>
    <p class="nota-carta">${n ? `${plurale(n, 'cosa', 'cose')} da comprare` : 'La lista della spesa è vuota'}</p>`;
}
export function bloccoSoldi(s) {
  const tot = s.categorie.reduce((x, c) => x + c.tot, 0) || 1, col = (c, d) => (c.altro || !c.colore ? d : c.colore);
  return `<div class="cifra${s.rimasti < 0 ? ' negativa' : ''}">${s.rimasti < 0 ? '−' : ''}${M.euro(Math.abs(s.rimasti))}</div>
    <p class="cifra-sotto">${s.rimasti < 0 ? 'oltre le entrate' : 'rimasti'} · entrate ${M.euro(s.entrate)}, spese ${M.euro(s.uscite)}</p>
    ${s.categorie.length ? `<div class="barra-spese" aria-hidden="true">${s.categorie.map(c => `<i style="flex:${c.tot / tot};background:${col(c, 'var(--spento)')}"></i>`).join('')}</div>` : ''}`;
}
function cartaSoldi() {
  const s = S.modello.soldi, app = APP.finanze;
  if (!s) return testa({ titolo: 'Soldi del mese', url: app.url, link: 'Le mie finanze' }) + vuoto(NESSUN_DATO, app);
  return testa({ titolo: `Soldi di ${s.nomeMese}`, vista: 'soldi', link: 'Tutto', extra: `<button class="bottone piccolo" data-az="movimento">${ICONE.piu}Spesa</button>` }) + bloccoSoldi(s) + `
    ${s.categorie.length ? `<ul class="voci-spese">${s.categorie.map(c => `<li><i class="punto" style="background:${c.altro || !c.colore ? 'var(--spento)' : c.colore}"></i>${esc(c.nome)} ${M.euro(c.tot)}</li>`).join('')}</ul>` : ''}
    <div class="bollette">${s.scadenze.length
      ? s.scadenze.map(b => `<div class="bolletta"><span>${esc(b.nome)} · ${b.oggi ? 'scade oggi' : `scade il ${b.giorno}`}</span><span>${M.euroCent(b.importo)}</span></div>`).join('')
      : '<div class="bolletta"><span>Nessun pagamento nei prossimi 14 giorni</span><span></span></div>'}</div>`;
}
function cartaLibro() {
  const l = S.modello.libro, app = APP.libri, t = testa({ titolo: 'In lettura', url: app.url, link: 'I miei libri' });
  if (!l) return t + vuoto(NESSUN_DATO, app);
  if (l.nessuno) return t + vuoto('Nessun libro in lettura in questo momento.', app);
  const extra = [l.capitoli ? plurale(l.capitoli, 'capitolo riassunto', 'capitoli riassunti') : '', l.parole ? `${plurale(l.parole, 'parola nuova', 'parole nuove')} questa settimana` : ''].filter(Boolean).join(' · ');
  return t + `<div class="libro">${l.copertina ? `<img class="copertina" src="${esc(l.copertina)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<div class="copertina" aria-hidden="true">${esc(l.titolo)}</div>`}
    <div style="min-width:0"><h3>${esc(l.titolo)}</h3><p>${esc(l.autore)}</p>
      ${l.pagine ? `<div class="avanza"><i style="transform:scaleX(${l.quota})" data-quota="${l.quota}"></i></div>` : ''}
      <form class="pagina-libro" data-fragile data-az="pagina" data-id="${esc(l.id)}"><label>Pagina <input name="pagina" type="text" inputmode="numeric" value="${l.pagina}" aria-label="Pagina a cui sei arrivato"></label>${l.pagine ? `<span>di ${l.pagine}</span>` : ''}<button class="bottone piccolo">Segna</button></form>
      ${extra ? `<p>${esc(extra)}</p>` : ''}</div></div>`;
}
const CARTE = { abitudini: cartaAbitudini, allenamento: cartaAllenamento, routine: cartaRoutine, impegni: cartaImpegni, studio: cartaStudio, pasti: cartaPasti, soldi: cartaSoldi, visioni: cartaVisioni, libro: cartaLibro };

/* ---------- Azioni ---------- */
// Dopo una spunta la riga si aggiorna al suo posto, così l'animazione non si interrompe.
function aggiornaRiga(li, voce, dettaglio, quota) {
  if (li.classList.contains('fatta') !== voce.fatta) segna(li, voce.fatta);
  $('.dettaglio', li).textContent = dettaglio;
  const b = $('.barretta i', li);
  if (b && quota !== null) { b.dataset.quota = quota; animate(b, { scaleX: quota, ease: molla, duration: durata(420) }); }
}
function valoreAbitudine(li, id, calcola) {
  const h = S.modello.abitudini.find(x => x.id === id), k = M.chiaveGiorno(S.oggi), prima = h.valore, dopo = calcola(h);
  const scrivi = v => {
    if (!modificaApp('abitudini', d => Az.segnaAbitudine(d, id, k, v), 'abitudini')) return false;
    if (!modoEsempio) aggiornaNotifiche(S.fonti.abitudini);
    const nuova = S.modello.abitudini.find(x => x.id === id), riga = $(`#carta-abitudini .voce[data-id="${CSS.escape(id)}"]`);
    if (nuova && riga) aggiornaRiga(riga, nuova, nuova.dettaglio, nuova.quota);
    $('#carta-abitudini .conta').textContent = conta(S.modello.abitudini);
    return true;
  };
  return { ok: scrivi(dopo), annulla: () => scrivi(prima), h };
}
function monta() {
  const el = $('#vista-oggi');
  ascoltaAzioni(el, {
    ...azioniVisioni,
    abitudine(li) {
      const { ok, annulla, h } = valoreAbitudine(li, li.dataset.id, x => (x.fatta ? 0 : x.obiettivo));
      // con le quantità un tocco cambia il numero segnato: si può tornare indietro
      if (ok && h.quantita && h.valore) avviso(`${h.nome}: ${h.fatta ? 'azzerata' : 'segnata tutta'}`, { azione: 'Annulla', fai: annulla });
    },
    piu(b) { valoreAbitudine(null, b.dataset.id, h => h.valore + h.passo); },
    meno(b) { valoreAbitudine(null, b.dataset.id, h => h.valore - h.passo); },
    esercizio(li) {
      const a = S.modello.allenamento, x = a.voci.find(v => v.id === li.dataset.id), copia = structuredClone(x.serie), saltato = x.saltato, sessioni = structuredClone(S.fonti.hexis.sessioni || []);
      fissaAllenamento(a.settimana, a.giorno);
      const dopo = () => {
        const v = S.modello.allenamento.voci.find(y => y.id === x.id);
        aggiornaRiga($(`#carta-allenamento .voce[data-id="${CSS.escape(x.id)}"]`), v, dettaglioEsercizio(v), null);
        $('#carta-allenamento .conta').textContent = conta(S.modello.allenamento.voci);
      };
      if (!modificaApp('hexis', d => Az.segnaEsercizio(d, x.id, !x.fatta), 'allenamento')) return;
      dopo();
      if (copia.some(s => s.fatta)) avviso(`${x.nome}: ${x.fatta ? 'serie da rifare' : 'tutte le serie segnate'}`, { azione: 'Annulla', fai: () => {
        if (modificaApp('hexis', d => { const v = d.programma.find(y => y.id === x.id); v.serie = copia; v.saltato = saltato; d.sessioni = sessioni; }, 'allenamento')) dopo();
      } });
    },
    routine(li) {
      const fatta = !S.modello.routine.find(r => r.id === li.dataset.id).fatta;
      if (!modificaArchivio(d => Routine.segna(d, S.oggi, li.dataset.id, null, fatta), 'routine')) return;
      const r = S.modello.routine.find(x => x.id === li.dataset.id);
      aggiornaRiga(li, r, dettaglioRoutine(r), null);
      $('#carta-routine .conta').textContent = conta(S.modello.routine);
    },
    compito(li) {
      const fatta = !li.classList.contains('fatta');
      if (modificaArchivio(d => { const c = d.compiti.find(x => x.id === li.dataset.id); if (c) c.fatto = fatta ? M.chiaveGiorno(S.oggi) : null; }, 'compiti')) segna(li, fatta);
    },
    movimento: () => apriMovimento(),
    pagina(form) {
      const n = parseInt(new FormData(form).get('pagina'), 10);
      if (!Number.isFinite(n) || n < 0) return avviso('Scrivi il numero della pagina.');
      let finito = false;
      if (document.activeElement) document.activeElement.blur();
      if (!modificaApp('libri', d => { finito = Az.segnaPagina(d, form.dataset.id, n, uid); })) return;
      avviso(finito ? 'Libro finito: apri I miei libri per dargli un voto.' : `Segnato: pagina ${S.modello.libro.pagina}`, finito ? { azione: 'Apri', fai: () => { location.href = APP.libri.url; }, dura: 9000 } : {});
    }
  });
}

/* ---------- Anelli della giornata ---------- */
const quando = v => (v && v.length ? v : null);
const AREE = [
  { id: 'abitudini', nome: 'Abitudini', conta: () => quando(S.modello.abitudini) },
  { id: 'allenamento', nome: 'Allenamento', conta: () => (S.modello.allenamento ? quando(S.modello.allenamento.voci) : null) },
  { id: 'routine', nome: 'Routine', conta: () => quando(S.modello.routine) },
  { id: 'studio', nome: 'Compiti di oggi', conta: () => quando(S.modello.compiti.filter(c => c.perOggi)) },
  { id: 'impegni', nome: 'Impegni', conta: () => quando(S.modello.impegni) }
];
const quoteDisegnate = new Map(), statoPercento = { v: 0 }, NS = 'http://www.w3.org/2000/svg';
let primoGiro = true;

function aggiornaRiepilogo() {
  const presenti = AREE.map(a => ({ ...a, voci: a.conta() })).filter(a => a.voci), svg = $('#anelli'), chiave = presenti.map(a => a.id).join();
  // se cambiano le aree presenti (es. arrivano i dati da Drive) gli anelli si ridisegnano
  if (svg.dataset.aree !== chiave) {
    svg.dataset.aree = chiave; svg.innerHTML = '';
    const spessore = [12, 12, 12, 12, 10, 8.5][presenti.length], spazio = presenti.length > 4 ? 3 : 4;
    let r = 60 - spessore / 2;
    for (const a of presenti) {
      const giro = 2 * Math.PI * r, traccia = document.createElementNS(NS, 'circle'), arco = document.createElementNS(NS, 'circle');
      for (const c of [traccia, arco]) {
        c.setAttribute('cx', 60); c.setAttribute('cy', 60); c.setAttribute('r', r);
        c.setAttribute('fill', 'none'); c.setAttribute('stroke-width', spessore); c.style.stroke = `var(--${a.id})`;
      }
      traccia.style.strokeOpacity = '.16';
      arco.setAttribute('stroke-linecap', 'round'); arco.setAttribute('transform', 'rotate(-90 60 60)');
      arco.style.strokeDasharray = giro; arco.style.strokeDashoffset = giro * (1 - (quoteDisegnate.get(a.id) || 0));
      arco.dataset.area = a.id; arco.dataset.giro = giro;
      svg.append(traccia, arco);
      r -= spessore + spazio;
    }
    $('#legenda').innerHTML = presenti.map(a => `<li><i class="punto" style="background:var(--${a.id})"></i>${a.nome}<b data-area="${a.id}"></b></li>`).join('');
  }
  let fatte = 0, totale = 0;
  presenti.forEach((a, i) => {
    const f = a.voci.filter(x => x.fatta).length, t = a.voci.length, arco = $(`#anelli circle[data-area="${a.id}"]`);
    fatte += f; totale += t;
    $(`#legenda b[data-area="${a.id}"]`).textContent = `${f}/${t}`;
    quoteDisegnate.set(a.id, f / t);
    arco.style.opacity = f ? 1 : 0; // a zero la punta tonda lascerebbe un puntino
    animate(arco, { strokeDashoffset: arco.dataset.giro * (1 - f / t), ease: molla, duration: durata(primoGiro ? 900 : 420), delay: primoGiro && !fermo ? 260 + i * 70 : 0 });
  });
  const p = totale ? Math.round((fatte / totale) * 100) : 0;
  $('#percentuale-sotto').textContent = totale ? `${fatte} di ${totale} cose fatte oggi` : 'Niente in programma oggi';
  const scrivi = v => { $('#percentuale').textContent = `${v}%`; };
  animate(statoPercento, { v: p, ease: molla, duration: durata(primoGiro ? 900 : 420), delay: primoGiro && !fermo ? 260 : 0, modifier: Math.round, onUpdate: () => scrivi(statoPercento.v), onComplete: () => scrivi(p) });
  if (arcoOggi) animate(arcoOggi, { strokeDashoffset: GIRO_G * (1 - (totale ? fatte / totale : 0)), ease: molla, duration: durata(420) });
  primoGiro = false;
}

/* ---------- Settimana ---------- */
const NOMI = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'], GIRO_G = 2 * Math.PI * 13;
let arcoOggi = null;
function disegnaSettimana() {
  const lunedi = new Date(S.oggi.getFullYear(), S.oggi.getMonth(), S.oggi.getDate() - ((S.oggi.getDay() + 6) % 7), 12);
  const ab = M.settimanaAbitudini(S.fonti.abitudini, lunedi, S.oggi), sett = $('#settimana'), nuova = !sett.children.length;
  NOMI.forEach((n, i) => {
    const g = new Date(lunedi); g.setDate(lunedi.getDate() + i);
    const oggi = M.chiaveGiorno(g) === M.chiaveGiorno(S.oggi), passato = !oggi && g < S.oggi;
    // quota di un giorno passato: media di abitudini e routine (dove ci sono)
    const parti = [ab[i], Routine.quotaDelGiorno(A.dati, g)].filter(x => x !== null && x !== undefined);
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
    if (!oggi) { const arco = $('.arco', d); arco.style.opacity = quota ? 1 : 0; animate(arco, { strokeDashoffset: GIRO_G * (1 - quota), ease: molla, duration: durata(nuova ? 800 : 420), delay: nuova && !fermo ? 300 + i * 40 : 0 }); }
  });
}

/* ---------- Disegno ---------- */
export function disegna(da = null) {
  // la carta appena toccata si è già aggiornata da sola: ridisegnarla troncherebbe l'animazione
  for (const [id, carta] of Object.entries(CARTE)) if (da !== id && !(da === 'compiti' && id === 'studio')) $(`#carta-${id}`).innerHTML = carta();
  const a = S.modello.allenamento;
  $('#giorno-allenamento').textContent = a && !a.completo ? ` · ${a.nomeGiorno}` : '';
  disegnaSettimana();
  aggiornaRiepilogo();
}
export function avvia() {
  const ora = S.oggi.getHours();
  $('#saluto').innerHTML = `${ora < 5 ? 'Buonanotte' : ora < 13 ? 'Buongiorno' : ora < 18 ? 'Buon pomeriggio' : 'Buonasera'},<br>Gabriele`;
  const data = S.oggi.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
  $('#data-oggi').textContent = data.charAt(0).toUpperCase() + data.slice(1);
  monta();
}
