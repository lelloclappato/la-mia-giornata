// SEZIONE SOLDI: il mese di Le mie finanze, con i movimenti da aggiungere, correggere e togliere.
import { $, esc, testa, vuoto, ascoltaAzioni, avviso, apriFoglio, campo, scelta, leggiNumero, NESSUN_DATO, ICONE, maiuscola, daChiave, nomeGiorno, dataCorta, giorniTra } from '../nucleo.js';
import { S, modificaApp } from '../stato.js';
import * as M from '../modello.js';
import * as Az from '../azioni.js';
import { APP } from '../fonti.js';
import { bloccoSoldi } from './oggi.js';

const el = $('#vista-soldi');
let mesi = 0, cerca = '', tutti = false;
const mese = () => new Date(S.oggi.getFullYear(), S.oggi.getMonth() + mesi, mesi ? 1 : S.oggi.getDate());
const colore = (d, t) => ((t.type === 'entrata' ? d.incomeCategories : d.expenseCategories) || []).find(c => c.name === t.category)?.color || 'var(--spento)';

function movimentiDelMese(d) {
  const m = M.chiaveGiorno(mese()).slice(0, 7);
  return d.transactions.filter(t => t && String(t.date || '').slice(0, 7) === m && (!cerca || `${t.category} ${t.note || ''}`.toLowerCase().includes(cerca)))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : Number(b.id) - Number(a.id)));
}
function elenco(d) {
  const l = movimentiDelMese(d), mostrati = tutti || cerca ? l : l.slice(0, 25);
  let html = '', giorno = '';
  for (const t of mostrati) {
    if (t.date !== giorno) {
      giorno = t.date;
      const g = daChiave(t.date), n = giorniTra(g, S.oggi);
      html += `${html ? '</ul>' : ''}<h3 class="reparto">${esc(n >= 0 && n < 2 ? nomeGiorno(g, S.oggi) : maiuscola(g.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric' })))}</h3><ul class="fitte">`;
    }
    const conto = (d.accounts || []).find(a => a.id === t.accountId);
    html += `<li class="voce tocca movimento" data-az="modifica" data-id="${esc(t.id)}"><i class="punto" style="background:${esc(colore(d, t))}"></i><div class="testo-voce"><div class="titolo">${esc(t.note || t.category)}</div><div class="dettaglio">${esc([t.note ? t.category : '', conto ? conto.name : ''].filter(Boolean).join(' · '))}</div></div><span class="lato importo${t.type === 'entrata' ? ' entrata' : ''}">${t.type === 'entrata' ? '+' : '−'}${M.euroCent(t.amount)}</span></li>`;
  }
  return (html ? html + '</ul>' : `<p class="cal-vuoto">${cerca ? 'Nessun movimento trovato.' : 'Nessun movimento in questo mese.'}</p>`) + (mostrati.length < l.length ? `<button class="bottone" data-az="tutti">Mostra tutti (${l.length})</button>` : '');
}
export function disegna() {
  const d = S.fonti.finanze;
  if (!d) { el.innerHTML = `<div class="titolo-vista"><h1>Soldi</h1></div><section class="carta vetro">${vuoto(NESSUN_DATO, APP.finanze)}</section>`; return; }
  const m = mese(), s = M.soldiDelMese(d, m, 50), max = Math.max(1, ...s.categorie.map(c => c.tot)), g = d.goal || {}, conti = (d.accounts || []).filter(Boolean);
  const prossimi = (d.upcoming || []).filter(u => u && u.date >= M.chiaveGiorno(S.oggi)).sort((a, b) => (a.date < b.date ? -1 : 1)).slice(0, 5);
  el.innerHTML = `<div class="titolo-vista"><h1>${esc(maiuscola(m.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })))}</h1>
      <div class="cal-comandi vetro"><button class="tondo-piccolo" data-az="mese" data-n="-1" aria-label="Mese prima">${ICONE.indietro}</button><button class="tondo-piccolo" data-az="mese" data-n="1" aria-label="Mese dopo"${mesi >= 0 ? ' disabled' : ''}>${ICONE.freccia}</button></div>
      <span class="spazio"></span><button class="bottone pieno" data-az="nuovo">${ICONE.piu}Movimento</button></div>
    <div class="griglia">
      <div class="colonna c5">
        <section class="carta vetro">${bloccoSoldi(s)}${s.categorie.length ? `<ul class="materie-tempo categorie">${s.categorie.map(c => `<li><span>${esc(c.nome)}</span><div class="barretta"><i style="background:${esc(c.colore || 'var(--spento)')};transform:scaleX(${c.tot / max})"></i></div><b>${M.euro(c.tot)}</b></li>`).join('')}</ul>` : '<p class="cal-vuoto">Nessuna spesa in questo mese.</p>'}</section>
        ${conti.length ? `<section class="carta vetro">${testa({ titolo: 'Conti', url: APP.finanze.url, link: 'Le mie finanze' })}${conti.map(c => `<div class="bolletta"><span>${esc(c.name)}</span><span>${M.euroCent(c.balance)}</span></div>`).join('')}</section>` : ''}
        ${g.target > 0 ? `<section class="carta vetro">${testa({ titolo: g.label || 'Obiettivo', conta: `${Math.round(Math.min(1, g.current / g.target) * 100)}%` })}<div class="avanza"><i style="transform:scaleX(${Math.min(1, g.current / g.target)})"></i></div><p class="cifra-sotto">${M.euro(g.current)} su ${M.euro(g.target)}</p></section>` : ''}
        ${prossimi.length ? `<section class="carta vetro">${testa({ titolo: 'In arrivo' })}${prossimi.map(u => `<div class="bolletta"><span>${esc(u.label)} · ${dataCorta(daChiave(u.date))}</span><span>${M.euroCent(u.amount)}</span></div>`).join('')}</section>` : ''}
      </div>
      <section class="carta vetro c7">${testa({ titolo: 'Movimenti' })}<label class="cerca">${ICONE.cerca}<input id="so-cerca" type="search" placeholder="Cerca per categoria o nota" aria-label="Cerca nei movimenti" value="${esc(cerca)}"></label><div id="so-elenco">${elenco(d)}</div></section>
    </div>`;
}
export const mostra = disegna;

