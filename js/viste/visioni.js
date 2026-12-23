// CARTA "STO GUARDANDO" della scheda Oggi, il modulo per aggiungere un titolo e l'elenco completo.
import { $, esc, uid, testa, avviso, apriFoglio, campo, scelta, ICONE, plurale } from '../nucleo.js';
import { modificaArchivio } from '../stato.js';
import * as A from '../archivio.js';
import * as V from '../visioni.js';

const dettagli = v => [V.punto(v), V.nomeTipo(v.tipo)].filter(Boolean).join(' · ');
export function cartaVisioni() {
  const ora = V.perStato(A.dati, 'guardo'), altri = A.dati.visioni.length - Math.min(ora.length, 4);
  return testa({ titolo: 'Sto guardando', extra: `<button class="bottone piccolo" data-az="visione-nuova">${ICONE.piu}Aggiungi</button>` })
    + (ora.length ? `<ul>${ora.slice(0, 4).map(v => `<li class="voce visione"><button class="testo-voce" data-az="visione-modifica" data-id="${esc(v.id)}" aria-label="Modifica ${esc(v.titolo)}"><span class="titolo">${esc(v.titolo)}</span><span class="dettaglio">${esc(dettagli(v))}</span></button>
      <div class="lato"><button class="bottone piccolo" data-az="visione-avanti" data-id="${esc(v.id)}" aria-label="${esc(v.titolo)}: ${V.aEpisodi(v) ? 'visto un altro episodio' : 'visto'}">${V.aEpisodi(v) ? '+1 ep.' : 'Visto'}</button>${v.link ? `<a class="bottone piccolo pieno" href="${esc(v.link)}" target="_blank" rel="noopener noreferrer" aria-label="Continua ${esc(v.titolo)} su ${esc(V.sito(v.link))}">Continua</a>` : ''}</div></li>`).join('')}</ul>`
      : '<p class="cal-vuoto">Aggiungi un anime, una serie o un film con il link del sito: da qui riprendi con un tocco.</p>')
    + (altri > 0 ? `<button class="bottone piccolo stacco" data-az="visione-tutti">Tutta la lista (${A.dati.visioni.length})</button>` : '');
}

function foglioVisione(v = null) {
  const numero = (nome, etichetta) => campo(etichetta, `<input name="${nome}" inputmode="numeric" maxlength="4" autocomplete="off" value="${(v && v[nome]) || ''}">`);
  const f = apriFoglio({
    titolo: v ? 'Modifica' : 'Cosa stai guardando?',
    corpo: campo('Link', `<input name="link" type="url" inputmode="url" autocapitalize="none" autocomplete="off" maxlength="2000" placeholder="Incolla l’indirizzo del sito" value="${esc(v ? v.link : '')}">`, 'Con la pagina della serie, invece del singolo episodio, il link resta valido fino alla fine.')
      + campo('Titolo', `<input name="titolo" maxlength="120" autocomplete="off" value="${esc(v ? v.titolo : '')}">`)
      + `<div class="campi">${campo('Tipo', scelta('tipo', V.TIPI, v ? v.tipo : 'anime'))}${campo('Stato', scelta('stato', V.STATI, v ? v.stato : 'guardo'))}</div>
      <div class="campi tre" data-episodi>${numero('stagione', 'Stagione')}${numero('episodio', 'Episodio')}${numero('episodi', 'Episodi totali')}</div>`,
    salva(x) {
      const link = V.pulisciLink(x.get('link')), titolo = x.get('titolo').trim(), n = {};
      if (link === null) return 'Questo link non sembra un indirizzo web.';
      if (!titolo) return 'Scrivi il titolo.';
      for (const k of ['stagione', 'episodio', 'episodi']) {
        const t = x.get(k).trim();
        if (t && !/^\d+$/.test(t)) return 'Stagione ed episodi sono numeri interi.';
        n[k] = Number(t) || 0;
      }
      if (n.episodi && n.episodio > n.episodi) return `Gli episodi in tutto sono ${n.episodi}: controlla a quale sei arrivato.`;
      modificaArchivio(d => {
        const campi = { titolo, link, tipo: x.get('tipo'), stato: x.get('stato'), ...n, aggiornato: Date.now() }, y = v && d.visioni.find(z => z.id === v.id);
        if (y) Object.assign(y, campi); else d.visioni.push({ id: uid(), ...campi });
      });
    },
    elimina: v ? () => {
      modificaArchivio(d => { d.visioni = d.visioni.filter(y => y.id !== v.id); });
      avviso(`${v.titolo} tolto`, { azione: 'Annulla', fai: () => modificaArchivio(d => { d.visioni.push(v); }) });
    } : null
  });
  const mostraEpisodi = () => { $('[data-episodi]', f).hidden = $('[name=tipo]', f).value === 'film'; };
  mostraEpisodi();
  $('[name=tipo]', f).addEventListener('change', mostraEpisodi);
  // il titolo si propone da solo leggendo il link, finché non lo scrivi tu
  let proposto = '';
  $('[name=link]', f).addEventListener('input', e => {
    const t = $('[name=titolo]', f);
    if (!t.value || t.value === proposto) { proposto = V.titoloDaLink(e.target.value); t.value = proposto; }
  });
}
function foglioTutti() {
  const f = apriFoglio({
    titolo: 'Tutta la lista', bottone: 'Chiudi', salva: () => {},
    corpo: V.STATI.map(([k, nome]) => [nome, V.perStato(A.dati, k)]).filter(([, l]) => l.length).map(([nome, l]) => `<div><h3 class="reparto">${nome}</h3><ul class="elenco-carte">${l.map(v => `<li><button type="button" data-id="${esc(v.id)}"><b>${esc(v.titolo)}</b><span>${esc([dettagli(v), v.link ? V.sito(v.link) : ''].filter(Boolean).join(' · '))}</span></button></li>`).join('')}</ul></div>`).join('')
  });
  f.addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) { f.close(); f.remove(); foglioVisione(A.dati.visioni.find(v => v.id === b.dataset.id)); } });
}
export const azioniVisioni = {
  'visione-nuova': () => foglioVisione(),
  'visione-tutti': foglioTutti,
  'visione-modifica': b => foglioVisione(A.dati.visioni.find(v => v.id === b.dataset.id)),
  'visione-avanti'(b) {
    const prima = structuredClone(A.dati.visioni.find(v => v.id === b.dataset.id));
    let finito = false;
    if (!modificaArchivio(d => { finito = V.vistoUnAltro(d, prima.id); })) return;
    avviso(finito ? `${prima.titolo}: finito${prima.episodi ? `, ${plurale(prima.episodi, 'episodio', 'episodi')}` : ''}` : `${prima.titolo}: visto l’episodio ${(prima.episodio || 0) + 1}`,
      { azione: 'Annulla', fai: () => modificaArchivio(d => { d.visioni = d.visioni.map(v => (v.id === prima.id ? prima : v)); }) });
  }
};
