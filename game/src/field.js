// The field: the world the turkey runs through. It owns the turkey, the
// farmer, the obstacles, the corn, the falling knives, the distance, the
// score and the lives, and it turns player input into events the game loop
// (main.js) reacts to. The turkey runs right; the world scrolls left under
// it; the farmer chases from behind. Reach the woods and the turkey escapes.
import {
  FIELD, STEP, PX_PER_M, ESCAPE_M, LIVES, TURKEY, FARMER, BURST, CORN, STAGES,
} from './config.js';
import { createRandom } from './random.js';
import { createTurkey, updateTurkey } from './turkey.js';
import {
  createFarmer, updateFarmer, farmerPushback,
  FARMER_CHASING, FARMER_SEARCHING, FARMER_CORNERING,
} from './farmer.js';
import {
  ACTION_LEFT, ACTION_RIGHT, ACTION_JUMP, ACTION_DUCK, ACTION_BURST,
} from './input.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_GOLD = 4;
export const EVENT_CAUGHT = 8;
export const EVENT_ESCAPED = 16;
export const EVENT_STAGE = 32;
export const EVENT_OVER = 64;
export const EVENT_HIDE = 128;
export const EVENT_BURST = 256;
export const EVENT_JUMP = 512;

const OBSTACLE_DEFS = {
  fence: { width: 26, height: 46, kind: 'fence' },
  bale: { width: 72, height: 60, kind: 'bale' },
  crate: { width: 60, height: 56, kind: 'crate' },
  pitchfork: { width: 30, height: 42, kind: 'pitchfork' },
  oven: { width: 116, height: 72, kind: 'oven' },
  pot: { width: 50, height: 44, kind: 'pot' },
  mud: { width: 130, height: 12, kind: 'mud' },
};

const STAGE_OBSTACLES = [
  ['fence', 'bale', 'mud'],
  ['fence', 'bale', 'crate', 'pitchfork', 'mud'],
  ['crate', 'pitchfork', 'oven', 'pot', 'mud'],
];

export function stageFor(distanceM) {
  for (let i = STAGES.length - 1; i >= 0; i -= 1) {
    if (distanceM >= STAGES[i].fromM) return i;
  }
  return 0;
}

export function createField(seed) {
  const field = {
    random: createRandom(seed),
    seed,
    distanceM: 0,
    score: 0,
    lives: LIVES,
    scrollX: 0,
    time: 0,
    turkey: createTurkey(),
    farmer: createFarmer(),
    obstacles: [],
    corns: [],
    knives: [],
    nextSpawnX: 750,
    nextCornX: 520,
    nextKnifeAt: 3,
    stageIndex: 0,
    over: false,
    escaped: false,
    flash: 0,
    prevFarmerState: FARMER_CHASING,
  };
  return field;
}

export function resetField(field, seed) {
  const fresh = createField(seed);
  Object.assign(field, fresh);
}

function pickObstacle(field) {
  const kinds = STAGE_OBSTACLES[field.stageIndex];
  const roll = field.random();
  return kinds[Math.floor(roll * kinds.length)];
}

function spawnObstacle(field, worldX) {
  const kind = pickObstacle(field);
  const def = OBSTACLE_DEFS[kind];
  field.obstacles.push({ kind, worldX, width: def.width, height: def.height, hit: false });
}

function spawnCorn(field, worldX, golden) {
  field.corns.push({
    worldX,
    y: FIELD.groundY - 46 - (field.random() < 0.4 ? 46 : 0),
    kind: golden ? 'gold' : 'corn',
    taken: false,
    bob: field.random() * Math.PI * 2,
  });
}

function spawnCornRun(field, worldX) {
  const count = 2 + Math.floor(field.random() * 2);
  for (let i = 0; i < count; i += 1) {
    spawnCorn(field, worldX + i * 44, field.random() < 0.12);
  }
}

function spawnKnife(field) {
  // Aim where the turkey will be when the knife lands (warn + fall time),
  // so cruising straight on is punished and a speed change dodges it.
  const travel = 0.6 + (FIELD.groundY + 50) / 950;
  const lead = field.turkey.speed * travel * (0.9 + field.random() * 0.2);
  field.knives.push({
    targetX: TURKEY.x + lead,
    y: -50,
    state: 'warn',
    timer: 0.6,
    speed: 950,
  });
}

function overlaps(ax, aw, bx, bw) {
  return ax < bx + bw && ax + aw > bx;
}

