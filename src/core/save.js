// Versioned save data and localStorage persistence.
const SAVE_KEY = 'nekotabi.save.v2';
const VERSION = 2;

export function defaultSave() {
  return {
    version: VERSION,
    mode: 'observation',
    lastSeen: Date.now(),
    time: { day: 1, secondsOfDay: 8 * 3600, weather: 'sunny', weatherUntil: 0 },
    owner: { x: 300, z: 314, yaw: 0, flying: false },
    catgirl: null,
    teleport: { unlocked: ['home_gate'] },
    homestead: { packed: false, site: { x: 300, z: 292, yaw: 0 }, shellId: 'starter' },
    economy: { coins: 30, inventory: {} },
    world: { discovered: [] },
    settings: { timeScale: 1 },
  };
}

export function migrate(raw) {
  const base = defaultSave();
  if (!raw || typeof raw !== 'object') return base;
  const out = { ...base, ...raw };
  out.version = VERSION;
  out.time = { ...base.time, ...(raw.time || {}) };
  out.owner = { ...base.owner, ...(raw.owner || {}) };
  out.teleport = { ...base.teleport, ...(raw.teleport || {}) };
  out.homestead = { ...base.homestead, ...(raw.homestead || {}) };
  out.economy = { ...base.economy, ...(raw.economy || {}) };
  out.world = { ...base.world, ...(raw.world || {}) };
  out.settings = { ...base.settings, ...(raw.settings || {}) };
  return out;
}

export function loadSave() {
  try {
    return migrate(JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'));
  } catch {
    return defaultSave();
  }
}

export function hasSave() {
  try { return !!localStorage.getItem(SAVE_KEY); } catch { return false; }
}

export function writeSave(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
}

export function captureState(G) {
  return {
    ...G.state,
    version: VERSION,
    mode: G.mode,
    lastSeen: Date.now(),
    time: G.time?.snapshot?.() || G.state?.time,
    owner: G.player?.snapshot?.() || G.state?.owner,
    catgirl: G.catgirl?.snapshot?.() || G.state?.catgirl,
    teleport: G.teleport?.snapshot?.() || G.state?.teleport,
    homestead: G.homestead?.snapshot?.() || G.state?.homestead,
    economy: G.economy?.snapshot?.() || G.state?.economy,
    world: G.world?.snapshot?.() || G.state?.world,
  };
}
