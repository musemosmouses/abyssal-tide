// ABYSSAL TIDE — bootstrap. One job: wire the canvas, run the frame loop,
// and stage the four deterministic screenshot modes (?shot=menu|play|boss|over).
// A shot mode runs the fixed-step sim, paints one frame and stops, so the
// same seed always renders the same pixels.
'use strict';

(function () {
  const params = new URLSearchParams(location.search);
  const seed = parseInt(params.get('seed') || String(TIDE.SEED), 10) || TIDE.SEED;
  const shot = params.get('shot') || '';
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const game = new Game(seed);
  TideInput.attach(canvas);
  window.__tide = game;

  if (shot) {
    game.stageShot(shot);
    TideRender.draw(ctx, game);
    document.title = 'ABYSSAL TIDE — ' + shot;
    window.__shotReady = true;
    return;
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    game.update(dt);
    TideRender.draw(ctx, game);
    TideInput.endFrame();
    requestAnimationFrame(loop);
  }
  canvas.addEventListener('mousedown', function () { TideAudio.ensure(); });
  window.addEventListener('keydown', function () { TideAudio.ensure(); }, { once: true });
  requestAnimationFrame(loop);
})();

