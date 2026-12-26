// Affichage sécurisé : toute valeur insérée est neutralisée, sauf un autre fragment html``.
// C'est le seul fichier autorisé à écrire dans innerHTML (vérifié par tests/unit/architecture.test.js).

class Fragment {
  constructor(value) { this.value = value; }
  toString() { return this.value; }
}

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' };

export function escapeHtml(value) {
  return String(value).replace(/[&<>"'`]/g, (char) => ENTITIES[char]);
}

function insert(value) {
  if (value === null || value === undefined || value === false || value === true) return '';
  if (value instanceof Fragment) return value.value;
  if (Array.isArray(value)) return value.map(insert).join('');
  return escapeHtml(value);
}

export function html(strings, ...values) {
  let out = strings[0];
  values.forEach((value, i) => { out += insert(value) + strings[i + 1]; });
  return new Fragment(out);
}

export function render(element, fragment) {
  if (!(fragment instanceof Fragment)) throw new TypeError('render() attend un fragment html``');
  element.innerHTML = fragment.value;
}
