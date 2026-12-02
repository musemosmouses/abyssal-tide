// ABYSSAL TIDE — keyboard + mouse. One job: turn raw device events into
// the small set of answers the game asks every frame: which way, where to
// aim, firing, dash, and the one-frame edge presses (pause, mute, restart).
'use strict';

const TideInput = {
  keys: {},
  pressed: {},
  mouse: { x: 480, y: 320, down: false },

  attach: function (canvas) {
    const self = this;
    window.addEventListener('keydown', function (e) {
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
      if (!e.repeat) self.pressed[e.code] = true;
      self.keys[e.code] = true;
    });
    window.addEventListener('keyup', function (e) {
      self.keys[e.code] = false;
    });
    window.addEventListener('blur', function () {
      self.keys = {};
      self.mouse.down = false;
    });
    canvas.addEventListener('mousemove', function (e) {
      const r = canvas.getBoundingClientRect();
      self.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      self.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    });
    canvas.addEventListener('mousedown', function (e) {
      if (e.button === 0) self.mouse.down = true;
      if (e.button === 0) self.pressed['MouseClick'] = true;
      if (e.button === 2) self.pressed['MouseRight'] = true;
      self.mouse.x = (e.clientX - canvas.getBoundingClientRect().left) * (canvas.width / canvas.getBoundingClientRect().width);
      self.mouse.y = (e.clientY - canvas.getBoundingClientRect().top) * (canvas.height / canvas.getBoundingClientRect().height);
    });
    window.addEventListener('mouseup', function (e) {
      if (e.button === 0) self.mouse.down = false;
    });
    canvas.addEventListener('contextmenu', function (e) {
      e.preventDefault();
    });
  },

  axisX: function () {
    let x = 0;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) x -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) x += 1;
    return x;
  },

  axisY: function () {
    let y = 0;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) y -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) y += 1;
    return y;
  },

  firing: function () {
    return this.mouse.down || !!this.keys['Space'];
  },

  dashKey: function () {
    return !!this.keys['ShiftLeft'] || !!this.keys['ShiftRight'];
  },

  // One-frame edge: true only on the frame the key went down.
  edge: function (code) {
    return !!this.pressed[code];
  },

  endFrame: function () {
    this.pressed = {};
  },
};

