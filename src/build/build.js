// Build mode skeleton and placement validation hook.
export const buildSystem = {
  name: 'build',
  active: false,
  parts: [],

  init(G) {
    this.G = G;
    G.build = this;
  },

  enter(G) { this.active = true; G.log(G.t('log.buildEnter')); },
  exit(G) { this.active = false; G.log(G.t('log.buildExit')); },

  place(partId) {
    this.parts.push({ id: partId, at: 0 });
    return true;
  },

  snapshot() {
    return { active: this.active, parts: this.parts.length };
  },
};
