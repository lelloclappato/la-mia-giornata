// QUELLO CHE GUARDO: anime, serie, film e altro, con il link del sito e l'episodio a cui sono arrivato. Funzioni pure.
export const TIPI = [['anime', 'Anime'], ['serie', 'Serie'], ['film', 'Film'], ['altro', 'Altro']];
export const STATI = [['guardo', 'Lo sto guardando'], ['vedere', 'Da vedere'], ['finito', 'Finito']];
export const nomeTipo = t => (TIPI.find(([k]) => k === t) || TIPI[3])[1];

// Il link scritto a mano diventa un indirizzo valido; null se non lo è. Solo pagine web, mai altri tipi di link.
export function pulisciLink(testo) {
  const t = String(testo || '').trim();
  if (!t) return '';
  if (/\s/.test(t)) return null;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(t) ? t : `https://${t}`);
    return ['http:', 'https:'].includes(u.protocol) && u.hostname.includes('.') ? u.href : null;
  } catch (e) { return null; }
}
export function sito(link) { try { return new URL(link).hostname.replace(/^www\./, ''); } catch (e) { return ''; } }

// Un titolo plausibile dall'indirizzo: ".../anime/12-one-piece" → "One piece" ('' se non si capisce)
export function titoloDaLink(link) {
  const l = pulisciLink(link);
  if (!l) return '';
  const parti = new URL(l).pathname.split('/').filter(Boolean).map(p => { try { return decodeURIComponent(p); } catch (e) { return p; } });
  for (const p of parti.reverse()) {
    const t = p.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[-_+]+/g, ' ').replace(/^\d+ /, '').replace(/ (sub )?ita$/i, '').replace(/ ?(ep|episodio|episode|stagione|season) ?\d+.*$/i, '').trim();
    if (/[a-zà-ù]{3}/i.test(t) && !/^(watch|guarda|anime|serie|series|film|movie|movies|title|video|play|details|tv|it)$/i.test(t)) return t.charAt(0).toUpperCase() + t.slice(1);
  }
  return '';
}
export const aEpisodi = v => v.tipo !== 'film';
export function punto(v) {
  if (!aEpisodi(v)) return '';
  const ep = v.episodio ? `Episodio ${v.episodio}${v.episodi ? ` di ${v.episodi}` : ''}` : v.episodi ? `${v.episodi} episodi` : '';
  return [ep, v.stagione ? `Stagione ${v.stagione}` : ''].filter(Boolean).join(' · ');
}
const recenti = (a, b) => (b.aggiornato || 0) - (a.aggiornato || 0);
export const perStato = (d, stato) => d.visioni.filter(v => (v.stato || 'guardo') === stato).sort(recenti);

// Un episodio in più (o il film visto). Arrivati all'ultimo passa tra i finiti: restituisce true se è successo.
export function vistoUnAltro(d, id, adesso = Date.now()) {
  const v = d.visioni.find(x => x.id === id);
  if (!v) return false;
  if (aEpisodi(v)) v.episodio = (v.episodio || 0) + 1;
  v.aggiornato = adesso;
  if (!aEpisodi(v) || (v.episodi && v.episodio >= v.episodi)) { v.stato = 'finito'; return true; }
  return false;
}
