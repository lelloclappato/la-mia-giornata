// SEZIONE SPESA E PASTI: la lista della spesa divisa per reparto e i pasti della settimana.
import { $, esc, uid, plurale, testa, riga, segna, ascoltaAzioni, avviso, ICONE, maiuscola, dataCorta, giorniTra } from '../nucleo.js';
import { S, modificaArchivio } from '../stato.js';
import * as A from '../archivio.js';
import { chiaveGiorno } from '../modello.js';
import { perReparto, aggiungi, suggerite } from '../spesa.js';

const el = $('#vista-pasti');
const PASTI = [['colazione', 'Colazione'], ['pranzo', 'Pranzo'], ['cena', 'Cena'], ['spuntino', 'Spuntino']];
let settimana = 0; // rispetto a quella di oggi
const giorno = i => new Date(S.oggi.getFullYear(), S.oggi.getMonth(), S.oggi.getDate() - ((S.oggi.getDay() + 6) % 7) + settimana * 7 + i);

function monta() {
  el.innerHTML = `<div class="titolo-vista"><h1>Spesa e pasti</h1></div>
  <div class="griglia">
    <section class="carta vetro c5">
      ${testa({ titolo: 'Lista della spesa' })}
      <form class="aggiungi" data-az="aggiungi"><input name="testo" autocomplete="off" maxlength="400" placeholder="Latte, uova, pane…" aria-label="Cosa devi comprare" enterkeyhint="done"><button class="tondo-piccolo" aria-label="Aggiungi">${ICONE.piu}</button></form>
      <div class="chips" id="sp-abituali"></div>
      <div id="sp-lista"></div>
    </section>
    <section class="carta vetro c7" id="sp-pasti"></section>
  </div>
  <datalist id="pasti-usati"></datalist>`;
}
function disegnaLista() {
  const daPrendere = A.dati.spesa.filter(x => !x.preso), presi = A.dati.spesa.filter(x => x.preso);
  const voce = x => riga({ id: x.id, titolo: x.testo, fatta: x.preso, az: 'preso' });
  $('.conta', el).textContent = daPrendere.length ? plurale(daPrendere.length, 'cosa', 'cose') : '';
  $('#sp-abituali').innerHTML = suggerite(A.dati).map(t => `<button class="chip-scelta" data-az="abituale" data-testo="${esc(t)}">${ICONE.piu}${esc(t)}</button>`).join('');
  $('#sp-lista').innerHTML = (perReparto(daPrendere).map(([nome, l]) => `<h3 class="reparto">${nome}</h3><ul class="fitte">${l.map(voce).join('')}</ul>`).join('')
    || `<p class="cal-vuoto">${presi.length ? 'Hai preso tutto.' : 'La lista è vuota. Puoi scrivere più cose insieme, separate da una virgola.'}</p>`)
    + (presi.length ? `<div class="reparto con-tasto"><h3>Già nel carrello</h3><button class="bottone piccolo" data-az="svuota">Togli dalla lista</button></div><ul class="fitte">${presi.map(voce).join('')}</ul>` : '');
}
function disegnaPasti() {
  const oggi = chiaveGiorno(S.oggi), titolo = settimana === 0 ? 'Pasti della settimana' : settimana === 1 ? 'Settimana prossima' : settimana === -1 ? 'Settimana scorsa' : `Dal ${dataCorta(giorno(0))} al ${dataCorta(giorno(6))}`;
  $('#sp-pasti').innerHTML = testa({ titolo, extra: `<button class="tondo-piccolo" data-az="settimana" data-n="-1" aria-label="Settimana prima">${ICONE.indietro}</button><button class="tondo-piccolo" data-az="settimana" data-n="1" aria-label="Settimana dopo">${ICONE.freccia}</button>` })
    + `<div class="settimana-pasti" data-fragile>${Array.from({ length: 7 }, (_, i) => {
      const g = giorno(i), k = chiaveGiorno(g), p = A.dati.pasti[k] || {};
      if (settimana === 0 && k < oggi && !Object.keys(p).length) return ''; // i giorni passati senza niente occupano solo spazio
      return `<div class="giorno-pasti${k === oggi ? ' oggi' : ''}${giorniTra(S.oggi, g) < 0 ? ' passato' : ''}"><div class="quale"><b>${esc(k === oggi ? 'Oggi' : maiuscola(g.toLocaleDateString('it-IT', { weekday: 'long' })))}</b><span>${dataCorta(g)}</span></div>
        <div class="campi-pasti">${PASTI.map(([c, nome]) => `<label><span>${nome}</span><input data-pasto="${c}" data-giorno="${k}" list="pasti-usati" maxlength="120" autocomplete="off" value="${esc(p[c] || '')}"></label>`).join('')}</div></div>`;
    }).join('')}</div><button class="bottone" data-az="copia">Riempi i vuoti con la settimana prima</button>`;
  const usati = new Set(Object.values(A.dati.pasti).flatMap(p => PASTI.map(([c]) => p[c])).filter(Boolean));
  $('#pasti-usati').innerHTML = [...usati].slice(-80).map(x => `<option value="${esc(x)}">`).join('');
}
export function disegna(da = null) {
  if (!el.firstChild) return;
  if (da !== 'pasto') disegnaPasti();
  if (da !== 'pasto') disegnaLista();
}
export function mostra() { if (!el.firstChild) monta(); disegna(); }

