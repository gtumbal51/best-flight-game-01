// AURORA COURIER — the flight model. One clear job: the plane's state and
// how the stick, the throttle, the wind and the ground move it. Arcade
// physics with a stall: speed is life, and a slow wing sinks.
import { PLANE, WORLD, SORTIES } from './config.js';
import { clamp } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_RING = 1;
export const EVENT_LANDED = 2;
export const EVENT_CRASHED = 4;
export const EVENT_FUEL_OUT = 8;

export class Flight {
  constructor(world) {
    this.world = world;
    this.reset(0);
  }

  reset(sortie) {
    const runway = WORLD.runways[SORTIES[sortie].from];
    this.sortie = sortie;
    this.x = runway.x - runway.length / 2 + 120;
    this.y = runway.height + 6; // parked on the strip
    this.speed = 0;
    this.pitch = 0;
    this.pitchTarget = 0;
    this.throttle = 0;
    this.fuel = 100;
    this.damage = 0;
    this.vy = 0;
    this.time = 0;
    this.ringsTaken = 0;
    this.score = 0;
    this.fuelOut = false;
    this.landed = false;
    this.crashed = false;
    this.airborne = false;
    this.onGround = true;
    this.wind = 0;
    this.message = '';
    this.messageT = 0;
  }

  // One fixed step. `stick` is { pitch: -1|0|1, throttle: -1|0|1, brake }.
  // Returns an event mask.
  step(dt, stick) {
    if (this.landed || this.crashed) return EVENT_NONE;
    this.time += dt;
    const sortie = SORTIES[this.sortie];

    // Throttle: the stick walks it up and down; the brake kills speed.
    this.throttle = clamp(this.throttle + stick.throttle * dt * 0.55, 0, 1);
    if (this.fuel <= 0) {
      this.throttle = 0;
      if (!this.fuelOut) {
        this.fuelOut = true;
        return EVENT_FUEL_OUT;
      }
    }
    // Pitch: the nose eases toward where the stick points. maxPitchDown is
    // stored negative, so the downward limit is its magnitude.
    this.pitchTarget = stick.pitch * (stick.pitch > 0 ? PLANE.maxPitchUp : -PLANE.maxPitchDown);
    const rate = PLANE.pitchRate * dt;
    this.pitch += clamp(this.pitchTarget - this.pitch, -rate, rate);

    // Wind: a steady push plus gusts, felt as ground speed.
    this.wind = this.world.windAt(this.x, this.time, this.sortie);
    const groundSpeed = this.speed + this.wind * 0.35;

    // Engine and drag along the flight path.
    const drag = PLANE.drag * this.speed * Math.abs(this.speed);
    const climbCost = 42 * Math.sin(this.pitch);
    let accel = this.throttle * PLANE.thrust - drag - climbCost;
    if (stick.brake) accel -= 130;
    this.speed = Math.max(0, this.speed + accel * dt);

    // Lift: climb comes from speed times pitch; a slow wing sinks.
    const sink = this.speed < PLANE.stallSpeed
      ? (PLANE.stallSpeed - this.speed) * 0.9
      : 0;
    this.vy = this.speed * Math.sin(this.pitch) * 0.92 - sink;

    // Fuel burns with the throttle.
    this.fuel = Math.max(0, this.fuel - (PLANE.burnIdle + this.throttle * PLANE.burnFull) * dt);

    // The plane moves forward; how high it sits is the ground's business.
    this.x += groundSpeed * Math.cos(this.pitch) * dt;

    // Rings: fly through the glowing hoop.
    let events = EVENT_NONE;
    for (const ring of this.world.ringsFor(this.sortie)) {
      if (ring.taken) continue;
      const dx = this.x - ring.x;
      const dy = this.y - ring.y;
      if (dx * dx + dy * dy < ring.r * ring.r) {
        ring.taken = true;
        this.ringsTaken += 1;
        this.score += PLANE.ringScore;
        this.fuel = Math.min(100, this.fuel + PLANE.ringFuel);
        events |= EVENT_RING;
        this.say(`RING +${PLANE.ringScore}`, 1.4);
      }
    }

    // Ground: the terrain, the sea, and the runway. A plane that has never
    // left the ground rolls on it: it cannot sink below the strip, and it
    // lifts off once it is fast, nose up and actually climbing. Only a
    // touchdown from the air is a landing or a crash.
    const ground = this.world.heightAt(this.x);
    const runway = this.world.runwayAt(this.x);
    if (!this.airborne) {
      // Rolling: the strip carries the plane until it can fly.
      if (this.speed > 120 && this.pitch > 0.05 && this.vy > 0) {
        this.airborne = true;
        this.onGround = false;
        this.y += this.vy * dt;
      } else {
        this.y = ground;
        this.vy = 0;
        this.onGround = true;
      }
      if (this.messageT > 0) this.messageT -= dt;
      return events;
    }
    // Flying: the altitude changes, and the ground is a landing or a crash.
    this.y += this.vy * dt;
    const clearance = this.y - ground;
    this.onGround = clearance <= 0.5;
    if (clearance <= 0) {
      this.y = ground;
      const hard = -this.vy > PLANE.hardSink;
      const tooFast = this.speed > PLANE.landMaxSpeed;
      if (runway && !hard && !tooFast && Math.abs(this.pitch) < 0.2) {
        // A gentle touchdown on the strip: the sortie is flown.
        this.landed = true;
        this.airborne = false;
        this.onGround = true;
        this.speed = Math.max(0, this.speed - 60 * dt);
        return events | EVENT_LANDED;
      }
      if (runway && hard) {
        // A hard arrival: it hurts, and it may still hold together.
        this.damage += PLANE.damageHard;
        this.vy = -this.vy * 0.25;
        this.y = ground + 2;
        this.say('HARD LANDING!', 1.6);
        if (this.damage >= 100) {
          this.crashed = true;
          return events | EVENT_CRASHED;
        }
        return events;
      }
      // Terrain, sea or a too-fast arrival: the run ends here.
      this.crashed = true;
      return events | EVENT_CRASHED;
    }

    if (this.messageT > 0) this.messageT -= dt;
    return events;
  }

  say(text, seconds) {
    this.message = text;
    this.messageT = seconds;
  }

  // Seconds flown on this sortie.
  elapsed() {
    return this.time;
  }

  // How many rings this sortie still needs.
  ringsLeft() {
    return SORTIES[this.sortie].rings - this.ringsTaken;
  }

  // True once every ring of this sortie is taken.
  allRingsTaken() {
    return this.ringsTaken >= SORTIES[this.sortie].rings;
  }
}
