// The duel itself: match state and the one function that plays a card.
// playCard returns a list of events ({type, side, amount, ...}) so the
// renderer can float numbers, shake portraits and write the log without
// re-deriving what happened. No DOM in here — the AI simulates with the
// same code the player plays by.

import { DIFFICULTIES, TUNING, shuffled } from './config.js';
import { buildDeck } from './cards.js';

function makeDuelist(name, hp, deck) {
  return {
    name, hp, maxHp: hp, shield: 0, energy: 0, maxEnergy: TUNING.energyStart,
    deck, hand: [], discard: [],
  };
}

export function createMatch({ seed, difficulty, rng }) {
  const diff = DIFFICULTIES[difficulty] || DIFFICULTIES.keeper;
  const match = {
    seed, difficulty, diff, rng,
    round: 1, turn: 'player', over: false, winner: null,
    playedThisTurn: [], spectrumDone: false,
    stats: { damage: 0, resonance: 0, cards: 0, healed: 0 },
    log: [],
    player: makeDuelist('You', TUNING.playerHp, buildDeck(rng)),
    enemy: makeDuelist('The Gloam Keeper', diff.enemyHp, buildDeck(rng)),
  };
  drawCards(match, 'player', TUNING.openingHand);
  drawCards(match, 'enemy', TUNING.openingHand);
  beginTurn(match, 'player', { opening: true });
  return match;
}

export const other = (side) => (side === 'player' ? 'enemy' : 'player');

// Draw, reshuffling the discard when the deck runs dry. Cards drawn past
// the hand limit burn away (reported, so the log can say so).
export function drawCards(match, side, count) {
  const d = match[side];
  const events = [];
  for (let n = 0; n < count; n++) {
    if (d.deck.length === 0) {
      if (d.discard.length === 0) break;
      d.deck = shuffled(d.discard, match.rng);
      d.discard = [];
      events.push({ type: 'reshuffle', side });
    }
    const card = d.deck.pop();
    if (d.hand.length >= TUNING.handLimit) events.push({ type: 'burn', side, card });
    else { d.hand.push(card); events.push({ type: 'draw', side, card }); }
  }
  return events;
}

// Start-of-turn bookkeeping: last turn's shield melts away (Stone buys
// you one enemy turn, never a fortress), energy grows, then refills.
export function beginTurn(match, side, { opening = false } = {}) {
  const d = match[side];
  if (!opening) d.shield = 0;
  const cap = side === 'enemy' ? match.diff.enemyEnergyCap : TUNING.energyCap;
  d.maxEnergy = Math.min(TUNING.energyStart + match.round - 1, cap);
  d.energy = d.maxEnergy;
  match.turn = side;
  match.playedThisTurn = [];
  match.spectrumDone = false;
  if (!opening) drawCards(match, side, TUNING.drawPerRound);
}

// Damage eats shield first; returns how much light was actually lost.
function dealDamage(match, targetSide, amount, events, sourceSide) {
  const t = match[targetSide];
  const absorbed = Math.min(t.shield, amount);
  t.shield -= absorbed;
  const lost = amount - absorbed;
  t.hp = Math.max(0, t.hp - lost);
  if (sourceSide === 'player') match.stats.damage += lost;
  events.push({ type: 'damage', side: targetSide, amount, absorbed, lost });
  if (t.hp <= 0 && !match.over) {
    match.over = true;
    match.winner = other(targetSide);
    events.push({ type: 'gameover', winner: match.winner });
  }
  return lost;
}

function heal(match, side, amount, events) {
  const d = match[side];
  const gained = Math.min(amount, d.maxHp - d.hp);
  d.hp += gained;
  if (side === 'player') match.stats.healed += gained;
  events.push({ type: 'heal', side, amount: gained });
}

function gainShield(match, side, amount, events) {
  const d = match[side];
  const gained = Math.min(amount, TUNING.shieldCap - d.shield);
  d.shield += gained;
  events.push({ type: 'shield', side, amount: gained });
}

// Would this card resonate if played right now? (Its element already
// appeared this turn.) The renderer badges such cards "+2".
export function resonatesNow(match, card) {
  return match.playedThisTurn.some((c) => c.element === card.element);
}

