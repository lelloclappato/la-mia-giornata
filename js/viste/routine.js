// SEZIONE ROUTINE: i passi da spuntare, anche dei giorni scorsi, e le routine da creare e modificare.
import { $, esc, uid, plurale, riga, segna, ascoltaAzioni, avviso, apriFoglio, campo, ICONE, nomeGiorno, maiuscola } from '../nucleo.js';
import { S, modificaArchivio } from '../stato.js';
import * as A from '../archivio.js';
import * as R from '../routine.js';
import { passiDa, TUTTI_I_GIORNI } from '../formato.js';

const el = $('#vista-routine');
const INIZIALI = [[1, 'L', 'Lunedì'], [2, 'M', 'Martedì'], [3, 'M', 'Mercoledì'], [4, 'G', 'Giovedì'], [5, 'V', 'Venerdì'], [6, 'S', 'Sabato'], [0, 'D', 'Domenica']];
let indietro = 0; // giorni fa: 0 = oggi
const giornoMostrato = () => new Date(S.oggi.getFullYear(), S.oggi.getMonth(), S.oggi.getDate() - indietro);
const quandoVale = r => (r.giorni.length === 7 ? 'Ogni giorno' : !r.giorni.length ? 'Nessun giorno' : INIZIALI.filter(([n]) => r.giorni.includes(n)).map(([, , nome]) => nome.slice(0, 3).toLowerCase()).join(', '));
const sotto = r => [r.ora, maiuscola(quandoVale(r)), R.serie(A.dati, r, S.oggi) > 1 ? `${R.serie(A.dati, r, S.oggi)} giorni di fila` : ''].filter(Boolean).join(' · ');

function giorni() {
  return Array.from({ length: 7 }, (_, i) => {
    const n = 6 - i, g = new Date(S.oggi.getFullYear(), S.oggi.getMonth(), S.oggi.getDate() - n), quota = R.quotaDelGiorno(A.dati, g) || 0;
    return `<button class="giorno-scelta" data-az="giorno" data-n="${n}" aria-pressed="${n === indietro}" aria-label="${esc(g.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric' }))}, ${Math.round(quota * 100)}% fatto">
      <span>${n ? esc(maiuscola(g.toLocaleDateString('it-IT', { weekday: 'short' }))) : 'Oggi'}</span><b>${g.getDate()}</b><i><u style="transform:scaleX(${quota})"></u></i></button>`;
  }).join('');
}
export function disegna(da = null) {
  if (da === 'routine-passo') { $('#rt-giorni').innerHTML = giorni(); return; }
  const g = giornoMostrato(), previste = new Map(R.delGiorno(A.dati, g).map(r => [r.id, r]));
  el.innerHTML = `<div class="titolo-vista"><h1>Routine</h1><span class="spazio"></span><button class="bottone" data-az="nuova">${ICONE.piu}Nuova routine</button></div>
    <div class="giorni-scelta" id="rt-giorni">${giorni()}</div>
    ${A.dati.routine.length ? `<div class="griglia">${A.dati.routine.map((r, i) => {
      const x = previste.get(r.id);
      return `<section class="carta vetro c6${x ? '' : ' spenta'}" data-routine="${esc(r.id)}">
        <div class="carta-testa"><i class="punto" style="background:var(--routine)"></i><h2>${esc(r.nome)}</h2><span class="conta">${x ? `${x.fatti}/${x.passi.length}` : ''}</span><span class="spazio"></span>
          ${i ? `<button class="tondo-piccolo" data-az="su" data-id="${esc(r.id)}" aria-label="Sposta ${esc(r.nome)} prima">${ICONE.su}</button>` : ''}
          <button class="tondo-piccolo" data-az="modifica" data-id="${esc(r.id)}" aria-label="Modifica ${esc(r.nome)}">${ICONE.matita}</button></div>
        <p class="sotto-carta">${esc(sotto(r))}</p>
        ${x ? `<ul>${x.passi.map(p => riga({ id: p.id, titolo: p.nome, fatta: p.fatta, az: 'passo' })).join('')}</ul>` : `<p class="cal-vuoto">${r.passi.length ? `Non prevista ${indietro ? nomeGiorno(g, S.oggi).toLowerCase() : 'oggi'}.` : 'Aggiungi almeno un passo.'}</p>`}
      </section>`;
    }).join('')}</div>` : '<div class="carta vetro"><p class="cal-vuoto">Nessuna routine. Creane una con i passi che fai sempre nello stesso ordine.</p></div>'}`;
}
export const mostra = () => { indietro = 0; disegna(); };

