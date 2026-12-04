// World slice data, terrain height sampling and surface queries.
const LOCATIONS = {
  home_kitchen: { x: 305, z: 292 },
  home_living: { x: 300, z: 298 },
  home_bed: { x: 295, z: 290 },
  home_bath: { x: 308, z: 286 },
  yard: { x: 300, z: 306 },
  meadow: { x: 210, z: 280 },
  lake: { x: 180, z: 376 },
  shop: { x: 205, z: -110 },
};

export const worldSystem = {
  name: 'world',
  data: null,
  heights: null,

  async init(G) {
    const metaRes = await fetch('data/world/world-slice.json');
    if (!metaRes.ok) throw new Error(`world-slice.json: ${metaRes.status}`);
    this.data = await metaRes.json();
    const binRes = await fetch('data/world/terrain.bin');
    if (!binRes.ok) throw new Error(`terrain.bin: ${binRes.status}`);
    this.heights = new Float32Array(await binRes.arrayBuffer());
    G.world = this;
  },

  heightAt(x, z) {
    const d = this.data;
    if (!d || !this.heights) return 0;
    const { x0, z0 } = d.bounds;
    const fx = (x - x0) / d.step;
    const fz = (z - z0) / d.step;
    const i = Math.max(0, Math.min(d.width - 2, Math.floor(fx)));
    const j = Math.max(0, Math.min(d.height - 2, Math.floor(fz)));
    const tx = Math.max(0, Math.min(1, fx - i));
    const tz = Math.max(0, Math.min(1, fz - j));
    const a = this.heights[j * d.width + i];
    const b = this.heights[j * d.width + i + 1];
    const c = this.heights[(j + 1) * d.width + i];
    const e = this.heights[(j + 1) * d.width + i + 1];
    return (a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + e * tx) * tz;
  },

  isWater(x, z) {
    return this.heightAt(x, z) < 0.35;
  },

  regionAt(x, z) {
    const regions = this.data?.regions || [];
    let best = null;
    let bestD = Infinity;
    for (const r of regions) {
      const d = Math.hypot(x - r.x, z - r.z);
      if (d < r.r && d < bestD) { best = r; bestD = d; }
    }
    if (best) return best;
    for (const r of regions) {
      const d = Math.hypot(x - r.x, z - r.z);
      if (d < bestD) { best = r; bestD = d; }
    }
    return best || { id: 'wilds', kind: 'grass' };
  },

  surfaceAt(x, z) {
    if (this.isWater(x, z)) return 'water';
    return this.regionAt(x, z)?.kind || 'grass';
  },

  isHome(x, z) {
    const h = this.data?.home;
    return !!h && Math.hypot(x - h.x, z - h.z) < 42;
  },

  locationOf(id) {
    return LOCATIONS[id] || LOCATIONS.home_living;
  },

  inBounds(x, z) {
    const b = this.data?.bounds;
    return !!b && x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;
  },

  snapshot() {
    return { id: this.data?.id || 'none' };
  },
};
