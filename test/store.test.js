import test from 'node:test';
import assert from 'node:assert/strict';
import { Store } from '../src/app/store.js';

function memory(start = {}) {
  const map = new Map(Object.entries(start));
  return { map, get: async (key) => map.get(key), set: async (key, value) => { map.set(key, structuredClone(value)); } };
}

test('stars are never lost when a level is solved again with a worse result', async () => {
  const store = await new Store(memory()).load();
  store.addStars('for', { clear: true, short: true, hand: false });
  const total = store.addStars('for', { clear: true, short: false, hand: true });
  assert.deepEqual(total, { clear: true, short: true, hand: true });
});

test('progress survives a restart, and unknown levels are kept', async () => {
  const storage = memory({ progress: { 'removed-level': { clear: true, short: false, hand: false } } });
  const store = await new Store(storage).load();
  store.addStars('turn', { clear: true, short: false, hand: false });
  const again = await new Store(storage).load();
  assert.ok(again.stars('turn').clear);
  assert.ok(again.stars('removed-level').clear);
});

test('settings from an older version get the new defaults', async () => {
  const store = await new Store(memory({ settings: { sound: false } })).load();
  assert.equal(store.settings.sound, false);
  assert.equal(store.settings.speed, 1);
});

test('a backup can be restored on another device', async () => {
  const first = await new Store(memory()).load();
  first.addStars('for', { clear: true, short: true, hand: true });
  first.saveDraft('for', { code: 'forward();', help: false });
  const second = await new Store(memory()).load();
  await second.restore(first.toBackup());
  assert.deepEqual(second.stars('for'), first.stars('for'));
  assert.equal(second.draft('for').code, 'forward();');
  await first.flush();
});

test('a wrong file does not touch saved progress', async () => {
  const store = await new Store(memory()).load();
  store.addStars('for', { clear: true, short: false, hand: false });
  await assert.rejects(store.restore('not json'), /not a CodeCube backup/);
  await assert.rejects(store.restore('{"app":"other"}'), /not a CodeCube backup/);
  await assert.rejects(store.restore('{"app":"codecube","version":99,"progress":{}}'), /newer version/);
  assert.ok(store.stars('for').clear);
});

test('the game keeps going when saving fails', async () => {
  const broken = { get: async () => { throw new Error('blocked'); }, set: async () => { throw new Error('blocked'); } };
  const store = await new Store(broken).load();
  store.addStars('for', { clear: true, short: false, hand: false });
  assert.ok(store.stars('for').clear);
});

test('a free floor from version 1 keeps its layout and stays in the warehouse', async () => {
  const old = { layout: { start: [1, 2, 0], boxes: [[3, 3]], red: [], racks: [], low: [], pad: null }, code: 'forward();' };
  const loaded = await new Store(memory({ free: old })).load();
  assert.deepEqual(loaded.free, { ...old, theme: 'warehouse' });
  const restored = await new Store(memory()).load();
  await restored.restore(JSON.stringify({ app: 'codecube', version: 1, progress: {}, free: old }));
  assert.deepEqual(restored.free, { ...old, theme: 'warehouse' });
});
