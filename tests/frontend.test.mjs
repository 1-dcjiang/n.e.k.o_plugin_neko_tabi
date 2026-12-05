// Frontend pure-logic tests: seasons, weather, catgirl decay and economy use.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { timeSystem as time } from '../src/time/time.js';
import { catgirlSystem as catgirl } from '../src/catgirl/catgirl.js';
import { economySystem as economy } from '../src/economy/economy.js';
import { homesteadSystem as homestead } from '../src/homestead/homestead.js';
import { defaultSave, migrate } from '../src/core/save.js';
import { teleportSystem as teleport } from '../src/teleport/teleport.js';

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

test('unpacking the cabin moves catgirl home spots and the home gate', () => {
  const G = fakeGame();
  const gate = [];
  G.world = { heightAt: () => 0, isWater: () => false, inBounds: () => true, regionAt: () => ({ name: '花甸' }) };
  G.teleport = { moveHomeGate: (g, x, z) => gate.push([x, z]) };
  G.catgirl = catgirl;
  catgirl.location = 'home_living';
  catgirl.homeSite = { x: 300, z: 292 };
  homestead.site = { x: 300, z: 292, yaw: 0 };
  homestead.packed = true;

  assert.equal(homestead.unpack(G, 140, 300).ok, true);
  assert.deepEqual(homestead.site, { x: 140, z: 300, yaw: 0 });
  assert.deepEqual(catgirl.position(), { x: 140, z: 306 });
  assert.deepEqual(gate, [[140, 300]]);

  G.world.isWater = (x) => x < 150;
  assert.equal(homestead.unpack(G, 120, 400).ok, false);
  assert.deepEqual(homestead.site, { x: 140, z: 300, yaw: 0 });
  assert.deepEqual(gate, [[140, 300]]);
});

test('the home gate follows the cabin across a save and reload', async () => {
  const nodes = [
    { id: 'home_gate', name: '家门', x: 312, z: 312 },
    { id: 'town_gate', name: '灯镇', x: 205, z: -110 },
  ];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, json: async () => JSON.parse(JSON.stringify(nodes)) });
  try {
    await teleport.init({ state: { homestead: { packed: false, site: { x: 140, z: 300, yaw: 0 } } } });
    const gate = teleport.nodes.find((n) => n.id === 'home_gate');
    assert.deepEqual([gate.x, gate.z], [152, 320]);
    assert.deepEqual(
      [teleport.nodes.find((n) => n.id === 'town_gate').x, teleport.nodes.find((n) => n.id === 'town_gate').z],
      [205, -110],
      'other nodes stay where the data puts them',
    );

    await teleport.init({ state: { homestead: { packed: true, site: { x: 140, z: 300, yaw: 0 } } } });
    assert.deepEqual(
      [teleport.nodes.find((n) => n.id === 'home_gate').x, teleport.nodes.find((n) => n.id === 'home_gate').z],
      [312, 312],
      'a packed cabin leaves the gate at its data position',
    );

    await teleport.init({ state: { homestead: { packed: false, site: { x: 300, z: 292, yaw: 0 } } } });
    assert.deepEqual(
      [teleport.nodes.find((n) => n.id === 'home_gate').x, teleport.nodes.find((n) => n.id === 'home_gate').z],
      [312, 312],
      'the starter site matches the data position',
    );
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('save migration adds season/world fields without losing old data', () => {
  const save = defaultSave();
  assert.deepEqual(save.world, { discovered: [] });
  const migrated = migrate({ economy: { coins: 12, inventory: { bread: 2 } }, world: { discovered: ['town'] } });
  assert.equal(migrated.economy.coins, 12);
  assert.deepEqual(migrated.world.discovered, ['town']);
});
