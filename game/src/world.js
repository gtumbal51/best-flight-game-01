// AURORA COURIER — the world. One clear job: the terrain, the runways, the
// rings and the sorties that fly over them. Everything is a pure function of
// the seed, so the same seed rebuilds the same islands every time.
import { WORLD, SORTIES } from './config.js';
import { mulberry32, smooth, lerp, clamp } from './random.js';

// Control-point heights for the rolling terrain, one per noise step.
function buildHeights(seed) {
  const rand = mulberry32(seed);
  const count = Math.ceil(WORLD.length / WORLD.noiseStep) + 2;
  const heights = [];
  for (let i = 0; i < count; i += 1) {
    // Rolling hills with the odd tall mountain; keep the sea in the valleys.
    const base = 40 + rand() * 150;
    const mountain = rand() < 0.22 ? 60 + rand() * 90 : 0;
    heights.push(base + mountain);
  }
  return heights;
}

export class World {
  constructor(seed) {
    this.seed = seed;
    this.heights = buildHeights(seed);
    this.rand = mulberry32(seed ^ 0x9e3779b9);
    // Pine trees: seeded x positions, drawn on the terrain.
    this.trees = [];
    for (let i = 0; i < 260; i += 1) {
      const x = 200 + this.rand() * (WORLD.length - 400);
      this.trees.push({ x, h: 14 + this.rand() * 22, lean: (this.rand() - 0.5) * 0.2 });
    }
    // Stars for the night sky.
    this.stars = [];
    for (let i = 0; i < 170; i += 1) {
      this.stars.push({
        x: this.rand(),
        y: this.rand() * 0.55,
        r: 0.5 + this.rand() * 1.4,
        tw: this.rand() * Math.PI * 2,
      });
    }
    this.rings = this.buildRings();
  }

  // Terrain height (px above sea level) at world x.
  heightAt(x) {
    const step = WORLD.noiseStep;
    const i = Math.floor(x / step);
    const t = smooth((x - i * step) / step);
    const a = this.heights[Math.max(0, Math.min(this.heights.length - 1, i))];
    const b = this.heights[Math.max(0, Math.min(this.heights.length - 1, i + 1))];
    let h = lerp(a, b, t);
    // Flatten the ground around each runway so a landing is possible.
    for (const r of WORLD.runways) {
      const d = Math.abs(x - r.x);
      const flat = r.length / 2 + 260;
      if (d < flat) {
        const w = smooth(1 - d / flat);
        h = lerp(h, r.height, w);
      }
    }
    return Math.max(6, h);
  }

  // The runway the plane is over right now, or null.
  runwayAt(x) {
    for (const r of WORLD.runways) {
      if (Math.abs(x - r.x) <= r.length / 2) return r;
    }
    return null;
  }

  // Rings for every sortie: strung along each leg, floating above the ground.
  buildRings() {
    const rings = [];
    const rand = mulberry32(this.seed ^ 0x51ed);
    SORTIES.forEach((s, si) => {
      const from = WORLD.runways[s.from];
      const to = WORLD.runways[s.to];
      for (let i = 0; i < s.rings; i += 1) {
        const f = (i + 1) / (s.rings + 1);
        const x = lerp(from.x, to.x, f) + (rand() - 0.5) * 500;
        // Rings sit above the terrain, high enough to be a climb but low
        // enough that a plane can still set down after the last one.
        const ground = this.heightAt(x);
        const y = ground + 120 + rand() * 130;
        rings.push({ x, y, r: 46, sortie: si, taken: false, phase: rand() * Math.PI * 2 });
      }
    });
    return rings;
  }

  ringsFor(sortie) {
    return this.rings.filter((r) => r.sortie === sortie);
  }

  resetRings() {
    for (const r of this.rings) r.taken = false;
  }

  // Wind at world x and time t: a steady base plus gusts, in px/s (headwind
  // is negative, it pushes against the plane's eastward run).
  windAt(x, t, sortie) {
    const s = SORTIES[sortie];
    const gust = Math.sin(t * 0.7 + x * 0.0004) * s.gust + Math.sin(t * 1.9 + x * 0.0011) * s.gust * 0.4;
    return s.wind + gust;
  }

  // How dark the sky is, 0 = dusk, 1 = deep night.
  nightAt(sortie) {
    return SORTIES[sortie].night;
  }
}

export { clamp };
