// ABYSSAL TIDE — the things that swim, float and burst. One job: make every
// entity, move it for one frame, and draw it. The Game in game.js owns the
// lists and the rules; this file owns the shapes and the per-kind behaviour.
'use strict';

function makePlayer(x, y) {
  return {
    kind: 'player', x: x, y: y, vx: 0, vy: 0, radius: TIDE.PLAYER_RADIUS,
    angle: 0, fireCd: 0, dashT: 0, dashCd: 0, iframes: 0, alive: true, swim: 0,
  };
}

function makeBolt(x, y, angle, friendly) {
  return {
    kind: 'bolt', x: x, y: y, angle: angle, friendly: friendly,
    vx: Math.cos(angle) * TIDE.BULLET_SPEED,
    vy: Math.sin(angle) * TIDE.BULLET_SPEED,
    radius: TIDE.BULLET_RADIUS, life: 1.6, damage: 1,
  };
}

function makeEnemy(kind, x, y, wave) {
  const d = TIDE.ENEMIES[kind];
  const tough = kind === 'crab' || kind === 'puffer' ? Math.floor(wave / 4) : 0;
  const hp = d.hp + tough;
  return {
    kind: kind, x: x, y: y, vx: 0, vy: 0, hp: hp, maxHp: hp,
    radius: d.radius, points: d.points, pearls: d.pearls,
    t: Math.random() * 0, phase: (x * 0.013 + y * 0.017) % 6.28,
    shootCd: 1.6 + ((x + y) % 1.5), flash: 0, inflate: 0, state: 0,
  };
}

function makePearl(x, y, value, gold) {
  return {
    kind: 'pearl', x: x, y: y, vx: 0, vy: -14, value: value, gold: gold,
    radius: gold ? 9 : 6, t: 0, magnet: false,
  };
}

function makeRelic(kind, x, y) {
  return {
    kind: 'relic', relic: kind, x: x, y: y, vx: 0, vy: 22,
    radius: 14, t: 0, life: 14,
  };
}

function makeParticle(x, y, color, count, speed, life, size) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.35;
    out.push({
      kind: 'particle', x: x, y: y,
      vx: Math.cos(a) * speed * (0.4 + 0.6 * ((i * 37) % 10) / 10),
      vy: Math.sin(a) * speed * (0.4 + 0.6 * ((i * 53) % 10) / 10),
      color: color, life: life * (0.6 + 0.4 * ((i * 29) % 10) / 10),
      maxLife: life, size: size,
    });
  }
  return out;
}

function makeBubble(x, y, big) {
  return {
    kind: 'bubble', x: x, y: y, vy: big ? -70 : -38, radius: big ? 7 : 3.5,
    t: 0, wobble: (x % 7) * 0.9,
  };
}

function makeVent(x) {
  return { kind: 'vent', x: x, y: TIDE.H - 26, t: (x % 5) * 0.7, spew: 0 };
}

function makeChest(x, y) {
  return { kind: 'chest', x: x, y: y, hp: 5, maxHp: 5, radius: 22, opened: false, t: 0 };
}

function makeKraken(wave) {
  const hp = TIDE.BOSS.hp + (wave / 4 - 1) * TIDE.BOSS.hpPerBoss;
  return {
    kind: 'kraken', x: TIDE.W / 2, y: 175, vx: 0, vy: 0,
    hp: hp, maxHp: hp, radius: TIDE.BOSS.radius,
    t: 0, shootCd: 2.2, spawnCd: 4.5, chargeCd: 6, state: 'drift',
    chargeT: 0, flash: 0, tx: 0, ty: 0,
  };
}

// ------------------------------------------------------------------ update

