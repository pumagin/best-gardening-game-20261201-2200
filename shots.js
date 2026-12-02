// The screenshot scenes behind ?shot=cover|plant|harvest|end. Each one plays the
// real rules forward from a fresh world for a fixed number of days, steered by a
// scripted gardener (shoo pests, harvest what is ripe, plant in empty beds, water
// everything), so every frame is what a real game looks like and the same seed
// always gives the same frame.

/** The planting rotation: a mix of schedules, so beds ripen on different days. */
const PLAN = ['sunpetal', 'starberry', 'moonmelon', 'frosturnip', 'sunpetal', 'moonmelon'];

/** Fill every empty bed from the plan, buying a seed when the bag is empty. */
function plantGarden(world) {
  let planAt = 0;
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (plot.crop) continue;
    for (let tries = 0; tries < PLAN.length; tries += 1) {
      const cropId = PLAN[(planAt + tries) % PLAN.length];
      if (world.seeds[cropId] > 0 || world.buySeed(cropId)) {
        world.tool = cropId;
        world.selectedSeed = cropId;
        world.applyTool(i);
        planAt += 1;
        break;
      }
    }
  }
}

/** Shoo pests and water every planted bed; never plants, never harvests. */
function waterAll(world) {
  world.tool = 'can';
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (!plot.crop) continue;
    if (plot.pest) world.applyTool(i);
    if (plot.water > 0) continue;
    if (!world.applyTool(i)) {
      world.refillCan();
      world.applyTool(i);
    }
  }
}

/**
 * Tend one day the way a careful player would: shoo pests, harvest the ripe,
 * plant the empty beds, water everything. Returns nothing; the world changes.
 */
function tend(world) {
  world.tool = 'glove';
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].pest) world.applyTool(i);
  }
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.isMature(world.plots[i])) world.applyTool(i);
  }
  plantGarden(world);
  waterAll(world);
}

/** Play `days` whole days: tend, close the day, dismiss the summary. */
function playDays(world, days) {
  for (let d = 0; d < days; d += 1) {
    tend(world);
    world.endDay();
    // Keep the final summary: it is the end shot's subject.
    if (!world.over) world.summary = null;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Any unknown name is the cover: a garden mid-season, beds at several stages.
 */
export function stageShot(name, world) {
  world.reset(world.seed);
  if (name === 'plant') {
    // Day one, just planted: ten beds sown and watered, the bag still full.
    // Stock up first so the ten beds can all be sown.
    world.buySeed('sunpetal');
    world.buySeed('starberry');
    world.buySeed('moonmelon');
    const firstTen = ['sunpetal', 'sunpetal', 'starberry', 'frosturnip', 'moonmelon',
      'sunpetal', 'starberry', 'frosturnip', 'moonmelon', 'sunpetal'];
    firstTen.forEach((cropId, i) => {
      world.tool = cropId;
      world.selectedSeed = cropId;
      world.applyTool(i);
    });
    world.tool = 'can';
    for (let i = 0; i < 10; i += 1) world.applyTool(i);
    world.tool = 'sunpetal';
    world.selectedSeed = 'sunpetal';
    world.dayTime = 38;
    world.toasts = [];
    return { screen: 'play' };
  }
  if (name === 'harvest') {
    // Mid-Autumn: nine tended days, then two days of growing without picking,
    // so ripe crops stand glowing beside younger ones, glove in hand.
    playDays(world, 9);
    for (let d = 0; d < 2; d += 1) {
      plantGarden(world);
      waterAll(world);
      world.endDay();
      world.summary = null;
    }
    waterAll(world);
    world.tool = 'glove';
    world.dayTime = 26;
    world.toasts = [];
    return { screen: 'play' };
  }
  if (name === 'end') {
    // The whole year, played out: the final summary over a winter garden.
    playDays(world, 20);
    world.toasts = [];
    return { screen: 'play' };
  }
  // Cover: five tended days, then two days of growing without picking, so ripe
  // crops stand beside younger ones, can in hand.
  playDays(world, 5);
  for (let d = 0; d < 2; d += 1) {
    plantGarden(world);
    waterAll(world);
    world.endDay();
    world.summary = null;
  }
  waterAll(world);
  world.tool = 'can';
  world.dayTime = 30;
  world.toasts = [];
  return { screen: 'play' };
}
