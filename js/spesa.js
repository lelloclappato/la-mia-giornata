// LA SPESA: a quale reparto appartiene ogni cosa, e la settimana dei pasti. Funzioni pure.
const semplice = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
export const chiaveVoce = semplice;

// Si guarda l'inizio delle parole: "banan" riconosce banana e banane. L'ordine conta: vince il primo reparto che combacia.
const REPARTI = [
  ['Surgelati', 'surgelat gelat ghiaccio bastoncini'],
  ['Casa e igiene', 'detersiv sapon shampoo bagnoschiuma dentifrici spazzolin carta fazzolett scottex spugn sacchett candeggin ammorbident deodorant rasoi crema pellicol pannolin cotone balsamo lampadin pile sgrassator'],
  ['Bevande', 'acqua vino birr succo succhi cola bibit te tisan spremut aranciat energy'],
  ['Frutta e verdura', 'mel banan aranc limon pera pere fragol uva kiwi pesch albicocc angur melon frutt verdur insalat lattug pomodor zucchin melanzan carot patat cipoll aglio spinac broccol cavol peperon finocch funghi sedan rucol avocado ananas mirtill zucca cetriol fagiolin basilico prezzemol zenzer mandarin clementin prugn asparag carciof'],
  ['Carne e pesce', 'poll tacchin manzo vitell maial carn hamburger salsicc bistecc macinat pesc salmon merluzz orat branzin gamber calamar petto fesa'],
  ['Latte, uova e salumi', 'latt yogurt skyr burro uov mozzarell formagg parmigian grana ricott stracchin panna prosciutt bresaol salam mortadell speck kefir fiocchi feta tofu'],
  ['Pane e forno', 'pan cracker grissin piadin focacc brioche cornett fett pizza'],
  ['Dispensa', 'past ris farin zuccher sal olio acet passat pelati tonn legum cec lenticch fagiol caff biscott cereal avena miel marmellat cioccolat noc mandorl nocciol burro spezi pepe dad lievit gallett couscous quinoa protein frutta-secca maionese ketchup senape pesto']
].map(([nome, parole]) => [nome, parole.split(' ')]);
const INTERE = new Set(['te', 'mel', 'sal', 'ris', 'pan', 'noc', 'dad', 'cec', 'acet', 'latt', 'uov', 'past', 'fett', 'carn', 'pesc']);
// Parole che ingannano: hanno la precedenza sui reparti qui sopra
const PRECISE = [[/burro d.? ?arachid|latte di cocco|farina|pasta |^pasta$|passata/, 'Dispensa'], [/pasta sfoglia|pasta brise/, 'Latte, uova e salumi'], [/carta forno|crema (viso|mani|corpo|solare)/, 'Casa e igiene'], [/crema di /, 'Dispensa'], [/te (verde|nero|freddo)/, 'Bevande'], [/pane? /, 'Pane e forno']];
export const ORDINE = ['Frutta e verdura', 'Pane e forno', 'Carne e pesce', 'Latte, uova e salumi', 'Dispensa', 'Surgelati', 'Bevande', 'Casa e igiene', 'Altro'];

export function reparto(testo) {
  const t = semplice(testo);
  if (/surgelat/.test(t)) return 'Surgelati';
  for (const [r, nome] of PRECISE) if (r.test(t)) return nome;
  for (const parola of t.split(/[^a-z]+/).filter(p => p.length > 1)) {
    for (const [nome, radici] of REPARTI) {
      // le radici corte valgono solo con al massimo una lettera in più (mela, mele, ma non "melograno" o "persona")
      if (radici.some(r => (INTERE.has(r) || r.length < 4 ? parola.startsWith(r) && parola.length <= r.length + (r === 'te' ? 0 : 2) : parola.startsWith(r)))) return nome;
    }
  }
  return 'Altro';
}
export function perReparto(voci) {
  const m = new Map(ORDINE.map(r => [r, []]));
  for (const v of voci) m.get(reparto(v.testo)).push(v);
  return [...m].filter(([, l]) => l.length);
}
// Aggiunge una o più cose separate da virgola o a capo; quelle già in lista non si ripetono. Restituisce quante ne ha aggiunte.
export function aggiungi(d, testo, uid) {
  let n = 0;
  // la virgola fra due cifre è un decimale (1,5 L), non un separatore
  for (const t of String(testo).split(/\n|;|,(?!\d)/).map(x => x.trim().slice(0, 80)).filter(Boolean)) {
    const k = chiaveVoce(t), gia = d.spesa.find(x => chiaveVoce(x.testo) === k);
    if (gia && !gia.preso) continue;
    if (gia) gia.preso = false;
    else d.spesa.push({ id: uid(), testo: t.charAt(0).toUpperCase() + t.slice(1), preso: false, creato: Date.now() });
    const a = d.abituali[k] || { testo: t.charAt(0).toUpperCase() + t.slice(1), volte: 0 };
    d.abituali[k] = { ...a, volte: a.volte + 1 };
    n++;
  }
  return n;
}
// Le cose che compri più spesso e che ora non sono in lista
export function suggerite(d, quante = 8) {
  const inLista = new Set(d.spesa.filter(x => !x.preso).map(x => chiaveVoce(x.testo)));
  return Object.entries(d.abituali).filter(([k, x]) => x && x.volte >= 2 && !inLista.has(k)).sort((a, b) => b[1].volte - a[1].volte).slice(0, quante).map(([, x]) => x.testo);
}
