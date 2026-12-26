// Adresses simples : #goals, ou #goal-<identifiant> pour une fiche.

export function parseHash(hash, routes) {
  let name;
  try { name = decodeURIComponent((hash || '').replace(/^#/, '')) || 'home'; } catch { name = ''; }
  if (Object.hasOwn(routes, name)) return { name, id: null };
  const dash = name.indexOf('-');
  const base = `${name.slice(0, dash)}-:id`;
  if (dash > 0 && Object.hasOwn(routes, base)) return { name: base, id: name.slice(dash + 1) };
  return { name: 'home', id: null, unknown: true };
}
