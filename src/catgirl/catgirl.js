// Catgirl needs, mood, ideas and autonomous activity choice.
const NEED_KEYS = ['hunger', 'energy', 'mood', 'hygiene', 'social'];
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

export const catgirlSystem = {
  name: 'catgirl',
  activities: [],
  needs: { hunger: 70, energy: 80, mood: 70, hygiene: 80, social: 60 },
  mood: { happy: 50, calm: 60, excited: 30, lonely: 20, tired: 20 },
  activity: null,
  activityUntil: 0,
  location: 'home_living',
  ideas: [],
  relationship: { trust: 10, intimacy: 5 },
  recent: [],
  trip: null,
  tripAt: null,
  tripPhase: '',
  tripUntil: 0,
  _acc: 0,
  _decide: 4,

  async init(G) {
    const res = await fetch('data/catgirl/activities.json');
    if (!res.ok) throw new Error(`activities.json: ${res.status}`);
    this.activities = await res.json();
    const saved = G.state?.catgirl;
    if (saved) {
      for (const k of NEED_KEYS) this.needs[k] = this.clamp(saved.needs?.[k] ?? this.needs[k]);
      for (const k of Object.keys(this.mood)) this.mood[k] = this.clamp(saved.mood?.[k] ?? this.mood[k]);
      this.activity = saved.activity || null;
      this.activityUntil = Number(saved.activityUntil) || 0;
      this.location = saved.location || 'home_living';
      this.ideas = Array.isArray(saved.ideas) ? saved.ideas : [];
      for (const k of Object.keys(this.relationship)) {
        this.relationship[k] = this.clamp(saved.relationship?.[k] ?? this.relationship[k]);
      }
      this.recent = Array.isArray(saved.recent) ? saved.recent : [];
    }
    if (this.activity?.id) this.activity = this.activities.find((a) => a.id === this.activity.id) || null;
    this.trip = null;
    this.tripAt = null;
    this.tripPhase = '';
    this.tripUntil = 0;
    G.catgirl = this;
    G.events.on('time:jump', ({ seconds }) => this.catchUp(G, seconds));
    if (!this.activity || (G.time?.now ?? 0) >= this.activityUntil) this.choose(G);
  },

  clamp(v) {
    return Math.max(0, Math.min(100, Number(v) || 0));
  },

  guideSpot(world, area) {
    const step = Math.max(6, (area.r || 40) / 6);
    for (let ring = 0; ring <= 6; ring++) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const x = area.x + Math.cos(a) * step * ring;
        const z = area.z + Math.sin(a) * step * ring;
        if (world.inBounds && !world.inBounds(x, z)) continue;
        if (world.isWater?.(x, z)) continue;
        const h = world.heightAt?.(x, z) ?? 0;
        if (Math.abs((world.heightAt?.(x + 4, z) ?? 0) - h) > 2) continue;
        return { x, z };
      }
    }
    return null;
  },

  guide(G) {
    const world = G.world;
    if (!world?.discoveries?.length) return { ok: false, reply: G.t('reply.guideNone') };
    if (G.mode === 'avatar') return { ok: false, reply: G.t('reply.guideAvatar') };
    const left = world.discoveries.filter((d) => !world.discovered?.has(d.id));
    if (!left.length) return { ok: false, reply: G.t('reply.guideAll') };
    const here = this.position();
    let best = null;
    for (const entry of left) {
      const area = (world.data?.regions || []).find((r) => r.id === entry.id);
      const spot = area ? this.guideSpot(world, area) : null;
      if (!spot) continue;
      const d = Math.hypot(spot.x - here.x, spot.z - here.z);
      if (d < 30) continue;
      if (!best || d < best.d) best = { id: entry.id, name: entry.name, x: spot.x, z: spot.z, d };
    }
    if (!best) return { ok: false, reply: G.t('reply.guideNone') };
    this.trip = { id: best.id, name: best.name, x: best.x, z: best.z };
    this.tripAt = { x: here.x, z: here.z };
    this.tripPhase = 'out';
    this.activity = null;
    G.log(G.t('log.guideStart', { name: best.name }));
    G.events.emit('catgirl:guide', { id: best.id, name: best.name, x: best.x, z: best.z });
    return { ok: true, reply: G.t('reply.guideOk', { name: best.name }) };
  },

  cancelGuide(G, notify = false) {
    if (!this.trip) return false;
    this.trip = null;
    this.tripAt = null;
    this.tripPhase = '';
    this.tripUntil = 0;
    if (notify) G.log(G.t('log.guideStop'));
    return true;
  },

  stepGuide(G, dt) {
    const g = this.trip;
    if (!g || !this.tripAt) return;
    const now = G.time?.now ?? 0;
    if (this.tripPhase === 'stay') {
      if (now < this.tripUntil) return;
      this.tripPhase = 'back';
      G.log(G.t('log.guideHome'));
    }
    const home = G.homestead?.site || this.homeSite || { x: 300, z: 292 };
    const target = this.tripPhase === 'back' ? { x: home.x, z: home.z + 14 } : g;
    const dx = target.x - this.tripAt.x;
    const dz = target.z - this.tripAt.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 4) {
      const stepLen = Math.min(dist, 7 * dt);
      this.tripAt = { x: this.tripAt.x + (dx / dist) * stepLen, z: this.tripAt.z + (dz / dist) * stepLen };
      return;
    }
    if (this.tripPhase === 'back') {
      this.cancelGuide(G);
      this.location = 'home_living';
      this.choose(G, true);
      return;
    }
    this.tripPhase = 'stay';
    this.tripUntil = now + 180;
    this.needs.mood = this.clamp(this.needs.mood + 4);
    this.relationship.intimacy = this.clamp(this.relationship.intimacy + 0.5);
    G.log(G.t('log.guideArrive', { name: g.name }));
    G.events.emit('catgirl:guideArrived', { id: g.id, name: g.name, x: g.x, z: g.z });
  },

  update(G, dt) {
    this.stepGuide(G, dt);
    this._acc += dt;
    if (this._acc < 1) return;
    const step = this._acc;
    this._acc = 0;
    this.decay(step);
    const now = G.time?.now ?? 0;
    if (this.activity && now >= this.activityUntil) this.finish(G);
    if (!this.trip && (!this.activity || now >= this.activityUntil)) {
      this._decide -= 1;
      if (this._decide <= 0) { this._decide = 8; this.choose(G); }
    }
  },

  catchUp(G, seconds) {
    if (!Number.isFinite(seconds) || seconds <= 0) return;
    this.decay(seconds);
    if (this.activity && (G.time?.now ?? 0) >= this.activityUntil) this.finish(G, true);
    if (!this.trip && !this.activity) this.choose(G, true);
  },

  decay(dt) {
    this.needs.hunger -= 0.0016 * dt;
    this.needs.energy -= 0.0012 * dt;
    this.needs.mood -= 0.0008 * dt;
    this.needs.hygiene -= 0.0009 * dt;
    this.needs.social -= 0.0007 * dt;
    for (const k of NEED_KEYS) this.needs[k] = Math.max(0, Math.min(100, this.needs[k]));
  },

  score(activity, G) {
    let s = activity.base || 0;
    const n = activity.needs || {};
    const band = G.time?.band || 'afternoon';
    const tags = activity.tags || [];
    const bandTag = { morning: 'morning', forenoon: 'day', noon: 'day', afternoon: 'day', evening: 'evening', night: 'night' }[band];
    if (n.hunger) s += n.hunger * (1 - this.needs.hunger / 100);
    if (n.energy) s += n.energy > 0 ? n.energy * (1 - this.needs.energy / 100) : 1;
    if (n.mood) s += n.mood * (1 - this.needs.mood / 100);
    if (n.hygiene) s += n.hygiene * (1 - this.needs.hygiene / 100);
    if (n.social) s += n.social * (1 - this.needs.social / 100);
    if (bandTag && tags.includes(bandTag)) s += 8;
    if (tags.includes('night') && band !== 'night') s -= 18;
    if (tags.includes('evening') && band !== 'evening' && band !== 'night') s -= 6;
    if (tags.includes('morning') && band !== 'morning') s -= 4;
    if (tags.includes('day') && band === 'night') s -= 10;
    if (activity.id === 'sleep' && band === 'night') s += 12;
    if (activity.id === 'sleep' && band !== 'night' && this.needs.energy > 35) s -= 25;
    const season = G.time?.season || 'spring';
    if (activity.seasons && !activity.seasons.includes(season)) s -= 14;
    const weather = G.time?.weather;
    if (weather === 'rain' && tags.includes('outdoor')) s -= 8;
    if (weather === 'snow' && tags.includes('outdoor')) s -= 14;
    if (weather === 'fog' && tags.includes('outdoor')) s -= 5;
    if (weather === 'wind' && tags.includes('outdoor')) s -= 2;
    if (activity.id === this.activity?.id) s -= 4;
    return s + Math.random() * 1.5;
  },

  choose(G, silent = false) {
    if (!this.activities.length) return;
    let best = null;
    let bestScore = -Infinity;
    for (const a of this.activities) {
      const s = this.score(a, G);
      if (s > bestScore) { bestScore = s; best = a; }
    }
    if (best) this.start(G, best, silent);
  },

  start(G, activity, silent = false) {
    this.activity = activity;
    this.location = activity.location;
    this.activityUntil = (G.time?.now ?? 0) + activity.duration;
    this.recent.push({ id: activity.id, name: activity.name, at: G.time?.now ?? 0 });
    if (this.recent.length > 8) this.recent.shift();
    if (!silent) G.events.emit('catgirl:activity', { id: activity.id, name: activity.name });
  },

  finish(G, silent = false) {
    const a = this.activity;
    if (!a) return;
    for (const [k, v] of Object.entries(a.needs || {})) {
      this.needs[k] = Math.max(0, Math.min(100, (this.needs[k] ?? 0) + v));
    }
    if (!silent) G.log(G.t('log.activityDone', { name: a.name }));
    this.activity = null;
    this.choose(G, silent);
  },

  request(G, id) {
    if (!this.activities.length) return { ok: false, reply: G.t('reply.notReady') };
    this.cancelGuide(G, true);
    const target = this.activities.find((a) => a.id === id) || this.activities.find((a) => a.tags?.includes(id));
    if (!target) return { ok: false, reply: G.t('reply.noActivity') };
    if (this.activity && this.activity.id !== target.id) {
      return { ok: false, reply: G.t('reply.busy', { name: this.activity.name }) };
    }
    this.start(G, target);
    return { ok: true, reply: G.t('reply.ok', { name: target.name }) };
  },

  pet(G) {
    const now = G.time?.now ?? 0;
    if (this._petAt && now - this._petAt < 6) return { ok: false, reply: G.t('reply.cooldown') };
    this._petAt = now;
    this.needs.mood = this.clamp(this.needs.mood + 3);
    this.needs.social = this.clamp(this.needs.social + 5);
    this.relationship.intimacy = this.clamp(this.relationship.intimacy + 1);
    this.relationship.trust = this.clamp(this.relationship.trust + 0.5);
    let replyKey = 'reply.pet';
    if (this.needs.hunger < 25) replyKey = 'reply.petHungry';
    else if (this.needs.energy < 25) replyKey = 'reply.petTired';
    else if (this.needs.mood > 80) replyKey = 'reply.petHappy';
    const reply = G.t(replyKey);
    G.log(G.t('log.catgirlReply', { reply }));
    G.events.emit('catgirl:pet', { reply, intimacy: this.relationship.intimacy });
    return { ok: true, reply };
  },

  consume(G, item) {
    const mode = item?.kind === 'gift' ? 'gift' : item?.kind === 'food' ? 'feed' : '';
    if (!mode) return { ok: false, reason: 'unusable' };
    for (const [key, value] of Object.entries(item.needs || {})) {
      if (key in this.needs) this.needs[key] = this.clamp(this.needs[key] + value);
    }
    if (mode === 'feed') this.needs.social = this.clamp(this.needs.social + 2);
    for (const [key, value] of Object.entries(item.relationship || {})) {
      if (key in this.relationship) this.relationship[key] = this.clamp(this.relationship[key] + value);
    }
    if (mode === 'gift') this.relationship.intimacy = this.clamp(this.relationship.intimacy + 1);
    G.log(G.t(mode === 'gift' ? 'log.gift' : 'log.feed', { name: item.name }));
    G.events.emit(mode === 'gift' ? 'catgirl:gift' : 'catgirl:feed', { id: item.id, name: item.name });
    return { ok: true, mode };
  },

  relationshipStage() {
    const v = this.relationship.intimacy;
    if (v >= 75) return 4;
    if (v >= 50) return 3;
    if (v >= 25) return 2;
    if (v >= 10) return 1;
    return 0;
  },

  position() {
    if (this.tripAt) return this.tripAt;
    return LOCATIONS[this.location] || LOCATIONS.home_living;
  },

  snapshot() {
    return {
      needs: this.needs,
      mood: this.mood,
      activity: this.activity ? { id: this.activity.id, name: this.activity.name } : null,
      activityUntil: this.activityUntil,
      location: this.location,
      ideas: this.ideas,
      relationship: this.relationship,
      recent: this.recent,
    };
  },
};
