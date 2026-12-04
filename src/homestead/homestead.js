// Carryable cabin state and site selection.
export const homesteadSystem = {
  name: 'homestead',
  packed: true,
  site: { x: 0, z: 0, yaw: 0 },
  shellId: 'starter',

  init(G) {
    const h = G.state?.homestead || {};
    this.packed = h.packed !== false;
    this.site = { ...this.site, ...(h.site || {}) };
    this.shellId = h.shellId || 'starter';
    G.homestead = this;
  },

  pack(G) {
    this.packed = true;
    G.log(G.t('log.pack'));
  },

  unpack(G, x = this.site.x, z = this.site.z) {
    this.site = { x, z, yaw: this.site.yaw || 0 };
    this.packed = false;
  },

  isHomeArea(G, x, z) {
    return Math.hypot(x - this.site.x, z - this.site.z) < 14;
  },

  snapshot() {
    return { packed: this.packed, site: this.site, shellId: this.shellId };
  },
};
