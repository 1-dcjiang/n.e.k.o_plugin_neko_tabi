// HUD, action buttons and journal log.
import { reportHostEvent } from '../plugin/host-events.js';

export const uiSystem = {
  name: 'ui',
  acc: 0,
  _relStage: undefined,

  init(G) {
    this.G = G;
    G.ui = this;
    this.el = {
      clock: document.getElementById('clock'),
      weather: document.getElementById('weather'),
      modeLabel: document.getElementById('mode-label'),
      catActivity: document.getElementById('cat-activity'),
      catNeeds: document.getElementById('cat-needs'),
      catRel: document.getElementById('cat-rel'),
      owner: document.getElementById('owner-status'),
      log: document.getElementById('log-list'),
      hint: document.getElementById('hint'),
      prompt: document.getElementById('interact-prompt'),
      place: document.getElementById('hud-place'),
      modeChip: document.getElementById('hud-mode'),
      speedChip: document.getElementById('hud-speed'),
      altChip: document.getElementById('hud-alt'),
      coins: document.getElementById('coins'),
      shop: document.getElementById('shop'),
      shopTitle: document.getElementById('shop-title'),
      shopCoins: document.getElementById('shop-coins'),
      shopList: document.getElementById('shop-list'),
      shopClose: document.getElementById('shop-close'),
      obs: document.getElementById('mode-observation'),
      ava: document.getElementById('mode-avatar'),
    };
    for (const el of document.querySelectorAll('[data-i18n]')) {
      el.textContent = G.t(el.dataset.i18n);
    }
    document.title = G.t('title');
    this.bind(G);
    G.events.on('log', ({ text }) => this.addLog(text));
  },

  bind(G) {
    this.el.obs?.addEventListener('click', () => G.modes?.set('observation'));
    this.el.ava?.addEventListener('click', () => G.modes?.set('avatar'));
    document.getElementById('request-eat')?.addEventListener('click', () => {
      G.host?.dispatch({ type: 'catgirl.request', activity: 'cook' });
    });
    document.getElementById('request-walk')?.addEventListener('click', () => {
      G.host?.dispatch({ type: 'catgirl.request', activity: 'walk_meadow' });
    });
    document.getElementById('pet')?.addEventListener('click', () => {
      G.catgirl?.pet?.(G);
    });
    document.getElementById('pack')?.addEventListener('click', () => {
      G.host?.dispatch({ type: 'homestead.pack' });
    });
    document.getElementById('unpack')?.addEventListener('click', () => {
      G.host?.dispatch({ type: 'homestead.unpack' });
    });
    document.getElementById('save')?.addEventListener('click', async () => {
      await G.host?.dispatch({ type: 'save' });
      G.log(G.t('log.saved'));
    });
    this.el.shopClose?.addEventListener('click', () => this.closeShop());
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && G.shopOpen) this.closeShop();
    });
  },

  openShop(shopId) {
    const shop = this.G.city?.shops?.find((s) => s.id === shopId);
    if (!shop) return false;
    this.shopId = shopId;
    this.G.shopOpen = true;
    this.G.input?.clear?.();
    if (this.el.shop) this.el.shop.hidden = false;
    this.renderShop();
    return true;
  },

  closeShop() {
    this.shopId = null;
    this.G.shopOpen = false;
    this.G.input?.clear?.();
    if (this.el.shop) this.el.shop.hidden = true;
  },

  renderShop() {
    const G = this.G;
    const shop = G.city?.shops?.find((s) => s.id === this.shopId);
    if (!shop) return;
    if (this.el.shopTitle) this.el.shopTitle.textContent = shop.name;
    if (this.el.shopCoins) this.el.shopCoins.textContent = String(Math.round(G.economy?.coins ?? 0));
    if (!this.el.shopList) return;
    this.el.shopList.textContent = '';
    for (const id of shop.stock || []) {
      const item = G.city?.item?.(id);
      if (!item) continue;
      const li = document.createElement('li');
      li.className = 'shop-item';
      const info = document.createElement('div');
      const name = document.createElement('b');
      name.textContent = item.name;
      const owned = document.createElement('span');
      owned.textContent = G.t('shop.owned', { n: G.economy?.count?.(id) ?? 0 });
      info.append(name, owned);
      const buy = document.createElement('button');
      buy.textContent = G.t('shop.buy', { price: item.price });
      buy.disabled = (G.economy?.coins ?? 0) < item.price;
      buy.addEventListener('click', () => {
        const result = G.economy?.buyItem?.(G, id);
        if (result?.ok) reportHostEvent('purchase', `买到了${item.name}`, ['shop']);
        this.renderShop();
        this.updateCoins();
      });
      const give = document.createElement('button');
      give.textContent = G.t(item.kind === 'gift' ? 'shop.give' : 'shop.feed');
      give.disabled = (G.economy?.count?.(id) ?? 0) < 1;
      give.addEventListener('click', () => {
        const result = G.economy?.useItem?.(G, id);
        if (result?.ok) reportHostEvent('item_use', `把一个${item.name}给了猫娘`, ['shop']);
        this.renderShop();
        this.updateCoins();
      });
      const tools = document.createElement('div');
      tools.className = 'shop-tools';
      tools.append(give, buy);
      li.append(info, tools);
      this.el.shopList.append(li);
    }
  },

  updateCoins() {
    if (this.el.coins) {
      this.el.coins.textContent = this.G.t('hud.coins', { n: Math.round(this.G.economy?.coins ?? 0) });
    }
  },

  addLog(text) {
    if (!this.el?.log) return;
    const li = document.createElement('li');
    li.textContent = text;
    this.el.log.prepend(li);
    while (this.el.log.children.length > 12) this.el.log.lastElementChild.remove();
  },

  update(G, dt) {
    this.acc += dt;
    if (this.acc < 0.15) return;
    this.acc = 0;
    if (!this.el?.clock) return;
    this.updateCoins();
    const t = G.time;
    this.el.clock.textContent = `${G.t(`band.${t.band}`)} ${t.clock()} · D${t.day}`;
    this.el.weather.textContent = G.t(`weather.${t.weather}`);
    this.el.modeLabel.textContent = G.t(`mode.${G.mode}`);
    const a = G.catgirl?.activity;
    this.el.catActivity.textContent = a ? a.name : '--';
    const n = G.catgirl?.needs;
    this.el.catNeeds.textContent = n
      ? G.t('hud.needsValue', { hunger: Math.round(n.hunger), energy: Math.round(n.energy), mood: Math.round(n.mood) })
      : '--';
    if (this.el.catRel) {
      const rel = G.catgirl?.relationship?.intimacy ?? 0;
      const stage = G.catgirl?.relationshipStage?.() ?? 0;
      this.el.catRel.textContent = `${G.t(`rel.${stage}`)} · ${Math.round(rel)}`;
      if (this._relStage === undefined) this._relStage = stage;
      else if (stage > this._relStage) {
        this._relStage = stage;
        reportHostEvent('relationship_stage', `和猫娘的关系进入：${G.t(`rel.${stage}`)}`);
      } else if (stage < this._relStage) {
        this._relStage = stage;
      }
    }
    const p = G.player?.pos;
    this.el.owner.textContent = G.mode === 'avatar' && p
      ? `${p.x.toFixed(0)}, ${p.z.toFixed(0)}${G.player.flying ? ` · ${G.t('hud.flying')}` : ''}`
      : G.t('hud.invisible');
    this.el.obs?.classList.toggle('on', G.mode === 'observation');
    this.el.ava?.classList.toggle('on', G.mode === 'avatar');
    const hintKey = G.mode === 'avatar' ? (G.player?.flying ? 'hint.fly' : 'hint.avatar') : 'hint.observation';
    if (this.el.hint) this.el.hint.textContent = G.t(hintKey);
    const prompt = G.world3d?.prompt || '';
    if (this.el.prompt) {
      this.el.prompt.textContent = prompt;
      this.el.prompt.classList.toggle('on', !!prompt);
    }
    const focus = G.mode === 'avatar' ? G.player?.pos : G.companion?.pos;
    if (focus && this.el.place) {
      const region = G.world?.regionAt?.(focus.x, focus.z);
      this.el.place.textContent = region?.name || G.t('hud.wilds');
    }
    if (this.el.modeChip) this.el.modeChip.textContent = G.t(`mode.${G.mode}`);
    if (this.el.speedChip) this.el.speedChip.textContent = G.t('hud.speed', { n: Math.round(G.world3d?.playerSpeed || 0) });
    if (this.el.altChip && focus) {
      const alt = focus.y - (G.world?.heightAt?.(focus.x, focus.z) ?? 0);
      const flying = G.mode === 'avatar' && G.player?.flying;
      const state = flying ? ` · ${G.t(`hud.flight.${G.player.flightState || 'hover'}`)}` : '';
      this.el.altChip.textContent = G.t('hud.altitude', { n: Math.round(alt) }) + state;
    }
  },
};
