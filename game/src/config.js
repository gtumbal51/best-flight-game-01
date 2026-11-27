// AURORA COURIER — tuning constants. One clear job: every number the flight
// model, the world and the HUD agree on, so a tweak lands in one place.
export const VIEW = {
  width: 1280,
  height: 720,
  // Where the plane sits on screen (chase view): left of centre, so the
  // runway and the rings ahead stay in frame.
  planeScreenX: 420,
  planeScreenY: 330,
};

export const PLANE = {
  // px/s at full throttle, level flight.
  maxSpeed: 340,
  // px/s below which the wing stops lifting and the plane sinks.
  stallSpeed: 95,
  // How hard the engine pushes (px/s^2 at full throttle).
  thrust: 150,
  // Quadratic drag, tuned so top speed is the max speed.
  drag: 0.00135,
  // Pitch limits, radians. Up is positive.
  maxPitchUp: 0.42,
  maxPitchDown: -0.5,
  // How fast the nose answers the stick (rad/s).
  pitchRate: 1.8,
  // Fuel: percent per second at full throttle (plus a small idle burn).
  burnFull: 1.15,
  burnIdle: 0.12,
  // Ring bonus.
  ringFuel: 6,
  ringScore: 100,
  // Landing window.
  landMaxSpeed: 150,
  landMaxSink: 55,
  // A touchdown harder than this hurts.
  hardSink: 90,
  damageHard: 34,
};

export const WORLD = {
  // Sea level sits at y = 0; the plane's altitude is measured above it.
  seaLevel: 0,
  // Terrain peaks, in px above sea level.
  hillMax: 250,
  // Control points for the heightfield, one every N px.
  noiseStep: 420,
  // World length, px. Three legs end at the runways below.
  length: 24600,
  // Runway definitions: centre x, length, and the terrain height they sit on.
  runways: [
    { name: 'Home Strip', x: 600, length: 700, height: 42 },
    { name: 'North Strip', x: 8600, length: 700, height: 66 },
    { name: 'East Strip', x: 16600, length: 560, height: 38 },
    { name: 'Home Strip', x: 24000, length: 700, height: 42 },
  ],
};

export const SORTIES = [
  {
    name: 'First Light',
    brief: 'Fly the dawn mail run. Thread 5 rings, then set her down on North Strip.',
    from: 0,
    to: 1,
    rings: 5,
    wind: 6,
    gust: 4,
    night: 0.25,
  },
  {
    name: 'Storm Mail',
    brief: 'A squall is coming over the strait. 6 rings, a short runway, and a crosswind that shoves.',
    from: 1,
    to: 2,
    rings: 6,
    wind: -22,
    gust: 16,
    night: 0.45,
  },
  {
    name: 'Aurora Run',
    brief: 'Night run under the lights. 8 rings, then home by the beacon. Mind the fuel.',
    from: 2,
    to: 3,
    rings: 8,
    wind: 10,
    gust: 8,
    night: 0.8,
  },
];

// Display conversions: the HUD reads in feet and knots, the world is pixels.
export const DISPLAY = {
  feetPerPx: 3.28,
  knotsPerPx: 0.55,
  // Heading shown on the compass: the run is eastbound, 090 degrees.
  headingDeg: 90,
};

export const SCORE = {
  landingBase: 250,
  landingFuelBonus: 4, // points per percent of fuel left on landing
  landingDamagePenalty: 3, // points lost per damage point on landing
  timeBonusPerSecond: 2, // points per second under the par time
  parSeconds: [150, 170, 200],
};
