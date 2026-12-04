// City shops, items and interaction anchors.
export const citySystem = {
  name: 'city',
  shops: [],
  items: [],

  async init(G) {
    const [shops, items] = await Promise.all([
      fetch('data/economy/shops.json').then((r) => (r.ok ? r.json() : [])).catch(() => []),
      fetch('data/economy/items.json').then((r) => (r.ok ? r.json() : [])).catch(() => []),
    ]);
    this.shops = shops;
    this.items = items;
    G.city = this;
  },

  item(id) {
    return this.items.find((i) => i.id === id) || null;
  },

  isOpen(shop, G) {
    if (!shop?.hours) return true;
    const hour = (G.time?.secondsOfDay ?? 0) / 3600;
    return hour >= shop.hours[0] && hour < shop.hours[1];
  },

  snapshot() {
    return { shops: this.shops.map((s) => s.id) };
  },
};
