// ABYSSAL TIDE — the rules. One job: the state machine (menu, playing,
// paused, waveclear, over), scoring, combo, oxygen, lives, collisions, and
// the deterministic staged states the screenshot modes capture.
'use strict';

function Game(seed) {
  this.seed = seed || TIDE.SEED;
  this.rng = new Rng(this.seed);
  this.state = 'menu';
  this.time = 0;
  this.score = 0;
  this.best = 0;
  this.combo = 0;
  this.comboTimer = 0;
  this.multiplier = 1;
  this.lives = 3;
  this.wave = 0;
  this.depth = 0;
  this.oxygen = TIDE.OXYGEN_MAX;
  this.kills = 0;
  this.pearlsCollected = 0;
  this.shotsFired = 0;
  this.player = makePlayer(TIDE.W / 2, TIDE.H / 2);
  this.bolts = [];
  this.eBolts = [];
  this.enemies = [];
  this.pearls = [];
  this.relics = [];
  this.particles = [];
  this.bubbles = [];
  this.vents = [makeVent(140), makeVent(480), makeVent(820)];
  this.chest = null;
  this.boss = null;
  this.spawnQueue = [];
  this.spawnTimer = 0;
  this.waveClearTimer = 0;
  this.banner = '';
  this.bannerT = 0;
  this.power = { rapid: 0, spread: 0, shield: 0, magnet: 0 };
  this.shake = 0;
  this.flash = 0;
  this.current = 0;
  this.whirl = null;
  this.nextExtraLifeAt = TIDE.EXTRA_LIFE_EVERY;
  this.overReason = '';
  this.overT = 0;
  this.bot = null;
  this.menuFish = [];
  for (let i = 0; i < 7; i++) {
    this.menuFish.push({
      x: this.rng.range(0, TIDE.W), y: this.rng.range(90, TIDE.H - 90),
      s: this.rng.range(16, 42), sp: this.rng.range(14, 34),
      dir: i % 2 === 0 ? 1 : -1, hue: i,
    });
  }
}

Game.prototype.startGame = function () {
  this.score = 0;
  this.combo = 0;
  this.comboTimer = 0;
  this.multiplier = 1;
  this.lives = 3;
  this.oxygen = TIDE.OXYGEN_MAX;
  this.kills = 0;
  this.pearlsCollected = 0;
  this.shotsFired = 0;
  this.player = makePlayer(TIDE.W / 2, TIDE.H / 2);
  this.bolts = [];
  this.eBolts = [];
  this.enemies = [];
  this.pearls = [];
  this.relics = [];
  this.particles = [];
  this.boss = null;
  this.chest = null;
  this.power = { rapid: 0, spread: 0, shield: 0, magnet: 0 };
  this.nextExtraLifeAt = TIDE.EXTRA_LIFE_EVERY;
  this.overReason = '';
  this.overT = 0;
  this.state = 'playing';
  this.startWave(1);
};

Game.prototype.startWave = function (n) {
  this.wave = n;
  this.state = 'playing';
  this.waveClearTimer = 0;
  // Dive-in protection: two seconds to read the reef before anything bites.
  this.player.iframes = Math.max(this.player.iframes, 2);
  const def = waveDef(n);
  this.depth = def.depth;
  this.spawnQueue = buildSpawnQueue(n, this.rng);
  this.spawnTimer = 0;
  this.current = currentFor(n);
  this.whirl = whirlFor(n) ? { x: TIDE.W * 0.7, y: TIDE.H * 0.42, r: 92, t: 0 } : null;
  this.chest = chestFor(n) ? makeChest(this.rng.range(220, 740), this.rng.range(130, 300)) : null;
  this.boss = null;
  if (isBossWave(n)) {
    this.boss = makeKraken(n);
    this.banner = 'THE KRAKEN WAKES — DIVE ' + n;
    TideAudio.roar();
  } else {
    this.banner = 'DIVE ' + n + '  —  ' + def.depth + 'm';
    TideAudio.jingle();
  }
  this.bannerT = 2.4;
};

