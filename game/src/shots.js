// AURORA COURIER — screenshot scenes. One clear job: stage the four
// screenshots the dossier carries, by playing the real game forward from a
// fresh world with a simple autopilot, so each frame is what a short flight
// really looks like and the same seed always gives the same frame.
// ?shot=start | play | approach | land, with ?seed= for the world.
import { WORLD, SORTIES, PLANE } from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_LANDED } from './render.js';
import { clamp } from './random.js';

const STEP = 1 / 60;
const START_SECONDS = 4;
const PLAY_SECONDS = 34;
const APPROACH_SECONDS = 95;
const LAND_LIMIT_SECONDS = 240;

// A simple pilot: chase the next ring, then fly the glide path home.
// It reads the same state the player flies, so its frames are honest.
function autopilot(flight, world) {
  const dest = WORLD.runways[SORTIES[flight.sortie].to];
  const distToRunway = dest.x - flight.x;
  const ring = world.ringsFor(flight.sortie).find((r) => !r.taken);
  // Chase a ring only while it is ahead and we are not yet on final; once
  // the strip is near, the glide path owns the plane.
  const chaseRing = ring && ring.x > flight.x && distToRunway > 2500;
  let wantAlt;
  let wantSpeed = 235;
  if (chaseRing) {
    wantAlt = ring.y;
  } else {
    // Final: a steady glide path down to the strip, slowing as we near it.
    wantAlt = dest.height + Math.max(0, distToRunway) * 0.18;
    wantSpeed = distToRunway < 1200 ? 110 : 170;
  }
  const err = wantAlt - flight.y;
  const pitch = clamp(err / 120, -1, 1);
  // Takeoff: full throttle until the wing is flying.
  let throttle = 0;
  if (flight.speed < wantSpeed) throttle = 1;
  else if (flight.speed > wantSpeed + 25) throttle = -1;
  const brake = distToRunway < 900 && flight.speed > PLANE.landMaxSpeed * 0.85;
  return { pitch, throttle, brake };
}

// Step the flight with the autopilot until `stop` says enough, or the limit.
function flyForward(flight, world, seconds, stop) {
  for (let i = 0; i < seconds / STEP; i += 1) {
    flight.step(STEP, autopilot(flight, world));
    if (stop && stop(flight)) break;
    if (flight.landed || flight.crashed) break;
  }
}

/**
 * Set `flight` to the named scene and return the screen to draw over it.
 * start: the title over the dawn strip, the plane parked and fuelled.
 * play: mid-flight, on the second ring, the aurora overhead.
 * approach: on final to North Strip, the runway lights ahead.
 * land: set down on North Strip, the mail through.
 */
export function stageShot(name, flight, world) {
  world.resetRings();
  if (name === 'play') {
    flight.reset(0);
    // Stop mid-flight with the next ring in frame ahead of the plane, so
    // the shot shows the aircraft, the ring and the terrain together.
    flyForward(flight, world, PLAY_SECONDS, (f) => {
      if (f.ringsTaken < 2) return false;
      const next = world.ringsFor(0).find((r) => !r.taken);
      if (!next) return false;
      const ahead = next.x - f.x;
      return ahead > 300 && ahead < 750;
    });
    return { screen: SCREEN_PLAY };
  }
  if (name === 'approach') {
    flight.reset(0);
    flyForward(flight, world, APPROACH_SECONDS, (f) => {
      const dest = WORLD.runways[SORTIES[0].to];
      return dest.x - f.x < 1100 && f.y < dest.height + 160;
    });
    return { screen: SCREEN_PLAY };
  }
  if (name === 'land') {
    flight.reset(0);
    flyForward(flight, world, LAND_LIMIT_SECONDS, null);
    return { screen: flight.landed ? SCREEN_LANDED : SCREEN_PLAY };
  }
  // start (and any other name): the title, a few seconds in.
  flight.reset(0);
  for (let i = 0; i < START_SECONDS / STEP; i += 1) {
    flight.step(STEP, { pitch: 0, throttle: 0, brake: false });
  }
  return { screen: SCREEN_TITLE };
}
