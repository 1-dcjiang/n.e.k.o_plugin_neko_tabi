// 1:1 game clock, time bands and weather.
const DAY = 86400;

function bandAt(sec) {
  const h = sec / 3600;
  if (h < 6) return 'night';
  if (h < 9) return 'morning';
  if (h < 12) return 'forenoon';
  if (h < 14) return 'noon';
  if (h < 18) return 'afternoon';
  if (h < 21) return 'evening';
  return 'night';
}

export const timeSystem = {
  name: 'time',

  init(G) {
    const t = G.state?.time || {};
    this.now = ((t.day ?? 1) - 1) * DAY + (t.secondsOfDay ?? 8 * 3600);
    this.weather = t.weather || 'sunny';
    this.weatherUntil = t.weatherUntil || 0;
    this.scale = G.state?.settings?.timeScale ?? 1;
    this.sync(G);
    G.time = this;
  },

  update(G, dt) {
    this.now += dt * this.scale;
    if (this.now >= this.weatherUntil) this.rollWeather(G);
    this.sync(G);
  },

  advance(G, seconds) {
    this.now += Math.max(0, Number(seconds) || 0);
    while (this.now >= this.weatherUntil) this.rollWeather();
    this.sync(G);
  },

  rollWeather() {
    const next = { sunny: 'cloudy', cloudy: 'rain', rain: 'cloudy', wind: 'sunny' };
    this.weather = next[this.weather] || 'sunny';
    this.weatherUntil = this.now + 2 * 3600;
  },

  sync(G) {
    const day = Math.floor(this.now / DAY) + 1;
    const secondsOfDay = this.now % DAY;
    G.time = this;
    G.time.dt = G.time.dt ?? 0;
    this.day = day;
    this.secondsOfDay = secondsOfDay;
    this.band = bandAt(secondsOfDay);
  },

  clock() {
    const s = Math.floor(this.secondsOfDay);
    return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}`;
  },

  snapshot() {
    return { day: this.day, secondsOfDay: this.secondsOfDay, weather: this.weather, weatherUntil: this.weatherUntil };
  },
};
