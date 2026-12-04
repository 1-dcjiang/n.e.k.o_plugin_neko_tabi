// Interactable registry and nearest lookup.
export const interactSystem = {
  name: 'interact',
  items: [],

  init(G) { G.interact = this; },

  register(item) {
    this.items.push(item);
    return () => {
      const i = this.items.indexOf(item);
      if (i >= 0) this.items.splice(i, 1);
    };
  },

  nearest(x, z, radius = 4) {
    let best = null;
    let bestD = radius;
    for (const item of this.items) {
      const d = Math.hypot(item.x - x, item.z - z);
      if (d < bestD) { bestD = d; best = item; }
    }
    return best;
  },

  snapshot() {
    return { count: this.items.length };
  },
};
