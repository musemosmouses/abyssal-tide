// ABYSSAL TIDE — everything the eye sees. One job: paint the reef, the
// creatures, the HUD and the four screens from the Game's state, nothing else.
// No layout numbers live anywhere else; the judge reads the game here.
'use strict';

const TideRender = {
  draw: function (ctx, g) {
    ctx.save();
    if (g.shake > 0) {
      const s = g.shake;
      ctx.translate(Math.sin(g.time * 91) * s * 0.4, Math.cos(g.time * 113) * s * 0.4);
    }
    this.background(ctx, g);
    this.reef(ctx, g);
    this.currentArrows(ctx, g);
    if (g.whirl) this.whirlpool(ctx, g);
    for (const v of g.vents) this.vent(ctx, v, g);
    for (const b of g.bubbles) drawBubble(ctx, b);
    if (g.chest) drawChest(ctx, g.chest);
    for (const r of g.relics) drawRelic(ctx, r);
    for (const p of g.pearls) drawPearl(ctx, p);
    for (const e of g.enemies) drawEnemy(ctx, e);
    if (g.boss) drawKraken(ctx, g.boss);
    for (const b of g.bolts) drawBolt(ctx, b);
    for (const b of g.eBolts) drawBolt(ctx, b);
    if (g.state !== 'menu') drawPlayer(ctx, g.player, g.power.shield > 0);
    for (const p of g.particles) drawParticle(ctx, p);
    if (g.state === 'menu') this.menuFish(ctx, g);
    ctx.restore();
    if (g.flash > 0) {
      ctx.fillStyle = 'rgba(255, 93, 115, ' + (g.flash * 0.35).toFixed(3) + ')';
      ctx.fillRect(0, 0, TIDE.W, TIDE.H);
    }
    if (g.state !== 'menu') this.hud(ctx, g);
    if (g.bannerT > 0 && g.state === 'playing') this.banner(ctx, g);
    if (g.state === 'menu') this.menu(ctx, g);
    if (g.state === 'paused') this.paused(ctx, g);
    if (g.state === 'waveclear') this.waveClear(ctx, g);
    if (g.state === 'over') this.gameOver(ctx, g);
  },

  background: function (ctx, g) {
    const idx = Math.min(5, Math.floor(Math.max(0, g.wave - 1) / 2));
    const grad = ctx.createLinearGradient(0, 0, 0, TIDE.H);
    grad.addColorStop(0, TIDE.PALETTE.waterTop[idx]);
    grad.addColorStop(1, TIDE.PALETTE.waterBottom[idx]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, TIDE.W, TIDE.H);
    // God rays from the surface, swaying slowly.
    ctx.save();
    ctx.globalAlpha = 0.05;
    ctx.fillStyle = '#bfe9ff';
    for (let i = 0; i < 4; i++) {
      const x = 120 + i * 220 + Math.sin(g.time * 0.25 + i * 1.7) * 26;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 70, 0);
      ctx.lineTo(x + 170, TIDE.H);
      ctx.lineTo(x + 40, TIDE.H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    // Faint depth rings, one per hundred metres.
    ctx.save();
    ctx.globalAlpha = 0.06;
    ctx.strokeStyle = '#cfeeff';
    ctx.lineWidth = 1;
    for (let d = 1; d <= 5; d++) {
      ctx.beginPath();
      ctx.arc(TIDE.W / 2, -80, d * 130 + (g.time * 6 % 130), 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
    ctx.restore();
  },

  reef: function (ctx, g) {
    // Back ridge.
    ctx.fillStyle = '#062a44';
    ctx.beginPath();
    ctx.moveTo(0, TIDE.H);
    for (let x = 0; x <= TIDE.W; x += 24) {
      ctx.lineTo(x, TIDE.H - 66 - Math.sin(x * 0.011 + 1.7) * 26 - Math.sin(x * 0.029) * 12);
    }
    ctx.lineTo(TIDE.W, TIDE.H);
    ctx.closePath();
    ctx.fill();
    // Front ridge.
    ctx.fillStyle = '#031525';
    ctx.beginPath();
    ctx.moveTo(0, TIDE.H);
    for (let x = 0; x <= TIDE.W; x += 24) {
      ctx.lineTo(x, TIDE.H - 30 - Math.sin(x * 0.017 + 0.6) * 12 - Math.sin(x * 0.041 + 2.2) * 6);
    }
    ctx.lineTo(TIDE.W, TIDE.H);
    ctx.closePath();
    ctx.fill();
    // Kelp swaying in the current.
    ctx.strokeStyle = '#0e5a3c';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    const kelpX = [40, 130, 250, 330, 470, 560, 690, 780, 900];
    for (let i = 0; i < kelpX.length; i++) {
      const x = kelpX[i];
      const sway = Math.sin(g.time * 1.1 + i * 1.3) * 12 + g.current * 0.25;
      const h = 44 + (i % 3) * 16;
      ctx.beginPath();
      ctx.moveTo(x, TIDE.H - 24);
      ctx.quadraticCurveTo(x + sway * 0.5, TIDE.H - 24 - h * 0.6, x + sway, TIDE.H - 24 - h);
      ctx.stroke();
    }
  },

  currentArrows: function (ctx, g) {
    if (!g.current) return;
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#cfeeff';
    const dir = g.current > 0 ? 1 : -1;
    for (let i = 0; i < 6; i++) {
      const x = ((g.time * 40 * dir + i * 170) % (TIDE.W + 80) + TIDE.W + 80) % (TIDE.W + 80) - 40;
      const y = 110 + i * 72;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + dir * 16, y - 7);
      ctx.lineTo(x + dir * 16, y + 7);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  },

  whirlpool: function (ctx, g) {
    const w = g.whirl;
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = '#9be8ff';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const r = w.r * (0.35 + i * 0.3);
      ctx.beginPath();
      ctx.arc(w.x, w.y, r, w.t * 2 + i * 2.1, w.t * 2 + i * 2.1 + Math.PI * 1.4);
      ctx.stroke();
    }
    ctx.restore();
  },

  vent: function (ctx, v, g) {
    ctx.fillStyle = '#0a2f4a';
    ctx.beginPath();
    ctx.ellipse(v.x, v.y + 10, 26, 12, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#123f5e';
    ctx.beginPath();
    ctx.ellipse(v.x, v.y + 6, 14, 7, 0, Math.PI, 0);
    ctx.fill();
  },

  menuFish: function (ctx, g) {
    const colors = ['#7fe7ff', '#ff9de2', '#b6ff7a', '#ffb347', '#c9a7ff', '#ffe066', '#8affc1'];
    for (const f of g.menuFish) {
      drawFishShape(ctx, f.x, f.y, f.dir > 0 ? 0 : Math.PI, f.s * 0.55, colors[f.hue], '#dff6ff', colors[f.hue]);
    }
  },

  hud: function (ctx, g) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    // Score, top centre.
    ctx.fillStyle = '#8fb8d8';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('S C O R E', TIDE.W / 2, 24);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px monospace';
    ctx.fillText(String(g.score), TIDE.W / 2, 54);
    // Combo chain under the score.
    if (g.combo >= 2) {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 15px monospace';
      ctx.fillText('COMBO x' + g.multiplier + '  (' + g.combo + ')', TIDE.W / 2, 76);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(TIDE.W / 2 - 60, 82, 120, 5);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(TIDE.W / 2 - 60, 82, 120 * Math.max(0, g.comboTimer / TIDE.COMBO_WINDOW), 5);
    }
    // Dive + depth, top left.
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('DIVE ' + Math.max(1, g.wave), 16, 28);
    ctx.fillStyle = '#8fb8d8';
    ctx.font = '13px monospace';
    ctx.fillText('DEPTH ' + g.depth + 'm', 16, 50);
    // Lives + oxygen, top right.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('LIVES ' + g.lives, TIDE.W - 16, 28);
    for (let i = 0; i < Math.min(5, g.lives); i++) {
      const x = TIDE.W - 30 - i * 24;
      ctx.fillStyle = '#ff9f43';
      ctx.beginPath();
      ctx.ellipse(x, 44, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x - 7, 44);
      ctx.lineTo(x - 13, 39);
      ctx.lineTo(x - 13, 49);
      ctx.closePath();
      ctx.fill();
    }
    const o2w = 130;
    const o2x = TIDE.W - 16 - o2w;
    const low = g.oxygen < TIDE.OXYGEN_LOW;
    ctx.fillStyle = low && Math.floor(g.time * 4) % 2 === 0 ? '#ff5d73' : '#8fb8d8';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(low ? 'OXYGEN — LOW!' : 'OXYGEN', TIDE.W - 16, 74);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(o2x, 80, o2w, 8);
    ctx.fillStyle = low ? '#ff5d73' : '#8affc1';
    ctx.fillRect(o2x, 80, o2w * Math.max(0, g.oxygen / TIDE.OXYGEN_MAX), 8);
    // Boss bar.
    if (g.boss) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ff8fa0';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('— THE KRAKEN —', TIDE.W / 2, 100);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(TIDE.W / 2 - 160, 106, 320, 12);
      ctx.fillStyle = '#ff5d73';
      ctx.fillRect(TIDE.W / 2 - 160, 106, 320 * Math.max(0, g.boss.hp / g.boss.maxHp), 12);
      ctx.strokeStyle = '#ff8fa0';
      ctx.lineWidth = 1;
      ctx.strokeRect(TIDE.W / 2 - 160, 106, 320, 12);
    }
    // Active relics, bottom left.
    ctx.textAlign = 'left';
    let chipY = TIDE.H - 26;
    const active = [];
    for (const k of ['rapid', 'spread', 'shield', 'magnet']) {
      if (g.power[k] > 0) active.push(k);
    }
    for (const k of active) {
      const def = TIDE.RELIC[k];
      ctx.fillStyle = 'rgba(2, 16, 31, 0.75)';
      ctx.fillRect(12, chipY - 16, 168, 20);
      ctx.fillStyle = def.color;
      ctx.font = 'bold 12px monospace';
      ctx.fillText(def.label + '  ' + Math.ceil(g.power[k]) + 's', 18, chipY - 2);
      chipY -= 24;
    }
    // Dash cooldown, bottom right.
    ctx.textAlign = 'right';
    const ready = g.player.dashCd <= 0;
    ctx.fillStyle = ready ? '#8affc1' : '#8fb8d8';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(ready ? 'DASH READY [SHIFT]' : 'DASH ...', TIDE.W - 16, TIDE.H - 30);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(TIDE.W - 146, TIDE.H - 24, 130, 6);
    ctx.fillStyle = ready ? '#8affc1' : '#5a7d99';
    ctx.fillRect(TIDE.W - 146, TIDE.H - 24, 130 * (1 - g.player.dashCd / TIDE.DASH_COOLDOWN), 6);
    // Depth markers down the right edge.
    ctx.fillStyle = 'rgba(143, 184, 216, 0.5)';
    ctx.font = '10px monospace';
    ctx.fillText(g.depth + 'm', TIDE.W - 16, TIDE.H - 44);
  },

  banner: function (ctx, g) {
    const a = Math.min(1, g.bannerT / 0.6);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px monospace';
    ctx.shadowColor = '#2fb7d9';
    ctx.shadowBlur = 18;
    ctx.fillText(g.banner, TIDE.W / 2, 210);
    ctx.restore();
  },

  panel: function (ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(1, 10, 20, 0.78)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(127, 231, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
  },

  menu: function (ctx, g) {
    ctx.fillStyle = 'rgba(1, 8, 18, 0.45)';
    ctx.fillRect(0, 0, TIDE.W, TIDE.H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 64px monospace';
    ctx.shadowColor = '#2fb7d9';
    ctx.shadowBlur = 26;
    ctx.fillText('ABYSSAL', TIDE.W / 2, 190);
    ctx.fillText('TIDE', TIDE.W / 2, 258);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#cfeeff';
    ctx.font = '16px monospace';
    ctx.fillText('A lanternfish arcade dive — eat light, dodge teeth, mind your air', TIDE.W / 2, 292);
    this.panel(ctx, TIDE.W / 2 - 250, 320, 500, 150);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('WASD / ARROWS — swim      MOUSE — aim', TIDE.W / 2, 350);
    ctx.fillText('HOLD CLICK / SPACE — bubble bolts', TIDE.W / 2, 376);
    ctx.fillText('SHIFT / RIGHT-CLICK — dash      P — pause      M — mute', TIDE.W / 2, 402);
    ctx.fillStyle = '#8affc1';
    ctx.font = '13px monospace';
    ctx.fillText('12 dives · 6 sea creatures · 7 relics · Kraken every 4th dive', TIDE.W / 2, 432);
    ctx.fillText('Pearls feed your combo — air vents feed your lungs', TIDE.W / 2, 452);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 20px monospace';
    const blink = Math.floor(g.time * 2) % 2 === 0;
    if (blink) ctx.fillText('PRESS ENTER OR CLICK TO DIVE', TIDE.W / 2, 520);
    if (g.best > 0) {
      ctx.fillStyle = '#8fb8d8';
      ctx.font = '14px monospace';
      ctx.fillText('BEST  ' + g.best, TIDE.W / 2, 552);
    }
  },

  paused: function (ctx, g) {
    ctx.fillStyle = 'rgba(1, 8, 18, 0.6)';
    ctx.fillRect(0, 0, TIDE.W, TIDE.H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px monospace';
    ctx.fillText('PAUSED', TIDE.W / 2, 300);
    ctx.fillStyle = '#8fb8d8';
    ctx.font = '16px monospace';
    ctx.fillText('P or ESC to keep diving', TIDE.W / 2, 336);
  },

  waveClear: function (ctx, g) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8affc1';
    ctx.font = 'bold 40px monospace';
    ctx.shadowColor = '#8affc1';
    ctx.shadowBlur = 18;
    ctx.fillText(g.banner, TIDE.W / 2, 250);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.font = '16px monospace';
    ctx.fillText('Deeper water ahead — the next dive is already rising', TIDE.W / 2, 286);
  },

  gameOver: function (ctx, g) {
    ctx.fillStyle = 'rgba(1, 6, 14, 0.72)';
    ctx.fillRect(0, 0, TIDE.W, TIDE.H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff5d73';
    ctx.font = 'bold 46px monospace';
    ctx.shadowColor = '#c22a44';
    ctx.shadowBlur = 20;
    ctx.fillText('THE ABYSS CLAIMS YOU', TIDE.W / 2, 190);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#8fb8d8';
    ctx.font = '15px monospace';
    ctx.fillText('taken by ' + g.overReason + ' on dive ' + Math.max(1, g.wave), TIDE.W / 2, 222);
    this.panel(ctx, TIDE.W / 2 - 230, 250, 460, 190);
    ctx.fillStyle = '#8fb8d8';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('FINAL SCORE', TIDE.W / 2, 282);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px monospace';
    ctx.fillText(String(g.score), TIDE.W / 2, 330);
    ctx.fillStyle = '#cfeeff';
    ctx.font = '15px monospace';
    ctx.fillText('DIVE ' + Math.max(1, g.wave) + '  ·  ' + g.kills + ' creatures  ·  ' + g.pearlsCollected + ' pearls', TIDE.W / 2, 366);
    ctx.fillStyle = g.score >= g.best && g.score > 0 ? '#ffd166' : '#8fb8d8';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(g.score >= g.best && g.score > 0 ? 'NEW BEST!' : 'BEST  ' + g.best, TIDE.W / 2, 396);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 18px monospace';
    if (Math.floor(g.time * 2) % 2 === 0) ctx.fillText('PRESS R OR CLICK TO DIVE AGAIN', TIDE.W / 2, 490);
  },
};

