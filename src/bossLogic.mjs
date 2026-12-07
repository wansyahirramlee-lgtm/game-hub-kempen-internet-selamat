export const BOSS_DAMAGE_PER_HIT = 10;
export const MAX_HERO_LIVES = 5;

/** Lose exactly one heart when Scam Master hits. */
export function loseHeroLife(currentLives) {
  if (!Number.isInteger(currentLives) || currentLives < 0 || currentLives > MAX_HERO_LIVES) {
    throw new RangeError(`Hero lives must be an integer from 0 to ${MAX_HERO_LIVES}.`);
  }
  return Math.max(0, currentLives - 1);
}

/** Odd-numbered levels use a sword swipe; even-numbered levels use a laser blast. */
export function attackTypeForLevel(levelNumber) {
  if (!Number.isInteger(levelNumber) || levelNumber < 1) {
    throw new RangeError("Level number must be a positive integer.");
  }
  return levelNumber % 2 === 1 ? "sword" : "laser";
}

/**
 * Pure health math for the 10-question boss-attack progression.
 * Health is represented as a percentage in the range 0..100.
 */
export function damageBoss(currentHealth, damage) {
  if (!Number.isFinite(currentHealth) || !Number.isFinite(damage)) {
    throw new TypeError("Boss health and damage must be finite numbers.");
  }
  const boundedHealth = Math.min(100, Math.max(0, currentHealth));
  const safeDamage = Math.max(0, damage);
  return Math.max(0, boundedHealth - safeDamage);
}