Game.prototype.addScore = function (n) {
  this.score += n;
  while (this.score >= this.nextExtraLifeAt) {
    this.nextExtraLifeAt += TIDE.EXTRA_LIFE_EVERY;
    if (this.lives < 5) {
      this.lives++;
      this.banner = 'EXTRA LIFE!';
      this.bannerT = 1.6;
      TideAudio.power();
    }
  }
};

Game.prototype.burst = function (x, y, color, count, speed, life, size) {
  const parts = makeParticle(x, y, color, count, speed, life, size);
  for (const p of parts) this.particles.push(p);
};

Game.prototype.spawnEnemyBolt = function (x, y, angle, speed) {
  this.eBolts.push({
    kind: 'bolt', x: x, y: y, angle: angle, friendly: false,
    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    radius: 6, life: 4, damage: 1,
  });
};

Game.prototype.spawnMinion = function (x, y) {
  this.enemies.push(makeEnemy('minnow', x, y, this.wave));
};

Game.prototype.spawnPearls = function (x, y, count) {
  for (let i = 0; i < count; i++) {
    const gold = this.rng.chance(0.08);
    this.pearls.push(makePearl(
      x + this.rng.range(-26, 26), y + this.rng.range(-18, 18),
      gold ? TIDE.GOLD_PEARL_VALUE : TIDE.PEARL_VALUE, gold));
  }
};

Game.prototype.dropRelic = function (x, y) {
  const roll = this.rng.next();
  let kind = 'rapid';
  if (roll < 0.2) kind = 'rapid';
  else if (roll < 0.4) kind = 'spread';
  else if (roll < 0.55) kind = 'shield';
  else if (roll < 0.68) kind = 'magnet';
  else if (roll < 0.8) kind = 'oxygen';
  else if (roll < 0.92) kind = 'nova';
  else kind = 'life';
  this.relics.push(makeRelic(kind, x, y));
};

Game.prototype.applyRelic = function (kind) {
  if (kind === 'rapid') this.power.rapid = TIDE.RELIC.rapid.duration;
  else if (kind === 'spread') this.power.spread = TIDE.RELIC.spread.duration;
  else if (kind === 'shield') this.power.shield = TIDE.RELIC.shield.duration;
  else if (kind === 'magnet') this.power.magnet = TIDE.RELIC.magnet.duration;
  else if (kind === 'nova') {
    for (let j = this.enemies.length - 1; j >= 0; j--) this.killEnemy(this.enemies[j], j);
    if (this.boss) this.damageBoss(30);
    this.eBolts = [];
    this.flash = 0.4;
    TideAudio.boom();
  } else if (kind === 'life') {
    this.lives = Math.min(5, this.lives + 1);
  } else if (kind === 'oxygen') {
    this.oxygen = TIDE.OXYGEN_MAX;
  }
  this.banner = TIDE.RELIC[kind].label + '!';
  this.bannerT = 1.4;
  TideAudio.power();
};

Game.prototype.damageEnemy = function (e, index, dmg) {
  e.hp -= dmg;
  e.flash = 0.12;
  if (e.hp <= 0) this.killEnemy(e, index);
};

Game.prototype.killEnemy = function (e, index) {
  this.enemies.splice(index, 1);
  this.kills++;
  this.combo++;
  this.comboTimer = TIDE.COMBO_WINDOW;
  this.multiplier = Math.min(1 + Math.floor(this.combo / 5), TIDE.COMBO_MAX);
  this.addScore(e.points * this.multiplier);
  this.spawnPearls(e.x, e.y, e.pearls);
  if (this.rng.chance(0.1)) this.dropRelic(e.x, e.y);
  const d = TIDE.ENEMIES[e.kind];
  this.burst(e.x, e.y, d.color, e.kind === 'crab' ? 22 : 12, 150, 0.6, 3);
  if (e.kind === 'puffer') {
    TideAudio.boom();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      this.spawnEnemyBolt(e.x, e.y, a, 130);
    }
  } else if (e.kind === 'crab' || e.kind === 'squid') {
    TideAudio.boom();
  } else {
    TideAudio.pop();
  }
};

