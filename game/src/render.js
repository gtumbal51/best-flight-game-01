// AURORA COURIER — rendering. One clear job: draw the world, the plane and
// the instruments, all in canvas 2D, all from code. No images, no fonts
// from the network: the sky, the aurora, the terrain, the aircraft and the
// glowing gauges are drawn here.
import { VIEW, WORLD, SORTIES, DISPLAY } from './config.js';
import { clamp, lerp } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_LANDED = 'landed';
export const SCREEN_CRASHED = 'crashed';
export const SCREEN_WIN = 'win';

// Aurora ribbon: a drifting curtain of light, drawn as a translucent band.
function drawAurora(ctx, world, t, night, camX, width, height) {
  if (night < 0.05) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const bands = [
    { base: 0.16, amp: 46, hue: 150, alpha: 0.34, speed: 0.11, phase: 0 },
    { base: 0.24, amp: 60, hue: 175, alpha: 0.22, speed: 0.07, phase: 2.1 },
    { base: 0.1, amp: 34, hue: 120, alpha: 0.18, speed: 0.16, phase: 4.4 },
  ];
  for (const b of bands) {
    const grad = ctx.createLinearGradient(0, 0, 0, height * 0.42);
    grad.addColorStop(0, `hsla(${b.hue}, 85%, 60%, 0)`);
    grad.addColorStop(0.55, `hsla(${b.hue}, 85%, 58%, ${b.alpha * night})`);
    grad.addColorStop(1, `hsla(${b.hue}, 90%, 65%, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width; x += 16) {
      const wob = Math.sin(x * 0.004 + t * b.speed + b.phase + camX * 0.0002) * b.amp;
      const wob2 = Math.sin(x * 0.011 - t * b.speed * 1.7 + b.phase) * 14;
      ctx.lineTo(x, height * b.base + wob + wob2);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawSky(ctx, world, t, night, width, height) {
  // Dusk gradient: deep indigo above, ember orange at the horizon.
  const g = ctx.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, '#0b1030');
  g.addColorStop(0.45, '#27335e');
  g.addColorStop(0.72, '#7a4a6b');
  g.addColorStop(0.88, '#c96f4a');
  g.addColorStop(1, '#e8a35c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
  // Stars, brighter as night deepens.
  for (const s of world.stars) {
    const tw = 0.45 + 0.55 * Math.sin(t * 1.3 + s.tw);
    ctx.globalAlpha = (0.25 + night * 0.75) * tw;
    ctx.fillStyle = '#dfe8ff';
    ctx.fillRect(s.x * width, s.y * height, s.r, s.r);
  }
  ctx.globalAlpha = 1;
  // Moon, low over the sea.
  const mx = width * 0.78;
  const my = height * 0.16;
  const mg = ctx.createRadialGradient(mx, my, 4, mx, my, 70);
  mg.addColorStop(0, 'rgba(255, 244, 214, 0.9)');
  mg.addColorStop(0.25, 'rgba(255, 244, 214, 0.28)');
  mg.addColorStop(1, 'rgba(255, 244, 214, 0)');
  ctx.fillStyle = mg;
  ctx.fillRect(mx - 70, my - 70, 140, 140);
  ctx.fillStyle = '#fff3d0';
  ctx.beginPath();
  ctx.arc(mx, my, 17, 0, Math.PI * 2);
  ctx.fill();
  drawAurora(ctx, world, t, night, 0, width, height);
}

// A distant ridge, darker than the sky, scrolling slower than the world.
function drawRidge(ctx, world, camX, width, height, parallax, baseY, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let x = 0; x <= width; x += 8) {
    const wx = camX * parallax + x;
    const h = world.heightAt(wx * 1.6 + 9000) * 0.55;
    ctx.lineTo(x, baseY - h);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();
}

// The terrain itself: snow on top, dark rock below, pines on the slopes,
// and the sea where the land dips under the waterline.
function drawTerrain(ctx, world, camX, width, height, horizonY) {
  // Sea.
  const sea = ctx.createLinearGradient(0, horizonY, 0, height);
  sea.addColorStop(0, '#1d3a5e');
  sea.addColorStop(1, '#0c1c33');
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizonY, width, height - horizonY);
  // Moonlight shimmer on the water.
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#ffe9b8';
  for (let i = 0; i < 26; i += 1) {
    const sx = ((i * 173 + camX * 0.2) % (width + 120)) - 60;
    const sy = horizonY + 8 + ((i * 47) % (height - horizonY - 16));
    ctx.fillRect(sx, sy, 26 + (i % 3) * 10, 2);
  }
  ctx.restore();
  // Land mass.
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let x = 0; x <= width; x += 6) {
    const wx = camX + x;
    ctx.lineTo(x, horizonY - world.heightAt(wx));
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  const land = ctx.createLinearGradient(0, horizonY - 260, 0, height);
  land.addColorStop(0, '#e8eef7');
  land.addColorStop(0.35, '#9fb2c8');
  land.addColorStop(1, '#2c3a4e');
  ctx.fillStyle = land;
  ctx.fill();
  // Snow cap line along the ridge.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= width; x += 6) {
    const wx = camX + x;
    const y = horizonY - world.heightAt(wx);
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // Pines.
  ctx.fillStyle = '#1e3a2a';
  for (const tree of world.trees) {
    const sx = tree.x - camX;
    if (sx < -30 || sx > width + 30) continue;
    const gy = horizonY - world.heightAt(tree.x);
    const h = tree.h;
    ctx.beginPath();
    ctx.moveTo(sx + tree.lean * h, gy - h);
    ctx.lineTo(sx - 7, gy);
    ctx.lineTo(sx + 7, gy);
    ctx.closePath();
    ctx.fill();
  }
}

function drawRunway(ctx, world, camX, width, horizonY) {
  for (const r of WORLD.runways) {
    const sx = r.x - camX;
    if (sx < -r.length || sx > width + r.length) continue;
    const gy = horizonY - r.height;
    // Asphalt.
    ctx.fillStyle = '#23262e';
    ctx.fillRect(sx - r.length / 2, gy - 5, r.length, 10);
    // Centre dashes.
    ctx.fillStyle = '#f5f0dc';
    for (let d = -r.length / 2 + 20; d < r.length / 2 - 20; d += 46) {
      ctx.fillRect(sx + d, gy - 1, 24, 2);
    }
    // Edge lights, warm and glowing.
    for (let d = -r.length / 2; d <= r.length / 2; d += 70) {
      const glow = ctx.createRadialGradient(sx + d, gy - 8, 1, sx + d, gy - 8, 9);
      glow.addColorStop(0, 'rgba(255, 190, 90, 0.95)');
      glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(sx + d - 9, gy - 17, 18, 18);
      ctx.fillStyle = '#ffd27a';
      ctx.fillRect(sx + d - 1.5, gy - 9.5, 3, 3);
    }
    // Name board.
    ctx.fillStyle = 'rgba(10, 14, 24, 0.75)';
    ctx.fillRect(sx - 52, gy - 34, 104, 18);
    ctx.fillStyle = '#ffe9b8';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(r.name.toUpperCase(), sx, gy - 21);
  }
}

function drawRings(ctx, world, camX, width, horizonY, t, sortie) {
  for (const ring of world.ringsFor(sortie)) {
    if (ring.taken) continue;
    const sx = ring.x - camX;
    if (sx < -90 || sx > width + 90) continue;
    const sy = horizonY - ring.y;
    const pulse = 1 + Math.sin(t * 2.4 + ring.phase) * 0.06;
    const rr = ring.r * pulse;
    ctx.save();
    ctx.shadowColor = '#39e6a3';
    ctx.shadowBlur = 22;
    ctx.strokeStyle = '#46f2b0';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(sx, sy, rr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, rr - 5, 0, Math.PI * 2);
    ctx.stroke();
    // Inner chevron pointing the way through.
    ctx.fillStyle = '#d8fff0';
    ctx.beginPath();
    ctx.moveTo(sx + 8, sy - 7);
    ctx.lineTo(sx + 8, sy + 7);
    ctx.lineTo(sx + 20, sy);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

// The aircraft, drawn side-on, nose right, rotated by its pitch. A small
// red-and-cream bush plane with a warm cockpit and a spinning prop.
function drawPlane(ctx, x, y, pitch, t, throttle, damaged) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-pitch);
  // Landing light beam at night.
  const beam = ctx.createLinearGradient(0, 0, 130, 0);
  beam.addColorStop(0, 'rgba(255, 240, 190, 0.20)');
  beam.addColorStop(1, 'rgba(255, 240, 190, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(28, -2);
  ctx.lineTo(150, -26);
  ctx.lineTo(150, 18);
  ctx.lineTo(28, 4);
  ctx.closePath();
  ctx.fill();
  // Tail.
  ctx.fillStyle = '#8c2f26';
  ctx.beginPath();
  ctx.moveTo(-34, -2);
  ctx.lineTo(-48, -20);
  ctx.lineTo(-38, -20);
  ctx.lineTo(-26, -4);
  ctx.closePath();
  ctx.fill();
  // Fuselage.
  const body = ctx.createLinearGradient(0, -14, 0, 10);
  body.addColorStop(0, '#e8b64c');
  body.addColorStop(0.55, '#c94f3d');
  body.addColorStop(1, '#8c2f26');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-36, -4);
  ctx.quadraticCurveTo(-10, -16, 22, -10);
  ctx.quadraticCurveTo(36, -6, 38, 0);
  ctx.quadraticCurveTo(30, 8, 8, 9);
  ctx.quadraticCurveTo(-22, 10, -36, 2);
  ctx.closePath();
  ctx.fill();
  // Wing.
  ctx.fillStyle = '#f3e6c8';
  ctx.beginPath();
  ctx.moveTo(-6, -8);
  ctx.lineTo(10, -8);
  ctx.lineTo(2, 16);
  ctx.lineTo(-14, 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c94f3d';
  ctx.fillRect(-14, 14, 16, 3);
  // Cockpit window, lit warm.
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.moveTo(8, -9);
  ctx.quadraticCurveTo(18, -11, 24, -6);
  ctx.lineTo(20, -2);
  ctx.lineTo(8, -3);
  ctx.closePath();
  ctx.fill();
  // Propeller: a spinning blur disc and two blades.
  ctx.save();
  ctx.translate(40, -2);
  ctx.fillStyle = 'rgba(230, 230, 230, 0.22)';
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.fill();
  const a = t * (6 + throttle * 30);
  ctx.strokeStyle = '#2b2b2b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(Math.cos(a) * 16, Math.sin(a) * 16);
  ctx.lineTo(-Math.cos(a) * 16, -Math.sin(a) * 16);
  ctx.moveTo(Math.cos(a + 1.2) * 13, Math.sin(a + 1.2) * 13);
  ctx.lineTo(-Math.cos(a + 1.2) * 13, -Math.sin(a + 1.2) * 13);
  ctx.stroke();
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath();
  ctx.arc(0, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Nav lights: red on the tail, green on the wing, blinking.
  const blink = Math.sin(t * 6) > 0;
  if (blink) {
    ctx.fillStyle = '#ff3b30';
    ctx.beginPath();
    ctx.arc(-38, -4, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2eff7a';
    ctx.beginPath();
    ctx.arc(-12, 17, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Damage smoke.
  if (damaged > 0) {
    ctx.fillStyle = `rgba(60, 60, 60, ${0.25 + damaged * 0.004})`;
    for (let i = 0; i < 3; i += 1) {
      const s = 6 + ((t * 30 + i * 17) % 26);
      ctx.beginPath();
      ctx.arc(-40 - i * 8, -6 - i * 4 + Math.sin(t * 3 + i) * 3, s * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// One glowing round gauge: a lit instrument with a needle.
function drawGauge(ctx, x, y, r, label, value, unit, colour) {
  ctx.save();
  ctx.translate(x, y);
  // Face, lit from within.
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r);
  g.addColorStop(0, '#2a3550');
  g.addColorStop(1, '#0d1322');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  // Tick marks.
  ctx.strokeStyle = 'rgba(230, 238, 255, 0.7)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 10; i += 1) {
    const a = -Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (r - 4), Math.sin(a) * (r - 4));
    ctx.lineTo(Math.cos(a) * (r - 8), Math.sin(a) * (r - 8));
    ctx.stroke();
  }
  // Needle.
  const na = -Math.PI * 0.75 + clamp(value, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(na) * (r - 10), Math.sin(na) * (r - 10));
  ctx.stroke();
  ctx.fillStyle = '#eef2ff';
  ctx.beginPath();
  ctx.arc(0, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  // Label and reading.
  ctx.fillStyle = '#cdd8f0';
  ctx.font = '9px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label, 0, r * 0.45);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px monospace';
  ctx.fillText(unit, 0, r * 0.72);
  ctx.restore();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  // Draw one frame of the world. `view` carries the flight, the world, the
  // screen to show and the clock.
  draw(view) {
    const { ctx } = this;
    const { flight, world, t } = view;
    const width = VIEW.width;
    const height = VIEW.height;
    const night = world.nightAt(flight.sortie);
    // Camera: the plane stays near its screen anchor; the world scrolls.
    // Sea level sits at horizonY, so a world height maps to one screen
    // height and the plane always rests on the ground it stands on.
    const camX = flight.x - VIEW.planeScreenX;
    const horizonY = height * 0.62 + flight.y * 0.45;

    drawSky(ctx, world, t, night, width, height);
    drawRidge(ctx, world, camX, width, height, 0.25, horizonY + 40, '#3a4668');
    drawRidge(ctx, world, camX, width, height, 0.5, horizonY + 70, '#2c3757');
    drawTerrain(ctx, world, camX, width, height, horizonY);
    drawRunway(ctx, world, camX, width, horizonY);
    drawRings(ctx, world, camX, width, horizonY, t, flight.sortie);

    // The aircraft, at its screen position: the same horizonY minus its
    // own altitude, so it sits on the runway when it is parked there.
    const planeY = horizonY - flight.y;
    drawPlane(ctx, VIEW.planeScreenX, planeY, flight.pitch, t, flight.throttle, flight.damage);

    this.drawHud(view, width);
    this.drawPanel(view, width, height);
    this.drawBanners(view, width, height);
  }

  // Top HUD: altitude, speed, heading, fuel, score, sortie.
  drawHud(view, width) {
    const { ctx } = this;
    const { flight, world } = view;
    const altFt = Math.max(0, Math.round(flight.y * DISPLAY.feetPerPx));
    const spdKt = Math.round(flight.speed * DISPLAY.knotsPerPx);
    const hdg = DISPLAY.headingDeg;
    ctx.save();
    // Bar.
    ctx.fillStyle = 'rgba(8, 12, 24, 0.72)';
    ctx.fillRect(0, 0, width, 44);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(0, 44, width, 1);
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    const items = [
      ['ALT', `${altFt.toLocaleString()} FT`, '#7fd4ff'],
      ['SPD', `${spdKt} KT`, '#ffd27a'],
      ['HDG', `0${hdg}° E`, '#9dffb0'],
      ['FUEL', `${Math.round(flight.fuel)}%`, flight.fuel < 25 ? '#ff6b5e' : '#9dffb0'],
      ['SCORE', `${flight.score}`, '#ffffff'],
    ];
    let x = 18;
    for (const [label, value, colour] of items) {
      ctx.fillStyle = '#8fa3c8';
      ctx.font = '10px monospace';
      ctx.fillText(label, x, 15);
      ctx.fillStyle = colour;
      ctx.font = 'bold 15px monospace';
      ctx.fillText(value, x, 34);
      x += ctx.measureText(value).width + 46;
    }
    // Sortie, right side.
    const sortie = SORTIES[flight.sortie];
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8fa3c8';
    ctx.font = '10px monospace';
    ctx.fillText('SORTIE', width - 18, 15);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`${flight.sortie + 1}/3 · ${sortie.name.toUpperCase()}`, width - 18, 34);
    // Rings left, under the bar.
    ctx.textAlign = 'left';
    ctx.fillStyle = '#46f2b0';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(`◉ RINGS ${flight.ringsTaken}/${sortie.rings}`, 18, 64);
    // Wind, next to it.
    const wind = Math.round(flight.wind);
    ctx.fillStyle = '#cdd8f0';
    ctx.fillText(`WIND ${wind >= 0 ? '+' : ''}${wind} KT ${wind >= 0 ? 'TAIL' : 'HEAD'}`, 150, 64);
    ctx.restore();
  }

  // Bottom instrument panel: three lit gauges and a throttle lever.
  drawPanel(view, width, height) {
    const { ctx } = this;
    const { flight } = view;
    const py = height - 62;
    ctx.save();
    ctx.fillStyle = 'rgba(8, 12, 24, 0.78)';
    ctx.fillRect(0, py - 8, width, 70);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(0, py - 8, width, 1);
    const altFt = Math.max(0, Math.round(flight.y * DISPLAY.feetPerPx));
    const spdKt = Math.round(flight.speed * DISPLAY.knotsPerPx);
    drawGauge(ctx, 70, py + 26, 26, 'ALT', clamp(altFt / 3000, 0, 1), `${altFt}`, '#7fd4ff');
    drawGauge(ctx, 150, py + 26, 26, 'SPD', clamp(spdKt / 220, 0, 1), `${spdKt}`, '#ffd27a');
    drawGauge(ctx, 230, py + 26, 26, 'FUEL', flight.fuel / 100, `${Math.round(flight.fuel)}%`, '#9dffb0');
    // Throttle lever.
    ctx.fillStyle = '#8fa3c8';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('THR', 300, py + 6);
    ctx.fillStyle = '#1a2236';
    ctx.fillRect(300, py + 12, 130, 8);
    ctx.fillStyle = '#ffd27a';
    ctx.fillRect(300, py + 12, 130 * flight.throttle, 8);
    ctx.fillStyle = '#cdd8f0';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`${Math.round(flight.throttle * 100)}%`, 438, py + 20);
    // Damage, right side.
    if (flight.damage > 0) {
      ctx.fillStyle = '#ff6b5e';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`DAMAGE ${Math.round(flight.damage)}%`, width - 18, py + 20);
    }
    // Keys hint.
    ctx.fillStyle = '#8fa3c8';
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('↑↓ pitch · ←→ throttle · SPACE brake · P pause · M sound', width - 18, py + 44);
    ctx.restore();
  }

  // Centre banners: the floating message, and the big screen titles.
  drawBanners(view, width, height) {
    const { ctx } = this;
    const { flight, screen, t } = view;
    if (flight.messageT > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(flight.messageT, 0, 1);
      ctx.fillStyle = '#46f2b0';
      ctx.font = 'bold 26px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(flight.message, width / 2, 150);
      ctx.restore();
    }
    if (screen === SCREEN_TITLE) this.drawTitle(view, width, height);
    if (screen === SCREEN_PAUSE) this.drawCentred(width, height, 'PAUSED', 'Press P to keep flying');
    if (screen === SCREEN_LANDED) {
      // Upper third, so the plane resting on the strip stays visible below.
      this.drawCentred(width, height, 'DELIVERED', view.landedLine || 'Set her down gentle. The mail is through.', height * 0.28);
    }
    if (screen === SCREEN_CRASHED) {
      this.drawCentred(width, height, 'DOWN IN THE SNOW', 'The run ends here. Press R to fly it again.');
    }
    if (screen === SCREEN_WIN) {
      this.drawCentred(width, height, 'ALL MAIL DELIVERED', `Final score ${view.totalScore || flight.score} — the aurora run is yours.`);
    }
  }

  // centreY lets a banner sit off-centre (the landing banner goes high so
  // the plane on the strip stays visible below it).
  drawCentred(width, height, title, sub, centreY = height / 2) {
    const { ctx } = this;
    ctx.save();
    ctx.fillStyle = 'rgba(6, 10, 20, 0.62)';
    ctx.fillRect(0, centreY - 74, width, 148);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 34px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(title, width / 2, centreY - 12);
    ctx.fillStyle = '#cdd8f0';
    ctx.font = '15px monospace';
    ctx.fillText(sub, width / 2, centreY + 26);
    ctx.fillStyle = '#8fa3c8';
    ctx.font = '12px monospace';
    ctx.fillText('ENTER continue · R restart', width / 2, centreY + 54);
    ctx.restore();
  }

  drawTitle(view, width, height) {
    const { ctx } = this;
    const { t } = view;
    ctx.save();
    // Title block, left side, over the dawn sky.
    ctx.fillStyle = 'rgba(6, 10, 20, 0.55)';
    ctx.fillRect(48, 120, 560, 210);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 46px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('AURORA', 72, 178);
    ctx.fillText('COURIER', 72, 226);
    ctx.fillStyle = '#9fd8c9';
    ctx.font = '15px monospace';
    ctx.fillText('Fly the mail run under the northern lights.', 72, 258);
    ctx.fillStyle = '#cdd8f0';
    ctx.font = '13px monospace';
    ctx.fillText('Thread the rings. Mind the fuel. Land her gentle.', 72, 282);
    ctx.fillStyle = '#46f2b0';
    ctx.font = 'bold 14px monospace';
    const blink = Math.sin(t * 3) > -0.2;
    if (blink) ctx.fillText('▶  CLICK OR PRESS ENTER TO FLY', 72, 312);
    ctx.restore();
  }
}
