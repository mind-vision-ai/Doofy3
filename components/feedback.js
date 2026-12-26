import { html, render } from '../core/html.js';
import { t } from '../core/i18n.js';
import { icons } from './icons.js';

/** Message bref, avec une action facultative (par exemple « Annuler »). */
export function toast(message, { action, label, sticky = false } = {}) {
  const root = document.getElementById('toasts');
  const item = document.createElement('div');
  item.className = 'toast';
  render(item, html`<span>${message}</span>${action && html`<button type="button" class="toast-action">${label}</button>`}
    <button type="button" class="icon-button" aria-label="${t('close')}">${icons.close}</button>`);
  const close = () => item.remove();
  item.querySelector('.icon-button').addEventListener('click', close);
  item.querySelector('.toast-action')?.addEventListener('click', () => { close(); action(); });
  while (root.children.length > 1) root.firstElementChild.remove();
  root.append(item);
  if (!sticky) setTimeout(close, action ? 9000 : 5000);
}

/** Fenêtre modale native : focus retenu, touche Échap et bouton Retour d'Android gérés par le navigateur. */
export function openDialog(title, body) {
  closeDialog();
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-labelledby', 'dialog-title');
  render(dialog, html`<header><h2 id="dialog-title">${title}</h2>
    <button type="button" class="icon-button" data-action="dialog.close" aria-label="${t('close')}">${icons.close}</button></header>${body}`);
  dialog.addEventListener('close', () => dialog.remove());
  document.getElementById('dialogs').append(dialog);
  dialog.showModal();
  (dialog.querySelector('[autofocus]') ?? dialog.querySelector('input, textarea, select'))?.focus();
  return dialog;
}

export function closeDialog() {
  document.querySelector('#dialogs dialog')?.close();
}
