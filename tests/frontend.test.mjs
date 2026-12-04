// Frontend pure-logic tests: seasons, weather, catgirl decay and economy use.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { timeSystem as time } from '../src/time/time.js';
import { catgirlSystem as catgirl } from '../src/catgirl/catgirl.js';
import { economySystem as economy } from '../src/economy/economy.js';
import { defaultSave, migrate } from '../src/core/save.js';

const DAY = 86400;
const calendar = JSON.parse(fs.readFileSync(fileURLToPath(new URL('../data/world/seasons.json', import.meta.url)), 'utf8'));

function fakeGame() {
  return {
    time: {},
    events: { emit: () => {} },
    t: (key) => key,
    log: () => {},
  };
}

test('seasons rotate by seasonDays and wrap to spring', () => {
  const G = fakeGame();
  const step = calendar.seasonDays;
  time.calendar = calendar;
  time.weather = 'sunny';
  time.weatherUntil = DAY;
  for (const [day, season] of [[1, 'spring'], [1 + step, 'summer'], [1 + step * 2, 'autumn'], [1 + step * 3, 'winter'], [1 + step * 4, 'spring']]) {
    time.now = (day - 1) * DAY;
    time.sync(G);
    assert.equal(time.season, season);
    assert.equal(time.seasonDay, 1);
  }
});

test('weather pools follow seasons instead of a fixed chain', () => {
  const G = fakeGame();
  time.calendar = calendar;
  time.now = 5 * DAY + 12 * 3600;
  time.weather = 'sunny';
  time.weatherUntil = time.now;
  const spring = new Set();
  for (let i = 0; i < 300; i++) spring.add(time.rollWeather());
  assert.ok(spring.has('sunny'));
  assert.ok(spring.has('rain'));
  assert.ok(spring.has('wind'));
  assert.ok(spring.has('fog'));

  time.now = 23 * DAY + 12 * 3600;
  time.weather = 'sunny';
  time.weatherUntil = time.now;
  time.sync(G);
  assert.equal(time.season, 'winter');
  const winter = new Set();
  for (let i = 0; i < 300; i++) winter.add(time.rollWeather());
  assert.ok(winter.has('snow'));
  assert.ok(!winter.has('rain'));
  assert.equal(time.snapshot().season, time.season);
  assert.equal(G.time, time);
});

test('real-time tick advances and weather stays valid', () => {
  const G = fakeGame();
  time.calendar = calendar;
  time.now = 0;
  time.scale = 1;
  time.weather = 'sunny';
  time.weatherUntil = 10 * DAY;
  time.lastReal = Date.now() - 5000;
  time.update(G);
  assert.ok(time.now >= 4 && time.now < 7);
  time.advanceBy(7 * DAY, G);
  assert.ok(time.weatherUntil > time.now);
  assert.equal(time.day, 8);
});

test('catgirl catches up with real seconds and uses full decay step', () => {
  const G = fakeGame();
  catgirl.needs = { hunger: 100, energy: 100, mood: 100, hygiene: 100, social: 100 };
  catgirl.relationship = { trust: 10, intimacy: 5 };
  catgirl.activities = [];
  catgirl.activity = null;
  catgirl.catchUp(G, 3600);
  assert.ok(Math.abs(catgirl.needs.hunger - 94.24) < 1e-9);
  assert.ok(Math.abs(catgirl.needs.energy - 95.68) < 1e-9);
});

test('food and gifts consume inventory and change catgirl state', () => {
  const G = fakeGame();
  G.events.emit = () => {};
  G.catgirl = catgirl;
  G.city = {
    item: (id) => ({
      bread: { id: 'bread', name: '面包', kind: 'food', needs: { hunger: 20 } },
      ribbon: { id: 'ribbon', name: '蓝丝带', kind: 'gift', needs: { mood: 10 }, relationship: { intimacy: 2 } },
    })[id] || null,
  };
  catgirl.needs = { hunger: 40, energy: 50, mood: 50, hygiene: 60, social: 40 };
  catgirl.relationship = { trust: 10, intimacy: 5 };
  economy.coins = 20;
  economy.inventory = { bread: 1, ribbon: 1 };
  assert.equal(economy.useItem(G, 'bread').mode, 'feed');
  assert.equal(catgirl.needs.hunger, 60);
  assert.equal(economy.useItem(G, 'ribbon').mode, 'gift');
  assert.equal(catgirl.relationship.intimacy, 8);
  assert.equal(economy.useItem(G, 'bread').reason, 'empty');
});

test('catgirl prefers seasonal activities and avoids snow outdoors', () => {
  const G = fakeGame();
  catgirl.needs = { hunger: 70, energy: 70, mood: 70, hygiene: 70, social: 70 };
  catgirl.activity = null;
  const garden = { id: 'garden', tags: ['outdoor'], needs: { mood: 6 }, seasons: ['spring', 'summer'] };
  G.time = { season: 'spring', band: 'noon', weather: 'sunny' };
  const spring = catgirl.score(garden, G);
  G.time = { season: 'winter', band: 'noon', weather: 'sunny' };
  const winter = catgirl.score(garden, G);
  assert.ok(spring > winter);
  G.time = { season: 'spring', band: 'noon', weather: 'snow' };
  assert.ok(catgirl.score(garden, G) < spring);
});

test('catgirl leads the way to an undiscovered region and comes back home', () => {
  const G = fakeGame();
  G.time = { now: 0 };
  G.mode = 'observation';
  G.homestead = { site: { x: 300, z: 292 } };
  G.world = {
    discoveries: [{ id: 'meadow', name: '花甸', reward: 8 }],
    discovered: new Set(),
    data: { regions: [{ id: 'meadow', x: 170, z: 285, r: 92 }] },
    inBounds: () => true,
    isWater: () => false,
    heightAt: () => 0,
  };
  catgirl.location = 'home_living';
  catgirl.activity = null;

  G.mode = 'avatar';
  assert.equal(catgirl.guide(G).reply, 'reply.guideAvatar');
  G.mode = 'observation';
  G.world.discovered.add('meadow');
  assert.equal(catgirl.guide(G).reply, 'reply.guideAll');
  G.world.discovered.clear();

  assert.equal(catgirl.guide(G).ok, true);
  assert.equal(catgirl.trip.id, 'meadow');
  for (let i = 0; i < 400 && catgirl.tripPhase === 'out'; i++) catgirl.update(G, 0.1);
  assert.equal(catgirl.tripPhase, 'stay');
  assert.ok(Math.hypot(catgirl.position().x - 170, catgirl.position().z - 285) < 5);

  catgirl.tripUntil = -1;
  for (let i = 0; i < 800 && catgirl.trip; i++) catgirl.update(G, 0.1);
  assert.equal(catgirl.trip, null);
  assert.ok(Math.hypot(catgirl.position().x - 300, catgirl.position().z - 292) < 20);
});

test('save migration adds season/world fields without losing old data', () => {
  const save = defaultSave();
  assert.deepEqual(save.world, { discovered: [] });
  const migrated = migrate({ economy: { coins: 12, inventory: { bread: 2 } }, world: { discovered: ['town'] } });
  assert.equal(migrated.economy.coins, 12);
  assert.deepEqual(migrated.world.discovered, ['town']);
});