/** One fixed step of the world. Returns a bitmask of events. */
export function updateField(field, dt, input) {
  if (field.over) return EVENT_NONE;
  let events = EVENT_NONE;
  field.time += dt;
  if (field.flash > 0) field.flash -= dt;

  const turkey = field.turkey;
  const farmer = field.farmer;
  const stage = STAGES[field.stageIndex];

  const move = input.held(ACTION_RIGHT) ? 1 : input.held(ACTION_LEFT) ? -1 : 0;
  const jump = input.pressed(ACTION_JUMP);
  const duck = input.held(ACTION_DUCK);
  const burst = input.pressed(ACTION_BURST);

  // Hiding: hold Down beside a hay bale and the turkey ducks behind it.
  let nearBale = null;
  if (duck && turkey.onGround && !turkey.hiding) {
    for (const ob of field.obstacles) {
      if (ob.kind !== 'bale') continue;
      const sx = ob.worldX - field.scrollX;
      if (sx > turkey.x - 30 && sx < turkey.x + 110) { nearBale = ob; break; }
    }
    if (nearBale) {
      turkey.hiding = true;
      turkey.hideTime = 0;
      events |= EVENT_HIDE;
    }
  }
  if (turkey.hiding && (jump || move !== 0)) {
    turkey.hiding = false;
  }

  const turkeyEvents = updateTurkey(turkey, dt, turkey.hiding ? 0 : move, jump, duck, burst);
  if (turkeyEvents.includes('jump')) events |= EVENT_JUMP;
  if (turkeyEvents.includes('burst')) events |= EVENT_BURST;
  if (turkey.hiding) turkey.speed = 0;

  // The farmer: chasing, searching a bale, or cornering a hidden turkey.
  const farmerEvent = updateFarmer(farmer, dt, turkey.speed, turkey.hiding, stage.farmerBonus);
  if (farmerEvent === 'caught') {
    loseLife(field);
    events |= EVENT_CAUGHT;
    if (field.lives <= 0) {
      field.over = true;
      events |= EVENT_OVER;
      return events;
    }
  }
  // The farmer gave up searching: the turkey slips out and he falls behind.
  if (field.prevFarmerState === FARMER_SEARCHING && farmer.state === FARMER_CHASING && turkey.hiding) {
    turkey.hiding = false;
    farmer.gap = 350;
  }
  field.prevFarmerState = farmer.state;

  // Distance and score: the turkey only gains ground while it runs.
  const px = turkey.speed * dt;
  field.scrollX += px;
  field.distanceM += px / PX_PER_M;
  field.score += Math.floor(px / PX_PER_M);

  // Stage changes as the turkey runs farther from the farm.
  const nextStage = stageFor(field.distanceM);
  if (nextStage !== field.stageIndex) {
    field.stageIndex = nextStage;
    events |= EVENT_STAGE;
  }

  if (field.distanceM >= ESCAPE_M) {
    field.over = true;
    field.escaped = true;
    events |= EVENT_ESCAPED | EVENT_OVER;
    return events;
  }

  // Spawn obstacles and corn ahead of the visible field.
  const ahead = field.scrollX + FIELD.width + 420;
  while (field.nextSpawnX < ahead) {
    spawnObstacle(field, field.nextSpawnX);
    const gap = stage.gapMin + field.random() * (stage.gapMax - stage.gapMin);
    field.nextSpawnX += gap;
  }
  while (field.nextCornX < ahead) {
    spawnCornRun(field, field.nextCornX);
    field.nextCornX += 480 + field.random() * 420;
  }
  // Falling carving knives only in the kitchen.
  if (field.stageIndex === 2) {
    field.nextKnifeAt -= dt;
    if (field.nextKnifeAt <= 0) {
      spawnKnife(field);
      field.nextKnifeAt = 2.2 + field.random() * 1.4;
    }
  }

  // Falling knives: warn, then drop fast.
  for (const knife of field.knives) {
    if (knife.state === 'warn') {
      knife.timer -= dt;
      if (knife.timer <= 0) knife.state = 'fall';
    } else if (knife.state === 'fall') {
      knife.y += knife.speed * dt;
      if (knife.y > FIELD.groundY - 30) {
        knife.state = 'stuck';
        knife.timer = 1.2;
      }
      if (turkey.invulnerable <= 0 && !turkey.hiding
        && overlaps(knife.targetX - 12, 24, turkey.x, turkey.width)
        && knife.y + 46 > turkey.y && knife.y < turkey.y + turkey.height) {
        loseLife(field);
        events |= EVENT_HIT;
        knife.state = 'gone';
        if (field.lives <= 0) {
          field.over = true;
          events |= EVENT_OVER;
          return events;
        }
      }
    } else if (knife.state === 'stuck') {
      knife.timer -= dt;
      if (knife.timer <= 0) knife.state = 'gone';
    }
  }
  field.knives = field.knives.filter((k) => k.state !== 'gone');

  // Corn: collect it for points.
  for (const corn of field.corns) {
    if (corn.taken) continue;
    const sx = corn.worldX - field.scrollX;
    if (sx < -60) { corn.taken = true; continue; }
    if (overlaps(sx - 13, 26, turkey.x, turkey.width)
      && corn.y + 13 > turkey.y - 6 && corn.y - 13 < turkey.y + turkey.height) {
      corn.taken = true;
      const pts = corn.kind === 'gold' ? CORN.goldPoints : CORN.points;
      field.score += pts;
      events |= corn.kind === 'gold' ? EVENT_GOLD : EVENT_CORN;
    }
  }
  field.corns = field.corns.filter((c) => !c.taken && c.worldX - field.scrollX > -80);

  // Obstacles: mud slows, the rest are jumped or they trip the turkey.
  let inMud = false;
  for (const ob of field.obstacles) {
    const sx = ob.worldX - field.scrollX;
    if (sx < -220) continue;
    if (ob.kind === 'mud') {
      if (turkey.onGround && overlaps(sx, ob.width, turkey.x, turkey.width)) inMud = true;
      continue;
    }
    if (ob.hit || turkey.invulnerable > 0 || turkey.hiding) continue;
    const top = FIELD.groundY - ob.height;
    if (overlaps(sx, ob.width, turkey.x, turkey.width)
      && turkey.y + turkey.height > top + 6) {
      ob.hit = true;
      loseLife(field);
      events |= EVENT_HIT;
      if (field.lives <= 0) {
        field.over = true;
        events |= EVENT_OVER;
        return events;
      }
    }
  }
  if (inMud) turkey.speed = Math.min(turkey.speed, TURKEY.walk);
  field.obstacles = field.obstacles.filter((o) => o.worldX - field.scrollX > -240);

  return events;
}

function loseLife(field) {
  field.lives -= 1;
  field.turkey.invulnerable = TURKEY.invulnerable;
  field.turkey.hiding = false;
  field.flash = 0.35;
  farmerPushback(field.farmer);
  field.turkey.speed = TURKEY.walk;
}
