/**
 * Everything the game remembers. Saved as one object per key:
 *   progress  { [levelId]: { clear, short, hand } }
 *   drafts    { [levelId]: { code, help } }
 *   settings  { sound, speed, quality }
 *   free      { layout, code, theme }
 *   farm      { seen }  how many parts of the farm the player has watched being built
 *
 * SAVE_VERSION is written to backups. When the format changes, raise it and add
 * a step to `migrate`. Never drop data a player already has.
 */
export const SAVE_VERSION = 2;

const EMPTY = {
  progress: {},
  drafts: {},
  settings: { sound: true, speed: 1, quality: 'auto', autoQuality: 0 },
  free: null,
  farm: { seen: 0 },
};
const KEYS = Object.keys(EMPTY);

/** Brings older data up to date, both from this device and from a backup. Must be safe to run twice. */
function migrate(data) {
  // 2: the free floor got more places than the warehouse.
  if (data.free && !data.free.theme) data.free = { ...data.free, theme: 'warehouse' };
  return data;
}

export class Store {
  constructor(storage) {
    this.storage = storage;
    this.data = structuredClone(EMPTY);
  }

  async load() {
    for (const key of KEYS) {
      const saved = await this.storage.get(key).catch(() => undefined);
      if (saved === undefined || saved === null) continue;
      this.data[key] = key === 'free' ? saved : { ...EMPTY[key], ...saved };
    }
    migrate(this.data);
    return this;
  }

  #save(key) {
    return this.storage.set(key, this.data[key]).catch((error) => console.warn('Could not save', key, error));
  }

  // --- Progress ---------------------------------------------------------------
  stars(levelId) { return this.data.progress[levelId] ?? { clear: false, short: false, hand: false }; }

  /** Stars are kept once earned. Returns the merged result. */
  addStars(levelId, earned) {
    const before = this.stars(levelId);
    const after = { clear: before.clear || earned.clear, short: before.short || earned.short, hand: before.hand || earned.hand };
    this.data.progress = { ...this.data.progress, [levelId]: after };
    this.#save('progress');
    return after;
  }

  countStars(levels) {
    return levels.reduce((sum, level) => sum + Object.values(this.stars(level.id)).filter(Boolean).length, 0);
  }

  // --- Code in progress ---------------------------------------------------------
  draft(levelId) { return this.data.drafts[levelId] ?? null; }
  saveDraft(levelId, draft) {
    if (draft) this.data.drafts[levelId] = draft;
    else delete this.data.drafts[levelId];
    clearTimeout(this.draftTimer);
    this.draftTimer = setTimeout(() => this.#save('drafts'), 300);
  }
  /** Writes anything that is still waiting, for when the page is about to close. */
  flush() {
    clearTimeout(this.draftTimer);
    return this.#save('drafts');
  }

  // --- Settings and the free floor -------------------------------------------------
  get settings() { return this.data.settings; }
  change(settings) {
    Object.assign(this.data.settings, settings);
    return this.#save('settings');
  }
  get free() { return this.data.free; }
  saveFree(free) {
    this.data.free = free;
    return this.#save('free');
  }

  get farmSeen() { return this.data.farm.seen; }
  sawFarm(seen) {
    this.data.farm = { seen };
    return this.#save('farm');
  }

  // --- Backup ---------------------------------------------------------------------
  toBackup() {
    return JSON.stringify({ app: 'codecube', version: SAVE_VERSION, savedAt: new Date().toISOString(), ...this.data }, null, 2);
  }

  async restore(text) {
    let backup;
    try { backup = JSON.parse(text); } catch { throw new Error('This file is not a CodeCube backup.'); }
    if (backup?.app !== 'codecube' || typeof backup.progress !== 'object') throw new Error('This file is not a CodeCube backup.');
    if (backup.version > SAVE_VERSION) throw new Error('This backup is from a newer version of CodeCube. Reload the game and try again.');
    const data = migrate(backup);
    for (const key of KEYS) {
      if (data[key] === undefined) continue;
      this.data[key] = key === 'free' ? data[key] : { ...EMPTY[key], ...data[key] };
      await this.#save(key);
    }
  }

  async clearProgress() {
    this.data.progress = {};
    this.data.drafts = {};
    this.data.farm = { seen: 0 };
    await this.#save('farm');
    await this.#save('progress');
    await this.#save('drafts');
  }
}
