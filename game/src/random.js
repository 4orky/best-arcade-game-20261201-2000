// SCRAPSTAR: a tiny seeded RNG (mulberry32) and the small math helpers the
// rules use, so a world built from one seed always plays the same way.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (value, lo, hi) => (value < lo ? lo : value > hi ? hi : value);
export const lerp = (a, b, t) => a + (b - a) * t;
export const TAU = Math.PI * 2;

/** An integer in [lo, hi] from the world's RNG. */
export function randInt(rng, lo, hi) {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

/** A float in [lo, hi) from the world's RNG. */
export function randRange(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}

/** One element of `list`, uniformly, from the world's RNG. */
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