Game.prototype.damageBoss = function (dmg) {
  if (!this.boss) return;
  this.boss.hp -= dmg;
  this.boss.flash = 0.12;
  if (this.boss.hp <= 0) {
    const b = this.boss;
    this.boss = null;
    this.addScore(TIDE.BOSS_VALUE * this.multiplier);
    this.burst(b.x, b.y, TIDE.BOSS.color, 60, 260, 1.1, 4);
    this.burst(b.x, b.y, '#ffd166', 30, 200, 0.9, 3);
    this.spawnPearls(b.x, b.y, 6);
    this.dropRelic(b.x - 40, b.y);
    this.dropRelic(b.x + 40, b.y);
    this.shake = 18;
    this.flash = 0.5;
    TideAudio.boom();
    TideAudio.jingle();
  }
};

Game.prototype.damageChest = function () {
  if (!this.chest) return;
  this.chest.hp--;
  this.burst(this.chest.x, this.chest.y, '#ffd166', 6, 110, 0.4, 2.5);
  if (this.chest.hp <= 0) {
    const c = this.chest;
    this.chest = null;
    this.addScore(TIDE.CHEST_VALUE * this.multiplier);
    this.spawnPearls(c.x, c.y, 8);
    this.dropRelic(c.x, c.y - 30);
    this.burst(c.x, c.y, '#ffd166', 26, 200, 0.8, 3);
    TideAudio.gold();
  } else {
    TideAudio.pop();
  }
};

Game.prototype.hurtPlayer = function (reason) {
  const p = this.player;
  if (p.iframes > 0 || p.dashT > 0) return;
  if (this.power.shield > 0) {
    this.power.shield = 0;
    p.iframes = 1.5;
    this.burst(p.x, p.y, '#8affc1', 18, 180, 0.6, 3);
    TideAudio.boom();
    return;
  }
  this.lives--;
  this.combo = 0;
  this.multiplier = 1;
  p.iframes = 2;
  this.shake = 14;
  this.flash = 0.35;
  this.burst(p.x, p.y, '#ff5d73', 22, 220, 0.7, 3.5);
  TideAudio.hurt();
  if (this.lives <= 0) this.gameOver(reason);
};

Game.prototype.gameOver = function (reason) {
  this.state = 'over';
  this.overReason = reason || 'the deep';
  this.overT = 0;
  if (this.score > this.best) this.best = this.score;
  TideAudio.over();
};

// The bot that plays the deterministic screenshot sims: chase the nearest
// thing worth chasing, shoot the nearest threat, dash out of a crowd.
Game.prototype.botSteer = function () {
  const p = this.player;
  // Flee the nearest threat when it gets too close — the bot must survive
  // the sim, not trade hull for pearls.
  let threat = null;
  let threatD = 1e9;
  const nearest = function (x, y) {
    const d = Math.hypot(x - p.x, y - p.y);
    if (d < threatD) { threatD = d; threat = { x: x, y: y }; }
  };
  for (const e of this.enemies) nearest(e.x, e.y);
  if (this.boss) nearest(this.boss.x, this.boss.y);
  if (threat && threatD < 130) {
    const dx = p.x - threat.x;
    const dy = p.y - threat.y;
    const d = Math.hypot(dx, dy) || 1;
    return { ax: dx / d, ay: dy / d, aimX: threat.x, aimY: threat.y, firing: true, dash: threatD < 70 && this.player.dashCd <= 0 };
  }
  let target = null;
  let bestD = 1e9;
  const consider = function (x, y, w) {
    const d = Math.hypot(x - p.x, y - p.y) * w;
    if (d < bestD) { bestD = d; target = { x: x, y: y }; }
  };
  for (const e of this.enemies) consider(e.x, e.y, 1);
  if (this.boss) consider(this.boss.x, this.boss.y, 0.8);
  if (this.chest && !this.chest.opened) consider(this.chest.x, this.chest.y, 1.1);
  for (const r of this.pearls) consider(r.x, r.y, 1.6);
  if (this.oxygen < 40) {
    let bv = null;
    let bd = 1e9;
    for (const v of this.vents) {
      const d = Math.hypot(v.x - p.x, v.y - p.y);
      if (d < bd) { bd = d; bv = v; }
    }
    if (bv) target = { x: bv.x, y: bv.y - 70 };
  }
  let ax = 0;
  let ay = 0;
  if (target) {
    const dx = target.x - p.x;
    const dy = target.y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d > 30) { ax = dx / d; ay = dy / d; }
  }
  let aimX = p.x + 100;
  let aimY = p.y;
  let ad = 1e9;
  const aimAt = function (x, y) {
    const d = Math.hypot(x - p.x, y - p.y);
    if (d < ad) { ad = d; aimX = x; aimY = y; }
  };
  for (const e of this.enemies) aimAt(e.x, e.y);
  if (this.boss) aimAt(this.boss.x, this.boss.y);
  if (this.chest && !this.chest.opened) aimAt(this.chest.x, this.chest.y);
  return { ax: ax, ay: ay, aimX: aimX, aimY: aimY, firing: true, dash: ad < 90 && this.player.dashCd <= 0 };
};

