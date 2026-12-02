// Sunpetal Acres — boot, the fixed-step loop, and the screens (title, play,
// pause, day summary, game over). In shot mode (?shot=name&seed=n) it stages one
// deterministic scene, draws a single frame, and stops: that is how the
// screenshots are taken, and the frame is what a real game looks like.

import { BEST_KEY, FIELD, STEP } from './config.js';
import { World } from './world.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = new Audio();
    this.muted = false;
    this.best = 0;
    try {
      this.best = Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
    } catch {
      this.best = 0;
    }
    this.screen = 'title';
    this.t = 0;
    this.last = 0;
    this.acc = 0;
    this.shot = null;

    const params = new URLSearchParams(window.location.search);
    const shotName = params.get('shot');
    if (shotName) {
      const seed = Number(params.get('seed') || 7) >>> 0;
      this.world = new World(seed);
      this.world.sound = (name) => this.audio.play(name);
      const staged = stageShot(shotName, this.world);
      this.screen = staged.screen;
      this.shot = shotName;
    } else {
      this.world = new World((Date.now() % 2147483647) >>> 0);
      this.world.sound = (name) => this.audio.play(name);
    }
    this.input = new Input(canvas, this.world, this);
    // A handle for automated play-tests: score, day, coins, and the world itself.
    window.__game = this;
  }

  /** The title screen's Start, the pause screen's Resume, the Enter key. */
  clickScreen() {
    if (this.screen === 'title') {
      this.audio.ensure();
      this.screen = 'play';
      this.audio.play('dawn');
    } else if (this.screen === 'pause') {
      this.screen = 'play';
    }
  }

  confirmScreen() {
    if (this.world.summary && !this.world.summary.final) {
      this.dismissSummary();
      return;
    }
    this.clickScreen();
  }

  dismissSummary() {
    if (this.world.summary && !this.world.summary.final) {
      this.world.summary = null;
      this.audio.play('click');
    }
  }

  /** Close the day early; the world writes its summary, shown until Enter. */
  endDay() {
    if (this.screen !== 'play' || this.world.summary || this.world.over) return;
    this.world.endDay();
    this.checkBest();
  }

  togglePause() {
    if (this.screen === 'play') this.screen = 'pause';
    else if (this.screen === 'pause') this.screen = 'play';
  }

  toggleMute() {
    this.muted = !this.muted;
    this.audio.muted = this.muted;
  }

  restart() {
    this.world.reset((Date.now() % 2147483647) >>> 0);
    this.screen = 'play';
    this.audio.ensure();
  }

  checkBest() {
    if (this.world.over && this.world.score() > this.best) {
      this.best = this.world.score();
      try {
        window.localStorage.setItem(BEST_KEY, String(this.best));
      } catch {
        // Private mode or no storage: the best score simply does not persist.
      }
    }
  }

  /** One fixed simulation step. */
  update(dt) {
    this.t += dt;
    if (this.screen === 'play') this.world.step(dt);
  }

  /** Draw one frame at animation time `t`. */
  render() {
    const canvas = this.canvas;
    this.ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
    this.ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    draw(this.ctx, this.world, this, this.input, this.t);
    canvas.style.cursor = this.screen === 'play' && !this.world.summary ? 'none' : 'default';
  }

  /** The animation loop: fixed steps, then one draw. */
  loop(now) {
    const dt = Math.min(0.1, (now - this.last) / 1000 || 0);
    this.last = now;
    this.acc += dt;
    while (this.acc >= STEP) {
      this.update(STEP);
      this.acc -= STEP;
    }
    this.render();
    requestAnimationFrame((t) => this.loop(t));
  }

  start() {
    if (this.shot) {
      // A screenshot scene: one deterministic frame, then stop.
      this.t = 1.234;
      this.render();
      window.__shotReady = true;
      return;
    }
    this.last = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }
}

const canvas = document.getElementById('game');
const game = new Game(canvas);
game.start();
