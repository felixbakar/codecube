/**
 * Service worker: saves the whole game for offline use.
 * scripts/build.js fills in the version and the file list.
 * It only touches its own file caches. Saved progress lives in IndexedDB.
 */
const PREFIX = 'codecube-files-';
const CACHE = PREFIX + '__VERSION__';
const FILES = '__FILES__'; // { address: first part of its SHA-256 }
const RETRY_MS = 4000;

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

async function hashOf(data) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('').slice(0, 16);
}

/**
 * Right after publishing, GitHub's servers can hand out old copies of some files
 * for a while. A mix of two versions is a broken game, so every file is checked
 * against its hash. If one is still old, the install fails, the player keeps the
 * version that works, and the browser tries again on the next visit.
 */
async function save(cache, file, hash) {
  for (const extra of ['', '-again']) {
    if (extra) await wait(RETRY_MS);
    const response = await fetch(new Request(`${file}?v=${hash}${extra}`, { cache: 'reload' }));
    if (!response.ok) continue;
    const data = await response.arrayBuffer();
    if (await hashOf(data) !== hash) continue;
    await cache.put(file, new Response(data, { headers: { 'Content-Type': response.headers.get('Content-Type') ?? '' } }));
    return;
  }
  throw new Error(`${file} is not up to date yet`);
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    try {
      await Promise.all(Object.entries(FILES).map(([file, hash]) => save(cache, file, hash)));
    } catch (error) {
      await caches.delete(CACHE);
      throw error;
    }
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name);
    await self.clients.claim();
  })());
});

// The page sends this when the player accepts an update.
self.addEventListener('message', (event) => { if (event.data === 'activate') self.skipWaiting(); });

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith((async () => {
    const saved = await caches.match(request.mode === 'navigate' ? './' : request, { ignoreSearch: true, cacheName: CACHE });
    return saved ?? fetch(request);
  })());
});
