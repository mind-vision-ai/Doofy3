import { html } from '../core/html.js';

const wrap = (paths) => html`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;

export const icons = {
  home: wrap(html`<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>`),
  goals: wrap(html`<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".6"/>`),
  progress: wrap(html`<path d="M5 20v-6M12 20V9M19 20V4"/>`),
  preferences: wrap(html`<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>`),
  search: wrap(html`<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>`),
  costs: wrap(html`<path d="M12 3l7 3v5.5c0 4.3-2.9 7.6-7 9.5-4.1-1.9-7-5.2-7-9.5V6z"/><path d="M8.8 12l2.3 2.3 4.2-4.5"/>`),
  plus: wrap(html`<path d="M12 5v14M5 12h14"/>`),
  check: wrap(html`<path d="M5 12.5l4.5 4.5L19 7.5"/>`),
  close: wrap(html`<path d="M6 6l12 12M18 6L6 18"/>`),
  back: wrap(html`<path d="M14 6l-6 6 6 6"/>`),
};

/** Deux cercles qui se recouvrent : l'esprit, la vision, et ce qu'ils ont en commun. */
export const logo = html`<svg class="logo" viewBox="0 0 36 24" aria-hidden="true"><circle class="logo-mind" cx="12" cy="12" r="11"/><circle class="logo-vision" cx="24" cy="12" r="11"/><path class="logo-both" d="M18 2.8a11 11 0 0 1 0 18.4 11 11 0 0 1 0-18.4z"/></svg>`;
