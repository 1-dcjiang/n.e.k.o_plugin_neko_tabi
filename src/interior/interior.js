// Interior scene skeleton and furniture placement list.
export const interiorSystem = {
  name: 'interior',
  furniture: [],

  init(G) { G.interior = this; },

  place(itemId, x, z, yaw = 0) {
    this.furniture.push({ id: itemId, x, z, yaw });
    return true;
  },

  remove(index) {
    if (index < 0 || index >= this.furniture.length) return false;
    this.furniture.splice(index, 1);
    return true;
  },

  snapshot() {
    return { furniture: this.furniture };
  },
};
