// Every tuning number and colour for Emberflight in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on
// the screen size. An ember climbs a night storm: dodge falling ice shards, gather golden
// sparks, chain them into a combo, dash through danger to shatter shards for bonus points.

export const FIELD = { width: 1280, height: 720, floorY: 690 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 16,
  accel: 2600,
  maxSpeed: 460,
  drag: 3.2,
  dashSpeed: 1050,
  dashTime: 0.28,
  dashCooldown: 1.4,
  invulnerable: 1.6,
  mouseSteer: 900,
};

export const LIVES = 3;

export const SHARD = {
  minRadius: 13,
  maxRadius: 24,
  baseSpeed: 190,
  speedPerWave: 26,
  maxSpeed: 560,
  interval: 0.62,
  intervalScale: 0.9,
  minInterval: 0.16,
  drift: 46,
  grazeDistance: 46,
  grazePoints: 5,
  shatterPoints: 15,
};

export const SPARK = {
  radius: 11,
  collectRadius: 30,
  fallSpeed: 95,
  sway: 34,
  interval: 1.05,
  intervalJitter: 0.55,
  points: 10,
  comboWindow: 3.5,
  maxCombo: 8,
};

export const SUNBURST = {
  radius: 22,
  collectRadius: 44,
  fallSpeed: 55,
  interval: 24,
  points: 50,
};

export const HEART = {
  radius: 15,
  collectRadius: 34,
  fallSpeed: 70,
  interval: 34,
};

/** Seconds of play per wave; speeds and spawn rates stop growing at the last wave. */
export const WAVE = { seconds: 18, max: 12 };

/** How many of each thing can exist at once; the pools are allocated once, at boot. */
export const POOL = { shards: 96, sparks: 28, particles: 320, texts: 24 };

export const PALETTE = {
  skyTop: '#0b1030',
  skyMid: '#16224f',
  skyLow: '#3a2b5c',
  auroraGreen: '#39e6a3',
  auroraViolet: '#9b6bff',
  mountainFar: '#1a2140',
  mountainNear: '#12172e',
  star: '#dfe8ff',
  emberCore: '#fff3c4',
  emberMid: '#ffb347',
  emberEdge: '#ff5e1f',
  shard: '#8fd8ff',
  shardCore: '#e8f7ff',
  spark: '#ffd94d',
  sparkCore: '#fff7c0',
  sunburst: '#ff9d2e',
  heart: '#ff5e7a',
  panel: '#141a30',
  text: '#f4f6ff',
  muted: '#9aa3c0',
  danger: '#ff4d5e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'emberflight.best';
