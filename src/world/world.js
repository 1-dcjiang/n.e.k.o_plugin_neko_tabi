// World data and surface queries.
export const worldSystem = {
  name: 'world',
  data: null,

  async init(G) {
    const res = await fetch('data/world.json');
    if (!res.ok) throw new Error(`world.json: ${res.status}`);
    this.data = await res.json();
    G.world = this;
  },

  heightAt() { return 0; },
  surfaceAt() { return 'grass'; },

  isHome(x, z) {
    const h = this.data?.homeAnchor;
    if (!h) return false;
    return Math.hypot(x - h.x, z - h.z) <= h.radius;
  },

  snapshot() {
    return { size: this.data?.size ?? 0 };
  },
};
