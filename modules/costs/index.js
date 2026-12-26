import { html, render } from '../../core/html.js';
import { t, language } from '../../core/i18n.js';
import { SERVICES, STRICT_FREE } from '../../services/cost/policy.js';
import { storageStatus } from '../../services/device.js';
import { icons } from '../../components/icons.js';

const size = (bytes) => {
  const unit = bytes >= 1e9 ? ['gigabyte', 1e9] : bytes >= 1e6 ? ['megabyte', 1e6] : ['kilobyte', 1e3];
  return new Intl.NumberFormat(language(), { style: 'unit', unit: unit[0], maximumFractionDigits: 1 }).format(bytes / unit[1]);
};

const costs = () => ({
  title: t('costs.title'),
  body: html`<header class="page-head"><h1 tabindex="-1">${t('costs.headline')}</h1></header>
    ${STRICT_FREE && html`<section class="strict">${icons.costs}<div><h2>${t('costs.strict')}</h2><p>${t('costs.strictText')}</p></div></section>`}
    <section><h2>${t('costs.services')}</h2><ul class="services">
      ${SERVICES.map((s) => html`<li><div><strong>${t(`costs.${s.id}`)}</strong><span id="service-${s.id}">${s.id === 'hosting' && t('costs.hostingText')}</span></div><b>${t('costs.price')}</b></li>`)}
      <li><div><strong>${t('costs.ai')}</strong><span>${t('costs.aiText')}</span></div><b>${t('costs.price')}</b></li></ul></section>`,
  async after() {
    const { used, quota } = await storageStatus();
    const slot = document.getElementById('service-device');
    if (slot) render(slot, html`${used === null || !quota ? t('costs.deviceUnknown') : t('costs.deviceText', { used: size(used), quota: size(quota) })}`);
  },
});

export default { routes: { costs }, actions: {} };