Game.prototype.update = function (dt) {
  if (TideInput.edge('KeyM')) TideAudio.toggleMute();
  if (this.state === 'menu') {
    this.updateAmbient(dt);
    for (const f of this.menuFish) {
      f.x += f.sp * f.dir * dt;
      if (f.x > TIDE.W + 50) f.x = -50;
      if (f.x < -50) f.x = TIDE.W + 50;
    }
    if (TideInput.edge('Enter') || TideInput.edge('Space') || TideInput.edge('MouseClick')) {
      TideAudio.ensure();
      this.startGame();
    }
    return;
  }
  if (this.state === 'paused') {
    if (TideInput.edge('KeyP') || TideInput.edge('Escape') || TideInput.edge('Enter')) {
      this.state = 'playing';
    }
    return;
  }
  if (this.state === 'over') {
    this.overT += dt;
    this.updateAmbient(dt);
    if (this.overT > 0.8 && (TideInput.edge('KeyR') || TideInput.edge('Enter') || TideInput.edge('MouseClick'))) {
      this.startGame();
    }
    return;
  }
  if (this.state === 'waveclear') {
    this.updateAmbient(dt);
    this.waveClearTimer -= dt;
    if (this.waveClearTimer <= 0) this.startWave(this.wave + 1);
    return;
  }
  // Playing.
  if (TideInput.edge('KeyP') || TideInput.edge('Escape')) {
    this.state = 'paused';
    return;
  }
  this.time += dt;
  TideAudio.tick(dt);
  this.updateAmbient(dt);
  this.updatePlaying(dt);
};

Game.prototype.updateAmbient = function (dt) {
  for (const v of this.vents) {
    v.t += dt;
    v.spew -= dt;
    // Sparse columns: a bubble every half second per vent, capped, so the
    // water reads as water instead of a wall of rings.
    if (v.spew <= 0 && this.bubbles.length < 48) {
      v.spew = 0.5;
      const big = this.rng.chance(0.22);
      this.bubbles.push(makeBubble(v.x + this.rng.range(-9, 9), TIDE.H - 34, big));
    }
  }
  for (let i = this.bubbles.length - 1; i >= 0; i--) {
    const b = this.bubbles[i];
    b.t += dt;
    b.y += b.vy * dt;
    if (b.y < 58) this.bubbles.splice(i, 1);
  }
  for (let i = this.particles.length - 1; i >= 0; i--) {
    const p = this.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    if (p.life <= 0) this.particles.splice(i, 1);
  }
  if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 40);
  if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 1.4);
  if (this.bannerT > 0) this.bannerT -= dt;
};

