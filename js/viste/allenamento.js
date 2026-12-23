// SEZIONE ALLENAMENTO: la scheda di Hexis, con serie, pesi e ripetizioni da scrivere mentre ti alleni.
import { $, esc, segna, ascoltaAzioni, avviso, apriFoglio, campo, vuoto, leggiNumero, inOre, plurale, NESSUN_DATO, SEGNO, ICONE } from '../nucleo.js';
import { S, modificaApp, fissaAllenamento } from '../stato.js';
import * as M from '../modello.js';
import * as Az from '../azioni.js';
import { APP } from '../fonti.js';

const el = $('#vista-allenamento');
const LIMITI = { kg: [0, 1000], rip: [0, 100], rir: [0, 10] }; // come in Hexis
let scelto = null; // { settimana, giorno } scelto a mano; null = quello di oggi
let orologio = null;
const n = v => (v === null || v === undefined ? '' : String(v).replace('.', ','));
const mostrato = () => (scelto ? M.allenamentoDiOggi(S.fonti.hexis, S.oggi, scelto) : S.modello.allenamento);
// "70 kg × 8" (sul telefono "kg" si nasconde: la colonna è stretta)
const kgPer = (kg, rip) => [kg == null ? '' : `${n(kg)}<small> kg</small>`, rip == null ? '' : esc(rip)].filter(Boolean).join(' × ');
const obiettivoSerie = s => kgPer(s.kgTarget, s.ripMin == null ? null : s.ripMax > s.ripMin ? `${s.ripMin}-${s.ripMax}` : s.ripMin);

