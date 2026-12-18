// The Lanternfall deck: four elemental families plus six one-of-a-kind
// Sigils. A card is plain data — { element, name, cost, power, kind, text } —
// and state.js is the only place that turns a card into effects.

import { ELEMENTS, shuffled } from './config.js';

// Flavour names per element, smallest spark to greatest blaze.
const NAMES = {
  ember: ['Cinder Spark', 'Kindled Wick', 'Ember Dart', 'Lantern Flare', 'Coal Sprite', 'Blaze Verse', 'Pyre Herald', 'Sunfall Brand'],
  tide:  ['Dew Sip', 'Moonlit Cup', 'Tide Whisper', 'Harbour Balm', 'River Prayer', 'Deepwater Grace'],
  stone: ['Pebble Ward', 'Hearth Brick', 'Granite Veil', 'Bastion Step', 'Mountain Oath', 'Aegis Chant', 'Cliff Bulwark', 'Worldstone Guard'],
  gale:  ['Draft Note', 'Paper Kite', 'Crosswind Cut', 'Storm Letter', 'Cyclone Reel', 'Tempest Wing'],
};

// Power ladders per element. Cost is derived, so a card's price always
// matches its punch: cost = ceil(power / 2), capped by the energy curve.
const LADDERS = {
  ember: [3, 3, 4, 4, 5, 6, 7, 8],
  tide:  [2, 3, 3, 4, 5, 5],
  stone: [2, 3, 3, 4, 5, 5, 6, 8],
  gale:  [2, 3, 3, 4, 5, 6],
};

// The six Sigils: rare, named, rule-bending. `kind` selects the effect
// recipe in state.js; `power` is the headline number shown on the card.
const SIGILS = [
  { element: 'ember', name: 'Phoenix Sigil', cost: 5, power: 8, kind: 'phoenix', text: 'Deal 8 damage. Heal 4.' },
  { element: 'tide', name: 'Moonwell', cost: 4, power: 8, kind: 'moonwell', text: 'Heal 8. Draw a card.' },
  { element: 'stone', name: 'Bastion Rune', cost: 4, power: 10, kind: 'bastion', text: 'Gain 10 shield.' },
  { element: 'gale', name: 'Tempest Choir', cost: 5, power: 5, kind: 'choir', text: 'Deal 5 damage. Draw 2 cards.' },
  { element: 'ember', name: 'Cinder Crown', cost: 6, power: 12, kind: 'crown', text: 'Deal 12 damage.' },
  { element: 'gale', name: 'Mirror Mist', cost: 3, power: 6, kind: 'mirror', text: 'Steal up to 6 enemy shield. Draw a card.' },
];

let nextCardId = 1;

function elementalCard(element, power, nameIndex) {
  const cost = Math.max(1, Math.ceil(power / 2));
  const text = {
    ember: `Deal ${power} damage.`,
    tide: `Heal ${power}.`,
    stone: `Gain ${power} shield.`,
    gale: `Deal ${Math.floor(power / 2)} damage. Draw a card.${power >= 5 ? ' Gain 1 energy.' : ''}`,
  }[element];
  return {
    id: nextCardId++, element, kind: element, sigil: false,
    name: NAMES[element][nameIndex % NAMES[element].length],
    cost, power, text,
  };
}

// One duelist's 34-card deck, shuffled with the match RNG.
export function buildDeck(rng) {
  const cards = [];
  for (const element of Object.keys(LADDERS)) {
    LADDERS[element].forEach((power, i) => cards.push(elementalCard(element, power, i)));
  }
  for (const sigil of SIGILS) cards.push({ id: nextCardId++, sigil: true, ...sigil });
  return shuffled(cards, rng);
}

// A named card on demand — used by the screenshot stages to lay out a
// readable, honest table (the same objects buildDeck deals).
export function cardByName(name) {
  for (const element of Object.keys(LADDERS)) {
    const i = NAMES[element].indexOf(name);
    if (i >= 0) return elementalCard(element, LADDERS[element][i], i);
  }
  const sigil = SIGILS.find((s) => s.name === name);
  if (sigil) return { id: nextCardId++, sigil: true, ...sigil };
  throw new Error(`unknown card ${name}`);
}

export function elementGlyph(element) { return ELEMENTS[element].glyph; }
export function elementName(element) { return ELEMENTS[element].name; }
