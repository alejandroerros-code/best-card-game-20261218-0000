// Lanternfall Duels — tuning constants and the four elements.
// Every number the duel balances on lives here so the rules read at a glance.

export const ELEMENTS = {
  ember: { name: 'Ember', glyph: '▲', verb: 'burns', color: '#ff8a4d' },
  tide:  { name: 'Tide',  glyph: '▼', verb: 'mends', color: '#2ec4b6' },
  stone: { name: 'Stone', glyph: '■', verb: 'wards', color: '#d8b978' },
  gale:  { name: 'Gale',  glyph: '●', verb: 'scatters', color: '#b9a7ff' },
};

export const TUNING = {
  playerHp: 20,
  openingHand: 5,
  drawPerRound: 2,
  handLimit: 7,
  energyStart: 3,
  energyCap: 6,
  shieldCap: 10,
  resonanceBonus: 2,      // 2nd+ card of one element in a turn hits this much harder
  spectrumHeal: 3,        // playing 3 different elements in one turn
  spectrumDraw: 1,
  darkFromRound: 13,      // from here the harbour dark bites both keepers
};

export const DIFFICULTIES = {
  apprentice: { label: 'Apprentice', enemyHp: 17, enemyEnergyCap: 5, mistakeRate: 0.38, blurb: 'gentle Keeper' },
  keeper:     { label: 'Keeper',     enemyHp: 20, enemyEnergyCap: 6, mistakeRate: 0.22, blurb: 'a fair duel' },
  archon:     { label: 'Archon',     enemyHp: 24, enemyEnergyCap: 7, mistakeRate: 0.0,  blurb: 'merciless' },
};

// A tiny seeded RNG (mulberry32) so a ?seed= duel and the screenshot
// stages deal the same hands every time, while free play seeds from time.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled(list, rng) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