function tempo(a) {
  const x = a.sessione;
  if (!x) return '';
  const min = Math.max(0, Math.round(((x.fine ?? Date.now()) - x.inizio) / 60000));
  // un allenamento lasciato aperto non deve contare per giorni
  return x.fine === null && min > 300 ? '' : x.fine === null ? `In corso da ${inOre(min)}` : `Durata ${inOre(min)}`;
}
function carta(v) {
  return `<section class="carta vetro c6 esercizio${v.saltato ? ' spenta' : ''}" data-voce="${esc(v.id)}">
    <div class="carta-testa"><h2>${esc(v.nome)}</h2><span class="conta">${v.saltato ? 'Saltato' : `${v.serie.filter(s => s.fatta).length}/${v.serie.length}`}</span><span class="spazio"></span><button class="tondo-piccolo" data-az="altro" data-id="${esc(v.id)}" aria-label="Nota o salta ${esc(v.nome)}">${ICONE.opzioni}</button></div>
    ${v.regolazione || v.notaCoach ? `<p class="sotto-carta">${esc([v.regolazione, v.notaCoach].filter(Boolean).join(' · '))}</p>` : ''}
    <div class="serie-testa" aria-hidden="true"><span></span><span>Obiettivo</span><span>Ultima</span><span>Kg</span><span>Rip.</span><span>RIR</span></div>
    ${v.serie.map((s, i) => {
      const p = v.prima[i], c = (campo, nome) => `<input data-campo="${campo}" data-i="${i}" inputmode="${campo === 'kg' ? 'decimal' : 'numeric'}" maxlength="6" value="${n(s[campo])}" placeholder="${campo === 'kg' ? n(s.kgTarget) : campo === 'rir' ? n(s.rirTarget) : s.ripMin === s.ripMax ? n(s.ripMin) : ''}" aria-label="${esc(v.nome)}, serie ${i + 1}: ${nome}">`;
      return `<div class="serie${s.fatta ? ' fatta' : ''}"><button class="spunta" data-az="serie" data-i="${i}" role="checkbox" aria-checked="${!!s.fatta}" aria-label="Serie ${i + 1} fatta">${SEGNO}</button><span>${obiettivoSerie(s)}</span><span class="tenue">${p ? kgPer(p.kg, p.rip) : '–'}</span>${c('kg', 'chili')}${c('rip', 'ripetizioni')}${c('rir', 'ripetizioni di riserva')}</div>`;
    }).join('')}
    ${v.nota ? `<p class="nota-carta">${esc(v.nota)}</p>` : ''}</section>`;
}
export function disegna(da = null) {
  if (da === 'campo') return;
  const a = mostrato(), d = S.fonti.hexis;
  if (!a) { el.innerHTML = `<div class="titolo-vista"><h1>Allenamento</h1></div><section class="carta vetro">${vuoto(d ? 'Nella scheda non ci sono ancora allenamenti.' : NESSUN_DATO, APP.hexis)}</section>`; return; }
  const sett = M.settimanaAllenamento(d, a.settimana), i = sett.settimane.indexOf(a.settimana);
  el.innerHTML = `<div class="titolo-vista"><h1>${esc(a.nomeGiorno)}</h1><span class="spazio"></span><a class="bottone" href="${APP.hexis.url}">Apri Hexis${ICONE.freccia}</a></div>
    <div class="riga-comandi"><button class="tondo-piccolo" data-az="settimana" data-n="${sett.settimane[i - 1] ?? ''}" aria-label="Settimana prima"${i > 0 ? '' : ' disabled'}>${ICONE.indietro}</button><span>Settimana ${esc(a.settimana)}</span><button class="tondo-piccolo" data-az="settimana" data-n="${sett.settimane[i + 1] ?? ''}" aria-label="Settimana dopo"${i < sett.settimane.length - 1 ? '' : ' disabled'}>${ICONE.freccia}</button>
      <div class="chips">${sett.giorni.map(g => `<button class="chip-scelta" data-az="giorno" data-n="${esc(g.giorno)}" aria-pressed="${g.giorno === a.giorno}"><span>${esc(g.nome)}</span>${g.completo ? ' ✓' : ''}</button>`).join('')}</div>
      <span class="spazio"></span><span class="tenue" id="al-tempo">${esc(tempo(a))}</span></div>
    <div class="griglia" data-fragile>${a.voci.map(carta).join('')}</div>`;
}
export function mostra() {
  disegna();
  clearInterval(orologio);
  orologio = setInterval(() => { const t = $('#al-tempo'), a = !el.hidden && mostrato(); if (t && a) t.textContent = tempo(a); }, 20000);
}
function aggiornaCarta(id) {
  const v = mostrato().voci.find(x => x.id === id), c = $(`[data-voce="${CSS.escape(id)}"]`);
  c.outerHTML = carta(v);
  $('#al-tempo').textContent = tempo(mostrato());
}
export function avvia() {
  ascoltaAzioni(el, {
    settimana(b) { const s = Number(b.dataset.n), g = M.settimanaAllenamento(S.fonti.hexis, s).giorni; scelto = { settimana: s, giorno: (g.find(x => !x.completo) || g[0]).giorno }; disegna(); },
    giorno(b) { const a = mostrato(), g = M.settimanaAllenamento(S.fonti.hexis, a.settimana).giorni.find(x => String(x.giorno) === b.dataset.n); scelto = { settimana: a.settimana, giorno: g.giorno }; disegna(); },
    serie(b) {
      if (document.activeElement && document.activeElement !== b) document.activeElement.blur(); // prima si salva il numero che stavi scrivendo
      const id = b.closest('[data-voce]').dataset.voce, i = Number(b.dataset.i), a = mostrato(), fatta = !a.voci.find(v => v.id === id).serie[i].fatta;
      if (fatta) { scelto = { settimana: a.settimana, giorno: a.giorno }; fissaAllenamento(a.settimana, a.giorno); }
      if (!modificaApp('hexis', d => Az.segnaSerie(d, id, i, fatta), 'campo')) return;
      aggiornaCarta(id);
      segna($(`[data-voce="${CSS.escape(id)}"] [data-az=serie][data-i="${i}"]`, el).closest('.serie'), fatta);
      const dopo = mostrato();
      if (fatta && dopo.completo) avviso(`Allenamento finito: ${plurale(dopo.voci.length, 'esercizio', 'esercizi')}. ${tempo(dopo)}`);
    },
    altro(b) {
      const v = mostrato().voci.find(x => x.id === b.dataset.id);
      apriFoglio({
        titolo: v.nome,
        corpo: campo('La tua nota', `<textarea name="nota" rows="3" maxlength="500">${esc(v.nota)}</textarea>`, 'La trovi anche in Hexis.') + `<label class="interruttore"><input type="checkbox" name="salta"${v.saltato ? ' checked' : ''}><i></i><span>Oggi lo salto</span></label>`,
        salva(f) { modificaApp('hexis', d => { Az.notaEsercizio(d, v.id, f.get('nota').trim()); if (f.has('salta') !== v.saltato) Az.saltaEsercizio(d, v.id, f.has('salta')); }); }
      });
    }
  });
  el.addEventListener('change', e => {
    const x = e.target.closest('[data-campo]');
    if (!x) return;
    const id = x.closest('[data-voce]').dataset.voce, c = x.dataset.campo, i = Number(x.dataset.i), vecchio = mostrato().voci.find(v => v.id === id).serie[i][c];
    const v = leggiNumero(x.value), [min, max] = LIMITI[c];
    if ((v === null && x.value.trim()) || (v !== null && (v < min || v > max || (c !== 'kg' && !Number.isInteger(v))))) { avviso(`${{ kg: 'I chili vanno', rip: 'Le ripetizioni vanno', rir: 'Il RIR va' }[c]} da ${min} a ${max}${c === 'kg' ? '' : ', senza virgola'}.`); x.value = n(vecchio); return; }
    if (modificaApp('hexis', d => Az.scriviSerie(d, id, i, c, v), 'campo')) x.value = n(v); else x.value = n(vecchio);
  });
}
