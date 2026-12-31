/**
 * Key/value storage in IndexedDB. Falls back to localStorage, and then to
 * memory, so the game always starts even when a browser blocks storage.
 */
const DB = 'codecube';
const TABLE = 'saved';

const request = (r) => new Promise((resolve, reject) => {
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => reject(r.error);
});

async function openIndexedDb() {
  const open = indexedDB.open(DB, 1);
  open.onupgradeneeded = () => open.result.createObjectStore(TABLE);
  const db = await request(open);
  const table = (mode) => db.transaction(TABLE, mode).objectStore(TABLE);
  return {
    kind: 'indexedDB',
    get: (key) => request(table('readonly').get(key)),
    set: (key, value) => request(table('readwrite').put(value, key)),
  };
}

function openLocalStorage() {
  localStorage.setItem(`${DB}.test`, '1');
  localStorage.removeItem(`${DB}.test`);
  return {
    kind: 'localStorage',
    get: async (key) => JSON.parse(localStorage.getItem(`${DB}.${key}`) ?? 'null') ?? undefined,
    set: async (key, value) => localStorage.setItem(`${DB}.${key}`, JSON.stringify(value)),
  };
}

function openMemory() {
  const map = new Map();
  return { kind: 'memory', get: async (key) => map.get(key), set: async (key, value) => { map.set(key, value); } };
}

export async function openStorage() {
  for (const open of [openIndexedDb, openLocalStorage]) {
    try { return await open(); } catch { /* try the next one */ }
  }
  return openMemory();
}