// Play hand[index] for `side`. Assumes the card is affordable; the caller
// (input / AI) checks. Returns the event list for animation and log.
export function playCard(match, side, index) {
  const me = match[side];
  const foe = other(side);
  const card = me.hand[index];
  if (!card || card.cost > me.energy || match.over) return [];
  const events = [];
  const resonance = resonatesNow(match, card);
  const bonus = resonance ? TUNING.resonanceBonus : 0;

  me.hand.splice(index, 1);
  me.energy -= card.cost;
  me.discard.push(card);
  match.playedThisTurn.push(card);
  if (side === 'player') {
    match.stats.cards++;
    if (resonance) match.stats.resonance++;
  }
  events.push({ type: 'play', side, card, resonance });

  const p = card.power + bonus;
  switch (card.kind) {
    case 'ember': dealDamage(match, foe, p, events, side); break;
    case 'tide': heal(match, side, p, events); break;
    case 'stone': gainShield(match, side, p, events); break;
    case 'gale':
      dealDamage(match, foe, Math.floor(card.power / 2) + bonus, events, side);
      events.push(...drawCards(match, side, 1));
      if (card.power >= 5) { me.energy += 1; events.push({ type: 'energy', side, amount: 1 }); }
      break;
    case 'phoenix':
      dealDamage(match, foe, p, events, side);
      if (!match.over) heal(match, side, 4, events);
      break;
    case 'moonwell':
      heal(match, side, p, events);
      events.push(...drawCards(match, side, 1));
      break;
    case 'bastion': gainShield(match, side, p, events); break;
    case 'choir':
      dealDamage(match, foe, p, events, side);
      if (!match.over) events.push(...drawCards(match, side, 2));
      break;
    case 'crown': dealDamage(match, foe, p, events, side); break;
    case 'mirror': {
      const stolen = Math.min(card.power + bonus, match[foe].shield);
      match[foe].shield -= stolen;
      events.push({ type: 'steal', side, amount: stolen });
      gainShield(match, side, stolen, events);
      events.push(...drawCards(match, side, 1));
      break;
    }
    default: break;
  }

  // Spectrum: three different elements in one turn blesses the duelist.
  const kinds = new Set(match.playedThisTurn.map((c) => c.element));
  if (!match.spectrumDone && kinds.size >= 3 && !match.over) {
    match.spectrumDone = true;
    events.push({ type: 'spectrum', side });
    heal(match, side, TUNING.spectrumHeal, events);
    events.push(...drawCards(match, side, TUNING.spectrumDraw));
  }
  return events;
}

// From round 13 the harbour dark deepens: both keepers lose light each
// round (shield does not help), so a duel always ends. Called when the
// round counter advances; returns events like playCard does.
export function deepenDark(match) {
  const events = [];
  if (match.round < TUNING.darkFromRound || match.over) return events;
  const bite = match.round - TUNING.darkFromRound + 1;
  for (const side of ['player', 'enemy']) {
    const d = match[side];
    d.hp = Math.max(0, d.hp - bite);
    events.push({ type: 'dark', side, amount: bite });
  }
  if (match.player.hp <= 0 || match.enemy.hp <= 0) {
    match.over = true;
    match.winner = match.player.hp === match.enemy.hp
      ? (match.player.hp > 0 ? 'player' : 'enemy')
      : (match.player.hp > match.enemy.hp ? 'player' : 'enemy');
    events.push({ type: 'gameover', winner: match.winner });
  }
  return events;
}

// A cheap clone for AI lookahead: hands/decks shared by reference where
// only counts matter, scalars copied. playCard on a clone must not touch
// the real match, so hand/discard arrays are copied.
export function cloneMatch(match) {
  const cloneDuelist = (d) => ({ ...d, hand: d.hand.slice(), discard: d.discard.slice(), deck: d.deck.slice() });
  return {
    ...match,
    player: cloneDuelist(match.player),
    enemy: cloneDuelist(match.enemy),
    playedThisTurn: match.playedThisTurn.slice(),
    stats: { ...match.stats },
    log: [],
  };
}
