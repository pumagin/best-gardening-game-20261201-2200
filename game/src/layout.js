// Sunpetal Acres — where every clickable thing sits, in logical 1280x720 pixels.
// input.js hit-tests against these rects; render.js draws them. One source of truth.

import { CROP_ORDER, WELL } from './config.js';

export const TOP_BAR = { x: 0, y: 0, w: 1280, h: 72 };
export const LEFT_BAR = { x: 8, y: 80, w: 188, h: 552 };
export const RIGHT_BAR = { x: 1062, y: 80, w: 210, h: 552 };
export const BOTTOM_BAR = { x: 0, y: 640, w: 1280, h: 80 };

/** The season calendar: one cell per day of the year, centred in the top bar. */
export function calendarRect() {
  const cell = 26;
  const gap = 3;
  const total = 20 * cell + 19 * gap;
  return { x: Math.round((1280 - total) / 2), y: 20, cell, gap };
}

/** The three tool buttons stacked in the left panel. */
export function toolButtons() {
  const ids = ['can', 'glove', 'compost'];
  return ids.map((id, i) => ({
    tool: id,
    rect: { x: LEFT_BAR.x + 8, y: 112 + i * 52, w: LEFT_BAR.w - 16, h: 44 },
  }));
}

/** One row per seed in the left panel: click the row to hold that seed, the Buy button to buy one. */
export function seedRows() {
  return CROP_ORDER.map((cropId, i) => {
    const rect = { x: LEFT_BAR.x + 8, y: 296 + i * 76, w: LEFT_BAR.w - 16, h: 68 };
    return {
      cropId,
      rect,
      buyRect: { x: rect.x + rect.w - 64, y: rect.y + 36, w: 56, h: 24 },
    };
  });
}

/** The season card and the harvest ledger in the right panel. */
export const SEASON_CARD = { x: RIGHT_BAR.x + 8, y: 112, w: RIGHT_BAR.w - 16, h: 96 };
export const LEDGER = { x: RIGHT_BAR.x + 8, y: 232, w: RIGHT_BAR.w - 16, h: 190 };

/** End Day, Pause and Mute buttons in the right panel. */
export const END_DAY_BUTTON = { x: RIGHT_BAR.x + 8, y: 448, w: RIGHT_BAR.w - 16, h: 44 };
export const PAUSE_BUTTON = { x: RIGHT_BAR.x + 8, y: 500, w: 96, h: 34 };
export const MUTE_BUTTON = { x: RIGHT_BAR.x + 110, y: 500, w: 94, h: 34 };

/** The well, drawn in the garden's lower corner; click it to refill the can. */
export const WELL_CIRCLE = { x: WELL.x, y: WELL.y, r: WELL.r };

/** The gardener stands in the bottom bar, holding the current tool. */
export const GARDENER = { x: 24, y: 652, w: 64, h: 56 };

export function inRect(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

export function inCircle(circle, x, y) {
  const dx = x - circle.x;
  const dy = y - circle.y;
  return dx * dx + dy * dy <= circle.r * circle.r;
}
