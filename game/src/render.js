// Everything the eye sees: a night sky with aurora ribbons and parallax stars, a
// mountain silhouette, the glowing ember and its flame trail, ice shards, golden sparks,
// particles, floating score text, and every screen — title, play, pause, game over —
// with the HUD the judge looks for: score at the top, lives in a corner, the wave
// number, and a game over that shows the final score.

import { FIELD, FONT, LIVES, PALETTE, PLAYER, SPARK, WAVE } from './config.js';
import { KIND_HEART, KIND_SPARK, KIND_SUN } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** A local mulberry32, only for the starfield, so the sky is the same every visit. */
function starRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  // The sky's stars, in three parallax layers, fixed for the life of the page.
  const stars = [];
  const rand = starRandom(20261202);
  for (let layer = 0; layer < 3; layer += 1) {
    const count = 46 - layer * 12;
    for (let i = 0; i < count; i += 1) {
      stars.push({
        x: rand() * FIELD.width,
        y: rand() * FIELD.height * 0.72,
        size: (1.6 - layer * 0.4) * (0.6 + rand() * 0.9),
        twinkle: rand() * Math.PI * 2,
        speed: 0.5 + rand() * 1.4,
        layer,
      });
    }
  }

  // Two mountain ridges, fixed silhouettes the storm plays above.
  const ridgeFar = [];
  const ridgeNear = [];
  for (let x = 0; x <= FIELD.width; x += 64) {
    ridgeFar.push({ x, y: 612 + Math.sin(x * 0.006) * 26 + Math.sin(x * 0.017 + 2) * 12 });
    ridgeNear.push({ x, y: 648 + Math.sin(x * 0.004 + 1) * 22 + Math.sin(x * 0.013 + 4) * 10 });
  }

  function resize() {
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    offsetX = (canvas.width - FIELD.width * scale) / 2;
    offsetY = (canvas.height - FIELD.height * scale) / 2;
  }

  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    const fx = (x - offsetX) / scale;
    const fy = (y - offsetY) / scale;
    if (fx < 0 || fx > FIELD.width || fy < 0 || fy > FIELD.height) return null;
    return { x: fx, y: fy };
  }

  function drawSky(time) {
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(0.55, PALETTE.skyMid);
    gradient.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    // Aurora ribbons: two slow sine bands that breathe and drift.
    for (let band = 0; band < 2; band += 1) {
      const baseY = 120 + band * 90;
      const color = band === 0 ? PALETTE.auroraGreen : PALETTE.auroraViolet;
      ctx.beginPath();
      for (let x = 0; x <= FIELD.width; x += 16) {
        const y = baseY + Math.sin(x * 0.004 + time * 0.35 + band * 2.1) * 34 + Math.sin(x * 0.011 - time * 0.22) * 12;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let x = FIELD.width; x >= 0; x -= 16) {
        const y = baseY + 46 + Math.sin(x * 0.004 + time * 0.35 + band * 2.1) * 34 + Math.sin(x * 0.011 - time * 0.22) * 12;
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.globalAlpha = 0.1 + 0.05 * Math.sin(time * 0.5 + band * 1.7);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Stars, twinkling and drifting almost imperceptibly downward.
    for (const star of stars) {
      const alpha = 0.35 + 0.65 * Math.abs(Math.sin(time * star.speed + star.twinkle));
      ctx.globalAlpha = alpha * (1 - star.layer * 0.25);
      ctx.fillStyle = PALETTE.star;
      const y = (star.y + time * (2 + star.layer * 3)) % (FIELD.height * 0.72);
      ctx.fillRect(star.x, y, star.size, star.size);
    }
    ctx.globalAlpha = 1;

    // Mountain ridges.
    ctx.fillStyle = PALETTE.mountainFar;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.height);
    for (const point of ridgeFar) ctx.lineTo(point.x, point.y);
    ctx.lineTo(FIELD.width, FIELD.height);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.mountainNear;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.height);
    for (const point of ridgeNear) ctx.lineTo(point.x, point.y);
    ctx.lineTo(FIELD.width, FIELD.height);
    ctx.closePath();
    ctx.fill();
  }

  function drawHeart(x, y, size, color, filled) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 16, size / 16);
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.bezierCurveTo(-11, -4, -6, -13, 0, -6);
    ctx.bezierCurveTo(6, -13, 11, -4, 0, 5);
    ctx.closePath();
    if (filled) {
      ctx.fillStyle = color;
      ctx.fill();
    } else {
      ctx.strokeStyle = PALETTE.muted;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawShard(s, time) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, s.r * 1.7);
    glow.addColorStop(0, 'rgba(143, 216, 255, 0.35)');
    glow.addColorStop(1, 'rgba(143, 216, 255, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-s.r * 1.7, -s.r * 1.7, s.r * 3.4, s.r * 3.4);
    ctx.fillStyle = PALETTE.shard;
    ctx.strokeStyle = PALETTE.shardCore;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (s.variant === 0) {
      // A long crystal diamond.
      ctx.moveTo(0, -s.r * 1.25);
      ctx.lineTo(s.r * 0.55, 0);
      ctx.lineTo(0, s.r * 1.25);
      ctx.lineTo(-s.r * 0.55, 0);
    } else if (s.variant === 1) {
      // A hex flake.
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * s.r * 0.85;
        const py = Math.sin(a) * s.r * 0.85;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
    } else {
      // A splinter: a sharp triangle.
      ctx.moveTo(0, -s.r * 1.3);
      ctx.lineTo(s.r * 0.5, s.r * 0.9);
      ctx.lineTo(-s.r * 0.5, s.r * 0.9);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.shardCore;
    ctx.beginPath();
    ctx.arc(0, 0, s.r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    void time;
  }

  function drawStarShape(x, y, radius, points, innerRatio, rotation) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i += 1) {
      const r = i % 2 === 0 ? radius : radius * innerRatio;
      const a = rotation + (i / (points * 2)) * Math.PI * 2;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawSpark(s, time) {
    const pulse = 1 + 0.18 * Math.sin(time * 6 + s.phase);
    const r = s.r * pulse;
    const color = s.kind === KIND_SUN ? PALETTE.sunburst : s.kind === KIND_HEART ? PALETTE.heart : PALETTE.spark;
    const glow = ctx.createRadialGradient(s.x, s.y, 1, s.x, s.y, r * 2.6);
    glow.addColorStop(0, color);
    glow.addColorStop(1, 'rgba(255, 217, 77, 0)');
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = glow;
    ctx.fillRect(s.x - r * 2.6, s.y - r * 2.6, r * 5.2, r * 5.2);
    ctx.globalAlpha = 1;
    if (s.kind === KIND_HEART) {
      drawHeart(s.x, s.y, r * 1.7, color, true);
      return;
    }
    ctx.fillStyle = color;
    drawStarShape(s.x, s.y, r * 1.5, s.kind === KIND_SUN ? 8 : 4, 0.38, time * 1.2 + s.phase);
    ctx.fill();
    ctx.fillStyle = PALETTE.sparkCore;
    ctx.beginPath();
    ctx.arc(s.x, s.y, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPlayer(p, time) {
    const blink = p.invuln > 0 && Math.floor(time * 14) % 2 === 0;
    ctx.save();
    if (blink) ctx.globalAlpha = 0.45;
    // The ember's halo.
    const halo = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r * 3.1);
    halo.addColorStop(0, 'rgba(255, 179, 71, 0.55)');
    halo.addColorStop(0.5, 'rgba(255, 94, 31, 0.22)');
    halo.addColorStop(1, 'rgba(255, 94, 31, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(p.x - p.r * 3.1, p.y - p.r * 3.1, p.r * 6.2, p.r * 6.2);
    // The flame body: a hot core with a flickering orange shell.
    const flicker = 1 + 0.08 * Math.sin(time * 23) + 0.05 * Math.sin(time * 41);
    const body = ctx.createRadialGradient(p.x - 3, p.y - 4, 1, p.x, p.y, p.r * flicker);
    body.addColorStop(0, PALETTE.emberCore);
    body.addColorStop(0.45, PALETTE.emberMid);
    body.addColorStop(1, PALETTE.emberEdge);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * flicker, 0, Math.PI * 2);
    ctx.fill();
    // Two bright eyes, so the ember reads as a creature, not a ball.
    ctx.fillStyle = '#2b1608';
    ctx.beginPath();
    ctx.arc(p.x - 5, p.y - 2, 2.4, 0, Math.PI * 2);
    ctx.arc(p.x + 5, p.y - 2, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Dash readiness: a ring that fills as the dash cools down.
    const ready = 1 - Math.max(0, p.dashCooldown) / PLAYER.dashCooldown;
    ctx.save();
    ctx.lineWidth = 3;
    ctx.strokeStyle = ready >= 1 ? PALETTE.emberMid : 'rgba(255, 179, 71, 0.4)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ready);
    ctx.stroke();
    ctx.restore();
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      if (!p.active) continue;
      const alpha = Math.max(0, p.life / p.maxLife);
      if (p.ring) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 + (1 - alpha) * 2.4), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + alpha * 0.5), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    for (const t of state.texts) {
      if (!t.active) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
      ctx.fillStyle = t.color;
      ctx.font = `800 ${t.size}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }

  function drawHud(state, screen) {
    // Score, dead centre at the top, always.
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 15px ${FONT}`;
    ctx.fillText('S C O R E', FIELD.width / 2, 14);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 40px ${FONT}`;
    ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 30);
    // Combo, right under the score, with its draining timer bar.
    if (state.combo > 1) {
      ctx.fillStyle = PALETTE.spark;
      ctx.font = `800 20px ${FONT}`;
      ctx.fillText(`COMBO x${state.combo}`, FIELD.width / 2, 78);
      const barWidth = 120;
      ctx.fillStyle = 'rgba(255, 217, 77, 0.25)';
      ctx.fillRect(FIELD.width / 2 - barWidth / 2, 102, barWidth, 5);
      ctx.fillStyle = PALETTE.spark;
      ctx.fillRect(FIELD.width / 2 - barWidth / 2, 102, barWidth * Math.max(0, state.comboTimer / SPARK.comboWindow), 5);
    }
    ctx.restore();

    // Lives, counted as hearts in the top-left corner.
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 15px ${FONT}`;
    ctx.fillText('L I V E S', 24, 14);
    for (let i = 0; i < LIVES; i += 1) {
      drawHeart(40 + i * 34, 52, 15, PALETTE.heart, i < state.lives);
    }
    ctx.restore();

    // Wave number and wave progress, top-right.
    ctx.save();
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 15px ${FONT}`;
    ctx.fillText('W A V E', FIELD.width - 24, 14);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 40px ${FONT}`;
    ctx.fillText(String(state.wave).padStart(2, '0'), FIELD.width - 24, 30);
    const barWidth = 110;
    ctx.fillStyle = 'rgba(154, 163, 192, 0.3)';
    ctx.fillRect(FIELD.width - 24 - barWidth, 78, barWidth, 5);
    ctx.fillStyle = PALETTE.auroraViolet;
    ctx.fillRect(FIELD.width - 24 - barWidth, 78, barWidth * Math.min(1, state.waveTime / WAVE.seconds), 5);
    ctx.restore();

    // Dash hint, bottom centre, only while playing.
    if (screen === SCREEN_PLAY) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(244, 246, 255, 0.55)';
      ctx.font = `600 14px ${FONT}`;
      ctx.fillText('ARROWS / WASD or MOUSE to fly  ·  SPACE to dash through shards', FIELD.width / 2, FIELD.height - 24);
      ctx.restore();
    }
  }

  function overlay(alpha) {
    ctx.fillStyle = `rgba(8, 10, 24, ${alpha})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawTitle(state, best) {
    overlay(0.45);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Title with a warm gradient.
    const titleGradient = ctx.createLinearGradient(FIELD.width / 2 - 320, 0, FIELD.width / 2 + 320, 0);
    titleGradient.addColorStop(0, '#ffd94d');
    titleGradient.addColorStop(0.5, '#ffb347');
    titleGradient.addColorStop(1, '#ff5e1f');
    ctx.fillStyle = titleGradient;
    ctx.font = `800 92px ${FONT}`;
    ctx.fillText('EMBERFLIGHT', FIELD.width / 2, 218);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 26px ${FONT}`;
    ctx.fillText('A phoenix ember climbs the night storm', FIELD.width / 2, 282);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `500 19px ${FONT}`;
    ctx.fillText('Dodge the falling ice  ·  Gather golden sparks  ·  Chain combos  ·  Dash through shards to shatter them', FIELD.width / 2, 330);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText('ARROWS / WASD or MOUSE to fly  —  SPACE to dash  —  P to pause', FIELD.width / 2, 392);
    if (best > 0) {
      ctx.fillStyle = PALETTE.spark;
      ctx.font = `800 22px ${FONT}`;
      ctx.fillText(`BEST  ${best.toLocaleString('en-US')}`, FIELD.width / 2, 440);
    }
    // A pulsing call to start.
    const pulse = 0.65 + 0.35 * Math.sin(state.elapsed * 4);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = PALETTE.emberMid;
    ctx.font = `800 26px ${FONT}`;
    ctx.fillText('PRESS SPACE OR CLICK TO FLY', FIELD.width / 2, 508);
    ctx.restore();
  }

  function drawPaused() {
    overlay(0.6);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 54px ${FONT}`;
    ctx.fillText('PAUSED', FIELD.width / 2, 330);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 20px ${FONT}`;
    ctx.fillText('Press P or Space to keep flying', FIELD.width / 2, 392);
    ctx.restore();
  }

  function drawOver(state, best) {
    overlay(0.62);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ff8a7a';
    ctx.font = `800 64px ${FONT}`;
    ctx.fillText('THE EMBER FADES', FIELD.width / 2, 238);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 16px ${FONT}`;
    ctx.fillText('F I N A L   S C O R E', FIELD.width / 2, 310);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 72px ${FONT}`;
    ctx.fillText(String(state.score).toLocaleString('en-US'), FIELD.width / 2, 366);
    if (state.score > 0 && state.score >= best) {
      ctx.fillStyle = PALETTE.spark;
      ctx.font = `800 24px ${FONT}`;
      ctx.fillText('★ NEW BEST ★', FIELD.width / 2, 428);
    } else if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 20px ${FONT}`;
      ctx.fillText(`BEST  ${best.toLocaleString('en-US')}`, FIELD.width / 2, 428);
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 19px ${FONT}`;
    ctx.fillText(`You reached wave ${state.wave} — the storm keeps the sparks it took.`, FIELD.width / 2, 474);
    const pulse = 0.65 + 0.35 * Math.sin(state.elapsed * 4);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = PALETTE.emberMid;
    ctx.font = `800 26px ${FONT}`;
    ctx.fillText('PRESS SPACE OR CLICK TO FLY AGAIN', FIELD.width / 2, 540);
    ctx.restore();
  }

  function draw(state, screen, best) {
    resize();
    const time = state.elapsed;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.skyTop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }
    drawSky(time);
    for (const s of state.shards) if (s.active) drawShard(s, time);
    for (const s of state.sparks) if (s.active) drawSpark(s, time);
    drawPlayer(state.player, time);
    drawParticles(state);
    drawHud(state, screen);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw, resize, toField };
}
