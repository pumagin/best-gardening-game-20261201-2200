// Sunpetal Acres — mouse and keyboard. Clicks are hit-tested against layout.js,
// so the input and the drawing can never disagree about where a button is.

import { CROPS, CROP_ORDER, TOOLS } from './config.js';
import {
  END_DAY_BUTTON, MUTE_BUTTON, PAUSE_BUTTON, WELL_CIRCLE, inCircle, inRect, seedRows,
  toolButtons,
} from './layout.js';

/**
 * Wires a canvas to a world and a small set of game callbacks:
 *  endDay() — close the day,  togglePause() — pause or resume,
 *  toggleMute() — sound on or off,  restart() — start a fresh year.
 * Exposes the mouse position (logical pixels) and the bed under it for the renderer.
 */
export class Input {
  constructor(canvas, world, game) {
    this.canvas = canvas;
    this.world = world;
    this.game = game;
    this.mouse = { x: -100, y: -100, inside: false };
    this.hoverPlot = -1;
    this.hoverSeed = null;
    this.hoverTool = null;
    this.down = false;

    canvas.addEventListener('mousemove', (e) => this.onMove(e));
    canvas.addEventListener('mouseleave', () => {
      this.mouse.inside = false;
      this.hoverPlot = -1;
    });
    canvas.addEventListener('mousedown', (e) => {
      this.down = true;
      this.onMove(e);
      this.onClick(e);
    });
    canvas.addEventListener('mouseup', () => { this.down = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('keydown', (e) => this.onKey(e));
  }

  /** Canvas pixels to the game's logical 1280x720 field. */
  toLogical(e) {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * 1280,
      y: ((e.clientY - r.top) / r.height) * 720,
    };
  }

  onMove(e) {
    const p = this.toLogical(e);
    this.mouse.x = p.x;
    this.mouse.y = p.y;
    this.mouse.inside = true;
    this.hoverPlot = this.world.plotAt(p.x, p.y);
    this.hoverSeed = null;
    for (const row of seedRows()) {
      if (inRect(row.rect, p.x, p.y)) this.hoverSeed = row.cropId;
    }
    this.hoverTool = null;
    for (const b of toolButtons()) {
      if (inRect(b.rect, p.x, p.y)) this.hoverTool = b.tool;
    }
  }

  onClick(e) {
    const p = this.toLogical(e);
    const world = this.world;
    if (this.game.screen !== 'play') {
      this.game.clickScreen(p.x, p.y);
      return;
    }
    if (world.summary) {
      this.game.dismissSummary();
      return;
    }
    // Right-panel buttons first.
    if (inRect(END_DAY_BUTTON, p.x, p.y)) { this.game.endDay(); return; }
    if (inRect(PAUSE_BUTTON, p.x, p.y)) { this.game.togglePause(); return; }
    if (inRect(MUTE_BUTTON, p.x, p.y)) { this.game.toggleMute(); return; }
    // The well refills the can.
    if (inCircle(WELL_CIRCLE, p.x, p.y)) { world.refillCan(); return; }
    // Seed rows: the Buy button buys, the row itself holds that seed.
    for (const row of seedRows()) {
      if (inRect(row.buyRect, p.x, p.y)) { world.buySeed(row.cropId); return; }
      if (inRect(row.rect, p.x, p.y)) {
        world.tool = row.cropId;
        world.selectedSeed = row.cropId;
        return;
      }
    }
    // Tool buttons.
    for (const b of toolButtons()) {
      if (inRect(b.rect, p.x, p.y)) {
        world.tool = b.tool;
        if (this.game.audio) this.game.audio.play('click');
        return;
      }
    }
    // A bed: the held tool does its work.
    const plot = world.plotAt(p.x, p.y);
    if (plot >= 0) {
      world.applyTool(plot);
    }
  }

  onKey(e) {
    const world = this.world;
    const k = e.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    if (k === 'm') { this.game.toggleMute(); return; }
    if (k === 'p' || k === 'escape') { this.game.togglePause(); return; }
    if (k === 'r') { this.game.restart(); return; }
    if (this.game.screen !== 'play' || world.summary) {
      if (k === 'enter') this.game.confirmScreen();
      return;
    }
    if (k === 'enter') { this.game.endDay(); return; }
    if (k >= '1' && k <= '4') {
      const cropId = CROP_ORDER[Number(k) - 1];
      world.tool = cropId;
      world.selectedSeed = cropId;
      return;
    }
    if (k === TOOLS.can.key) { world.tool = 'can'; return; }
    if (k === TOOLS.glove.key) { world.tool = 'glove'; return; }
    if (k === TOOLS.compost.key) { world.tool = 'compost'; return; }
  }
}
