import { el } from './dom.js';

/**
 * Registers the service worker, which makes the game work offline.
 * The file only exists in the built site, so a missing one is not an error.
 */
export async function startOffline() {
  if (!('serviceWorker' in navigator) || location.hostname === 'localhost' && !location.search.includes('sw')) return;
  try {
    const registration = await navigator.serviceWorker.register('./sw.js');
    const offer = (worker) => {
      if (worker && navigator.serviceWorker.controller) showUpdate(() => worker.postMessage('activate'));
    };
    offer(registration.waiting);
    registration.addEventListener('updatefound', () => {
      const worker = registration.installing;
      worker?.addEventListener('statechange', () => { if (worker.state === 'installed') offer(worker); });
    });
    let reloaded = false;
    const hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloaded) return;
      reloaded = true;
      location.reload();
    });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) registration.update().catch(() => {}); });
  } catch (error) {
    console.info('Offline mode is not available', error);
  }
}

function showUpdate(onAccept) {
  if (document.querySelector('.toast')) return;
  document.body.append(el('div.toast', { role: 'status' }, 'There is a new version of CodeCube.', el('button.button', { type: 'button', onclick: onAccept }, 'Update')));
}

/** Asks the browser not to clear saved progress when the phone is low on space. */
export function keepStorage() {
  navigator.storage?.persist?.().catch(() => {});
}
