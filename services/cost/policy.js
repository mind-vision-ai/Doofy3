// Mode gratuit strict. Tout futur service externe devra passer par authorize().
// Dans cette version, la politique de sécurité de index.html (connect-src 'self')
// empêche en plus le navigateur de contacter un autre site.

export const STRICT_FREE = true;

/** Services réellement utilisés par cette version. */
export const SERVICES = [
  { id: 'device', cost: 0 },
  { id: 'hosting', cost: 0 },
];

export function authorize({ paid, estimatedCost }, { strict = STRICT_FREE, monthlyCap = 0, spent = 0, confirmed = false } = {}) {
  // Un coût inconnu est traité comme payant.
  const free = paid === false && estimatedCost === 0;
  if (free) return { allowed: true, reason: 'free' };
  if (strict) return { allowed: false, reason: 'strictFree' };
  if (!Number.isFinite(estimatedCost) || estimatedCost < 0) return { allowed: false, reason: 'unknownCost' };
  if (!confirmed) return { allowed: false, reason: 'notConfirmed' };
  if (!(monthlyCap > 0) || spent + estimatedCost > monthlyCap) return { allowed: false, reason: 'overCap' };
  return { allowed: true, reason: 'withinCap' };
}
