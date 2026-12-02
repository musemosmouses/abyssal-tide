// ABYSSAL TIDE — dives and their spawn plans. One job: turn a dive number
// into the fixed table, the spawn queue, the current, the hazards, and the
// boss flag. After dive 12 the sea scales up on the same fixed pattern.
'use strict';

function waveDef(n) {
  if (n <= 12) return TIDE.WAVES[n - 1];
  const base = TIDE.WAVES[11];
  const extra = n - 12;
  return {
    depth: base.depth + extra * 220,
    minnow: base.minnow + extra * 2,
    jelly: base.jelly + extra,
    eel: base.eel + extra,
    crab: base.crab + Math.floor(extra / 2),
    puffer: base.puffer + Math.floor(extra / 2),
    squid: base.squid + Math.floor(extra / 2),
    current: extra % 2 === 0 ? 24 : -24,
    whirl: 1,
    chest: extra % 3 === 0 ? 1 : 0,
  };
}

function isBossWave(n) {
  return n % 4 === 0;
}

// A fixed spawn queue: kinds in a set order, gaps from the seeded rng.
// Same seed, same dive, same queue — mastery through repetition.
function buildSpawnQueue(wave, rng) {
  const def = waveDef(wave);
  const kinds = ['minnow', 'jelly', 'eel', 'crab', 'puffer', 'squid'];
  const queue = [];
  let t = 0.6;
  for (const kind of kinds) {
    const count = def[kind] || 0;
    for (let i = 0; i < count; i++) {
      queue.push({ kind: kind, at: t });
      t += rng.range(0.55, 1.5);
    }
  }
  // Interleave: shuffle the queue's order while keeping the timing spread.
  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    const tmp = queue[i];
    queue[i] = queue[j];
    queue[j] = tmp;
  }
  queue.sort(function (a, b) { return a.at - b.at; });
  return queue;
}

function spawnEdgePos(rng) {
  const edge = rng.int(0, 3);
  const m = 30;
  if (edge === 0) return { x: rng.range(m, TIDE.W - m), y: 70 };
  if (edge === 1) return { x: rng.range(m, TIDE.W - m), y: TIDE.H - 40 };
  if (edge === 2) return { x: m, y: rng.range(90, TIDE.H - 60) };
  return { x: TIDE.W - m, y: rng.range(90, TIDE.H - 60) };
}

function currentFor(wave) {
  return waveDef(wave).current;
}

function chestFor(wave) {
  return waveDef(wave).chest === 1;
}

function whirlFor(wave) {
  return waveDef(wave).whirl === 1;
}

