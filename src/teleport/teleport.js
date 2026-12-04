// Teleport nodes, unlock and fast travel.
export const teleportSystem = {
  name: 'teleport',
  nodes: [],

  async init(G) {
    const res = await fetch('data/world/teleports.json');
    if (!res.ok) throw new Error(`teleports.json: ${res.status}`);
    this.nodes = await res.json();
    const unlocked = new Set(G.state?.teleport?.unlocked || []);
    for (const n of this.nodes) n.unlocked = n.unlocked || unlocked.has(n.id);
    G.teleport = this;
  },

  moveHomeGate(G, x, z) {
    const node = this.nodes.find((n) => n.id === 'home_gate');
    if (!node) return;
    node.x = x + 12;
    node.z = z + 20;
  },

  unlock(G, id) {
    const n = this.nodes.find((x) => x.id === id);
    if (!n || n.unlocked) return false;
    n.unlocked = true;
    G.log(G.t('log.unlock', { name: n.name }));
    return true;
  },

  use(G, id) {
    const n = this.nodes.find((x) => x.id === id);
    if (!n || !n.unlocked) return false;
    if (G.player) {
      G.player.pos.x = n.x;
      G.player.pos.z = n.z;
      G.player.pos.y = G.world?.heightAt(n.x, n.z) ?? 0;
      G.player.flying = false;
    }
    if (G.companion) {
      G.companion.pos.x = n.x + 1;
      G.companion.pos.z = n.z + 1;
      G.companion.pos.y = G.world?.heightAt(n.x + 1, n.z + 1) ?? 0;
    }
    G.log(G.t('log.teleport', { name: n.name }));
    return true;
  },

  snapshot() {
    return { unlocked: this.nodes.filter((n) => n.unlocked).map((n) => n.id) };
  },
};