const metti = testo => {
  let n = 0;
  modificaArchivio(d => { n = aggiungi(d, testo, uid); });
  return n;
};
export function avvia() {
  ascoltaAzioni(el, {
    aggiungi(form) {
      const t = form.elements.testo.value.trim();
      if (!t) return;
      form.reset();
      if (!metti(t)) avviso('È già in lista.');
      form.elements.testo.focus();
    },
    abituale: b => metti(b.dataset.testo),
    preso(li) {
      const fatta = !li.classList.contains('fatta');
      segna(li, fatta);
      // la riga cambia posto dopo che la spunta si è vista
      setTimeout(() => modificaArchivio(d => { const x = d.spesa.find(y => y.id === li.dataset.id); if (x) x.preso = fatta; }), 320);
    },
    svuota() {
      const tolti = A.dati.spesa.filter(x => x.preso);
      modificaArchivio(d => { d.spesa = d.spesa.filter(x => !x.preso); });
      avviso(`${plurale(tolti.length, 'cosa tolta', 'cose tolte')}`, { azione: 'Annulla', fai: () => modificaArchivio(d => { d.spesa.push(...tolti); }) });
    },
    settimana(b) { settimana += Number(b.dataset.n); disegnaPasti(); },
    copia() {
      const prima = structuredClone(A.dati.pasti);
      let n = 0;
      modificaArchivio(d => {
        for (let i = 0; i < 7; i++) {
          const g = giorno(i), da = d.pasti[chiaveGiorno(new Date(g.getFullYear(), g.getMonth(), g.getDate() - 7))], k = chiaveGiorno(g);
          for (const [c] of PASTI) if (da && da[c] && !(d.pasti[k] || {})[c]) { d.pasti[k] = { ...d.pasti[k], [c]: da[c] }; n++; }
        }
      });
      if (n) avviso(plurale(n, 'pasto copiato', 'pasti copiati'), { azione: 'Annulla', fai: () => modificaArchivio(d => { d.pasti = prima; }) });
      else avviso('Non c’è niente da copiare dalla settimana prima.');
    }
  });
  el.addEventListener('change', e => {
    const i = e.target.closest('[data-pasto]');
    if (!i) return;
    const v = i.value.trim();
    modificaArchivio(d => {
      const p = { ...(d.pasti[i.dataset.giorno] || {}) };
      if (v) p[i.dataset.pasto] = v; else delete p[i.dataset.pasto];
      if (Object.keys(p).length) d.pasti[i.dataset.giorno] = p; else delete d.pasti[i.dataset.giorno];
    }, 'pasto');
  });
}
