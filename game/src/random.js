// A tiny seeded random-number generator (mulberry32) plus the small helpers the
// garden uses, so a screenshot scene staged from a seed always looks the same.

/** A deterministic generator: the same seed always yields the same stream. */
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

/** An integer in [min, max] from `rand`. */
export function randInt(rand, min, max) {
  return min + Math.floor(rand() * (max - min + 1));
}

/** Pick one entry of `list` from `rand`. */
export function pick(rand, list) {
  return list[Math.floor(rand() * list.length)];
}

/** Shuffle a copy of `list` in place order from `rand` (Fisher-Yates). */
export function shuffle(rand, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

/** Clamp `v` into [min, max]. */
export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}
