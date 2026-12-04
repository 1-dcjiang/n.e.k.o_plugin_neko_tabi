// Boot the Nekotabi skeleton.
import { G } from '../core/game.js';
import { loadLocale } from '../core/i18n.js';
import { loadSystems } from '../core/systems.js';
import { startLoop } from '../core/loop.js';
import { loadSave, writeSave, captureState } from '../core/save.js';
import { createInput } from '../core/input.js';
import { createMockHost } from '../plugin/host-bridge.js';
import { createModes } from './mode.js';
import { draw } from '../render/placeholder.js';
import { initTitle } from '../ui/title.js';
import { applyOffline } from '../catgirl/offline.js';

function saveGame(game) {
  const state = captureState(game);
  game.state = state;
  writeSave(state);
}

async function boot() {
  G.state = loadSave();
  await loadLocale(G);
  document.title = G.t('title');
  G.input = createInput();
  await loadSystems(G);
  G.host = createMockHost(G);
  G.modes = createModes(G);
  G.modes.set(G.state.mode || 'observation', true);
  G.log(G.t('log.ready'));
  applyOffline(G);

  const bootEl = document.getElementById('boot');
  if (bootEl) {
    bootEl.classList.add('done');
    setTimeout(() => bootEl.remove(), 500);
  }

  startLoop(G, (game) => {
    if (game.world3d?.ready) game.world3d.render(game);
    else draw(game);
  });
  initTitle(G);
  setInterval(() => saveGame(G), 20000);
  window.addEventListener('beforeunload', () => saveGame(G));
  window.NEKOTABI = G;
}

boot().catch((err) => {
  console.error(err);
  const el = document.getElementById('boot-status') || document.getElementById('boot');
  if (!el) return;
  if (location.protocol === 'file:' && el.dataset.fallback) {
    el.textContent = el.dataset.fallback;
    return;
  }
  el.textContent = G.t('boot.failed', { message: err.message });
});