function updateEnemy(e, dt, g) {
  const p = g.player;
  const dx = p.x - e.x;
  const dy = p.y - e.y;
  const dist = Math.hypot(dx, dy) || 1;
  const d = TIDE.ENEMIES[e.kind];
  e.t += dt;
  if (e.flash > 0) e.flash -= dt;
  const wob = Math.sin(e.t * 3 + e.phase);
  if (e.kind === 'minnow') {
    e.vx += (dx / dist) * 260 * dt;
    e.vy += (dy / dist) * 260 * dt;
    const sp = Math.hypot(e.vx, e.vy) || 1;
    const cap = d.speed;
    if (sp > cap) { e.vx *= cap / sp; e.vy *= cap / sp; }
  } else if (e.kind === 'jelly') {
    e.vx = (dx / dist) * d.speed * 0.7;
    e.vy = (dy / dist) * d.speed * 0.7 + wob * 46;
    e.shootCd -= dt;
    if (e.shootCd <= 0 && dist < 420) {
      e.shootCd = 2.6;
      g.spawnEnemyBolt(e.x, e.y, Math.atan2(dy, dx), 150);
    }
  } else if (e.kind === 'eel') {
    const lunge = Math.sin(e.t * 2.1 + e.phase) > 0.55 ? 1.7 : 0.8;
    e.vx = (dx / dist) * d.speed * lunge;
    e.vy = (dy / dist) * d.speed * lunge * 0.5 + wob * 70;
  } else if (e.kind === 'crab') {
    e.vx = (dx / dist) * d.speed;
    e.vy = (dy / dist) * d.speed * 0.6;
    e.vx += wob * 8;
  } else if (e.kind === 'puffer') {
    e.inflate = dist < 130 ? Math.min(1, e.inflate + dt * 2) : Math.max(0, e.inflate - dt);
    e.vx = (dx / dist) * d.speed * (1 - e.inflate * 0.5);
    e.vy = (dy / dist) * d.speed * (1 - e.inflate * 0.5);
  } else if (e.kind === 'squid') {
    if (dist < 170) {
      e.vx = (-dx / dist) * d.speed * 1.4;
      e.vy = (-dy / dist) * d.speed * 1.4;
    } else if (dist > 330) {
      e.vx = (dx / dist) * d.speed;
      e.vy = (dy / dist) * d.speed;
    } else {
      e.vx = wob * 60;
      e.vy = Math.cos(e.t * 2 + e.phase) * 40;
    }
    e.shootCd -= dt;
    if (e.shootCd <= 0 && dist < 460) {
      e.shootCd = 2.2;
      g.spawnEnemyBolt(e.x, e.y, Math.atan2(dy, dx) - 0.12, 170);
      g.spawnEnemyBolt(e.x, e.y, Math.atan2(dy, dx) + 0.12, 170);
    }
  }
  e.x += e.vx * dt + g.current * dt * 0.4;
  e.y += e.vy * dt;
  e.x = Math.max(e.radius, Math.min(TIDE.W - e.radius, e.x));
  e.y = Math.max(e.radius + 56, Math.min(TIDE.H - e.radius - 30, e.y));
}

function updateKraken(b, dt, g) {
  const p = g.player;
  const dx = p.x - b.x;
  const dy = p.y - b.y;
  const dist = Math.hypot(dx, dy) || 1;
  b.t += dt;
  if (b.flash > 0) b.flash -= dt;
  b.shootCd -= dt;
  b.spawnCd -= dt;
  b.chargeCd -= dt;
  if (b.state === 'charge') {
    b.chargeT -= dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.chargeT <= 0) b.state = 'drift';
  } else {
    b.x += Math.sin(b.t * 0.9) * 46 * dt + (dx / dist) * 14 * dt;
    b.y += Math.cos(b.t * 0.7) * 22 * dt;
    if (b.chargeCd <= 0 && dist > 200) {
      b.state = 'charge';
      b.chargeT = 0.55;
      b.chargeCd = 7.5;
      b.vx = (dx / dist) * 430;
      b.vy = (dy / dist) * 430;
      TideAudio.roar();
    }
  }
  if (b.shootCd <= 0) {
    b.shootCd = 2.4;
    for (let i = -1; i <= 1; i++) {
      g.spawnEnemyBolt(b.x, b.y + 30, Math.atan2(dy, dx) + i * 0.22, 190);
    }
    g.burst(b.x, b.y + 30, '#8a5cf6', 8, 90, 0.5, 3);
  }
  if (b.spawnCd <= 0) {
    b.spawnCd = 5.5;
    g.spawnMinion(b.x - 40, b.y + 40);
    g.spawnMinion(b.x + 40, b.y + 40);
  }
  b.x = Math.max(b.radius, Math.min(TIDE.W - b.radius, b.x));
  b.y = Math.max(150, Math.min(TIDE.H - 200, b.y));
}

// ------------------------------------------------------------------ draw

function glowOn(ctx, color, blur) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

