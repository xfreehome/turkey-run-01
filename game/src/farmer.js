// The farmer: the chase. He runs behind the turkey and gains whenever it
// slows, trips or hides badly. When the turkey hides behind a hay bale he
// stops and searches; if the turkey hid while he was close, he corners it.
// When he reaches the turkey he grabs it: a life is lost and the turkey
// wriggles free with a pushback. He never stops for good.
import { FARMER } from './config.js';

export const FARMER_CHASING = 'chasing';
export const FARMER_SEARCHING = 'searching';
export const FARMER_CORNERING = 'cornering';

export function createFarmer() {
  return {
    gap: FARMER.startGap,
    state: FARMER_CHASING,
    searchTime: 0,
    legPhase: 0,
    armSwing: 0,
  };
}

/**
 * Advance the farmer one step. `turkeySpeed` is how fast the turkey runs,
 * `turkeyHidden` whether it is behind a bale, `stageBonus` how much faster
 * he is in the current stage. Returns 'caught' when he reaches the turkey.
 */
export function updateFarmer(farmer, dt, turkeySpeed, turkeyHidden, stageBonus) {
  const speed = FARMER.baseSpeed + stageBonus;
  farmer.legPhase += (speed / 55) * dt;
  farmer.armSwing += dt * 6;

  if (farmer.state === FARMER_SEARCHING) {
    farmer.searchTime -= dt;
    // He wanders while he looks, so a good hide buys real distance.
    farmer.gap = Math.min(420, farmer.gap + 60 * dt);
    if (farmer.searchTime <= 0) {
      farmer.state = FARMER_CHASING;
      farmer.gap = Math.max(farmer.gap, 120);
    }
    return null;
  }

  if (farmer.state === FARMER_CORNERING) {
    farmer.gap -= speed * 1.6 * dt;
    if (farmer.gap <= 0) {
      farmer.state = FARMER_CHASING;
      return 'caught';
    }
    return null;
  }

  if (turkeyHidden) {
    if (farmer.gap <= FARMER.hideSpotRange) {
      farmer.state = FARMER_CORNERING;
    } else {
      farmer.state = FARMER_SEARCHING;
      farmer.searchTime = FARMER.searchTime;
    }
    return null;
  }

  farmer.gap += (speed - turkeySpeed) * dt;
  if (farmer.gap <= 0) {
    farmer.gap = 0;
    return 'caught';
  }
  if (farmer.gap > 900) farmer.gap = 900;
  return null;
}

/** The farmer gives up searching and the turkey slips out behind him. */
export function farmerGiveUp(farmer) {
  farmer.state = FARMER_CHASING;
  farmer.gap = Math.max(farmer.gap, 140);
}

/** After a catch the turkey wriggles free and the farmer is shoved back. */
export function farmerPushback(farmer) {
  farmer.state = FARMER_CHASING;
  farmer.gap = FARMER.catchPushback;
}

export function farmerX(turkeyX, farmer) {
  return turkeyX - farmer.gap - 56;
}
