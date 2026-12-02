// Sunpetal Acres — the garden itself: beds, crops, water, soil, pests, coins and
// the twenty-day year. No drawing here; render.js reads this state and draws it.

import {
  BEDS, CROPS, DAYS_PER_SEASON, DAY_SECONDS, ECONOMY, PESTS, SEASONS,
} from './config.js';
import { mulberry32 } from './random.js';

export const TOTAL_DAYS = DAYS_PER_SEASON * SEASONS.length;

/** A bed is empty until a seed goes in. */
function emptyPlot() {
  return { crop: null, growth: 0, water: 0, fertile: true, pest: false };
}

/** A message the player sees for a few seconds, with a kind for its colour. */
function toast(text, kind) {
  return { text, kind: kind || 'info', life: 3.2 };
}

export class World {
  constructor(seed) {
    this.reset(seed);
  }

  reset(seed) {
    this.seed = seed >>> 0;
    this.day = 1;
    this.dayTime = DAY_SECONDS;
    this.coins = ECONOMY.startCoins;
    this.earned = 0;
    this.seeds = { ...ECONOMY.startSeeds };
    this.harvested = { frosturnip: 0, sunpetal: 0, starberry: 0, moonmelon: 0 };
    this.can = ECONOMY.canCapacity;
    this.combo = 0;
    this.bestCombo = 0;
    this.tool = 'can';
    this.selectedSeed = 'sunpetal';
    this.plots = [];
    for (let i = 0; i < BEDS.cols * BEDS.rows; i += 1) this.plots.push(emptyPlot());
    this.pestsToday = 0;
    this.harvestedCount = 0;
    this.over = false;
    this.summary = null;
    this.toasts = [];
    this.fx = [];
    this.sound = null;
    this.dayStats = { grown: 0, harvested: 0, earned: 0, bonus: 0 };
    this._rand = null;
  }

  /** The seeded generator, created lazily so a reset stays deterministic. */
  rand() {
    if (!this._rand) {
      // A fresh stream per world, derived from the world's seed and the day, so a
      // screenshot staged from a seed always grows the same pests.
      this._rand = mulberry32(this.seed * 7919 + this.day * 131);
    }
    return this._rand;
  }

  seasonIndex() {
    return Math.min(SEASONS.length - 1, Math.floor((this.day - 1) / DAYS_PER_SEASON));
  }

  season() {
    return SEASONS[this.seasonIndex()];
  }

  dayInSeason() {
    return ((this.day - 1) % DAYS_PER_SEASON) + 1;
  }

  bonusCrop() {
    return this.season().bonusCrop;
  }

  /** The score: every coin ever earned from harvests and dawn bonuses. */
  score() {
    return this.earned;
  }

  /** A plot's growth stage for drawing: 0 seed, 1 sprout, 2 growing, 3 ripe. -1 when empty. */
  stageOf(plot) {
    if (!plot.crop) return -1;
    const crop = CROPS[plot.crop];
    if (plot.growth >= crop.days) return 3;
    return Math.min(2, Math.floor((plot.growth / crop.days) * 3));
  }

  isMature(plot) {
    return !!plot.crop && plot.growth >= CROPS[plot.crop].days;
  }

  /** Pixel rectangle of bed `index`. */
  plotRect(index) {
    const col = index % BEDS.cols;
    const row = Math.floor(index / BEDS.cols);
    return {
      x: BEDS.x + col * (BEDS.w + BEDS.gapX),
      y: BEDS.y + row * (BEDS.h + BEDS.gapY),
      w: BEDS.w,
      h: BEDS.h,
    };
  }

  /** Which bed, if any, holds the point (x, y). */
  plotAt(x, y) {
    for (let i = 0; i < this.plots.length; i += 1) {
      const r = this.plotRect(i);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
    }
    return -1;
  }

