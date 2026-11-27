// AURORA COURIER — input. One clear job: turn keyboard and mouse into a
// small, honest control state the flight model reads every step.
// Keyboard: Up/W pitch up, Down/S pitch down, Right/D throttle up,
// Left/A throttle down, Space airbrake, P pause, M mute, R restart,
// Enter start / advance. Mouse: clicks on on-screen buttons.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set(); // edge-triggered keys, cleared each frame
    this.mouse = { x: 0, y: 0, clicked: false };
    this.canvas = canvas;
    this.onKey = (e) => {
      const gameKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '];
      if (gameKeys.includes(e.key)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.key);
      this.keys.add(e.key);
    };
    this.onKeyUp = (e) => this.keys.delete(e.key);
    this.onMouseMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - rect.left) * (this.canvas.width / rect.width);
      this.mouse.y = (e.clientY - rect.top) * (this.canvas.height / rect.height);
    };
    this.onMouseDown = (e) => {
      this.onMouseMove(e);
      this.mouse.clicked = true;
    };
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('keyup', this.onKeyUp);
    canvas.addEventListener('mousemove', this.onMouseMove);
    canvas.addEventListener('mousedown', this.onMouseDown);
  }

  down(...keys) {
    return keys.some((k) => this.keys.has(k));
  }

  // True once, on the frame the key went down.
  hit(...keys) {
    return keys.some((k) => this.pressed.has(k));
  }

  // Mouse click point, once per click; call endFrame after reading.
  click() {
    if (!this.mouse.clicked) return null;
    return { x: this.mouse.x, y: this.mouse.y };
  }

  // -1 (pitch down), 0, or +1 (pitch up) from the stick.
  pitch() {
    if (this.down('ArrowUp', 'w', 'W')) return 1;
    if (this.down('ArrowDown', 's', 'S')) return -1;
    return 0;
  }

  // -1 (throttle down), 0, or +1 (throttle up).
  throttle() {
    if (this.down('ArrowRight', 'd', 'D')) return 1;
    if (this.down('ArrowLeft', 'a', 'A')) return -1;
    return 0;
  }

  brake() {
    return this.down(' ');
  }

  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }
}
