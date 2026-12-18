// Lanternfall Duels — boot and turn flow. This file owns the live match
// and the UI state, sequences animations around state.playCard, and runs
// the Keeper's turn one visible card at a time so its choices can be read.

import { makeRng } from './config.js';
import { aiIntent, chooseAiCard } from './ai.js';
import {
  isMuted, playClickSound, playDrawSound, playElementSound, playHurtSound,
  playLoseSound, playResonanceSound, playSpectrumSound, playWinSound, setMuted,
} from './audio.js';
import { bindInput } from './input.js';
import { banner, cardElement, fitStage, floater, render, shakeKeeper, startEmberDrift } from './render.js';
import { stageCombo, stageTable, stageVictory } from './shots.js';
import { beginTurn, createMatch, deepenDark, other, playCard } from './state.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let difficulty = 'keeper';
let match = null;
const ui = {
  busy: false, selected: -1, played: [], log: [],
  intent: { element: null, text: 'The Keeper watches you…' },
  onHover: (index) => { ui.selected = index; },
};

function refresh() {
  if (match && !ui.frozenIntent) ui.intent = aiIntent(match);
  render(match, ui, { onPlay: playFromHand });
}

function logLine(html) {
  ui.log.push(html);
  if (ui.log.length > 30) ui.log.splice(0, ui.log.length - 30);
}

const who = (side) => side === 'player'
  ? '<span class="who-you">You</span>'
  : '<span class="who-foe">Keeper</span>';

// Translate one playCard event list into log lines, floaters and sound.
function presentEvents(side, events) {
  for (const event of events) {
    if (event.type === 'play') {
      ui.played.push({ side, card: event.card });
      playElementSound(event.card.element);
      logLine(`${who(side)} played <b>${event.card.name}</b>${event.resonance ? ' — <b>Resonance +2!</b>' : ''}.`);
      if (event.resonance) { banner('RESONANCE +2'); playResonanceSound(); }
    } else if (event.type === 'damage' && event.amount > 0) {
      floater(event.side, `-${event.lost}${event.absorbed ? ` (${event.absorbed} blocked)` : ''}`, 'damage');
      if (event.lost > 0) { shakeKeeper(event.side); playHurtSound(); }
      logLine(event.absorbed
        ? `${event.amount} damage — shield absorbs ${event.absorbed}, light loses ${event.lost}.`
        : `${event.lost} damage to ${event.side === 'player' ? 'your' : 'the Keeper’s'} light.`);
    } else if (event.type === 'heal' && event.amount > 0) {
      floater(event.side, `+${event.amount} light`, 'heal');
      logLine(`${who(event.side)} mends ${event.amount} light.`);
    } else if (event.type === 'shield' && event.amount > 0) {
      floater(event.side, `+${event.amount} shield`, 'shield');
      logLine(`${who(event.side)} raises ${event.amount} shield.`);
    } else if (event.type === 'steal') {
      floater(other(event.side), `-${event.amount} shield`, 'info');
      logLine(`${who(event.side)} steals ${event.amount} shield through the mist.`);
    } else if (event.type === 'energy') {
      floater(event.side, '+1 energy', 'info');
    } else if (event.type === 'draw' && event.side === 'player') {
      playDrawSound();
    } else if (event.type === 'burn' && event.side === 'player') {
      logLine(`Hand full — <b>${event.card.name}</b> burns away.`);
    } else if (event.type === 'spectrum') {
      banner('✦ SPECTRUM ✦');
      playSpectrumSound();
      logLine(`${who(event.side)} completes the <b>Spectrum</b>: heal 3, draw a card.`);
    } else if (event.type === 'dark') {
      floater(event.side, `-${event.amount} dark`, 'damage');
      logLine(`The harbour dark bites ${who(event.side)} for ${event.amount}.`);
    } else if (event.type === 'reshuffle') {
      logLine(`${who(event.side)} reshuffles the discard into a fresh deck.`);
    }
  }
}

// Animate a clone of the played card flying to the table centre.
async function flyCard(card, fromSide) {
  const layer = $('fly-layer');
  const stage = $('stage').getBoundingClientRect();
  const scale = stage.width / 1280;
  const source = fromSide === 'player'
    ? document.querySelector(`#hand .card[data-card-id="${card.id}"]`)
    : document.querySelector('#enemy-hand .card-back');
  const el = cardElement(card, {});
  el.classList.add('fly-card');
  const start = source
    ? source.getBoundingClientRect()
    : { left: stage.left + 570 * scale, top: stage.top + 60 * scale, width: 90 * scale };
  el.style.left = `${(start.left - stage.left) / scale}px`;
  el.style.top = `${(start.top - stage.top) / scale}px`;
  el.style.transform = `scale(${Math.max(0.55, start.width / scale / 138)})`;
  layer.appendChild(el);
  requestAnimationFrame(() => {
    el.style.left = '571px';
    el.style.top = '238px';
    el.style.transform = 'scale(0.82) rotate(-2deg)';
  });
  await wait(480);
  el.remove();
}

async function playFromHand(index) {
  if (!match || ui.busy || match.over || match.turn !== 'player') return;
  const card = match.player.hand[index];
  if (!card) return;
  if (card.cost > match.player.energy) {
    floater('player', 'Not enough energy', 'info');
    return;
  }
  ui.busy = true;
  ui.selected = -1;
  refresh();
  await flyCard(card, 'player');
  const events = playCard(match, 'player', index);
  presentEvents('player', events);
  ui.busy = false;
  refresh();
  if (match.over) showEnd();
}

