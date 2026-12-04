// Mock host bridge for local development.
import { captureState, writeSave } from '../core/save.js';

export function createMockHost(G) {
  const listeners = new Set();
  G.events.on('log', (event) => listeners.forEach((fn) => fn(event)));
  return {
    async init() { return this.getSnapshot(); },

    getSnapshot() {
      return {
        mode: G.mode,
        time: G.time?.snapshot?.(),
        catgirl: G.catgirl?.snapshot?.(),
        player: G.player?.snapshot?.(),
        homestead: G.homestead?.snapshot?.(),
        economy: G.economy?.snapshot?.(),
      };
    },

    async dispatch(action) {
      switch (action?.type) {
        case 'mode.set':
          G.modes?.set(action.mode);
          return { ok: true };
        case 'catgirl.request': {
          const res = G.catgirl?.request(G, action.activity) || { ok: false, reply: G.t('reply.notReady') };
          G.log(G.t('log.request', { reply: res.reply }));
          return res;
        }
        case 'homestead.pack':
          G.homestead?.pack(G);
          return { ok: true };
        case 'homestead.unpack': {
          const home = G.world?.data?.home || { x: 300, z: 292 };
          G.homestead?.unpack(G, home.x, home.z);
          G.log(G.t('log.unpack'));
          return { ok: true };
        }
        case 'teleport.unlock':
          return { ok: G.teleport?.unlock(G, action.id) ?? false };
        case 'teleport.use':
          return { ok: G.teleport?.use(G, action.id) ?? false };
        case 'save': {
          const state = captureState(G);
          G.state = state;
          return { ok: writeSave(state) };
        }
        default:
          return { ok: false, error: 'unknown action' };
      }
    },

    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },

    async save() {
      const state = captureState(G);
      G.state = state;
      return writeSave(state);
    },
  };
}