Game.prototype.updatePlaying = function (dt) {
  const p = this.player;
  // Oxygen: the clock that is always ticking.
  this.oxygen -= TIDE.OXYGEN_DRAIN * dt;
  if (this.oxygen <= 0) {
    this.oxygen = 55;
    this.lives--;
    this.combo = 0;
    this.multiplier = 1;
    p.iframes = 2;
    this.shake = 12;
    TideAudio.hurt();
    if (this.lives <= 0) {
      this.gameOver('no air');
      return;
    }
  }
  // Input: bot in sims, human at the keyboard otherwise.
  let ax;
  let ay;
  let aimX;
  let aimY;
  let firing;
  let wantDash;
  if (this.bot) {
    const b = this.botSteer();
    ax = b.ax; ay = b.ay; aimX = b.aimX; aimY = b.aimY; firing = b.firing; wantDash = b.dash;
  } else {
    ax = TideInput.axisX();
    ay = TideInput.axisY();
    aimX = TideInput.mouse.x;
    aimY = TideInput.mouse.y;
    firing = TideInput.firing();
    wantDash = TideInput.edge('ShiftLeft') || TideInput.edge('ShiftRight') || TideInput.edge('MouseRight');
  }
  // Dash: a burst of bubbles toward the aim.
  p.dashCd = Math.max(0, p.dashCd - dt);
  if (wantDash && p.dashCd <= 0 && p.dashT <= 0) {
    p.dashT = TIDE.DASH_TIME;
    p.dashCd = TIDE.DASH_COOLDOWN;
    p.iframes = Math.max(p.iframes, TIDE.DASH_IFRAMES);
    const da = Math.atan2(aimY - p.y, aimX - p.x);
    p.vx = Math.cos(da) * TIDE.DASH_SPEED;
    p.vy = Math.sin(da) * TIDE.DASH_SPEED;
    this.burst(p.x, p.y, '#cfeeff', 10, 140, 0.4, 2.5);
  }
  if (p.dashT > 0) {
    p.dashT -= dt;
  } else {
    p.vx += ax * TIDE.PLAYER_ACCEL * dt;
    p.vy += ay * TIDE.PLAYER_ACCEL * dt;
    const drag = Math.exp(-TIDE.PLAYER_DRAG * dt);
    p.vx *= drag;
    p.vy *= drag;
    const sp = Math.hypot(p.vx, p.vy);
    if (sp > TIDE.PLAYER_SPEED) {
      p.vx *= TIDE.PLAYER_SPEED / sp;
      p.vy *= TIDE.PLAYER_SPEED / sp;
    }
  }
  p.x += (p.vx + this.current) * dt;
  p.y += p.vy * dt;
  // Whirlpool: drags everything toward its eye.
  if (this.whirl) {
    const w = this.whirl;
    w.t += dt;
    const dx = w.x - p.x;
    const dy = w.y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 240) {
      const pull = (1 - d / 240) * 150;
      p.x += (dx / d) * pull * dt + (-dy / d) * pull * 0.5 * dt;
      p.y += (dy / d) * pull * dt + (dx / d) * pull * 0.5 * dt;
    }
  }
  p.x = Math.max(p.radius, Math.min(TIDE.W - p.radius, p.x));
  p.y = Math.max(64, Math.min(TIDE.H - p.radius - 26, p.y));
  p.swim += dt;
  const targetAngle = Math.atan2(aimY - p.y, aimX - p.x);
  let da = targetAngle - p.angle;
  while (da > Math.PI) da -= Math.PI * 2;
  while (da < -Math.PI) da += Math.PI * 2;
  p.angle += da * Math.min(1, dt * 14);
  if (p.iframes > 0) p.iframes -= dt;
  // Fire bubble bolts.
  p.fireCd -= dt;
  if (firing && p.fireCd <= 0) {
    const base = Math.atan2(aimY - p.y, aimX - p.x);
    const angles = this.power.spread > 0 ? [base - 0.18, base, base + 0.18] : [base];
    for (const a of angles) {
      this.bolts.push(makeBolt(p.x + Math.cos(base) * 20, p.y + Math.sin(base) * 20, a, true));
    }
    p.fireCd = this.power.rapid > 0 ? TIDE.RAPID_INTERVAL : TIDE.FIRE_INTERVAL;
    this.shotsFired++;
    TideAudio.shoot();
  }
  // Power timers.
  for (const k of ['rapid', 'spread', 'shield', 'magnet']) {
    if (this.power[k] > 0) this.power[k] -= dt;
  }
  // Combo chain.
  if (this.comboTimer > 0) {
    this.comboTimer -= dt;
    if (this.comboTimer <= 0) {
      this.combo = 0;
      this.multiplier = 1;
    }
  }
  // Spawn queue.
  this.spawnTimer += dt;
  while (this.spawnQueue.length > 0 && this.spawnQueue[0].at <= this.spawnTimer) {
    const s = this.spawnQueue.shift();
    const pos = spawnEdgePos(this.rng);
    this.enemies.push(makeEnemy(s.kind, pos.x, pos.y, this.wave));
  }
  // Enemies.
  for (const e of this.enemies) {
    updateEnemy(e, dt, this);
    if (this.whirl) {
      const w = this.whirl;
      const dx = w.x - e.x;
      const dy = w.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 220) {
        const pull = (1 - d / 220) * 90;
        e.x += (dx / d) * pull * dt;
        e.y += (dy / d) * pull * dt;
      }
    }
  }
  if (this.boss) updateKraken(this.boss, dt, this);
  if (this.chest) this.chest.t += dt;
  // Bolts.
  for (let i = this.bolts.length - 1; i >= 0; i--) {
    const b = this.bolts[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < -20 || b.x > TIDE.W + 20 || b.y < 40 || b.y > TIDE.H + 20) {
      this.bolts.splice(i, 1);
    }
  }
  for (let i = this.eBolts.length - 1; i >= 0; i--) {
    const b = this.eBolts[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < -20 || b.x > TIDE.W + 20 || b.y < 40 || b.y > TIDE.H + 20) {
      this.eBolts.splice(i, 1);
    }
  }
  // Pearls: drift, magnet, collect.
  for (let i = this.pearls.length - 1; i >= 0; i--) {
    const r = this.pearls[i];
    r.t += dt;
    const dx = p.x - r.x;
    const dy = p.y - r.y;
    const d = Math.hypot(dx, dy) || 1;
    if (this.power.magnet > 0 || d < 80) {
      r.x += (dx / d) * 260 * dt;
      r.y += (dy / d) * 260 * dt;
    } else {
      r.y += r.vy * dt;
    }
    if (d < 30) {
      this.pearls.splice(i, 1);
      this.pearlsCollected++;
      this.addScore(r.value * this.multiplier);
      if (r.gold) TideAudio.gold();
      else TideAudio.pop();
      this.burst(r.x, r.y, r.gold ? '#ffd166' : '#9be8ff', 5, 80, 0.35, 2);
    }
  }
  // Relics: fall, expire, collect.
  for (let i = this.relics.length - 1; i >= 0; i--) {
    const r = this.relics[i];
    r.t += dt;
    r.life -= dt;
    r.y += r.vy * dt;
    if (r.life <= 0 || r.y > TIDE.H + 20) {
      this.relics.splice(i, 1);
      continue;
    }
    if (Math.hypot(p.x - r.x, p.y - r.y) < 30) {
      this.relics.splice(i, 1);
      this.applyRelic(r.relic);
    }
  }
  // Big air bubbles refill oxygen on touch.
  for (let i = this.bubbles.length - 1; i >= 0; i--) {
    const b = this.bubbles[i];
    if (b.radius >= 7 && Math.hypot(p.x - b.x, p.y - b.y) < 26) {
      this.bubbles.splice(i, 1);
      this.oxygen = Math.min(TIDE.OXYGEN_MAX, this.oxygen + TIDE.OXYGEN_BUBBLE);
      TideAudio.bubble();
      this.burst(b.x, b.y, '#cfeeff', 6, 90, 0.35, 2);
    }
  }
  // Collisions: bolts vs creatures, chest, boss.
  for (let i = this.bolts.length - 1; i >= 0; i--) {
    const b = this.bolts[i];
    let hit = false;
    for (let j = this.enemies.length - 1; j >= 0; j--) {
      const e = this.enemies[j];
      if (Math.hypot(b.x - e.x, b.y - e.y) < b.radius + e.radius) {
        hit = true;
        this.damageEnemy(e, j, b.damage);
        break;
      }
    }
    if (!hit && this.boss && Math.hypot(b.x - this.boss.x, b.y - this.boss.y) < b.radius + this.boss.radius) {
      hit = true;
      this.damageBoss(b.damage);
    }
    if (!hit && this.chest && !this.chest.opened && Math.hypot(b.x - this.chest.x, b.y - this.chest.y) < b.radius + this.chest.radius) {
      hit = true;
      this.damageChest();
    }
    if (hit) this.bolts.splice(i, 1);
  }
  // Collisions: enemy bolts and bodies vs the player.
  for (let i = this.eBolts.length - 1; i >= 0; i--) {
    const b = this.eBolts[i];
    if (Math.hypot(b.x - p.x, b.y - p.y) < b.radius + p.radius - 2) {
      this.eBolts.splice(i, 1);
      this.hurtPlayer('sting');
      if (this.state !== 'playing') return;
    }
  }
  for (const e of this.enemies) {
    if (Math.hypot(e.x - p.x, e.y - p.y) < e.radius + p.radius - 3) {
      this.hurtPlayer(e.kind);
      if (this.state !== 'playing') return;
      break;
    }
  }
  if (this.boss && Math.hypot(this.boss.x - p.x, this.boss.y - p.y) < this.boss.radius + p.radius - 6) {
    this.hurtPlayer('kraken');
    if (this.state !== 'playing') return;
  }
  // Dive clear: queue empty, reef empty, boss gone.
  if (this.spawnQueue.length === 0 && this.enemies.length === 0 && !this.boss) {
    const bonus = TIDE.WAVE_CLEAR_BONUS + this.wave * 50;
    this.addScore(bonus);
    this.banner = 'DIVE CLEAR!  +' + bonus;
    this.bannerT = 2.4;
    this.waveClearTimer = 2.4;
    this.state = 'waveclear';
    TideAudio.jingle();
  }
};