  /** A burst of floating dots at a bed's centre, for water, harvests and planting. */
  burst(index, color, count) {
    const r = this.plotRect(index);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2;
      this.fx.push({
        x: cx, y: cy,
        vx: Math.cos(a) * 40, vy: Math.sin(a) * 40 - 30,
        life: 0.7, maxLife: 0.7, size: 3 + (i % 3), color,
      });
    }
  }

  /** Age the floating dots; called every step, even while a summary shows. */
  ageFx(dt) {
    for (let i = this.fx.length - 1; i >= 0; i -= 1) {
      const p = this.fx[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 60 * dt;
      if (p.life <= 0) this.fx.splice(i, 1);
    }
  }

  say(text, kind) {
    this.toasts.push(toast(text, kind));
    if (this.toasts.length > 4) this.toasts.shift();
  }

  /** Buy one seed of `cropId` when the coins cover it. */
  buySeed(cropId) {
    const crop = CROPS[cropId];
    if (this.coins < crop.seed) {
      this.say(`Not enough coins for a ${crop.name} seed.`, 'bad');
      return false;
    }
    this.coins -= crop.seed;
    this.seeds[cropId] += 1;
    this.say(`Bought a ${crop.name} seed for ${crop.seed} coins.`, 'good');
    if (this.sound) this.sound('coin');
    return true;
  }

  /** Refill the watering can at the well, free. */
  refillCan() {
    if (this.can >= ECONOMY.canCapacity) {
      this.say('The can is already full.', 'info');
      return false;
    }
    this.can = ECONOMY.canCapacity;
    this.say('Can refilled at the well.', 'good');
    if (this.sound) this.sound('water');
    return true;
  }

  /**
   * Use the held tool on bed `index`. Returns true when the click did something,
   * so the renderer can play its feedback. Clicking a pest shoos it first.
   */
  applyTool(index) {
    const plot = this.plots[index];
    if (!plot) return false;
    if (plot.pest && this.tool !== 'glove') {
      // Any tool swats the aphid away first; the next click tends the bed.
      plot.pest = false;
      this.say('Shooed an aphid away!', 'good');
      if (this.sound) this.sound('shoo');
      return true;
    }
    if (this.tool === 'can') return this.water(index);
    if (this.tool === 'glove') return this.harvest(index);
    if (this.tool === 'compost') return this.compost(index);
    return this.plant(index, this.tool);
  }

  /** Plant the held seed in an empty bed. */
  plant(index, cropId) {
    const plot = this.plots[index];
    const crop = CROPS[cropId];
    if (!crop) return false;
    if (plot.crop) {
      this.say('That bed is already planted.', 'bad');
      return false;
    }
    if (this.seeds[cropId] <= 0) {
      this.say(`No ${crop.name} seeds left — buy one in the shop.`, 'bad');
      return false;
    }
    this.seeds[cropId] -= 1;
    plot.crop = cropId;
    plot.growth = 0;
    plot.water = 0;
    this.burst(index, '#7ec850', 5);
    if (this.sound) this.sound('plant');
    return true;
  }

  /** Water a bed: one charge, one moisture, carrying into the next day. */
  water(index) {
    const plot = this.plots[index];
    if (this.can <= 0) {
      this.say('The can is empty — click the well to refill.', 'bad');
      return false;
    }
    if (plot.water >= 2) {
      this.say('That bed is soaked already.', 'info');
      return false;
    }
    this.can -= 1;
    plot.water += 1;
    this.burst(index, '#3fa7e0', 7);
    if (this.sound) this.sound('water');
    return true;
  }

  /** Harvest a ripe crop: coins, combo and the ledger all move at once. */
  harvest(index) {
    const plot = this.plots[index];
    if (plot.pest) {
      plot.pest = false;
      this.say('Shooed an aphid away!', 'good');
      if (this.sound) this.sound('shoo');
      return true;
    }
    if (!plot.crop) {
      this.say('Nothing to harvest here.', 'info');
      return false;
    }
    if (!this.isMature(plot)) {
      this.say(`${CROPS[plot.crop].name} is not ripe yet.`, 'info');
      return false;
    }
    const crop = CROPS[plot.crop];
    const seasonMult = plot.crop === this.bonusCrop() ? 2 : 1;
    const comboMult = Math.min(ECONOMY.comboCap, 1 + ECONOMY.comboStep * this.combo);
    const paid = Math.round(crop.sell * seasonMult * comboMult);
    this.coins += paid;
    this.earned += paid;
    this.harvested[plot.crop] += 1;
    this.harvestedCount += 1;
    this.combo += 1;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.dayStats.harvested += 1;
    this.dayStats.earned += paid;
    plot.crop = null;
    plot.growth = 0;
    plot.water = 0;
    plot.fertile = false;
    this.burst(index, '#ffd94d', 10);
    this.say(
      `Harvested ${crop.name} for ${paid} coins${seasonMult > 1 ? ' (season bonus x2!)' : ''}${this.combo > 1 ? ` — combo x${this.combo}!` : ''}`,
      'good',
    );
    if (this.sound) this.sound('harvest');
    return true;
  }

  /** Enrich a tired bed so its next crop grows at full speed. */
  compost(index) {
    const plot = this.plots[index];
    if (plot.fertile) {
      this.say('That soil is already rich.', 'info');
      return false;
    }
    if (this.coins < ECONOMY.compostCost) {
      this.say(`Compost costs ${ECONOMY.compostCost} coins.`, 'bad');
      return false;
    }
    this.coins -= ECONOMY.compostCost;
    plot.fertile = true;
    this.say('Compost worked into the soil.', 'good');
    if (this.sound) this.sound('plant');
    return true;
  }

  /** Advance the clock; the day ends on its own when the timer runs out. */
  step(dt) {
    this.ageFx(dt);
    if (this.over || this.summary) return;
    this.dayTime -= dt;
    for (let i = this.toasts.length - 1; i >= 0; i -= 1) {
      this.toasts[i].life -= dt;
      if (this.toasts[i].life <= 0) this.toasts.splice(i, 1);
    }
    if (this.dayTime <= 0) this.endDay();
  }

  /** Close the day: watered crops grow, pests fly off, the garden pays its bonus. */
  endDay() {
    if (this.over) return;
    const stats = { grown: 0, earned: this.dayStats.earned, harvested: this.dayStats.harvested, bonus: 0 };
    let tended = true;
    let anyCrop = false;
    for (const plot of this.plots) {
      if (!plot.crop) continue;
      anyCrop = true;
      if (plot.pest) {
        // The aphid eats the day's growth, then flies off at dusk.
        plot.pest = false;
        tended = false;
        continue;
      }
      if (plot.water > 0) {
        plot.water -= 1;
        plot.growth += plot.fertile ? 1 : 0.5;
        stats.grown += 1;
      } else {
        tended = false;
      }
    }
    if (anyCrop && tended) {
      stats.bonus = ECONOMY.dawnBonus;
      this.coins += stats.bonus;
      this.earned += stats.bonus;
    }
    this.dayStats = { grown: 0, harvested: 0, earned: 0, bonus: 0 };
    this.combo = 0;
    this.can = ECONOMY.canCapacity;
    if (this.day >= TOTAL_DAYS) {
      this.over = true;
      this.summary = {
        final: true, grown: stats.grown, earned: stats.earned,
        harvested: stats.harvested, bonus: stats.bonus,
      };
      if (this.sound) this.sound('fanfare');
      return;
    }
    this.day += 1;
    this.dayTime = DAY_SECONDS;
    this._rand = null;
    this.spawnPests();
    this.summary = {
      final: false, grown: stats.grown, earned: stats.earned,
      harvested: stats.harvested, bonus: stats.bonus,
    };
    if (this.sound) this.sound('dawn');
  }

  /** Aphids settle on growing crops from day 3, a few at a time. */
  spawnPests() {
    if (this.day < PESTS.firstDay) return;
    const rand = this.rand();
    const growing = [];
    for (let i = 0; i < this.plots.length; i += 1) {
      const plot = this.plots[i];
      if (plot.crop && !this.isMature(plot) && !plot.pest) growing.push(i);
    }
    let placed = 0;
    for (const i of growing) {
      if (placed >= PESTS.maxPerDay) break;
      if (rand() < PESTS.chancePerCropPerDay) {
        this.plots[i].pest = true;
        placed += 1;
      }
    }
    this.pestsToday = placed;
    if (placed > 0) this.say(`Aphids! ${placed} crop${placed > 1 ? 's' : ''} need shooing.`, 'bad');
  }

  /** How many beds hold a crop, for the title screen's hint line. */
  plantedCount() {
    return this.plots.filter((p) => p.crop).length;
  }

  ripeCount() {
    return this.plots.filter((p) => this.isMature(p)).length;
  }
}
