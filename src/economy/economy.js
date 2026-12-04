// Coins, inventory and buy/sell skeleton.
export const economySystem = {
  name: 'economy',
  coins: 30,
  inventory: {},

  init(G) {
    const e = G.state?.economy || {};
    this.coins = e.coins ?? 30;
    this.inventory = { ...(e.inventory || {}) };
    G.economy = this;
  },

  buy(item, price) {
    if (this.coins < price) return false;
    this.coins -= price;
    this.inventory[item] = (this.inventory[item] || 0) + 1;
    return true;
  },

  buyItem(G, itemId) {
    const item = G.city?.item?.(itemId);
    if (!item) return { ok: false };
    if (this.coins < item.price) {
      G.log(G.t('shop.noMoney'));
      return { ok: false };
    }
    this.coins -= item.price;
    this.inventory[itemId] = (this.inventory[itemId] || 0) + 1;
    G.log(G.t('shop.bought', { name: item.name, price: item.price }));
    G.events.emit('economy:buy', { id: itemId });
    return { ok: true };
  },

  useItem(G, itemId) {
    if (!this.count(itemId)) return { ok: false };
    const item = G.city?.item?.(itemId);
    if (!item) return { ok: false };
    this.inventory[itemId] -= 1;
    if (!this.inventory[itemId]) delete this.inventory[itemId];
    const catgirl = G.catgirl;
    if (catgirl?.needs) {
      for (const [key, value] of Object.entries(item.needs || {})) {
        catgirl.needs[key] = catgirl.clamp((catgirl.needs[key] ?? 0) + value);
      }
      if (item.kind === 'gift') {
        catgirl.relationship.intimacy = catgirl.clamp(catgirl.relationship.intimacy + 1);
      }
    }
    G.log(G.t(item.kind === 'gift' ? 'shop.given' : 'shop.fed', { name: item.name }));
    G.events.emit('economy:use', { id: itemId, kind: item.kind });
    return { ok: true, item };
  },

  count(itemId) {
    return this.inventory[itemId] || 0;
  },

  sell(item, price) {
    if (!this.inventory[item]) return false;
    this.inventory[item] -= 1;
    if (!this.inventory[item]) delete this.inventory[item];
    this.coins += price;
    return true;
  },

  snapshot() {
    return { coins: this.coins, inventory: this.inventory };
  },
};