function drawFishShape(ctx, x, y, angle, size, body, belly, glow) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  glowOn(ctx, glow, 14);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0, size, size * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(-size * 0.1, size * 0.28, size * 0.7, size * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-size * 0.85, 0);
  ctx.lineTo(-size * 1.5, -size * 0.55);
  ctx.lineTo(-size * 1.5, size * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#06121f';
  ctx.beginPath();
  ctx.arc(size * 0.45, -size * 0.16, size * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(size * 0.5, -size * 0.2, size * 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, p, shieldOn) {
  // Lantern stalk + glow.
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(6, -6);
  ctx.quadraticCurveTo(14, -16, 20, -12);
  ctx.stroke();
  glowOn(ctx, '#ffd166', 18);
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(21, -12, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (p.iframes > 0 && Math.floor(p.iframes * 12) % 2 === 0) return;
  drawFishShape(ctx, p.x, p.y, p.angle, 15, '#ff9f43', '#ffd166', '#ff9f43');
  if (shieldOn) {
    glowOn(ctx, '#8affc1', 16);
    ctx.strokeStyle = 'rgba(138, 255, 193, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
}

function drawEnemy(ctx, e) {
  const d = TIDE.ENEMIES[e.kind];
  const flash = e.flash > 0;
  const body = flash ? '#ffffff' : d.color;
  if (e.kind === 'minnow') {
    const a = Math.atan2(e.vy, e.vx);
    drawFishShape(ctx, e.x, e.y, a, 11, body, '#dff6ff', d.glow);
  } else if (e.kind === 'jelly') {
    const wob = Math.sin(e.t * 4 + e.phase) * 3;
    glowOn(ctx, d.glow, 16);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(e.x, e.y - wob, e.radius, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = body;
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(e.x + i * 5, e.y + 2);
      ctx.quadraticCurveTo(e.x + i * 5 + wob, e.y + 14, e.x + i * 5, e.y + 22 + Math.sin(e.t * 5 + i) * 3);
      ctx.stroke();
    }
  } else if (e.kind === 'eel') {
    const a = Math.atan2(e.vy, e.vx);
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(a);
    glowOn(ctx, d.glow, 12);
    ctx.strokeStyle = body;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    for (let i = 0; i <= 4; i++) {
      ctx.lineTo(-22 + i * 11, Math.sin(e.t * 6 + i * 1.4) * 7);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#06121f';
    ctx.beginPath();
    ctx.arc(20, -2, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (e.kind === 'crab') {
    glowOn(ctx, d.glow, 12);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(e.x, e.y, e.radius, e.radius * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#e07b1f';
    ctx.beginPath();
    ctx.arc(e.x - e.radius - 4, e.y - 6, 7, 0, Math.PI * 2);
    ctx.arc(e.x + e.radius + 4, e.y - 6, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#06121f';
    ctx.beginPath();
    ctx.arc(e.x - 7, e.y - 6, 2.6, 0, Math.PI * 2);
    ctx.arc(e.x + 7, e.y - 6, 2.6, 0, Math.PI * 2);
    ctx.fill();
    if (e.hp < e.maxHp) {
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(e.x - 18, e.y - e.radius - 10, 36, 4);
      ctx.fillStyle = '#ffb347';
      ctx.fillRect(e.x - 18, e.y - e.radius - 10, 36 * (e.hp / e.maxHp), 4);
    }
  } else if (e.kind === 'puffer') {
    const r = e.radius * (1 + e.inflate * 0.55);
    glowOn(ctx, d.glow, 14);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#d9a400';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + e.t;
      ctx.beginPath();
      ctx.moveTo(e.x + Math.cos(a) * r * 0.9, e.y + Math.sin(a) * r * 0.9);
      ctx.lineTo(e.x + Math.cos(a) * (r + 7), e.y + Math.sin(a) * (r + 7));
      ctx.stroke();
    }
    ctx.fillStyle = '#06121f';
    ctx.beginPath();
    ctx.arc(e.x - 4, e.y - 3, 2.4, 0, Math.PI * 2);
    ctx.arc(e.x + 5, e.y - 3, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'squid') {
    glowOn(ctx, d.glow, 14);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(e.x, e.y - e.radius - 6);
    ctx.quadraticCurveTo(e.x + e.radius, e.y - 4, e.x + e.radius * 0.7, e.y + 8);
    ctx.lineTo(e.x - e.radius * 0.7, e.y + 8);
    ctx.quadraticCurveTo(e.x - e.radius, e.y - 4, e.x, e.y - e.radius - 6);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = body;
    ctx.lineWidth = 2.5;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(e.x + i * 4, e.y + 8);
      ctx.quadraticCurveTo(e.x + i * 5, e.y + 18, e.x + i * 6 + Math.sin(e.t * 5 + i) * 3, e.y + 24);
      ctx.stroke();
    }
    ctx.fillStyle = '#06121f';
    ctx.beginPath();
    ctx.arc(e.x - 5, e.y - 2, 2.4, 0, Math.PI * 2);
    ctx.arc(e.x + 5, e.y - 2, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawKraken(ctx, b) {
  const flash = b.flash > 0;
  const body = flash ? '#ffffff' : TIDE.BOSS.color;
  const sway = Math.sin(b.t * 2.2);
  glowOn(ctx, TIDE.BOSS.glow, 26);
  ctx.strokeStyle = body;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = (i - 3.5) * 0.34;
    const bx = b.x + Math.sin(a) * 30;
    const by = b.y + 34;
    const tipX = bx + Math.sin(a * 1.6 + b.t * 2 + i) * 26 + sway * 8;
    const tipY = by + 52 + Math.cos(b.t * 1.7 + i) * 8;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(bx + Math.sin(a) * 22, by + 30, tipX, tipY);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  glowOn(ctx, TIDE.BOSS.glow, 22);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(b.x, b.y - b.radius - 8);
  ctx.quadraticCurveTo(b.x + b.radius, b.y - b.radius * 0.4, b.x + b.radius * 0.8, b.y + 26);
  ctx.lineTo(b.x - b.radius * 0.8, b.y + 26);
  ctx.quadraticCurveTo(b.x - b.radius, b.y - b.radius * 0.4, b.x, b.y - b.radius - 8);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(b.x - 20, b.y - 8, 9, 0, Math.PI * 2);
  ctx.arc(b.x + 20, b.y - 8, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c22a44';
  ctx.beginPath();
  ctx.arc(b.x - 20, b.y - 8, 4.5, 0, Math.PI * 2);
  ctx.arc(b.x + 20, b.y - 8, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#06121f';
  ctx.beginPath();
  ctx.arc(b.x - 20, b.y - 8, 2, 0, Math.PI * 2);
  ctx.arc(b.x + 20, b.y - 8, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawBolt(ctx, b) {
  if (b.friendly) {
    glowOn(ctx, '#9be8ff', 10);
    ctx.fillStyle = '#dff6ff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(b.x - 1.5, b.y - 1.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    glowOn(ctx, '#ff5d73', 10);
    ctx.fillStyle = '#ff8fa0';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
}

function drawPearl(ctx, p) {
  const bob = Math.sin(p.t * 3) * 2;
  glowOn(ctx, p.gold ? '#ffd166' : '#9be8ff', 12);
  ctx.fillStyle = p.gold ? '#ffd166' : '#cfeeff';
  ctx.beginPath();
  ctx.arc(p.x, p.y + bob, p.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(p.x - 2, p.y + bob - 2, p.radius * 0.32, 0, Math.PI * 2);
  ctx.fill();
}

function drawRelic(ctx, r) {
  const def = TIDE.RELIC[r.relic];
  const pulse = 1 + Math.sin(r.t * 5) * 0.12;
  glowOn(ctx, def.color, 18);
  ctx.fillStyle = 'rgba(2, 16, 31, 0.85)';
  ctx.beginPath();
  ctx.arc(r.x, r.y, 15 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = def.color;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = def.color;
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const glyph = { rapid: '»', spread: '⁂', shield: '◯', nova: '✦', life: '+', magnet: '◎', oxygen: 'O' }[r.relic];
  ctx.fillText(glyph, r.x, r.y + 0.5);
}

function drawChest(ctx, c) {
  const bob = Math.sin(c.t * 2) * 2;
  glowOn(ctx, '#ffd166', 16);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(c.x - 18, c.y - 12 + bob, 36, 24);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(c.x - 18, c.y - 16 + bob, 36, 8);
  ctx.fillRect(c.x - 3, c.y - 16 + bob, 6, 12);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(c.x, c.y - 12 + bob, 3, 0, Math.PI * 2);
  ctx.fill();
  if (c.hp < c.maxHp) {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(c.x - 18, c.y - 26 + bob, 36, 4);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(c.x - 18, c.y - 26 + bob, 36 * (c.hp / c.maxHp), 4);
  }
}

function drawParticle(ctx, p) {
  ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawBubble(ctx, b) {
  ctx.strokeStyle = 'rgba(207, 238, 255, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(b.x + Math.sin(b.t * 2 + b.wobble) * 3, b.y, b.radius, 0, Math.PI * 2);
  ctx.stroke();
}

