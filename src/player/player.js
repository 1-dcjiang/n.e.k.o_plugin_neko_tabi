// Owner avatar movement, ground snapping and broom flight.
import { createInput } from '../core/input.js';

export const playerSystem = {
  name: 'player',
  pos: { x: 300, y: 0, z: 314 },
  yaw: 0,
  moveYaw: 0,
  speed: 4,
  flying: false,

  init(G) {
    const o = G.state?.owner || {};
    this.pos.x = o.x ?? 300;
    this.pos.z = o.z ?? 314;
    this.pos.y = o.y ?? G.world?.heightAt(this.pos.x, this.pos.z) ?? 0;
    this.yaw = o.yaw ?? 0;
    this.moveYaw = this.yaw;
    this.flying = !!o.flying;
    this.input = G.input || createInput();
    G.input = this.input;
    G.player = this;
  },

  update(G, dt) {
    if (G.titleOpen || G.shopOpen) return;
    if (G.mode === 'avatar' && G.input?.take?.('KeyF')) this.toggleBroom(G);
    if (G.mode === 'avatar' && G.input?.take?.('KeyR')) G.catgirl?.pet?.(G);
    if (G.mode !== 'avatar') return;

    const axis = this.input.axis();
    if (axis.x || axis.y) {
      const len = Math.hypot(axis.x, axis.y) || 1;
      const forward = axis.y;
      const side = axis.x;
      const sin = Math.sin(this.moveYaw);
      const cos = Math.cos(this.moveYaw);
      const dirX = (side * cos + forward * sin) / len;
      const dirZ = (-side * sin + forward * cos) / len;
      const speed = this.flying ? (G.input.isDown('ShiftLeft') ? 26 : 14) : (G.input.isDown('ShiftLeft') ? 7 : this.speed);
      this.pos.x += dirX * speed * dt;
      this.pos.z += dirZ * speed * dt;
      this.yaw = Math.atan2(dirX, dirZ);
    }

    const b = G.world?.data?.bounds;
    if (b) {
      this.pos.x = Math.max(b.x0 + 2, Math.min(b.x1 - 2, this.pos.x));
      this.pos.z = Math.max(b.z0 + 2, Math.min(b.z1 - 2, this.pos.z));
    }
    const ground = G.world?.heightAt(this.pos.x, this.pos.z) ?? 0;
    if (this.flying) {
      if (G.input.isDown('Space')) this.pos.y += 10 * dt;
      if (G.input.isDown('KeyC')) this.pos.y -= 10 * dt;
      this.pos.y = Math.max(ground + 0.9, Math.min(140, this.pos.y));
    } else {
      this.pos.y = ground;
    }
  },

  toggleBroom(G) {
    this.flying = !this.flying;
    if (this.flying) {
      this.pos.y = Math.max(this.pos.y, (G.world?.heightAt(this.pos.x, this.pos.z) ?? 0) + 1.4);
      G.log(G.t('log.broomOn'));
    } else {
      G.log(G.t('log.broomOff'));
    }
  },

  setFlying(on) { this.flying = !!on; },

  snapshot() {
    return { x: this.pos.x, y: this.pos.y, z: this.pos.z, yaw: this.yaw, flying: this.flying };
  },
};
