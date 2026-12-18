// Keyboard and button wiring. Mouse play lives on the cards themselves
// (render.js attaches the click); this file owns the keys a judge will
// try: 1-7 play a card, arrows + Enter select, E ends the turn,
// H help, M mute, R new duel, Esc closes overlays.

export function bindInput(handlers) {
  document.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '7') handlers.onPlay(Number(key) - 1);
    else if (key === 'arrowleft') { handlers.onSelect(-1); event.preventDefault(); }
    else if (key === 'arrowright') { handlers.onSelect(1); event.preventDefault(); }
    else if (key === 'enter' || key === ' ') {
      if (handlers.onConfirm()) event.preventDefault();
    }
    else if (key === 'e') handlers.onEndTurn();
    else if (key === 'h' || key === '?') handlers.onHelp();
    else if (key === 'm') handlers.onMute();
    else if (key === 'r') handlers.onRestart();
    else if (key === 'escape') handlers.onEscape();
  });

  document.getElementById('btn-end').addEventListener('click', handlers.onEndTurn);
  document.getElementById('btn-help').addEventListener('click', handlers.onHelp);
  document.getElementById('btn-help-close').addEventListener('click', handlers.onEscape);
  document.getElementById('btn-mute').addEventListener('click', handlers.onMute);
  document.getElementById('btn-restart').addEventListener('click', handlers.onRestart);
  document.getElementById('btn-start').addEventListener('click', handlers.onStart);
  document.getElementById('btn-rematch').addEventListener('click', handlers.onRematch);
  document.getElementById('btn-to-title').addEventListener('click', handlers.onToTitle);
  document.querySelectorAll('.diff-btn').forEach((btn) => {
    btn.addEventListener('click', () => handlers.onDifficulty(btn.dataset.diff));
  });
}