// Il modulo di un movimento: si apre anche dalla scheda Oggi. t = movimento da correggere
export function apriMovimento(t = null) {
  const d = S.fonti.finanze;
  if (!d) return avviso('Prima apri Le mie finanze su questo dispositivo.');
  const nomi = tipo => [...new Set([...((tipo === 'entrata' ? d.incomeCategories : d.expenseCategories) || []).map(c => c.name), ...(t && t.type === tipo ? [t.category] : [])])].map(x => [x, x]);
  const tipo = t ? t.type : 'uscita', ultimo = t || [...d.transactions].sort((a, b) => Number(b.id) - Number(a.id)).find(x => x.type === 'uscita');
  const conti = (d.accounts || []).filter(Boolean), valori = f => ({ tipo: f.get('tipo'), importo: leggiNumero(f.get('importo')), categoria: f.get('categoria') || '', data: f.get('data'), nota: f.get('nota').trim(), conto: (conti.find(c => String(c.id) === f.get('conto')) || { id: null }).id });
  const foglio = apriFoglio({
    titolo: t ? 'Modifica movimento' : 'Nuovo movimento',
    corpo: `<div class="due-scelte" role="radiogroup" aria-label="Tipo">${[['uscita', 'Spesa'], ['entrata', 'Entrata']].map(([v, nome]) => `<label><input type="radio" name="tipo" value="${v}"${v === tipo ? ' checked' : ''}><span>${nome}</span></label>`).join('')}</div>
      ${campo('Importo in euro', `<input class="grande" name="importo" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${t ? String(t.amount).replace('.', ',') : ''}" autofocus>`)}
      <div class="campi">${campo('Categoria', scelta('categoria', [['', 'Scegli'], ...nomi(tipo)], t ? t.category : ''))}${campo('Giorno', `<input name="data" type="date" value="${esc(t ? t.date : M.chiaveGiorno(S.oggi))}">`)}</div>
      ${campo('Nota', `<input name="nota" maxlength="200" autocomplete="off" value="${esc(t ? t.note || '' : '')}">`)}
      ${conti.length ? campo('Conto', scelta('conto', [['', 'Nessuno'], ...conti.map(c => [c.id, c.name])], ultimo ? ultimo.accountId : '')) : ''}`,
    salva(f) {
      const x = valori(f);
      if (!(x.importo > 0)) return 'Scrivi un importo maggiore di zero.';
      if (!x.categoria) return 'Scegli la categoria.';
      if (!x.data) return 'Scegli il giorno.';
      let id = null;
      if (!modificaApp('finanze', y => { if (t) Az.cambiaMovimento(y, t.id, x); else id = Az.aggiungiMovimento(y, x); })) return 'Non è stato salvato.';
      avviso(`${t ? 'Corretto' : 'Salvato'}: ${x.categoria} ${M.euroCent(x.importo)}`, t ? {} : { azione: 'Annulla', fai: () => modificaApp('finanze', y => Az.togliMovimento(y, id)) });
    },
    elimina: t ? () => {
      modificaApp('finanze', y => Az.togliMovimento(y, t.id));
      avviso('Movimento tolto', { azione: 'Annulla', fai: () => modificaApp('finanze', y => { Az.ricalcolaSaldi(y); y.transactions = [...y.transactions, t]; Az.ricalcolaSaldi(y); }) });
    } : null
  });
  foglio.addEventListener('change', e => {
    if (e.target.name === 'tipo') $('[name=categoria]', foglio).innerHTML = [['', 'Scegli'], ...nomi(e.target.value)].map(([v, x]) => `<option value="${esc(v)}">${esc(x)}</option>`).join('');
  });
}
export function avvia() {
  ascoltaAzioni(el, {
    mese(b) { mesi = Math.min(0, mesi + Number(b.dataset.n)); tutti = false; disegna(); },
    nuovo: () => apriMovimento(),
    modifica: b => apriMovimento(S.fonti.finanze.transactions.find(t => String(t.id) === b.dataset.id)),
    tutti() { tutti = true; $('#so-elenco').innerHTML = elenco(S.fonti.finanze); }
  });
  el.addEventListener('input', e => { if (e.target.id === 'so-cerca') { cerca = e.target.value.trim().toLowerCase(); $('#so-elenco').innerHTML = elenco(S.fonti.finanze); } });
}
