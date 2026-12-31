import { el, icon } from '../app/dom.js';
import { VERSION } from '../version.js';

const FILE_NAME = 'codecube-backup.json';

export function settingsView({ store, stage }) {
  const { settings } = store;
  const status = el('p.status', { role: 'status' });

  const choice = (name, label, options) => el('label.setting', {}, el('span', {}, label),
    el('select', { onchange: (event) => { store.change({ [name]: event.target.value }); stage.applyQuality(); } },
      options.map(([value, text]) => el('option', { value, selected: settings[name] === value }, text))));

  const file = el('input', { type: 'file', accept: 'application/json,.json', hidden: true, onchange: restore });

  async function backUp() {
    const blob = new Blob([store.toBackup()], { type: 'application/json' });
    const shared = new File([blob], FILE_NAME, { type: 'application/json' });
    if (navigator.canShare?.({ files: [shared] })) {
      try { await navigator.share({ files: [shared] }); status.textContent = 'Backup saved.'; return; } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    const link = el('a', { href: URL.createObjectURL(blob), download: FILE_NAME });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    status.textContent = 'Backup saved.';
  }

  async function restore() {
    const [chosen] = file.files;
    file.value = '';
    if (!chosen) return;
    try {
      await store.restore(await chosen.text());
      status.textContent = 'Backup restored.';
    } catch (error) { status.textContent = error.message; }
  }

  async function clearAll() {
    if (!confirm('Remove all stars and saved code? Save a backup first if you want them back.')) return;
    await store.clearProgress();
    status.textContent = 'All stars and saved code are removed.';
  }

  const element = el('main.page', {},
    el('header.bar', {}, el('a.icon-link', { href: '#/', 'aria-label': 'All levels' }, icon('back')), el('h1', {}, 'Settings and backup')),
    el('label.setting', {}, el('span', {}, 'Sound'), el('input', { type: 'checkbox', checked: settings.sound, onchange: (event) => store.change({ sound: event.target.checked }) })),
    choice('quality', 'Graphics', [['auto', 'Automatic'], ['0', 'High'], ['1', 'Medium'], ['2', 'Low']]),
    el('h2', {}, 'Backup'),
    el('p', {}, 'Your stars and code are saved on this device only. A backup file lets you move them to another phone or get them back.'),
    el('div.actions', {},
      el('button.button', { type: 'button', onclick: backUp }, 'Save backup'),
      el('button.button', { type: 'button', onclick: () => file.click() }, 'Restore backup'), file),
    el('h2', {}, 'Start from zero'),
    el('div.actions', {}, el('button.button.danger', { type: 'button', onclick: clearAll }, 'Remove all progress')),
    status,
    el('p.version', {}, `Version ${VERSION}`));
  return { element, title: 'Settings and backup' };
}
