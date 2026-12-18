// Rendering: turns match state into the table you see. Cards are DOM
// (crisp text at thumbnail size, real buttons for the keyboard), the
// ember drift behind them is one canvas. render() is called after every
// state change; floaters and banners are fire-and-forget overlays.

import { ELEMENTS } from './config.js';
import { resonatesNow } from './state.js';

const $ = (id) => document.getElementById(id);

// One face-up card element. `opts`: { playable, keyHint, resonance }.
export function cardElement(card, opts = {}) {
  const el = document.createElement('div');
  el.className = `card ${card.element}${card.sigil ? ' sigil' : ''}`;
  if (opts.playable === true) el.classList.add('playable');
  if (opts.playable === false) el.classList.add('unplayable');
  if (opts.selected) el.classList.add('selected');
  el.dataset.cardId = card.id;
  const element = ELEMENTS[card.element];
  el.innerHTML = `
    <span class="cost" title="Energy cost">${card.cost}</span>
    <span class="power" title="Power">${card.power}</span>
    ${opts.resonance ? '<span class="resonance-tag">RESONANCE +2</span>' : ''}
    <div class="art" aria-hidden="true">${element.glyph}</div>
    <div class="card-name">${card.name}</div>
    <div class="element-tag">${card.sigil ? '✦ Sigil · ' : ''}${element.name}</div>
    <div class="card-text">${card.text}</div>
    ${opts.keyHint ? `<span class="key-hint">${opts.keyHint}</span>` : ''}`;
  el.title = `${card.name} — ${card.text}`;
  return el;
}

function renderKeeper(match, side) {
  const d = match[side];
  const pct = Math.max(0, Math.round((d.hp / d.maxHp) * 100));
  $(`${side}-hp-fill`).style.width = `${pct}%`;
  $(`${side}-hp-text`).textContent = `${d.hp} / ${d.maxHp} light`;
  $(`${side}-shield`).textContent = `🛡 ${d.shield} shield`;
  $(`${side}-deck`).textContent = `Deck ${d.deck.length} · Discard ${d.discard.length}`;
  $(`${side}-keeper`).classList.toggle('active-turn', match.turn === side && !match.over);
}

function renderHand(match, ui, onPlay) {
  const hand = $('hand');
  hand.innerHTML = '';
  const mine = match.turn === 'player' && !match.over && !ui.busy;
  match.player.hand.forEach((card, index) => {
    const playable = mine && card.cost <= match.player.energy;
    const el = cardElement(card, {
      playable,
      keyHint: index + 1,
      resonance: mine && playable && resonatesNow(match, card),
      selected: ui.selected === index,
    });
    const tilt = (index - (match.player.hand.length - 1) / 2) * 2.4;
    el.style.transform = `rotate(${tilt}deg) translateY(${Math.abs(tilt) * 2.2}px)`;
    // A full hand fans tighter so it never swallows the side panels.
    const count = match.player.hand.length;
    if (index > 0) el.style.marginLeft = count >= 7 ? '-42px' : count === 6 ? '-26px' : '-14px';
    el.addEventListener('click', () => onPlay(index));
    el.addEventListener('mouseenter', () => ui.onHover && ui.onHover(index));
    hand.appendChild(el);
  });
  if (match.player.hand.length === 0) {
    hand.innerHTML = '<div class="played-empty">Your hand is empty — end the turn to draw.</div>';
  }
}

function renderEnemyHand(match) {
  const wrap = $('enemy-hand');
  wrap.innerHTML = '';
  match.enemy.hand.forEach((card, i) => {
    const back = document.createElement('div');
    back.className = 'card-back';
    back.textContent = '✦';
    const tilt = (i - (match.enemy.hand.length - 1) / 2) * 3;
    back.style.transform = `rotate(${tilt}deg) translateY(${Math.abs(tilt) * 1.6}px)`;
    back.title = 'A card in the Keeper’s hand';
    wrap.appendChild(back);
  });
  const label = document.createElement('div');
  label.className = 'enemy-hand-label';
  label.textContent = `Keeper’s hand · ${match.enemy.hand.length}`;
  wrap.appendChild(label);
}

function renderPlayed(ui) {
  const zone = $('played-cards');
  zone.innerHTML = '';
  if (ui.played.length === 0) {
    zone.innerHTML = '<div class="played-empty">Cards you play land here. Repeat an element for Resonance +2.</div>';
    return;
  }
  for (const entry of ui.played.slice(-4)) {
    const el = cardElement(entry.card, {});
    el.classList.add('played-mini');
    el.title = `${entry.side === 'player' ? 'You' : 'Keeper'} played ${entry.card.name}`;
    zone.appendChild(el);
  }
}

