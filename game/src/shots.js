// Screenshot stages (?shot=table|title|combo|victory&seed=1). Each one
// builds a real match through the same createMatch/playCard path as free
// play, then deals a named, readable table so the four dossier
// screenshots show the game at its clearest: a mid-duel table, the title,
// a Resonance blaze, and the victory screen.

import { cardByName } from './cards.js';
import { playCard } from './state.js';

function setHand(duelist, names) {
  duelist.hand = names.map(cardByName);
}

// A round-4 table: both lights dented, shield up, a Resonance waiting.
export function stageTable(match, ui) {
  match.round = 4;
  match.player.hp = 14; match.player.shield = 5;
  match.player.energy = 5; match.player.maxEnergy = 6;
  match.enemy.hp = 11; match.enemy.shield = 3; match.enemy.energy = 0;
  setHand(match.player, ['Lantern Flare', 'Blaze Verse', 'Granite Veil', 'River Prayer', 'Storm Letter', 'Phoenix Sigil']);
  setHand(match.enemy, ['Cinder Spark', 'Pebble Ward', 'Dew Sip', 'Draft Note', 'Coal Sprite']);
  match.playedThisTurn = [cardByName('Ember Dart')];
  match.stats = { damage: 13, resonance: 1, cards: 6, healed: 4 };
  ui.played = [{ side: 'player', card: match.playedThisTurn[0] }];
  ui.log = [
    'Round 4 — energy rises to 6.',
    '<span class="who-foe">Keeper</span> played <b>Granite Veil</b>: +3 shield.',
    '<span class="who-you">You</span> played <b>Ember Dart</b>: 4 damage.',
    'Another Ember now would <b>resonate (+2)</b>.',
  ];
  ui.intent = { element: 'ember', text: 'Intent: Ember gathers — expect a burn.' };
}

// The moment a Resonance lands: Phoenix Sigil as the second Ember.
export function stageCombo(match, ui) {
  match.round = 6;
  match.player.hp = 12; match.player.shield = 2;
  match.player.energy = 7; match.player.maxEnergy = 6; // a Gale fed this turn
  match.enemy.hp = 18; match.enemy.shield = 0; match.enemy.energy = 0;
  setHand(match.player, ['Kindled Wick', 'Phoenix Sigil', 'Harbour Balm', 'Crosswind Cut']);
  setHand(match.enemy, ['Blaze Verse', 'Hearth Brick', 'Moonlit Cup', 'Paper Kite', 'Ember Dart']);
  match.playedThisTurn = [];
  match.stats = { damage: 9, resonance: 0, cards: 8, healed: 3 };
  // Play the two Embers for real, so the table, stats and log agree.
  playCard(match, 'player', 0);            // Kindled Wick: 3 damage
  const events = playCard(match, 'player', 0); // Phoenix Sigil, resonating: 10 damage, heal 4
  ui.played = match.playedThisTurn.map((card) => ({ side: 'player', card }));
  ui.log = [
    'Round 6 — the Keeper is gathering Ember.',
    '<span class="who-you">You</span> played <b>Kindled Wick</b>: 3 damage.',
    '<span class="who-you">You</span> played <b>Phoenix Sigil</b> — <b>Resonance +2!</b>',
    '10 damage, and your light mends by 4.',
  ];
  ui.intent = { element: 'ember', text: 'Intent: a killing blaze gathers — raise shield!' };
  ui.stageBanner = 'RESONANCE +2';
  ui.stageFloaters = [
    { side: 'enemy', text: '-10', kind: 'damage' },
    { side: 'player', text: '+4 light', kind: 'heal' },
  ];
  return events;
}

// Victory: the final Cinder Crown has just landed.
export function stageVictory(match, ui) {
  match.round = 8;
  match.player.hp = 9; match.player.shield = 4;
  match.player.energy = 0; match.player.maxEnergy = 6;
  match.enemy.hp = 0; match.enemy.shield = 0; match.enemy.energy = 0;
  setHand(match.player, ['Dew Sip', 'Granite Veil', 'Storm Letter']);
  setHand(match.enemy, ['Cinder Spark', 'Pebble Ward']);
  match.playedThisTurn = [cardByName('Cinder Crown')];
  match.over = true;
  match.winner = 'player';
  match.stats = { damage: 31, resonance: 3, cards: 17, healed: 11 };
  ui.played = [{ side: 'player', card: match.playedThisTurn[0] }];
  ui.log = [
    '<span class="who-you">You</span> played <b>Cinder Crown</b>: 12 damage.',
    'The Gloam Keeper’s light gutters out.',
  ];
  ui.intent = { element: null, text: 'The Keeper’s lantern is dark.' };
  ui.showEnd = true;
}
