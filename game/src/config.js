// Sunpetal Acres — every tuning number, crop, season and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds of real time in one garden day; the day also ends early on Enter / the End Day button. */
export const DAY_SECONDS = 45;

/** Days in each season; a full game is four seasons, twenty days. */
export const DAYS_PER_SEASON = 5;

export const SEASONS = [
  { name: 'Spring', bonusCrop: 'sunpetal', sky: '#bfe8ff', grass: '#7ec850', accent: '#ff8fb3' },
  { name: 'Summer', bonusCrop: 'moonmelon', sky: '#a5dcf7', grass: '#5fb53f', accent: '#ffb347' },
  { name: 'Autumn', bonusCrop: 'starberry', sky: '#f7cf9a', grass: '#c98a3d', accent: '#e2603f' },
  { name: 'Winter', bonusCrop: 'frosturnip', sky: '#cdd8ea', grass: '#8fae8b', accent: '#7fb3e0' },
];

/**
 * The four crops. days: watered days to mature. sell: coins a harvest pays before
 * the season bonus (x2 in its season) and the combo multiplier. seed: coins a seed costs.
 * Each crop pays off on its own schedule, so the choice of what to plant is the game.
 */
export const CROPS = {
  frosturnip: {
    id: 'frosturnip', name: 'Frosturnip', days: 1, sell: 4, seed: 1,
    leaf: '#bfe3ff', fruit: '#eef6ff', flower: '#ffffff', seedName: 'Frosturnip seed',
  },
  sunpetal: {
    id: 'sunpetal', name: 'Sunpetal', days: 2, sell: 7, seed: 2,
    leaf: '#4da34d', fruit: '#ffd94d', flower: '#ffcf3d', seedName: 'Sunpetal seed',
  },
  starberry: {
    id: 'starberry', name: 'Starberry', days: 3, sell: 13, seed: 5,
    leaf: '#3f8f4f', fruit: '#e0487a', flower: '#ff7fa8', seedName: 'Starberry seed',
  },
  moonmelon: {
    id: 'moonmelon', name: 'Moonmelon', days: 4, sell: 18, seed: 6,
    leaf: '#2f7d46', fruit: '#8fd14f', flower: '#c9f29b', seedName: 'Moonmelon seed',
  },
};

/** The order seeds appear in the toolbar and the harvest ledger. */
export const CROP_ORDER = ['frosturnip', 'sunpetal', 'starberry', 'moonmelon'];

/** Garden beds: columns x rows of plots. */
export const BEDS = { cols: 5, rows: 4, x: 208, y: 92, w: 160, h: 112, gapX: 8, gapY: 10 };

/** Tools the player can hold. */
export const TOOLS = {
  can: { id: 'can', name: 'Watering can', key: 'q', hint: 'Click a bed to water it' },
  glove: { id: 'glove', name: 'Harvest glove', key: 'e', hint: 'Click a ripe crop to harvest it' },
  compost: { id: 'compost', name: 'Compost', key: 'c', hint: 'Click a tired bed to enrich it (2 coins)' },
};

export const ECONOMY = {
  startCoins: 20,
  startSeeds: { frosturnip: 3, sunpetal: 3, starberry: 1, moonmelon: 1 },
  canCapacity: 12,
  compostCost: 2,
  dawnBonus: 10,
  /** Combo: each harvest in the same day adds 10% to the next sell price, capped at x2. */
  comboStep: 0.1,
  comboCap: 2,
};

/** Aphids: from day 3 a growing crop may be infested; it does not grow that day until shooed. */
export const PESTS = {
  firstDay: 3,
  chancePerCropPerDay: 0.16,
  maxPerDay: 3,
};

/** The well refills the can for free; it sits in the garden's lower corner. */
export const WELL = { x: 1006, y: 612, r: 24 };

export const PALETTE = {
  skyTop: '#9fd8f2',
  skyBottom: '#eaf7e2',
  grass: '#79c14f',
  grassDark: '#5da53c',
  soil: '#7a5230',
  soilDark: '#5f3d22',
  soilTired: '#8a6f52',
  bedEdge: '#4c3a26',
  panel: '#fff8e7',
  panelEdge: '#d9b380',
  text: '#3a2a18',
  muted: '#8a7a63',
  gold: '#e8a91c',
  water: '#3fa7e0',
  danger: '#d94f3d',
  ok: '#3f9e4d',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'sunpetal-acres.best';
