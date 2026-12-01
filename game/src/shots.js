// The screenshot scenes behind ?shot=start|play|storm|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot
// (look ahead in each of eight directions, keep clear of shards, chase the nearest spark
// when that is safe), so the frame is what a short game really looks like and the same
// seed always gives the same frame.

import { FIELD, STEP } from './config.js';
import { EVENT_OVER, KIND_SHARD, KIND_SUN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const STORM_SECONDS = 45;
const END_LIMIT_SECONDS = 600;
/**
 * How far ahead, in seconds, the autopilot checks each way it could move: the play and
 * storm scenes' pilot looks well ahead and keeps all its lives; the end scene's looks
 * only a moment ahead, so it is caught out once the storm thickens, as a hurried player is.
 */
const HORIZON_PLAY = 0.8;
const HORIZON_STORM = 1.0;
const HORIZON_END = 0.22;
const SAMPLE = 1 / 30;
/** The eight compass directions plus staying put. */
const DIRECTIONS = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
  { x: 0.7071, y: 0.7071 },
  { x: -0.7071, y: 0.7071 },
  { x: 0.7071, y: -0.7071 },
  { x: -0.7071, y: -0.7071 },
];
/** Extra room, all round, it keeps between the ember and a shard. */
const MARGIN = 12;
/**
 * The speed the pilot assumes it can reach in its lookahead. The ember accelerates
 * rather than teleporting to full speed, so this is deliberately below its top speed:
 * a plan that only works at full speed is a plan that gets the ember killed.
 */
const PREDICT_SPEED = 380;

/** Seconds until moving in `direction` runs the ember into a shard; Infinity when it never does. */
function timeToHit(state, direction, horizon) {
  const player = state.player;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - player.r, Math.max(player.r, player.x + direction.x * PREDICT_SPEED * t));
    const y = Math.min(690 - player.r, Math.max(player.r, player.y + direction.y * PREDICT_SPEED * t));
    for (let index = 0; index < state.shards.length; index += 1) {
      const shard = state.shards[index];
      if (!shard.active || shard.kind !== KIND_SHARD) continue;
      const sx = shard.x + shard.vx * t;
      const sy = shard.y + shard.vy * t;
      const dx = sx - x;
      const dy = sy - y;
      if (dx * dx + dy * dy < (shard.r + player.r + MARGIN) * (shard.r + player.r + MARGIN)) return t;
    }
  }
  return Infinity;
}

/**
 * Of the safe ways to move, the one most toward the nearest spark (a sunburst first);
 * else the one that is hit last. Returns the steering vector for one step.
 */
function autopilot(state, horizon) {
  const player = state.player;
  let target = null;
  let targetScore = Infinity;
  for (let index = 0; index < state.sparks.length; index += 1) {
    const spark = state.sparks[index];
    if (!spark.active) continue;
    const distance = Math.hypot(spark.x - player.x, spark.y - player.y) + (spark.kind === KIND_SUN ? -400 : 0);
    if (distance < targetScore) {
      targetScore = distance;
      target = spark;
    }
  }
  const wanted = { x: 0, y: 0 };
  if (target !== null) {
    const dx = target.x - player.x;
    const dy = target.y - player.y;
    const length = Math.hypot(dx, dy) || 1;
    wanted.x = dx / length;
    wanted.y = dy / length;
  } else {
    wanted.x = 0;
    wanted.y = -0.4;
  }

  let best = { x: 0, y: 0 };
  let bestAlign = -Infinity;
  let safest = { x: 0, y: 0 };
  let safestTime = -1;
  for (const direction of DIRECTIONS) {
    const time = timeToHit(state, direction, horizon);
    if (time > safestTime) {
      safestTime = time;
      safest = direction;
    }
    if (time === Infinity) {
      const align = direction.x * wanted.x + direction.y * wanted.y;
      if (align > bestAlign) {
        bestAlign = align;
        best = direction;
      }
    }
  }
  return safestTime === Infinity ? best : safest;
}

/**
 * The closest shard to the ember right now and how far away it is, or null when the
 * sky is clear. The dash decision reads this, not the whole storm.
 */
function nearestShard(state) {
  const player = state.player;
  let closest = null;
  let closestDistance = Infinity;
  for (const shard of state.shards) {
    if (!shard.active) continue;
    const distance = Math.hypot(shard.x - player.x, shard.y - player.y);
    if (distance < closestDistance) {
      closestDistance = distance;
      closest = shard;
    }
  }
  return closest === null ? null : { shard: closest, distance: closestDistance };
}

/**
 * Set `world` to the named scene (start, play, storm or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'storm' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, { x: 0, y: 0 }, false, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'storm' ? STORM_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : name === 'storm' ? HORIZON_STORM : HORIZON_PLAY;
  for (let index = 0; index < limit / STEP; index += 1) {
    const move = autopilot(world.state, horizon);
    // Dash when a shard is about to arrive and the chosen way out is not clear for
    // long: the dash shatters the shard instead of letting it land.
    let dash = false;
    const player = world.state.player;
    if (player.dashCooldown <= 0) {
      const threat = nearestShard(world.state);
      if (threat !== null && threat.distance < 130 && timeToHit(world.state, move, 0.35) < 0.35) dash = true;
    }
    if (world.step(STEP, move, dash, false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
