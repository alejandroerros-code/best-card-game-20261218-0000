// The Gloam Keeper's brain. It scores every affordable card by simulating
// it on a cloned match (the same playCard the player uses), values light,
// shield, cards and energy, and plays the best line it can afford — with
// a difficulty-scaled chance of a human mistake. Its intent line is read
// off the same evaluation, so what the eye tells you is honestly what it
// is gathering: read it, then counter it.

import { cloneMatch, playCard } from './state.js';

// How good is this position for the Keeper? Light is king; shield is
// worth a little less than light, a card in hand a little less again.
function evaluate(match) {
  const me = match.enemy;
  const foe = match.player;
  if (match.over) return match.winner === 'enemy' ? 10000 : -10000;
  let score = 0;
  score += (me.hp - foe.hp) * 3.0;
  score += me.shield * 1.6 - foe.shield * 1.7;
  score += me.hand.length * 1.1 - foe.hand.length * 0.5;
  score += me.energy * 0.35;
  // Desperation and bloodlust: heal harder when dim, finish when close.
  if (me.hp <= 8) score += me.hp * 0.6;
  if (foe.hp + foe.shield <= 9) score -= foe.hp * 1.2;
  return score;
}

// The best single card to play next, or -1 to stop. `mistakeRate` swaps
// in a random affordable card, which is how the Apprentice Keeper feels
// gentle without playing a different game.
export function chooseAiCard(match, rng) {
  const me = match.enemy;
  const affordable = me.hand
    .map((card, index) => ({ card, index }))
    .filter(({ card }) => card.cost <= me.energy);
  if (affordable.length === 0 || match.over) return -1;

  if (rng() < match.diff.mistakeRate) {
    const pick = affordable[Math.floor(rng() * affordable.length)];
    // Even a mistaken Keeper stops when nothing helps at all.
    return pick.index;
  }

  const base = evaluate(match);
  let bestIndex = -1;
  let bestGain = 0.45; // a card must be worth more than holding it
  for (const { index } of affordable) {
    const sim = cloneMatch(match);
    playCard(sim, 'enemy', index);
    // Holding a card has value too, priced by its cost, so the Keeper
    // does not dribble out its whole hand for pennies.
    const gain = evaluate(sim) - base - match.enemy.hand[index].cost * 0.22;
    if (gain > bestGain) { bestGain = gain; bestIndex = index; }
  }
  return bestIndex;
}

// The intent line shown under the Keeper. Derived from its real hand and
// the player's state, in priority order: lethal, desperation, then the
// element it is most able to play.
export function aiIntent(match) {
  const me = match.enemy;
  const foe = match.player;
  const affordable = me.hand.filter((c) => c.cost <= me.energy || match.turn !== 'enemy');
  const burst = me.hand
    .filter((c) => c.element === 'ember' || c.kind === 'choir')
    .reduce((sum, c) => sum + (c.kind === 'choir' ? c.power : c.power), 0);
  if (foe.hp + foe.shield <= burst && burst >= 6) {
    return { element: 'ember', text: 'Intent: a killing blaze gathers — raise shield!' };
  }
  if (me.hp <= 7 && me.hand.some((c) => c.element === 'tide')) {
    return { element: 'tide', text: 'Intent: the Keeper will mend its light.' };
  }
  const counts = {};
  for (const card of affordable) counts[card.element] = (counts[card.element] || 0) + card.power;
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  if (!top) return { element: null, text: 'The Keeper watches you…' };
  const [element] = top;
  const lines = {
    ember: 'Intent: Ember gathers — expect a burn.',
    tide: 'Intent: Tide rises — it will heal.',
    stone: 'Intent: Stone settles — it will ward itself.',
    gale: 'Intent: Gale stirs — it will draw and strike.',
  };
  return { element, text: lines[element] };
}