async function endTurn() {
  if (!match || ui.busy || match.over || match.turn !== 'player') return;
  ui.busy = true;
  ui.selected = -1;
  logLine('— Keeper’s turn —');
  beginTurn(match, 'enemy');
  refresh();
  await wait(650);
  // The Keeper plays one card at a time, face-up on the table, so every
  // choice it makes can be read and answered next round.
  while (!match.over) {
    const index = chooseAiCard(match, match.rng);
    if (index < 0) break;
    const card = match.enemy.hand[index];
    await flyCard(card, 'enemy');
    const events = playCard(match, 'enemy', index);
    presentEvents('enemy', events);
    refresh();
    await wait(620);
  }
  if (match.over) { ui.busy = false; refresh(); showEnd(); return; }
  match.round++;
  ui.played = [];
  const dark = deepenDark(match);
  if (dark.length) { banner('THE DARK DEEPENS'); presentEvents('player', dark); }
  if (match.over) { ui.busy = false; refresh(); showEnd(); return; }
  beginTurn(match, 'player');
  logLine(`Round ${match.round} — energy rises to ${match.player.maxEnergy}. Your move.`);
  ui.busy = false;
  refresh();
}

function showEnd() {
  const won = match.winner === 'player';
  const card = document.querySelector('.end-card');
  card.classList.toggle('lost', !won);
  $('end-glyph').textContent = won ? '☀' : '☾';
  $('end-title').textContent = won ? 'The lanterns blaze!' : 'Your light gutters out';
  $('end-text').textContent = won
    ? 'The Gloam Keeper’s light fades into the harbour dark. The four lights are yours.'
    : 'The Gloam Keeper dims the last lantern. Shuffle up and duel again.';
  $('end-stats').innerHTML = `
    <div class="end-stat"><b>${match.round}</b>Rounds</div>
    <div class="end-stat"><b>${match.stats.damage}</b>Damage dealt</div>
    <div class="end-stat"><b>${match.stats.resonance}</b>Resonances</div>
    <div class="end-stat"><b>${match.stats.cards}</b>Cards played</div>`;
  $('end-screen').classList.remove('hidden');
  if (won) playWinSound(); else playLoseSound();
}

function startMatch(seed) {
  const rng = makeRng(seed);
  match = createMatch({ seed, difficulty, rng });
  ui.busy = false;
  ui.selected = -1;
  ui.played = [];
  ui.frozenIntent = false;
  ui.log = [
    `A ${match.diff.label} duel begins. Both keepers hold ${match.player.maxHp} light.`,
    'Play cards with your ✦ energy. Repeat an element for <b>Resonance +2</b>.',
  ];
  $('title-screen').classList.add('hidden');
  $('end-screen').classList.add('hidden');
  $('help-screen').classList.add('hidden');
  refresh();
}

function toTitle() {
  $('end-screen').classList.add('hidden');
  $('title-screen').classList.remove('hidden');
}

// ---- screenshot stages: real matches, dealt a readable table ----
function bootShot(shot, seed) {
  const rng = makeRng(seed);
  match = createMatch({ seed, difficulty: 'keeper', rng });
  ui.log = [];
  ui.played = [];
  if (shot === 'title') {
    // Title over a fresh table; the overlay carries the rules.
    refresh();
    return;
  }
  $('title-screen').classList.add('hidden');
  if (shot === 'table') stageTable(match, ui);
  else if (shot === 'combo') stageCombo(match, ui);
  else if (shot === 'victory') stageVictory(match, ui);
  ui.frozenIntent = true;
  refresh();
  if (ui.stageBanner) banner(ui.stageBanner);
  if (ui.stageFloaters) {
    for (const f of ui.stageFloaters) floater(f.side, f.text, f.kind);
  }
  if (ui.showEnd) showEnd();
}

function boot() {
  fitStage();
  window.addEventListener('resize', fitStage);
  startEmberDrift();
  bindInput({
    onPlay: playFromHand,
    onSelect: (delta) => {
      if (!match || match.turn !== 'player') return;
      const count = match.player.hand.length;
      if (count === 0) return;
      ui.selected = ((ui.selected + delta) % count + count) % count;
      playClickSound();
      refresh();
    },
    onConfirm: () => {
      if (!$('title-screen').classList.contains('hidden')) { startMatch(Date.now() % 100000000); return true; }
      if (ui.selected >= 0) { playFromHand(ui.selected); return true; }
      return false;
    },
    onEndTurn: endTurn,
    onHelp: () => { playClickSound(); $('help-screen').classList.toggle('hidden'); },
    onMute: () => {
      setMuted(!isMuted());
      $('btn-mute').textContent = isMuted() ? '♪ Muted' : '♪ Sound';
    },
    onRestart: () => { playClickSound(); startMatch(Date.now() % 100000000); },
    onEscape: () => $('help-screen').classList.add('hidden'),
    onStart: () => { playClickSound(); startMatch(Date.now() % 100000000); },
    onRematch: () => { playClickSound(); startMatch(Date.now() % 100000000); },
    onToTitle: toTitle,
    onDifficulty: (value) => {
      difficulty = value;
      document.querySelectorAll('.diff-btn').forEach((btn) =>
        btn.classList.toggle('selected', btn.dataset.diff === value));
      playClickSound();
    },
  });

  const shot = params.get('shot');
  const seed = Number(params.get('seed') || 1);
  if (shot) bootShot(shot, seed);
  else {
    // A quiet table behind the title screen.
    const rng = makeRng(7);
    match = createMatch({ seed: 7, difficulty, rng });
    ui.log = ['The harbour lanterns are lit. Choose your Keeper.'];
    refresh();
  }
  window.__lanternfall = { get match() { return match; }, ui, startMatch, playFromHand, endTurn };
}

boot();
