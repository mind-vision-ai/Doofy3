import { html, render } from '../../core/html.js';
import { t, language, setLanguage } from '../../core/i18n.js';
import { dayOf, formatDay } from '../../core/dates.js';
import { applyBackup, BackupError, buildBackup, MAX_IMPORT_BYTES, readBackup } from '../../data/backup.js';
import { openDialog, closeDialog, toast } from '../../components/feedback.js';
import * as device from '../../services/device.js';
import { VERSION } from '../../core/version.js';

let pending = null;
const dateOf = (time) => formatDay(dayOf(new Date(time)), language(), { day: 'numeric', month: 'long', year: 'numeric' });

const segmented = (legend, name, options, current) => html`<fieldset class="field"><legend>${legend}</legend><div class="segmented">
  ${options.map(([value, label]) => html`<label><input type="radio" name="${name}" value="${value}" data-input="prefs.${name}" ${value === current && html`checked`}><span>${label}</span></label>`)}</div></fieldset>`;

function preferences({ repo, settings }) {
  return {
    title: t('prefs.title'),
    body: html`<header class="page-head"><h1 tabindex="-1">${t('prefs.title')}</h1></header>
      <section class="setting"><h2>${t('prefs.profile')}</h2><div><p>${t('prefs.guest')}</p>
        <form class="inline" data-submit="prefs.name"><div class="field"><label for="p-name">${t('prefs.name')}</label>
          <input id="p-name" name="name" maxlength="60" autocomplete="given-name" value="${repo.get('profile', 'main')?.name ?? ''}"></div><button class="button quiet">${t('save')}</button></form></div></section>
      <section class="setting"><h2>${t('prefs.display')}</h2><div>
        ${segmented(t('prefs.theme'), 'theme', [['system', t('prefs.themeSystem')], ['light', t('prefs.themeLight')], ['dark', t('prefs.themeDark')]], settings().theme)}
        ${segmented(t('prefs.language'), 'language', [['fr', 'Français'], ['en', 'English']], language())}</div></section>
      <section class="setting"><h2>${t('prefs.data')}</h2><div><p>${t('prefs.dataText')}</p>
        <p>${settings().lastExportAt ? t('prefs.lastExport', { day: dateOf(settings().lastExportAt) }) : t('prefs.neverExported')}</p>
        <div class="actions"><button type="button" class="button" data-action="prefs.export">${t('prefs.export')}</button>
          <label class="button quiet file"><input type="file" accept=".json,application/json" data-input="prefs.file">${t('prefs.import')}</label></div>
        <div id="storage-state"></div>
        <button type="button" class="button quiet danger" data-action="prefs.erase">${t('prefs.erase')}</button></div></section>
      <section class="setting"><h2>${t('prefs.app')}</h2><div>
        ${device.isInstalled() ? html`<p>${t('prefs.installed')}</p>`
          : device.canInstall() ? html`<button type="button" class="button" data-action="prefs.install">${t('prefs.install')}</button>`
            : html`<p>${t(device.isIos() ? 'prefs.installIos' : 'prefs.installOther')}</p>`}
        <p><a href="#costs">${t('prefs.costs')}</a></p><p class="hint">${t('prefs.version', { version: VERSION })}</p></div></section>`,
    async after() {
      const { persisted } = await device.storageStatus();
      const slot = document.getElementById('storage-state');
      if (slot) render(slot, persisted ? html`<p>${t('prefs.protected')}</p>`
        : html`<p>${t('prefs.unprotected')}</p><button type="button" class="button quiet" data-action="prefs.protect">${t('prefs.protect')}</button>`);
    },
  };
}

export default {
  routes: { preferences },
  actions: {
    'prefs.name': async ({ repo }, form) => {
      await repo.save('profile', { id: 'main', name: form.elements.name.value });
      toast(t('prefs.nameSaved'));
    },
    'prefs.theme': ({ saveSettings }, el) => saveSettings({ theme: el.value }),
    'prefs.language': ({ saveSettings }, el) => { setLanguage(el.value); return saveSettings({ language: el.value }); },
    'prefs.export': async ({ repo, today, saveSettings }) => {
      // La date est notée avant, pour figurer aussi dans le fichier.
      await saveSettings({ lastExportAt: Date.now() });
      device.downloadFile(`mind-vision-${today}.json`, buildBackup(repo), 'application/json');
      toast(t('prefs.exported'));
    },
    'prefs.file': async (ctx, el) => {
      const [file] = el.files;
      el.value = '';
      if (!file) return;
      if (file.size > MAX_IMPORT_BYTES) return toast(t('prefs.import.tooBig'));
      try { pending = readBackup(await file.text()); } catch (error) {
        if (error instanceof BackupError) return toast(t(`prefs.import.${error.code}`));
        throw error;
      }
      openDialog(t('prefs.importTitle'), html`<p>${t('prefs.importFound', pending.counts)} ${pending.exportedAt && t('prefs.importDate', { day: dateOf(pending.exportedAt) })}</p>
        ${pending.rejected > 0 && html`<p class="late">${t('prefs.importRejected', { count: pending.rejected })}</p>`}
        <div class="big-choices"><button type="button" data-action="prefs.import" data-mode="merge" autofocus><strong>${t('prefs.importMerge')}</strong><span>${t('prefs.importMergeHint')}</span></button>
          <button type="button" data-action="prefs.import" data-mode="replace"><strong>${t('prefs.importReplace')}</strong><span>${t('prefs.importReplaceHint')}</span></button></div>`);
    },
    'prefs.import': async ({ repo, applySettings }, el) => {
      const backup = pending;
      pending = null;
      closeDialog();
      if (!backup) return;
      await applyBackup(repo, backup, el.dataset.mode);
      applySettings();
      toast(t('prefs.imported'));
    },
    'prefs.erase': () => openDialog(t('prefs.eraseTitle'), html`<p>${t('prefs.eraseText')}</p><footer>
      <button type="button" class="button quiet" data-action="dialog.close" autofocus>${t('cancel')}</button>
      <button type="button" class="button danger" data-action="prefs.eraseNow">${t('prefs.eraseConfirm')}</button></footer>`),
    'prefs.eraseNow': async ({ repo, applySettings }) => {
      await repo.eraseAll();
      closeDialog();
      applySettings();
      toast(t('prefs.erased'));
    },
    'prefs.install': () => device.install(),
    'prefs.protect': async ({ refresh }) => {
      if (!(await device.protectStorage())) toast(t('prefs.protectDenied'));
      refresh();
    },
  },
};