// Un passo rinominato mantiene il suo id, così la storia non si perde
function passiNuovi(vecchi, testi) {
  const nuovi = passiDa(testi), presi = new Set(), nomi = new Set(nuovi.map(p => p.nome));
  const scelti = nuovi.map((p, i) => {
    let v = vecchi.find(x => x.nome === p.nome && !presi.has(x.id));
    if (!v && nuovi.length === vecchi.length && !nomi.has(vecchi[i].nome)) v = vecchi[i];
    if (v) presi.add(v.id);
    return { nome: p.nome, id: v ? v.id : null, proposto: p.id };
  });
  return scelti.map(p => {
    let id = p.id || p.proposto;
    if (!p.id) { while (presi.has(id) || vecchi.some(v => v.id === id)) id += '-b'; presi.add(id); }
    return { id, nome: p.nome };
  });
}
function foglio(r = null) {
  const scelti = r ? r.giorni : TUTTI_I_GIORNI;
  apriFoglio({
    titolo: r ? 'Modifica routine' : 'Nuova routine',
    corpo: `<div class="campi">${campo('Nome', `<input name="nome" maxlength="40" autocomplete="off" value="${esc(r ? r.nome : '')}">`)}${campo('Ora, se vuoi', `<input name="ora" type="time" value="${esc(r ? r.ora : '')}">`)}</div>
      <fieldset class="giorni-foglio"><legend>Giorni</legend>${INIZIALI.map(([n, l, nome]) => `<label><input type="checkbox" name="giorni" value="${n}" aria-label="${nome}"${scelti.includes(n) ? ' checked' : ''}><i>${l}</i></label>`).join('')}</fieldset>
      ${campo('Passi, uno per riga', `<textarea name="passi" rows="6">${esc(r ? r.passi.map(p => p.nome).join('\n') : '')}</textarea>`, 'L’ordine delle righe è l’ordine dei passi.')}`,
    salva(f) {
      const nome = f.get('nome').trim(), testi = f.get('passi').split('\n').map(x => x.trim().slice(0, 80)).filter(Boolean), giorni = f.getAll('giorni').map(Number);
      if (!nome) return 'Scrivi il nome.';
      if (!testi.length) return 'Scrivi almeno un passo.';
      if (!giorni.length) return 'Scegli almeno un giorno.';
      modificaArchivio(d => {
        const x = r && d.routine.find(y => y.id === r.id);
        const campi = { nome, ora: f.get('ora'), giorni, passi: passiNuovi(x ? x.passi : [], testi) };
        if (x) Object.assign(x, campi); else d.routine.push({ id: uid(), ...campi, ordine: d.routine.length });
      });
    },
    elimina: r ? () => {
      modificaArchivio(d => { d.routine = d.routine.filter(y => y.id !== r.id); });
      avviso(`${r.nome} tolta`, { azione: 'Annulla', fai: () => modificaArchivio(d => { d.routine.push(r); d.routine.sort((a, b) => a.ordine - b.ordine); }) });
    } : null
  });
}
export function avvia() {
  ascoltaAzioni(el, {
    giorno(b) { indietro = Number(b.dataset.n); disegna(); },
    nuova: () => foglio(),
    modifica: b => foglio(A.dati.routine.find(r => r.id === b.dataset.id)),
    su(b) {
      modificaArchivio(d => {
        const i = d.routine.findIndex(r => r.id === b.dataset.id);
        if (i > 0) d.routine.splice(i - 1, 0, d.routine.splice(i, 1)[0]);
        d.routine.forEach((r, n) => { r.ordine = n; });
      });
    },
    passo(li) {
      const carta = li.closest('[data-routine]'), id = carta.dataset.routine, fatta = !li.classList.contains('fatta'), g = giornoMostrato();
      if (!modificaArchivio(d => R.segna(d, g, id, li.dataset.id, fatta), 'routine-passo')) return;
      segna(li, fatta);
      const x = R.delGiorno(A.dati, g).find(r => r.id === id);
      $('.conta', carta).textContent = `${x.fatti}/${x.passi.length}`;
      $('.sotto-carta', carta).textContent = sotto(x);
      if (x.fatta && fatta && !indietro) avviso(`${x.nome}: ${plurale(x.passi.length, 'passo fatto', 'passi fatti')}, routine completa.`);
    }
  });
}
