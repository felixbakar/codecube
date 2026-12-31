/** Small seeded random generator (mulberry32), so a world can be recreated in tests. */
export function createRandom(seed = Math.floor(Math.random() * 2 ** 32)) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    /** Whole number from min to max, both included. */
    int: (min, max) => min + Math.floor(next() * (max - min + 1)),
    /** Picks `count` different items. */
    pick(items, count) {
      const pool = [...items];
      const picked = [];
      while (picked.length < count && pool.length) picked.push(pool.splice(Math.floor(next() * pool.length), 1)[0]);
      return picked;
    },
  };
}
