// Mock host bridge for local development.
import { captureState, writeSave } from '../core/save.js';
import { reportHostEvent } from './host-events.js';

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
          if (res.ok) reportHostEvent('activity_request', `主人邀请猫娘：${action.activity}`);
          return res;
        }
        case 'catgirl.guide': {
          const res = G.catgirl?.guide?.(G) || { ok: false, reply: G.t('reply.guideNone') };
          G.log(G.t('log.request', { reply: res.reply }));
          if (res.ok) reportHostEvent('catgirl_guide', `猫娘带路：${res.reply}`);
          return res;
        }
        case 'homestead.pack':
          G.homestead?.pack(G);
          reportHostEvent('homestead_pack', '主人打包了小屋');
          return { ok: true };
        case 'homestead.unpack': {
          const home = G.world?.data?.home || { x: 300, z: 292 };
          G.homestead?.unpack(G, home.x, home.z);
          G.log(G.t('log.unpack'));
          reportHostEvent('homestead_unpack', '主人在湖边展开了小屋');
          return { ok: true };
        }
        case 'teleport.unlock': {
          const ok = G.teleport?.unlock(G, action.id) ?? false;
          if (ok) reportHostEvent('teleport_unlock', `点亮了传送法阵：${action.id}`);
          return { ok };
        }
        case 'teleport.use': {
          const ok = G.teleport?.use(G, action.id) ?? false;
          if (ok) reportHostEvent('teleport_use', `传送到：${action.id}`);
          return { ok };
        }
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
