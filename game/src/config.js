// ABYSSAL TIDE — every number the dive balances on lives here.
// One job: constants, the six sea-creature defs, the seven relic defs,
// the twelve fixed dive tables, and the scoring rules.
'use strict';

const TIDE = {
  W: 960,
  H: 640,
  SEED: 4242,
  TITLE: 'ABYSSAL TIDE',
  // Luma the lanternfish.
  PLAYER_SPEED: 268,
  PLAYER_ACCEL: 2400,
  PLAYER_DRAG: 4.2,
  PLAYER_RADIUS: 14,
  BULLET_SPEED: 560,
  BULLET_RADIUS: 5,
  FIRE_INTERVAL: 0.16,
  RAPID_INTERVAL: 0.085,
  DASH_SPEED: 640,
  DASH_TIME: 0.16,
  DASH_COOLDOWN: 1.5,
  DASH_IFRAMES: 0.35,
  // Oxygen: the clock that is always ticking.
  OXYGEN_MAX: 100,
  OXYGEN_DRAIN: 1.5,
  OXYGEN_BUBBLE: 24,
  OXYGEN_LOW: 25,
  // Combo: a kill every COMBO_WINDOW seconds keeps the chain alive.
  COMBO_WINDOW: 2.6,
  COMBO_MAX: 8,
  EXTRA_LIFE_EVERY: 25000,
  PEARL_VALUE: 25,
  GOLD_PEARL_VALUE: 100,
  CHEST_VALUE: 500,
  BOSS_VALUE: 2000,
  WAVE_CLEAR_BONUS: 250,
};

// Six sea creatures. hp grows a little every four dives; speed never does,
// so later dives stay fair — the player learns the patterns, not the dice.
TIDE.ENEMIES = {
  minnow: { hp: 1, speed: 96, radius: 10, points: 50, color: '#7fe7ff', glow: '#2fb7d9', pearls: 1 },
  jelly: { hp: 2, speed: 52, radius: 15, points: 100, color: '#ff9de2', glow: '#d94fb0', pearls: 1 },
  eel: { hp: 2, speed: 165, radius: 11, points: 150, color: '#b6ff7a', glow: '#6fc23a', pearls: 1 },
  crab: { hp: 7, speed: 40, radius: 21, points: 250, color: '#ffb347', glow: '#e07b1f', pearls: 2 },
  puffer: { hp: 3, speed: 62, radius: 15, points: 200, color: '#ffe066', glow: '#d9a400', pearls: 1 },
  squid: { hp: 3, speed: 88, radius: 13, points: 300, color: '#c9a7ff', glow: '#8a5cf6', pearls: 2 },
};

// Seven relics. duration 0 means the effect lands at once.
TIDE.RELIC = {
  rapid: { label: 'RAPID BUBBLES', color: '#7fe7ff', duration: 10 },
  spread: { label: 'TRIPLE SPREAD', color: '#ff9de2', duration: 12 },
  shield: { label: 'BUBBLE SHIELD', color: '#8affc1', duration: 16 },
  nova: { label: 'SONAR NOVA', color: '#ffe066', duration: 0 },
  life: { label: 'EXTRA LIFE', color: '#ff6b81', duration: 0 },
  magnet: { label: 'PEARL MAGNET', color: '#c9a7ff', duration: 12 },
  oxygen: { label: 'OXYGEN TANK', color: '#b6ff7a', duration: 0 },
};

// The Kraken, boss of dives 4, 8 and 12.
TIDE.BOSS = { hp: 110, hpPerBoss: 26, radius: 56, points: 2000, color: '#ff5d73', glow: '#c22a44' };

// Twelve fixed dives. depth in metres; current pushes sideways in px/s;
// whirl drops a whirlpool hazard; chest drops a shootable treasure chest.
// After dive 12 the sea keeps going: counts scale up, boss every 4th dive.
TIDE.WAVES = [
  { depth: 120, minnow: 8, jelly: 2, eel: 0, crab: 0, puffer: 0, squid: 0, current: 0, whirl: 0, chest: 0 },
  { depth: 260, minnow: 10, jelly: 4, eel: 2, crab: 0, puffer: 0, squid: 0, current: 18, whirl: 0, chest: 0 },
  { depth: 410, minnow: 10, jelly: 5, eel: 4, crab: 1, puffer: 2, squid: 0, current: -22, whirl: 0, chest: 1 },
  { depth: 580, minnow: 6, jelly: 4, eel: 3, crab: 1, puffer: 2, squid: 1, current: 0, whirl: 0, chest: 0 },
  { depth: 760, minnow: 12, jelly: 6, eel: 5, crab: 2, puffer: 3, squid: 1, current: 26, whirl: 0, chest: 0 },
  { depth: 940, minnow: 12, jelly: 6, eel: 6, crab: 2, puffer: 4, squid: 2, current: -30, whirl: 1, chest: 1 },
  { depth: 1130, minnow: 14, jelly: 7, eel: 7, crab: 3, puffer: 4, squid: 2, current: 20, whirl: 0, chest: 0 },
  { depth: 1330, minnow: 8, jelly: 6, eel: 5, crab: 3, puffer: 4, squid: 3, current: 0, whirl: 1, chest: 0 },
  { depth: 1540, minnow: 15, jelly: 8, eel: 8, crab: 4, puffer: 5, squid: 3, current: -26, whirl: 0, chest: 1 },
  { depth: 1760, minnow: 16, jelly: 8, eel: 9, crab: 4, puffer: 5, squid: 4, current: 32, whirl: 1, chest: 0 },
  { depth: 1990, minnow: 17, jelly: 9, eel: 10, crab: 5, puffer: 6, squid: 4, current: -20, whirl: 1, chest: 1 },
  { depth: 2240, minnow: 10, jelly: 8, eel: 7, crab: 5, puffer: 6, squid: 5, current: 0, whirl: 1, chest: 0 },
];

// Deep-sea palette: the darker the dive, the darker the water.
TIDE.PALETTE = {
  waterTop: ['#0a3a5c', '#083049', '#062741', '#052038', '#041a2e', '#031525'],
  waterBottom: ['#02101f', '#010d1a', '#010a14', '#010812', '#010610', '#01040d'],
  gold: '#ffd166',
  foam: '#cfeeff',
  danger: '#ff5d73',
};

