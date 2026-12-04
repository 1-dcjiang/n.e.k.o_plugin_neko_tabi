// City shops and interaction anchors.
export const citySystem = {
  name: 'city',
  shops: [],

  async init(G) {
    const res = await fetch('data/shops.json');
    if (res.ok) this.shops = await res.json();
    G.city = this;
  },

  snapshot() {
    return { shops: this.shops.map((s) => s.id) };
  },
};
