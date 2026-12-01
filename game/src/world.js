// The storm itself: the ember's flight, falling ice shards, golden sparks, waves that
// tighten the storm, and the scoring rules — combos that pay for risk, grazes, and
// dash-shatters. Everything here is deterministic given the seed: the same seed and the
// same inputs replay the same storm, which is what the screenshot scenes rely on.

import { FIELD, HEART, LIVES, PLAYER, POOL, SHARD, SPARK, SUNBURST, WAVE } from './config.js';

export const EVENT_SPARK = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_WAVE = 8;
export const EVENT_GRAZE = 16;
export const EVENT_SHATTER = 32;
export const EVENT_SUN = 64;
export const EVENT_HEART = 128;

export const KIND_SHARD = 'shard';
export const KIND_SPARK = 'spark';
export const KIND_SUN = 'sun';
export const KIND_HEART = 'heart';

function makeShard() {
  return { active: false, kind: KIND_SHARD, x: 0, y: 0, vx: 0, vy: 0, r: 16, spin: 0, angle: 0, variant: 0, grazed: false };
}

function makeSpark() {
  return { active: false, kind: KIND_SPARK, x: 0, y: 0, vy: 0, phase: 0, r: SPARK.radius };
}

function makeParticle() {
  return { active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 4, color: '#fff', gravity: 0, ring: false };
}

function makeText() {
  return { active: false, x: 0, y: 0, life: 0, maxLife: 1, text: '', color: '#fff', size: 18 };
}

