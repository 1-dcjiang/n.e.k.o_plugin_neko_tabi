// Companion follow, Q form and commands.
export const companionSystem = {
  name: 'companion',
  mode: 'observation',
  form: 'normal',
  pos: { x: 0, z: 2 },
  command: 'follow',

  init(G) {
    this.mode = G.mode;
    this.pos.x = G.catgirl?.position?.().x ?? 0;
    this.pos.z = G.catgirl?.position?.().z ?? 2;
    G.companion = this;
  },

  setMode(G, mode) {
    this.mode = mode;
    this.form = 'normal';
    if (mode === 'avatar') G.log(G.t('log.enterWorld'));
  },

  update(G, dt) {
    if (this.mode === 'avatar') {
      const out = !(G.world?.isHome?.(G.player?.pos.x ?? 0, G.player?.pos.z ?? 0));
      this.form = out ? 'qpet' : 'normal';
      if (this.command === 'follow' && G.player) {
        const tx = G.player.pos.x + (this.form === 'qpet' ? 1.4 : 1.8);
        const tz = G.player.pos.z + 1.2;
        const k = 1 - Math.exp(-6 * dt);
        this.pos.x += (tx - this.pos.x) * k;
        this.pos.z += (tz - this.pos.z) * k;
      }
    } else {
      this.form = 'normal';
      const p = G.catgirl?.position?.() || { x: 0, z: 2 };
      this.pos.x = p.x;
      this.pos.z = p.z;
    }
  },

  commandFollow() { this.command = 'follow'; },
  commandStay() { this.command = 'stay'; },

  snapshot() {
    return { form: this.form, command: this.command, x: this.pos.x, z: this.pos.z };
  },
};
