// ABYSSAL TIDE — seeded randomness. One job: every die roll in the game
// comes from here, so the same seed always plays the same dive.
'use strict';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function Rng(seed) {
  this.next = mulberry32(seed);
}

Rng.prototype.range = function (lo, hi) {
  return lo + this.next() * (hi - lo);
};

Rng.prototype.int = function (lo, hi) {
  return Math.floor(this.range(lo, hi + 1));
};

Rng.prototype.pick = function (arr) {
  return arr[Math.floor(this.next() * arr.length)];
};

Rng.prototype.chance = function (p) {
  return this.next() < p;
};

Rng.prototype.angle = function () {
  return this.next() * Math.PI * 2;
};

