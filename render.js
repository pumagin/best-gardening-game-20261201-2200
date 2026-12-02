// Sunpetal Acres — everything the player sees, drawn on one canvas from the
// world's state. No images: every plant, tool and face is drawn procedurally.

import {
  CROPS, CROP_ORDER, DAY_SECONDS, ECONOMY, FIELD, FONT, PALETTE, SEASONS, TOOLS,
} from './config.js';
import {
  BOTTOM_BAR, END_DAY_BUTTON, GARDENER, LEDGER, LEFT_BAR, MUTE_BUTTON, PAUSE_BUTTON,
  RIGHT_BAR, SEASON_CARD, TOP_BAR, WELL_CIRCLE, calendarRect, seedRows, toolButtons,
} from './layout.js';

const TAU = Math.PI * 2;

/** Round a rectangle path on `ctx`. */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight, align) {
  ctx.fillStyle = color || PALETTE.text;
  ctx.font = `${weight || ''} ${size}px ${FONT}`.trim();
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  if (title) {
    text(ctx, title, x + 12, y + 22, 13, PALETTE.muted, 'bold');
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 30);
    ctx.lineTo(x + w - 10, y + 30);
    ctx.stroke();
  }
}

/** A small leaf: an ellipse rotated by `angle`, centred at (x, y). */
function leaf(ctx, x, y, len, wid, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, wid / 2, len / 2, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** The crop in a bed, at growth stage 0..3, swaying gently with time `t`. */
function drawCrop(ctx, plot, rect, t) {
  const crop = CROPS[plot.crop];
  const cx = rect.x + rect.w / 2;
  const base = rect.y + rect.h - 18;
  const sway = Math.sin(t * 1.6 + rect.x * 0.05) * 2;
  const stage = plot.crop ? Math.min(3, Math.floor((plot.growth / crop.days) * 3)) : -1;
  if (plot.crop && plot.growth >= crop.days) {
    // A ripe crop glows, so the player spots it at a glance.
    ctx.save();
    ctx.globalAlpha = 0.25 + 0.1 * Math.sin(t * 3);
    ctx.fillStyle = '#fff7ae';
    ctx.beginPath();
    ctx.ellipse(cx, base - 34, 52, 40, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  if (stage === 0) {
    // Freshly sown seeds: three pale dots in a little mound, easy to spot.
    ctx.fillStyle = '#d9b380';
    for (const [dx, dy] of [[-14, -4], [0, -9], [14, -4]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, base + dy, 5, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(cx, base + 2, 26, 5, 0, 0, TAU);
    ctx.fill();
    return;
  }
  const stemH = stage === 1 ? 14 : stage === 2 ? 30 : 44;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, base);
  ctx.quadraticCurveTo(cx + sway, base - stemH / 2, cx + sway, base - stemH);
  ctx.stroke();
  if (stage === 1) {
    leaf(ctx, cx - 4, base - 8, 12, 7, -0.7, crop.leaf);
    leaf(ctx, cx + 4, base - 8, 12, 7, 0.7, crop.leaf);
    return;
  }
  leaf(ctx, cx - 8, base - 14, 20, 10, -0.8, crop.leaf);
  leaf(ctx, cx + 8, base - 16, 20, 10, 0.8, crop.leaf);
  leaf(ctx, cx - 6, base - 26, 18, 9, -0.5, crop.leaf);
  if (stage === 2) return;
  // Ripe fruit or flower, drawn per crop so each is recognisable at a glance.
  const topY = base - stemH;
  if (plot.crop === 'sunpetal') {
    ctx.fillStyle = crop.flower;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * TAU;
      ctx.beginPath();
      ctx.ellipse(cx + sway + Math.cos(a) * 11, topY + Math.sin(a) * 11, 8, 5, a, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = '#8a5a19';
    ctx.beginPath();
    ctx.arc(cx + sway, topY, 7, 0, TAU);
    ctx.fill();
  } else if (plot.crop === 'moonmelon') {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(cx + sway, base - 12, 20, 15, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#5d8a3a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx + sway, base - 12, 20, 15, 0, -0.6, 0.6);
    ctx.stroke();
  } else if (plot.crop === 'starberry') {
    for (const [dx, dy] of [[-12, -8], [10, -14], [0, -4]]) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(cx + sway + dx, base + dy, 7, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#ffd7e6';
      ctx.beginPath();
      ctx.arc(cx + sway + dx - 2, base + dy - 2, 2.5, 0, TAU);
      ctx.fill();
    }
  } else {
    // Frosturnip: a pale bulb half-buried, with frosty leaves.
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(cx + sway, base - 8, 13, 12, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#cfe8ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + sway - 8, base - 14);
    ctx.lineTo(cx + sway + 8, base - 14);
    ctx.stroke();
    leaf(ctx, cx - 6, base - 26, 16, 8, -0.6, '#cfe8ff');
    leaf(ctx, cx + 6, base - 26, 16, 8, 0.6, '#cfe8ff');
  }
}

/** One bed: soil, moisture, tired cracks, the crop, and the aphid on it. */
function drawBed(ctx, world, index, t, hovered) {
  const plot = world.plots[index];
  const r = world.plotRect(index);
  ctx.fillStyle = plot.fertile ? PALETTE.soil : PALETTE.soilTired;
  if (plot.water > 0) ctx.fillStyle = PALETTE.soilDark;
  ctx.strokeStyle = PALETTE.bedEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.stroke();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i += 1) {
    const y = r.y + (r.h / 4) * i;
    ctx.beginPath();
    ctx.moveTo(r.x + 12, y);
    ctx.lineTo(r.x + r.w - 12, y);
    ctx.stroke();
  }
  if (!plot.fertile) {
    ctx.strokeStyle = 'rgba(60,40,20,0.5)';
    ctx.beginPath();
    ctx.moveTo(r.x + 30, r.y + 14);
    ctx.lineTo(r.x + 52, r.y + 40);
    ctx.lineTo(r.x + 44, r.y + 66);
    ctx.moveTo(r.x + 110, r.y + 20);
    ctx.lineTo(r.x + 96, r.y + 52);
    ctx.stroke();
  }
  if (plot.crop) drawCrop(ctx, plot, r, t);
  // Moisture drops, top right.
  for (let i = 0; i < plot.water; i += 1) {
    ctx.fillStyle = PALETTE.water;
    ctx.beginPath();
    ctx.arc(r.x + r.w - 16 - i * 16, r.y + 16, 5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#bfe6ff';
    ctx.beginPath();
    ctx.arc(r.x + r.w - 18 - i * 16, r.y + 14, 2, 0, TAU);
    ctx.fill();
  }
  // The aphid: a dark bug with fluttering wings, sitting on the crop.
  if (plot.pest) {
    const bx = r.x + r.w / 2 + Math.sin(t * 6) * 3;
    const by = r.y + 34;
    const flap = Math.sin(t * 18) * 0.4;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.save();
    ctx.translate(bx, by - 6);
    ctx.rotate(-0.5 - flap);
    ctx.beginPath();
    ctx.ellipse(-6, 0, 7, 4, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(bx, by - 6);
    ctx.rotate(0.5 + flap);
    ctx.beginPath();
    ctx.ellipse(6, 0, 7, 4, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#2b2118';
    ctx.beginPath();
    ctx.ellipse(bx, by, 7, 5, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#e0487a';
    ctx.beginPath();
    ctx.arc(bx - 2, by - 1, 1.6, 0, TAU);
    ctx.arc(bx + 2, by - 1, 1.6, 0, TAU);
    ctx.fill();
  }
  if (hovered) {
    ctx.strokeStyle = '#fff2b0';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 14);
    ctx.stroke();
  }
}

/** The well in the garden's corner; click it to refill the can. */
function drawWell(ctx, world, t) {
  const w = WELL_CIRCLE;
  ctx.fillStyle = '#8a6f52';
  ctx.beginPath();
  ctx.arc(w.x, w.y, w.r + 4, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#3fa7e0';
  ctx.beginPath();
  ctx.arc(w.x, w.y, w.r - 2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.ellipse(w.x - 6, w.y - 6, 8, 4, -0.5, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#5f3d22';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(w.x, w.y, w.r - 2, 0, TAU);
  ctx.stroke();
  text(ctx, 'WELL', w.x, w.y + w.r + 16, 11, PALETTE.muted, 'bold', 'center');
  if (world.can < ECONOMY.canCapacity) {
    ctx.fillStyle = '#fff2b0';
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('click to refill', w.x, w.y - w.r - 8);
  }
}

/** The gardener in the bottom bar, holding the current tool. */
function drawGardener(ctx, world) {
  const g = GARDENER;
  const cx = g.x + g.w / 2;
  const base = g.y + g.h;
  // Body: green overalls.
  ctx.fillStyle = '#4d8a3f';
  roundRect(ctx, cx - 13, base - 30, 26, 30, 8);
  ctx.fill();
  // Head and straw hat.
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(cx, base - 38, 11, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#e8c25a';
  ctx.beginPath();
  ctx.ellipse(cx, base - 44, 18, 5, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#d9a83a';
  ctx.beginPath();
  ctx.arc(cx, base - 46, 10, Math.PI, 0);
  ctx.fill();
  // The held tool, in hand.
  const hx = cx + 18;
  const hy = base - 22;
  const tool = world.tool;
  if (tool === 'can') {
    ctx.fillStyle = '#3fa7e0';
    roundRect(ctx, hx, hy - 10, 18, 14, 4);
    ctx.fill();
    ctx.fillStyle = '#2b7fb8';
    ctx.fillRect(hx - 4, hy - 8, 6, 4);
    ctx.fillStyle = '#bfe6ff';
    ctx.beginPath();
    ctx.arc(hx + 20, hy - 4, 2, 0, TAU);
    ctx.arc(hx + 23, hy, 2, 0, TAU);
    ctx.fill();
  } else if (tool === 'glove') {
    ctx.fillStyle = '#a4713d';
    ctx.beginPath();
    ctx.arc(hx + 6, hy - 4, 8, 0, TAU);
    ctx.fill();
    ctx.fillRect(hx - 2, hy - 4, 10, 12);
  } else if (tool === 'compost') {
    ctx.fillStyle = '#6b4a2b';
    roundRect(ctx, hx - 2, hy - 12, 20, 16, 4);
    ctx.fill();
    ctx.fillStyle = '#8a6f52';
    ctx.beginPath();
    ctx.arc(hx + 8, hy - 12, 6, Math.PI, 0);
    ctx.fill();
  } else {
    const crop = CROPS[tool];
    ctx.fillStyle = crop ? crop.flower : '#fff';
    roundRect(ctx, hx - 2, hy - 12, 18, 16, 3);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `bold 9px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('SEED', hx + 7, hy + 1);
  }
}

function drawTopBar(ctx, world) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(TOP_BAR.x, TOP_BAR.y, TOP_BAR.w, TOP_BAR.h);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, TOP_BAR.h - 2, FIELD.width, 2);
  text(ctx, 'Sunpetal Acres', 16, 42, 26, '#4d8a3f', 'bold');
  // Season calendar: one cell per day of the year.
  const cal = calendarRect();
  for (let d = 1; d <= 20; d += 1) {
    const si = Math.floor((d - 1) / 5);
    const x = cal.x + (d - 1) * (cal.cell + cal.gap);
    ctx.fillStyle = SEASONS[si].accent;
    ctx.globalAlpha = d < world.day ? 0.35 : 1;
    roundRect(ctx, x, cal.y, cal.cell, cal.cell, 5);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (d < world.day) {
      ctx.strokeStyle = '#3a2a18';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 6, cal.y + 13);
      ctx.lineTo(x + 11, cal.y + 19);
      ctx.lineTo(x + 20, cal.y + 7);
      ctx.stroke();
    }
    if (d === world.day) {
      ctx.strokeStyle = '#e8a91c';
      ctx.lineWidth = 3;
      roundRect(ctx, x - 2, cal.y - 2, cal.cell + 4, cal.cell + 4, 7);
      ctx.stroke();
    }
  }
  text(ctx, `Day ${world.day} of 20 · ${world.season().name}`, cal.x, cal.y + 44, 13, PALETTE.text, 'bold', 'left');
  // Coins and score, far right, clear of the calendar.
  text(ctx, `Coins ${world.coins}`, 1264, 30, 18, PALETTE.text, 'bold', 'right');
  text(ctx, `Score ${world.score()}`, 1264, 54, 18, PALETTE.text, 'bold', 'right');
  text(ctx, `Day ${world.dayTime.toFixed(0)}s left`, 1120, 30, 13, PALETTE.muted, '', 'right');
  text(ctx, `${world.season().name} bonus: ${CROPS[world.bonusCrop()].name} x2`, 1120, 54, 13, PALETTE.muted, '', 'right');
}

function drawLeftBar(ctx, world, input) {
  panel(ctx, LEFT_BAR.x, LEFT_BAR.y, LEFT_BAR.w, LEFT_BAR.h, 'TOOLS');
  for (const b of toolButtons()) {
    const active = world.tool === b.tool;
    const hovered = input && input.hoverTool === b.tool;
    ctx.fillStyle = active ? '#ffe9a8' : hovered ? '#fff3d0' : '#fffdf6';
    ctx.strokeStyle = active ? '#e8a91c' : PALETTE.panelEdge;
    ctx.lineWidth = active ? 3 : 1;
    roundRect(ctx, b.rect.x, b.rect.y, b.rect.w, b.rect.h, 8);
    ctx.fill();
    ctx.stroke();
    const label = TOOLS[b.tool].name;
    const key = TOOLS[b.tool].key.toUpperCase();
    text(ctx, label, b.rect.x + 10, b.rect.y + 20, 14, PALETTE.text, 'bold');
    text(ctx, `[${key}]`, b.rect.x + b.rect.w - 10, b.rect.y + 20, 12, PALETTE.muted, '', 'right');
    if (b.tool === 'can') {
      const w = (world.can / ECONOMY.canCapacity) * (b.rect.w - 20);
      ctx.fillStyle = '#cfe8ff';
      roundRect(ctx, b.rect.x + 10, b.rect.y + 28, b.rect.w - 20, 8, 4);
      ctx.fill();
      ctx.fillStyle = PALETTE.water;
      roundRect(ctx, b.rect.x + 10, b.rect.y + 28, Math.max(8, w), 8, 4);
      ctx.fill();
      text(ctx, `${world.can}/${ECONOMY.canCapacity}`, b.rect.x + b.rect.w - 10, b.rect.y + 46 - 6, 10, PALETTE.muted, '', 'right');
    } else if (b.tool === 'compost') {
      text(ctx, `${ECONOMY.compostCost} coins a bed`, b.rect.x + 10, b.rect.y + 38, 11, PALETTE.muted);
    } else {
      text(ctx, 'Click a ripe crop', b.rect.x + 10, b.rect.y + 38, 11, PALETTE.muted);
    }
  }
  panel(ctx, LEFT_BAR.x, 268, LEFT_BAR.w, 364, 'SEEDS');
  for (const row of seedRows()) {
    const crop = CROPS[row.cropId];
    const active = world.tool === row.cropId;
    const hovered = input && input.hoverSeed === row.cropId;
    ctx.fillStyle = active ? '#ffe9a8' : hovered ? '#fff3d0' : '#fffdf6';
    ctx.strokeStyle = active ? '#e8a91c' : PALETTE.panelEdge;
    ctx.lineWidth = active ? 3 : 1;
    roundRect(ctx, row.rect.x, row.rect.y, row.rect.w, row.rect.h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = crop.flower;
    ctx.beginPath();
    ctx.arc(row.rect.x + 16, row.rect.y + 18, 9, 0, TAU);
    ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.arc(row.rect.x + 16, row.rect.y + 18, 4, 0, TAU);
    ctx.fill();
    text(ctx, crop.name, row.rect.x + 32, row.rect.y + 22, 14, PALETTE.text, 'bold');
    text(ctx, `x${world.seeds[row.cropId]} owned · ${crop.days}d`, row.rect.x + 32, row.rect.y + 40, 11, PALETTE.muted);
    const afford = world.coins >= crop.seed;
    ctx.fillStyle = afford ? '#3f9e4d' : '#b9ac97';
    roundRect(ctx, row.buyRect.x, row.buyRect.y, row.buyRect.w, row.buyRect.h, 6);
    ctx.fill();
    text(ctx, `Buy $${crop.seed}`, row.buyRect.x + row.buyRect.w / 2, row.buyRect.y + 17, 12, '#fff', 'bold', 'center');
  }
  text(ctx, 'Click a row to hold it', LEFT_BAR.x + 12, 600, 11, PALETTE.muted);
  text(ctx, 'Tip: water every day —', LEFT_BAR.x + 12, 616, 11, PALETTE.muted);
  text(ctx, 'wet beds grow, dry ones wait.', LEFT_BAR.x + 12, 630, 11, PALETTE.muted);
}

function drawRightBar(ctx, world) {
  panel(ctx, RIGHT_BAR.x, RIGHT_BAR.y, RIGHT_BAR.w, RIGHT_BAR.h, 'GARDEN');
  // Season card.
  panel(ctx, SEASON_CARD.x, SEASON_CARD.y, SEASON_CARD.w, SEASON_CARD.h, null);
  const season = world.season();
  text(ctx, season.name, SEASON_CARD.x + 12, SEASON_CARD.y + 26, 18, PALETTE.text, 'bold');
  text(ctx, `Day ${world.dayInSeason()} of 5`, SEASON_CARD.x + 12, SEASON_CARD.y + 48, 13, PALETTE.muted);
  const bonus = CROPS[world.bonusCrop()];
  text(ctx, `Bonus: ${bonus.name} pays x2`, SEASON_CARD.x + 12, SEASON_CARD.y + 70, 13, '#b06f00', 'bold');
  text(ctx, `Sell: $${bonus.sell} → $${bonus.sell * 2}`, SEASON_CARD.x + 12, SEASON_CARD.y + 88, 12, PALETTE.muted);
  // Harvest ledger.
  text(ctx, 'HARVEST', RIGHT_BAR.x + 12, LEDGER.y - 6, 13, PALETTE.muted, 'bold');
  let y = LEDGER.y + 22;
  let totalEarned = 0;
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const n = world.harvested[id];
    totalEarned += n * crop.sell;
    ctx.fillStyle = crop.flower;
    ctx.beginPath();
    ctx.arc(LEDGER.x + 12, y - 4, 8, 0, TAU);
    ctx.fill();
    text(ctx, crop.name, LEDGER.x + 28, y, 14, PALETTE.text, 'bold');
    text(ctx, `x${n}`, LEDGER.x + LEDGER.w - 12, y, 14, PALETTE.text, 'bold', 'right');
    y += 30;
  }
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.beginPath();
  ctx.moveTo(LEDGER.x + 8, y + 2);
  ctx.lineTo(LEDGER.x + LEDGER.w - 8, y + 2);
  ctx.stroke();
  text(ctx, `Harvested: ${world.harvestedCount} crops`, LEDGER.x + 12, y + 24, 13, PALETTE.text);
  text(ctx, `Best combo: x${world.bestCombo}`, LEDGER.x + 12, y + 44, 13, PALETTE.text);
  text(ctx, `Total earned: ${world.earned} coins`, LEDGER.x + 12, y + 64, 13, PALETTE.text, 'bold');
  // Buttons.
  ctx.fillStyle = '#e8a91c';
  ctx.strokeStyle = '#b06f00';
  ctx.lineWidth = 2;
  roundRect(ctx, END_DAY_BUTTON.x, END_DAY_BUTTON.y, END_DAY_BUTTON.w, END_DAY_BUTTON.h, 8);
  ctx.fill();
  ctx.stroke();
  text(ctx, 'End Day  [Enter]', END_DAY_BUTTON.x + END_DAY_BUTTON.w / 2, END_DAY_BUTTON.y + 29, 16, '#3a2a18', 'bold', 'center');
  for (const [rect, label] of [[PAUSE_BUTTON, 'Pause [P]'], [MUTE_BUTTON, 'Mute [M]']]) {
    ctx.fillStyle = '#fffdf6';
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    ctx.stroke();
    text(ctx, label, rect.x + rect.w / 2, rect.y + 23, 13, PALETTE.text, '', 'center');
  }
}

function drawBottomBar(ctx, world, game) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(BOTTOM_BAR.x, BOTTOM_BAR.y, BOTTOM_BAR.w, BOTTOM_BAR.h);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, BOTTOM_BAR.y, FIELD.width, 2);
  drawGardener(ctx, world);
  const tool = world.tool;
  const hint = tool === 'can'
    ? `Watering can — click a bed to water it (${world.can} charges left; the well refills it free)`
    : tool === 'glove'
      ? 'Harvest glove — click a ripe, glowing crop to pick it'
      : tool === 'compost'
        ? `Compost — click a tired bed to enrich it (${ECONOMY.compostCost} coins)`
        : `${CROPS[tool].name} seed — click an empty bed to plant it (${world.seeds[tool]} in the bag)`;
  text(ctx, hint, 120, BOTTOM_BAR.y + 34, 15, PALETTE.text);
  text(ctx, '1–4 seeds · Q can · E glove · C compost · Enter end day · P pause · R restart', 120, BOTTOM_BAR.y + 58, 12, PALETTE.muted);
  if (world.combo > 1) {
    ctx.fillStyle = '#ffe9a8';
    ctx.strokeStyle = '#e8a91c';
    ctx.lineWidth = 2;
    roundRect(ctx, 1060, BOTTOM_BAR.y + 16, 200, 40, 10);
    ctx.fill();
    ctx.stroke();
    text(ctx, `Combo x${world.combo}!`, 1160, BOTTOM_BAR.y + 43, 18, '#b06f00', 'bold', 'center');
  }
  if (game.muted) {
    text(ctx, 'Muted', 1250, BOTTOM_BAR.y + 30, 12, PALETTE.muted, '', 'right');
  }
}

/** Toasts float over the garden for a few seconds. */
function drawToasts(ctx, world) {
  let y = 84;
  for (const toast of world.toasts) {
    const alpha = Math.min(1, toast.life);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `bold 14px ${FONT}`;
    const tw = ctx.measureText(toast.text).width + 28;
    ctx.fillStyle = toast.kind === 'bad' ? '#fbe3df' : toast.kind === 'good' ? '#e2f3e2' : '#fff8e7';
    ctx.strokeStyle = toast.kind === 'bad' ? '#d94f3d' : toast.kind === 'good' ? '#3f9e4d' : PALETTE.panelEdge;
    ctx.lineWidth = 1;
    roundRect(ctx, (FIELD.width - tw) / 2, y, tw, 30, 15);
    ctx.fill();
    ctx.stroke();
    text(ctx, toast.text, FIELD.width / 2, y + 20, 14, PALETTE.text, 'bold', 'center');
    ctx.restore();
    y += 36;
  }
}

/** The day timer, as a thin bar under the top bar. */
function drawDayBar(ctx, world) {
  const frac = Math.max(0, world.dayTime / DAY_SECONDS);
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.fillRect(208, 74, 842, 6);
  ctx.fillStyle = frac > 0.25 ? '#7ec850' : '#e2603f';
  ctx.fillRect(208, 74, 842 * frac, 6);
}

/** Floating feedback particles: water drops, sparkles, leaf puffs. */
function drawFx(ctx, world) {
  for (const p of world.fx) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

function dim(ctx) {
  ctx.fillStyle = 'rgba(30, 40, 25, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

function overlayPanel(ctx, w, h) {
  const x = (FIELD.width - w) / 2;
  const y = (FIELD.height - h) / 2;
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.stroke();
  return { x, y, w, h };
}

function drawTitle(ctx, world, best) {
  dim(ctx);
  const p = overlayPanel(ctx, 640, 420);
  text(ctx, 'SUNPETAL ACRES', p.x + p.w / 2, p.y + 72, 44, '#4d8a3f', 'bold', 'center');
  text(ctx, 'A twenty-day garden year. Plant, water, harvest —', p.x + p.w / 2, p.y + 116, 17, PALETTE.text, '', 'center');
  text(ctx, 'and let each season pay for what it loves best.', p.x + p.w / 2, p.y + 142, 17, PALETTE.text, '', 'center');
  const lines = [
    'Plant seeds in empty beds, water them every day,',
    'harvest when they glow ripe. Season crops pay double.',
    'Tired soil grows slowly — compost brings it back.',
    'Aphids steal a day of growth: click them away.',
  ];
  lines.forEach((line, i) => text(ctx, line, p.x + p.w / 2, p.y + 186 + i * 24, 15, PALETTE.muted, '', 'center'));
  text(ctx, 'Click or press ENTER to start', p.x + p.w / 2, p.y + 316, 20, '#b06f00', 'bold', 'center');
  if (best > 0) text(ctx, `Best score: ${best}`, p.x + p.w / 2, p.y + 350, 15, PALETTE.muted, '', 'center');
  text(ctx, '1–4 seeds · Q can · E glove · C compost · Enter end day', p.x + p.w / 2, p.y + 384, 13, PALETTE.muted, '', 'center');
}

function drawPause(ctx) {
  dim(ctx);
  const p = overlayPanel(ctx, 420, 160);
  text(ctx, 'Paused', p.x + p.w / 2, p.y + 70, 34, PALETTE.text, 'bold', 'center');
  text(ctx, 'Press P or click to carry on', p.x + p.w / 2, p.y + 112, 16, PALETTE.muted, '', 'center');
}

function drawSummary(ctx, world) {
  const s = world.summary;
  dim(ctx);
  const p = overlayPanel(ctx, 520, 360);
  if (s.final) {
    text(ctx, 'The year is done!', p.x + p.w / 2, p.y + 62, 32, '#4d8a3f', 'bold', 'center');
  } else {
    text(ctx, `Day ${world.day - 1} complete`, p.x + p.w / 2, p.y + 62, 32, '#4d8a3f', 'bold', 'center');
    text(ctx, `${world.season().name}, day ${world.dayInSeason()} of 5 begins`, p.x + p.w / 2, p.y + 96, 16, PALETTE.muted, '', 'center');
  }
  const rows = [
    ['Crops that grew', `+${s.grown}`],
    ['Crops harvested', `${s.harvested}`],
    ['Coins earned today', `${s.earned}`],
    ['Tended-garden bonus', s.bonus > 0 ? `+${s.bonus}` : '—'],
  ];
  rows.forEach(([label, value], i) => {
    const y = p.y + 140 + i * 32;
    text(ctx, label, p.x + 48, y, 16, PALETTE.text);
    text(ctx, value, p.x + p.w - 48, y, 16, PALETTE.text, 'bold', 'right');
  });
  if (s.final) {
    text(ctx, `Final score: ${world.score()}`, p.x + p.w / 2, p.y + 288, 22, '#b06f00', 'bold', 'center');
    text(ctx, `Harvested ${world.harvestedCount} crops · best combo x${world.bestCombo}`, p.x + p.w / 2, p.y + 314, 14, PALETTE.muted, '', 'center');
    text(ctx, 'Press R to play again', p.x + p.w / 2, p.y + 340, 16, '#b06f00', 'bold', 'center');
  } else {
    text(ctx, 'Press ENTER for the next day', p.x + p.w / 2, p.y + 330, 16, '#b06f00', 'bold', 'center');
  }
}

/** The mouse cursor, drawn as the held tool. */
function drawCursor(ctx, world, input) {
  if (!input || !input.mouse.inside) return;
  const { x, y } = input.mouse;
  const tool = world.tool;
  ctx.save();
  ctx.translate(x, y);
  if (tool === 'can') {
    ctx.fillStyle = '#3fa7e0';
    roundRect(ctx, -6, -8, 18, 13, 3);
    ctx.fill();
    ctx.fillStyle = '#bfe6ff';
    ctx.beginPath();
    ctx.arc(16, 4, 2, 0, TAU);
    ctx.arc(19, 8, 2, 0, TAU);
    ctx.fill();
  } else if (tool === 'glove') {
    ctx.fillStyle = '#a4713d';
    ctx.beginPath();
    ctx.arc(4, 0, 8, 0, TAU);
    ctx.fill();
  } else if (tool === 'compost') {
    ctx.fillStyle = '#6b4a2b';
    roundRect(ctx, -6, -10, 18, 15, 3);
    ctx.fill();
  } else {
    const crop = CROPS[tool];
    ctx.fillStyle = crop ? crop.flower : '#fff';
    roundRect(ctx, -6, -10, 16, 15, 3);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `bold 8px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('SEED', 2, 2);
  }
  ctx.restore();
}

/**
 * Draw one frame. `game` carries the screen (title/play/pause/over), the mute flag,
 * the best score and the animation clock; `input` carries the mouse for the cursor.
 */
export function draw(ctx, world, game, input, t) {
  // Grass under everything below the top bar, lighter at the top.
  const g = ctx.createLinearGradient(0, TOP_BAR.h, 0, FIELD.height);
  g.addColorStop(0, '#8fce62');
  g.addColorStop(1, '#5da53c');
  ctx.fillStyle = g;
  ctx.fillRect(0, TOP_BAR.h, FIELD.width, FIELD.height - TOP_BAR.h);
  // A few wildflowers in the strip under the beds.
  const flowers = [[240, 606], [420, 622], [640, 600], [880, 624], [1120, 604], [1240, 620]];
  for (const [fx, fy] of flowers) {
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * TAU;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * 5, fy + Math.sin(a) * 5, 3, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(fx, fy, 3, 0, TAU);
    ctx.fill();
  }
  // A wooden fence along the garden's top edge.
  ctx.fillStyle = '#a4713d';
  for (let x = 208; x < 1040; x += 46) ctx.fillRect(x, 78, 8, 12);
  ctx.fillRect(208, 80, 832, 5);
  // Beds, well and particles.
  const hoverPlot = input ? input.hoverPlot : -1;
  for (let i = 0; i < world.plots.length; i += 1) drawBed(ctx, world, i, t, hoverPlot === i);
  drawWell(ctx, world, t);
  drawFx(ctx, world);
  // Panels and bars.
  drawTopBar(ctx, world);
  drawDayBar(ctx, world);
  drawLeftBar(ctx, world, input);
  drawRightBar(ctx, world);
  drawBottomBar(ctx, world, game);
  drawToasts(ctx, world);
  // Screens on top.
  if (game.screen === 'title') drawTitle(ctx, world, game.best);
  else if (game.screen === 'pause') drawPause(ctx);
  else if (world.summary) drawSummary(ctx, world);
  if (game.screen === 'play' && !world.summary) drawCursor(ctx, world, input);
}