// Run the game forward in fixed 1/60 steps without a browser clock.
// The screenshot modes use this; the same seed always lands the same frame.
Game.prototype.simulate = function (seconds) {
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i++) this.update(1 / 60);
};

// Stage one of the four deterministic screenshot states.
Game.prototype.stageShot = function (mode) {
  if (mode === 'menu') {
    this.state = 'menu';
    this.time = 6;
    return;
  }
  if (mode === 'play') {
    this.startGame();
    this.bot = {};
    // Sim until we are mid-dive with a crowd on screen — never the clear
    // screen, never the first seconds before the reef fills up.
    let waited = 0;
    while (waited < 20 && !(this.state === 'playing' && this.wave >= 2 && this.enemies.length >= 4)) {
      this.simulate(0.5);
      waited += 0.5;
    }
    if (this.state !== 'playing') this.simulate(2.6);
    // Top the reef up so the frame shows a crowd, a relic and a chain.
    while (this.enemies.length < 8) {
      const pos = spawnEdgePos(this.rng);
      this.enemies.push(makeEnemy(this.rng.pick(['minnow', 'jelly', 'eel', 'puffer']), pos.x, pos.y, this.wave));
    }
    for (let i = 0; i < 6; i++) {
      this.pearls.push(makePearl(this.rng.range(200, 760), this.rng.range(150, 450), TIDE.PEARL_VALUE, false));
    }
    this.power.rapid = 6;
    this.power.spread = 8;
    this.combo = 6;
    this.multiplier = 2;
    this.comboTimer = 2.0;
    return;
  }
  if (mode === 'boss') {
    this.startGame();
    this.wave = 3;
    this.startWave(4);
    this.lives = 5;
    this.bot = {};
    this.simulate(5);
    if (this.state !== 'playing') {
      // The bot died anyway: restage the fight, same frame, same seed.
      this.state = 'playing';
      this.lives = 3;
      this.player = makePlayer(TIDE.W / 2, TIDE.H - 120);
      this.player.iframes = 2;
      if (!this.boss) this.boss = makeKraken(4);
      this.simulate(1.5);
    }
    while (this.enemies.length < 3) this.spawnMinion(this.rng.range(200, 760), 200);
    if (this.score < 3000) this.addScore(3000 - this.score);
    this.combo = 5;
    this.multiplier = 2;
    this.comboTimer = 2.0;
    this.power.spread = 6;
    return;
  }
  if (mode === 'over') {
    this.startGame();
    this.score = 8740;
    this.wave = 3;
    this.depth = 410;
    this.kills = 41;
    this.pearlsCollected = 63;
    this.lives = 1;
    this.player.iframes = 0;
    this.hurtPlayer('kraken');
    return;
  }
  this.state = 'menu';
};

