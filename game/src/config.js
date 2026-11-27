// Gobble Run — every tuning number, colour and stage in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** Pixels of world scroll per metre of distance the turkey covers. */
export const PX_PER_M = 8;

/** Distance to the woods: reaching it means the turkey escaped. */
export const ESCAPE_M = 1000;

/** Lives: hazards and farmer catches each cost one. */
export const LIVES = 3;

export const TURKEY = {
  x: 300,
  width: 62,
  height: 56,
  duckHeight: 34,
  jumpV: 1020,
  gravity: 2700,
  walk: 150,
  run: 270,
  max: 400,
  accel: 900,
  invulnerable: 2.0,
};

export const FARMER = {
  startGap: 260,
  baseSpeed: 235,
  speedPerStage: 22,
  catchPushback: 170,
  searchTime: 2.0,
  spotTime: 4.0,
  hideSpotRange: 100,
};

export const BURST = { count: 3, boost: 190, seconds: 1.2, cooldown: 3.0 };

export const CORN = { points: 50, goldPoints: 150, size: 26 };

/** Stages by distance: the farmyard, the barn, then the kitchen. The smallest
 * gap between obstacles is 300px or more, because a full jump at cruise speed
 * covers 204px — any tighter and two obstacles in a row cannot both be
 * jumped. Later stages get harder through the farmer, the knives and the
 * taller ovens, not through impossible spacing. */
export const STAGES = [
  { name: 'Farmyard', fromM: 0, toM: 300, farmerBonus: 0, gapMin: 320, gapMax: 430 },
  { name: 'Barn', fromM: 300, toM: 650, farmerBonus: 22, gapMin: 310, gapMax: 380 },
  { name: 'Kitchen', fromM: 650, toM: 1000, farmerBonus: 44, gapMin: 300, gapMax: 350 },
];

export const PALETTE = {
  skyTop: '#f7b733',
  skyMid: '#fcb045',
  skyLow: '#e88f3a',
  sun: '#fff3b0',
  cloud: '#fff7e0',
  farHill: '#b5773a',
  nearHill: '#8a5a2b',
  barn: '#a63d2f',
  barnRoof: '#7c2d22',
  ground: '#7a5230',
  grass: '#c98f3d',
  grassDark: '#a9762f',
  fence: '#6b4423',
  hay: '#e8b64c',
  hayDark: '#c99a2e',
  turkeyBody: '#8a5230',
  turkeyDark: '#6b3d22',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#c96a2e'],
  turkeyHead: '#d9c7a7',
  wattle: '#e5534b',
  beak: '#f2a541',
  farmerShirt: '#3f6fb5',
  farmerOveralls: '#2e4a6b',
  farmerSkin: '#e8b98a',
  farmerHat: '#d9a441',
  knife: '#d7dce3',
  knifeHandle: '#4a2f1d',
  oven: '#3a3f4a',
  ovenGlow: '#ff7b2f',
  ovenFire: '#ffc23d',
  pot: '#5a5f6b',
  corn: '#f2c94c',
  cornGold: '#ffd700',
  mud: '#5d4126',
  panel: '#2a1f14',
  panelEdge: '#6b4423',
  text: '#fff6e0',
  muted: '#e8c98f',
  danger: '#ff5a3c',
  good: '#7ddb6a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best distance is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-run.best';
