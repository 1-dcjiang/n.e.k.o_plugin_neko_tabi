// Owner avatar movement and state.
import { createInput } from '../core/input.js';

export const playerSystem = {
  name: 'player',
  pos: { x: 2, z: 6 },
  speed: 4,

  init(G) {
    const o = G.state?.owner || {};
    this.pos.x = o.x ?? 2;
    this.pos.z = o.z ?? 6;
    this.flying = !!o.flying;
    this.input = G.input || createInput();
    G.input = this.input;
    G.player = this;
  },

  update(G, dt) {
    if (G.mode !== 'avatar') return;
    const axis = this.input.axis();
    if (!axis.x && !axis.y) return;
    const len = Math.hypot(axis.x, axis.y) || 1;
    const move = (this.flying ? 9 : this.speed) * dt;
    this.pos.x += (axis.x / len) * move;
    this.pos.z += (axis.y / len) * move;
    const half = (G.world?.data?.size ?? 800) / 2;
    this.pos.x = Math.max(-half, Math.min(half, this.pos.x));
    this.pos.z = Math.max(-half, Math.min(half, this.pos.z));
  },

  setFlying(on) {
    this.flying = !!on;
  },

  snapshot() {
    return { x: this.pos.x, z: this.pos.z, flying: this.flying };
  },
};
