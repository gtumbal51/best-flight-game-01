// AURORA COURIER — the game itself. One clear job: the loop, the screens
// and the score. It owns the flight, the world, the input, the sound and the
// renderer, and moves between title, flying, landed, crashed and victory.
// ?shot=start|play|approach|land stages a screenshot scene instead of the
// title, so the dossier's images are real frames of this code.
import { VIEW, WORLD, SORTIES, SCORE } from './config.js';
import { World } from './world.js';
import { Flight, EVENT_RING, EVENT_LANDED, EVENT_CRASHED, EVENT_FUEL_OUT } from './physics.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { Renderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSE, SCREEN_LANDED, SCREEN_CRASHED, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;

function query() {
  return new URLSearchParams(window.location.search);
}

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    this.input = new Input(canvas);
    this.sound = new Sound();
    const seed = Number(query().get('seed') || 20261126);
    this.world = new World(seed);
    this.flight = new Flight(this.world);
    this.screen = SCREEN_TITLE;
    this.t = 0;
    this.totalScore = 0;
    this.shotMode = query().get('shot');
    this.landedLine = '';
    this.acc = 0;
    this.last = 0;
    if (this.shotMode) {
      const staged = stageShot(this.shotMode, this.flight, this.world);
      this.screen = staged.screen;
      if (this.screen === SCREEN_LANDED) {
        this.landedLine = 'North Strip — the dawn mail is through.';
      }
    }
    this.bindButtons();
  }

  bindButtons() {
    // The title is clicked to fly; the same gesture unlocks the sound.
    this.canvas.addEventListener('mousedown', () => {
      this.sound.ensure();
      if (this.screen === SCREEN_TITLE) this.startSortie(0);
    });
  }

  startSortie(sortie) {
    this.world.resetRings();
    this.flight.reset(sortie);
    this.screen = SCREEN_PLAY;
  }

  // Points for a landing: the base, plus fuel left, minus damage, plus a
  // bonus for beating the sortie's par time.
  landingScore() {
    const f = this.flight;
    const par = SCORE.parSeconds[f.sortie];
    const timeBonus = Math.max(0, Math.round((par - f.elapsed()) * SCORE.timeBonusPerSecond));
    return SCORE.landingBase
      + Math.round(f.fuel * SCORE.landingFuelBonus)
      - Math.round(f.damage * SCORE.landingDamagePenalty)
      + timeBonus;
  }

  onLanded() {
    const gained = this.landingScore();
    this.flight.score += gained;
    this.totalScore += this.flight.score;
    const dest = WORLD.runways[SORTIES[this.flight.sortie].to];
    this.landedLine = `${dest.name} — mail through. +${gained} pts.`;
    this.sound.thud();
    if (this.flight.sortie >= SORTIES.length - 1) {
      this.screen = SCREEN_WIN;
    } else {
      this.screen = SCREEN_LANDED;
    }
  }

  onCrashed() {
    this.sound.crash();
    this.screen = SCREEN_CRASHED;
  }

  // Advance the simulation one fixed step from the live controls.
  stepGame(dt) {
    const input = this.input;
    const stick = {
      pitch: input.pitch(),
      throttle: input.throttle(),
      brake: input.brake(),
    };
    const events = this.flight.step(dt, stick);
    if (events & EVENT_RING) this.sound.ring();
    if (events & EVENT_FUEL_OUT) this.flight.say('FUEL EMPTY — GLIDE HER IN', 2.5);
    if (events & EVENT_LANDED) this.onLanded();
    if (events & EVENT_CRASHED) this.onCrashed();
    this.sound.update(this.flight.throttle, this.flight.speed, !this.flight.onGround);
  }

  frame(now) {
    const dt = Math.min(0.1, (now - this.last) / 1000 || 0);
    this.last = now;
    this.t += dt;
    const input = this.input;

    // Global keys, on any screen.
    if (input.hit('m', 'M')) {
      this.sound.ensure();
      const muted = this.sound.toggleMute();
      this.flight.say(muted ? 'SOUND OFF' : 'SOUND ON', 1);
    }
    if (input.hit('r', 'R')) {
      this.sound.ensure();
      this.totalScore = 0;
      this.startSortie(0);
    }

    if (!this.shotMode) {
      if (this.screen === SCREEN_TITLE) {
        this.sound.ensure();
        if (input.hit('Enter', ' ')) this.startSortie(0);
        const click = input.click();
        if (click) this.startSortie(0);
      } else if (this.screen === SCREEN_PLAY) {
        if (input.hit('p', 'P')) {
          this.screen = SCREEN_PAUSE;
        } else {
          this.acc += dt;
          while (this.acc >= STEP) {
            this.stepGame(STEP);
            this.acc -= STEP;
            if (this.screen !== SCREEN_PLAY) break;
          }
        }
      } else if (this.screen === SCREEN_PAUSE) {
        if (input.hit('p', 'P', 'Enter', ' ')) this.screen = SCREEN_PLAY;
      } else if (this.screen === SCREEN_LANDED) {
        if (input.hit('Enter', ' ')) {
          this.startSortie(this.flight.sortie + 1);
        }
      } else if (this.screen === SCREEN_CRASHED) {
        if (input.hit('Enter', ' ', 'r', 'R')) {
          this.startSortie(this.flight.sortie);
        }
      } else if (this.screen === SCREEN_WIN) {
        if (input.hit('Enter', ' ', 'r', 'R')) {
          this.totalScore = 0;
          this.startSortie(0);
        }
      }
    }

    // The flight's score is the run's score; the panel shows the sortie's.
    this.renderer.draw({
      flight: this.flight,
      world: this.world,
      screen: this.screen,
      t: this.t,
      landedLine: this.landedLine,
      totalScore: this.totalScore,
    });
    input.endFrame();
    requestAnimationFrame((n) => this.frame(n));
  }

  run() {
    requestAnimationFrame((n) => {
      this.last = n;
      this.frame(n);
    });
  }
}

// Boot: the canvas fills the 1280x720 view the screenshots are taken at.
const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const game = new Game(canvas);
game.run();