function renderCombo(match) {
  const played = new Set(match.playedThisTurn.map((c) => c.element));
  document.querySelectorAll('#combo-meter .pip').forEach((pip) => {
    const el = pip.dataset.el;
    pip.className = `pip ${el}${played.has(el) ? ` lit-${el}` : ''}`;
  });
  const note = $('combo-note');
  if (match.spectrumDone) note.innerHTML = '<b>Spectrum!</b> blessed this turn';
  else if (played.size === 2) note.innerHTML = 'one more kind of element:<br><b>Spectrum</b> heal + draw';
  else if (played.size >= 1) note.innerHTML = 'repeat an element: <b>Resonance +2</b><br>play 3 kinds: <b>Spectrum</b>';
  else note.innerHTML = 'repeat an element: <b>Resonance +2</b><br>play 3 kinds: <b>Spectrum</b>';
}

function renderEnergy(match) {
  const d = match.player;
  let pips = '';
  for (let i = 0; i < d.maxEnergy; i++) {
    pips += `<span class="${i < d.energy ? 'pip-on' : 'pip-off'}">✦</span>`;
  }
  if (d.energy > d.maxEnergy) pips += `<span class="pip-on">+${d.energy - d.maxEnergy}</span>`;
  $('energy-pips').innerHTML = pips;
}

export function render(match, ui, handlers) {
  $('round-num').textContent = match.round;
  $('turn-label').textContent = match.over
    ? 'Duel over'
    : match.turn === 'player' ? 'Your turn' : 'Keeper’s turn';
  $('enemy-diff').textContent = match.diff.label;
  $('enemy-energy').textContent = `✦ ${match.enemy.energy} energy`;
  renderKeeper(match, 'player');
  renderKeeper(match, 'enemy');
  renderHand(match, ui, handlers.onPlay);
  renderEnemyHand(match);
  renderPlayed(ui);
  renderCombo(match);
  renderEnergy(match);
  $('intent-text').textContent = ui.intent.text;
  $('stat-damage').textContent = match.stats.damage;
  $('stat-resonance').textContent = match.stats.resonance;
  $('stat-cards').textContent = match.stats.cards;
  const endBtn = $('btn-end');
  endBtn.disabled = match.turn !== 'player' || match.over || ui.busy;
  endBtn.firstChild.textContent = match.turn === 'player' ? 'End turn ' : 'Keeper plays… ';
  const log = $('log');
  log.innerHTML = ui.log.slice(-7).map((line) => `<div class="log-line">${line}</div>`).join('');
}

// A floating number over a keeper panel: -7, +5 light, +8 shield…
export function floater(side, text, kind) {
  const panel = $(`${side}-keeper`).getBoundingClientRect();
  const stage = $('stage').getBoundingClientRect();
  const scale = stage.width / 1280;
  const el = document.createElement('div');
  el.className = `floater ${kind}`;
  el.textContent = text;
  el.style.left = `${(panel.left - stage.left + panel.width / 2) / scale}px`;
  el.style.top = `${(panel.top - stage.top + 34) / scale}px`;
  $('floaters').appendChild(el);
  setTimeout(() => el.remove(), 1300);
}

let bannerTimer = null;
export function banner(text) {
  const el = $('banner');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => el.classList.remove('show'), 1700);
}

export function shakeKeeper(side) {
  const panel = $(`${side}-keeper`);
  panel.classList.remove('hurt');
  void panel.offsetWidth; // restart the animation
  panel.classList.add('hurt');
}

// Ember drift behind the table: slow rising sparks, gold and teal.
export function startEmberDrift() {
  const canvas = $('embers');
  const ctx = canvas.getContext('2d');
  const sparks = Array.from({ length: 70 }, () => ({
    x: Math.random() * 1280, y: Math.random() * 720,
    r: 0.8 + Math.random() * 2.1, speed: 0.12 + Math.random() * 0.4,
    sway: Math.random() * Math.PI * 2, teal: Math.random() < 0.25,
  }));
  function frame(t) {
    ctx.clearRect(0, 0, 1280, 720);
    for (const s of sparks) {
      s.y -= s.speed;
      s.x += Math.sin(t / 1600 + s.sway) * 0.22;
      if (s.y < -6) { s.y = 726; s.x = Math.random() * 1280; }
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = s.teal ? 'rgba(80,230,210,.5)' : 'rgba(255,190,90,.55)';
      ctx.fill();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Scale the fixed 1280x720 stage to whatever window it finds itself in.
export function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  $('stage').style.transform = `translate(-50%,-50%) scale(${scale})`;
}