export function createWorld(random) {
  const state = {
    player: { x: FIELD.width / 2, y: FIELD.height * 0.72, vx: 0, vy: 0, r: PLAYER.radius, invuln: 0, dashTime: 0, dashCooldown: 0, trailAge: 0 },
    score: 0,
    combo: 0,
    comboTimer: 0,
    lives: LIVES,
    wave: 1,
    waveTime: 0,
    elapsed: 0,
    shake: 0,
    shards: [],
    sparks: [],
    particles: [],
    texts: [],
    shardTimer: 0.4,
    sparkTimer: 0.6,
    sunTimer: SUNBURST.interval * 0.6,
    heartTimer: HEART.interval,
    attractTime: 0,
  };
  for (let i = 0; i < POOL.shards; i += 1) state.shards.push(makeShard());
  for (let i = 0; i < POOL.sparks; i += 1) state.sparks.push(makeSpark());
  for (let i = 0; i < POOL.particles; i += 1) state.particles.push(makeParticle());
  for (let i = 0; i < POOL.texts; i += 1) state.texts.push(makeText());

  function burst(x, y, count, color, speed, life, size, gravity = 0, ring = false) {
    let made = 0;
    for (let i = 0; i < state.particles.length && made < count; i += 1) {
      const p = state.particles[i];
      if (p.active) continue;
      const angle = random.range(0, Math.PI * 2);
      const v = random.range(speed * 0.3, speed);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * v;
      p.vy = Math.sin(angle) * v;
      p.life = p.maxLife = random.range(life * 0.5, life);
      p.size = random.range(size * 0.6, size * 1.3);
      p.color = color;
      p.gravity = gravity;
      p.ring = ring;
      made += 1;
    }
  }

  function floatText(x, y, text, color, size = 18) {
    for (let i = 0; i < state.texts.length; i += 1) {
      const t = state.texts[i];
      if (t.active) continue;
      t.active = true;
      t.x = x;
      t.y = y;
      t.life = t.maxLife = 1.1;
      t.text = text;
      t.color = color;
      t.size = size;
      return;
    }
  }

  function shardSpeed() {
    return Math.min(SHARD.maxSpeed, SHARD.baseSpeed + SHARD.speedPerWave * (state.wave - 1));
  }

  function shardInterval() {
    return Math.max(SHARD.minInterval, SHARD.interval * Math.pow(SHARD.intervalScale, state.wave - 1));
  }

  function spawnShard() {
    for (let i = 0; i < state.shards.length; i += 1) {
      const s = state.shards[i];
      if (s.active) continue;
      const speed = shardSpeed() * random.range(0.85, 1.2);
      s.active = true;
      s.x = random.range(30, FIELD.width - 30);
      s.y = -30;
      s.vx = random.range(-SHARD.drift, SHARD.drift);
      s.vy = speed;
      s.r = random.range(SHARD.minRadius, SHARD.maxRadius);
      s.spin = random.range(-2.4, 2.4);
      s.angle = random.range(0, Math.PI * 2);
      s.variant = random.int(0, 2);
      s.grazed = false;
      return;
    }
  }

  function spawnSpark(kind) {
    const radius = kind === KIND_SUN ? SUNBURST.radius : kind === KIND_HEART ? HEART.radius : SPARK.radius;
    const speed = kind === KIND_SUN ? SUNBURST.fallSpeed : kind === KIND_HEART ? HEART.fallSpeed : SPARK.fallSpeed;
    for (let i = 0; i < state.sparks.length; i += 1) {
      const s = state.sparks[i];
      if (s.active) continue;
      s.active = true;
      s.kind = kind;
      s.x = random.range(40, FIELD.width - 40);
      s.y = -30;
      s.vy = speed * random.range(0.9, 1.15);
      s.phase = random.range(0, Math.PI * 2);
      s.r = radius;
      return;
    }
  }

  function collectSpark(s) {
    const points = s.kind === KIND_SUN ? SUNBURST.points : SPARK.points;
    if (s.kind === KIND_HEART) {
      if (state.lives < LIVES) {
        state.lives += 1;
        floatText(s.x, s.y, '+1 LIFE', '#ff5e7a', 22);
        burst(s.x, s.y, 18, '#ff5e7a', 160, 0.7, 5);
        return EVENT_HEART;
      }
      state.score += 100;
      floatText(s.x, s.y, '+100', '#ff5e7a', 20);
      return EVENT_HEART;
    }
    state.combo = state.comboTimer > 0 ? Math.min(SPARK.maxCombo, state.combo + 1) : 1;
    state.comboTimer = SPARK.comboWindow;
    const gained = points * state.combo;
    state.score += gained;
    const color = s.kind === KIND_SUN ? '#ff9d2e' : '#ffd94d';
    floatText(s.x, s.y, `+${gained}${state.combo > 1 ? `  x${state.combo}` : ''}`, color, s.kind === KIND_SUN ? 26 : 19);
    burst(s.x, s.y, s.kind === KIND_SUN ? 26 : 12, color, 200, 0.6, 5);
    if (s.kind === KIND_SUN) burst(s.x, s.y, 1, '#fff7c0', 10, 0.5, 30, 0, true);
    return s.kind === KIND_SUN ? EVENT_SUN : EVENT_SPARK;
  }

  function reset() {
    state.player.x = FIELD.width / 2;
    state.player.y = FIELD.height * 0.72;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.invuln = 0;
    state.player.dashTime = 0;
    state.player.dashCooldown = 0;
    state.score = 0;
    state.combo = 0;
    state.comboTimer = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.waveTime = 0;
    state.elapsed = 0;
    state.shake = 0;
    state.shardTimer = 0.4;
    state.sparkTimer = 0.6;
    state.sunTimer = SUNBURST.interval * 0.6;
    state.heartTimer = HEART.interval;
    state.attractTime = 0;
    for (const s of state.shards) s.active = false;
    for (const s of state.sparks) s.active = false;
    for (const p of state.particles) p.active = false;
    for (const t of state.texts) t.active = false;
  }

  /**
   * Advance the storm one fixed step. `move` is the steering vector ({x, y} in [-1, 1])
   * and `dash` is true on the step a dash starts. In attract mode (the title screen)
   * the ember drifts on its own and nothing can hurt it. Returns an EVENT_* bitmask.
   */
  function step(dt, move, dash, attract) {
    let events = 0;
    const p = state.player;
    state.elapsed += dt;

    if (attract) {
      // The title screen's living backdrop: a slow drift, a few sparks, no danger.
      state.attractTime += dt;
      p.x = FIELD.width / 2 + Math.sin(state.attractTime * 0.35) * 260;
      p.y = FIELD.height * 0.62 + Math.sin(state.attractTime * 0.7) * 46;
      p.vx = Math.cos(state.attractTime * 0.35) * 90;
      p.vy = Math.cos(state.attractTime * 0.7) * 32;
      state.sparkTimer -= dt;
      if (state.sparkTimer <= 0) {
        spawnSpark(KIND_SPARK);
        state.sparkTimer = SPARK.interval * 1.6;
      }
      emitTrail(dt);
      updateFalls(dt, false);
      updateParticles(dt);
      return 0;
    }

    // --- the ember's flight ---
    if (dash && p.dashCooldown <= 0 && p.dashTime <= 0) {
      p.dashTime = PLAYER.dashTime;
      p.dashCooldown = PLAYER.dashCooldown;
      const dx = move.x;
      const dy = move.y;
      const length = Math.hypot(dx, dy);
      const dirX = length > 0.01 ? dx / length : p.vx / Math.max(1, Math.hypot(p.vx, p.vy));
      const dirY = length > 0.01 ? dy / length : -1;
      p.vx = dirX * PLAYER.dashSpeed;
      p.vy = dirY * PLAYER.dashSpeed;
      burst(p.x, p.y, 14, '#ffb347', 260, 0.45, 6);
    }
    if (p.dashTime > 0) {
      p.dashTime -= dt;
      if (p.dashTime <= 0) {
        const speed = Math.hypot(p.vx, p.vy);
        const cap = PLAYER.maxSpeed * 1.1;
        if (speed > cap) {
          p.vx = (p.vx / speed) * cap;
          p.vy = (p.vy / speed) * cap;
        }
      }
    } else {
      p.vx += move.x * PLAYER.accel * dt;
      p.vy += move.y * PLAYER.accel * dt;
      const drag = Math.max(0, 1 - PLAYER.drag * dt);
      p.vx *= drag;
      p.vy *= drag;
      const speed = Math.hypot(p.vx, p.vy);
      if (speed > PLAYER.maxSpeed) {
        p.vx = (p.vx / speed) * PLAYER.maxSpeed;
        p.vy = (p.vy / speed) * PLAYER.maxSpeed;
      }
    }
    p.x = Math.min(FIELD.width - p.r, Math.max(p.r, p.x + p.vx * dt));
    p.y = Math.min(FIELD.floorY - p.r, Math.max(p.r, p.y + p.vy * dt));
    if (p.invuln > 0) p.invuln -= dt;
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 34);
    emitTrail(dt);

    // --- the wave clock ---
    state.waveTime += dt;
    if (state.waveTime >= WAVE.seconds && state.wave < WAVE.max) {
      state.wave += 1;
      state.waveTime = 0;
      events |= EVENT_WAVE;
      floatText(FIELD.width / 2, 150, `WAVE ${state.wave}`, '#9b6bff', 34);
    }

    // --- spawning ---
    state.shardTimer -= dt;
    if (state.shardTimer <= 0) {
      spawnShard();
      if (state.wave >= 3 && random.next() < 0.3) spawnShard();
      state.shardTimer = shardInterval() * random.range(0.75, 1.25);
    }
    state.sparkTimer -= dt;
    if (state.sparkTimer <= 0) {
      spawnSpark(KIND_SPARK);
      state.sparkTimer = SPARK.interval * random.range(0.7, 1.3);
    }
    state.sunTimer -= dt;
    if (state.sunTimer <= 0) {
      spawnSpark(KIND_SUN);
      state.sunTimer = SUNBURST.interval * random.range(0.85, 1.2);
    }
    state.heartTimer -= dt;
    if (state.heartTimer <= 0) {
      if (state.lives < LIVES) spawnSpark(KIND_HEART);
      state.heartTimer = HEART.interval;
    }

    // --- falling things ---
    updateFalls(dt, true);

    // --- shards against the ember ---
    for (const s of state.shards) {
      if (!s.active) continue;
      const dx = s.x - p.x;
      const dy = s.y - p.y;
      const distance = Math.hypot(dx, dy);
      if (distance < s.r + p.r) {
        if (p.dashTime > 0 || p.invuln > 0.35) {
          // A dashing ember shatters the shard instead of breaking on it.
          s.active = false;
          state.score += SHARD.shatterPoints;
          floatText(s.x, s.y, `+${SHARD.shatterPoints} SHATTER`, '#8fd8ff', 17);
          burst(s.x, s.y, 16, '#8fd8ff', 240, 0.55, 5);
          events |= EVENT_SHATTER;
        } else if (p.invuln <= 0) {
          s.active = false;
          state.lives -= 1;
          state.combo = 0;
          state.comboTimer = 0;
          state.shake = 15;
          p.invuln = PLAYER.invulnerable;
          burst(p.x, p.y, 30, '#ff5e1f', 320, 0.8, 7, 160);
          burst(p.x, p.y, 12, '#ffd94d', 200, 0.6, 5);
          events |= EVENT_HIT;
          if (state.lives <= 0) events |= EVENT_OVER;
        }
      } else if (!s.grazed && distance < s.r + p.r + SHARD.grazeDistance && s.y > p.y - 10 && s.y < p.y + p.r + 60) {
        // A shard that whips past the ember without touching it pays a graze bonus.
        s.grazed = true;
        state.score += SHARD.grazePoints;
        floatText(p.x + 26, p.y - 24, `+${SHARD.grazePoints} GRAZE`, '#8fd8ff', 14);
        events |= EVENT_GRAZE;
      }
    }

    // --- sparks against the ember ---
    for (const s of state.sparks) {
      if (!s.active) continue;
      const reach = (s.kind === KIND_SUN ? SUNBURST.collectRadius : s.kind === KIND_HEART ? HEART.collectRadius : SPARK.collectRadius);
      if (Math.hypot(s.x - p.x, s.y - p.y) < reach) {
        s.active = false;
        events |= collectSpark(s);
      }
    }

    updateParticles(dt);
    return events;
  }

  function emitTrail(dt) {
    const p = state.player;
    p.trailAge += dt;
    if (p.trailAge < 0.016) return;
    p.trailAge = 0;
    const speed = Math.hypot(p.vx, p.vy);
    for (let i = 0; i < state.particles.length; i += 1) {
      const part = state.particles[i];
      if (part.active) continue;
      part.active = true;
      part.x = p.x - (p.vx / Math.max(1, speed)) * 14 + (Math.random() - 0.5) * 8;
      part.y = p.y - (p.vy / Math.max(1, speed)) * 14 + (Math.random() - 0.5) * 8;
      part.vx = -p.vx * 0.12 + (Math.random() - 0.5) * 30;
      part.vy = -p.vy * 0.12 + 40 + Math.random() * 30;
      part.life = part.maxLife = 0.5 + Math.random() * 0.3;
      part.size = 5 + Math.random() * 7;
      part.color = Math.random() < 0.5 ? '#ffb347' : '#ff5e1f';
      part.gravity = -30;
      part.ring = false;
      return;
    }
  }

  function updateFalls(dt, collideFloor) {
    for (const s of state.shards) {
      if (!s.active) continue;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.angle += s.spin * dt;
      if (s.x < -40 || s.x > FIELD.width + 40 || s.y > FIELD.height + 40) s.active = false;
    }
    for (const s of state.sparks) {
      if (!s.active) continue;
      s.phase += dt * 2.2;
      s.x += Math.sin(s.phase) * SPARK.sway * dt;
      s.y += s.vy * dt;
      if (s.y > FIELD.height + 40) s.active = false;
    }
    void collideFloor;
  }

  function updateParticles(dt) {
    for (const p of state.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (const t of state.texts) {
      if (!t.active) continue;
      t.life -= dt;
      if (t.life <= 0) {
        t.active = false;
        continue;
      }
      t.y -= 34 * dt;
    }
  }

  reset();
  return { state, reset, step };
}
