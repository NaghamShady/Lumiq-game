/**
 * Target placement logic with constraints
 * Ensures targets are placed in valid, solvable positions
 */

import { mulberry32, hashStr, getDailySeed } from "../random/rng";
import { Vec2 } from "../geometry/vec2";

/**
 * Check if a target position can be hit with a reflection from the source
 * For a reflection to work, there must be a mirror position where:
 * - The mirror can intercept the beam from source
 * - The reflected beam can hit the target
 */
function canHitWithReflection(source: Vec2, target: Vec2, bounds: Bounds): boolean {
  const sourceToTarget = target.sub(source);
  const distance = sourceToTarget.len();
  
  // Minimum distance for a solvable reflection (need space for mirror)
  if (distance < 150) {
    return false;
  }
  
  // Maximum distance (should be within canvas)
  if (distance > Math.max(bounds.w, bounds.h) * 1.5) {
    return false;
  }
  
  // Check if target is in a reasonable position relative to source
  // For reflection levels, source is typically on the left
  // Target should be on the right side or upper/lower right quadrant
  const sourceX = source.x;
  const targetX = target.x;
  const sourceY = source.y;
  const targetY = target.y;
  
  // Target should be to the right of source (or at least not too far left)
  if (targetX < sourceX + 80) {
    return false; // Target too close or to the left of source
  }
  
  // Check if there's enough vertical or horizontal separation for a good reflection angle
  const horizontalSep = Math.abs(targetX - sourceX);
  const verticalSep = Math.abs(targetY - sourceY);
  
  // Need some angle (not perfectly horizontal or vertical)
  // But allow reasonable angles
  if (horizontalSep < 100 && verticalSep < 100) {
    return false; // Too close in both dimensions
  }
  
  // Test if we can find a valid mirror position
  // Try mirror positions at different points between source and target
  const margin = 60; // Minimum distance from edges for mirror placement
  const testFractions = [0.35, 0.4, 0.45, 0.5, 0.55, 0.6];
  
  for (const frac of testFractions) {
    const mirrorX = sourceX + (targetX - sourceX) * frac;
    const mirrorY = sourceY + (targetY - sourceY) * frac;
    
    // Check if mirror position is within bounds
    if (mirrorX < bounds.x + margin || mirrorX > bounds.x + bounds.w - margin) continue;
    if (mirrorY < bounds.y + margin || mirrorY > bounds.y + bounds.h - margin) continue;
    
    // Calculate vectors from mirror to source and target
    const toSource = source.sub(new Vec2(mirrorX, mirrorY)).norm();
    const toTarget = target.sub(new Vec2(mirrorX, mirrorY)).norm();
    
    // For reflection: the mirror normal should bisect the angle
    // Normal = normalized sum of (normalized toSource + normalized toTarget)
    const normal = toSource.add(toTarget);
    const normalLen = normal.len();
    if (normalLen < 0.01) continue; // Vectors are opposite, skip
    
    const normalNorm = normal.mul(1 / normalLen);
    
    // Calculate reflected direction: R = I - 2(I·N)N
    const dot = toSource.dot(normalNorm);
    const reflected = toSource.sub(normalNorm.mul(2 * dot));
    
    // Check if reflected direction points toward target (within reasonable angle)
    const angleToTarget = Math.acos(Math.max(-1, Math.min(1, reflected.dot(toTarget))));
    if (angleToTarget < Math.PI / 4) { // Within 45 degrees is acceptable
      return true; // Valid reflection position found
    }
  }
  
  // Fallback: If target is in a generally good area (right side, with some angle), accept it
  const relativeX = targetX - sourceX;
  const relativeY = targetY - sourceY;
  
  // Target should be to the right and have some vertical component
  if (relativeX > 120 && Math.abs(relativeY) > 40) {
    return true; // Generally good position for reflection
  }
  
  return false;
}

export type Bounds = { x: number; y: number; w: number; h: number };

export interface TargetPlacementOptions {
  levelId: string;
  attempt: number;              // increase to reroll
  bounds: Bounds;               // playable canvas region
  minEdgePad?: number;          // e.g., 32
  minFromSource?: number;       // e.g., 120
  minFromMirrors?: number;      // e.g., 40
  mirrors: { a: Vec2; b: Vec2 }[];
  source: { p: Vec2 };
  dailyMode?: boolean;          // use daily seed instead of attempt
}

/**
 * Place target at a valid position
 * Returns a Vec2 position that satisfies all constraints
 */
export function placeTarget(opts: TargetPlacementOptions): Vec2 {
  const {
    levelId,
    attempt,
    bounds,
    minEdgePad = 24,
    minFromSource = 120,
    minFromMirrors = 40,
    mirrors,
    source,
    dailyMode = false,
  } = opts;

  // Use daily seed if enabled, otherwise use attempt-based seed
  // For extra randomness, combine attempt with a timestamp component
  const seedValue = dailyMode ? getDailySeed() : attempt;
  const seedStr = `${levelId}:${seedValue}`;
  const seed = hashStr(seedStr);
  const rnd = mulberry32(seed);
  
  // Debug: log seed info (can be removed later)
  if (typeof window !== 'undefined' && (window as any).DEBUG_TARGET) {
    console.log('Target placement seed:', { levelId, attempt, seedValue, seedStr, seed });
  }

  // Try up to 200 times to find a valid position
  for (let tries = 0; tries < 200; tries++) {
    const x = bounds.x + minEdgePad + rnd() * (bounds.w - 2 * minEdgePad);
    const y = bounds.y + minEdgePad + rnd() * (bounds.h - 2 * minEdgePad);
    const c = new Vec2(x, y);

    // Check minimum distance from source
    if (c.sub(source.p).len() < minFromSource) continue;

    // Check minimum distance from all mirrors
    const farFromMirrors = mirrors.every(m => {
      const ab = m.b.sub(m.a);
      const abDotAb = ab.dot(ab);
      
      if (abDotAb < 1e-10) {
        // Degenerate mirror (point), check distance to point
        return c.sub(m.a).len() >= minFromMirrors;
      }
      
      const ac = c.sub(m.a);
      const t = Math.max(0, Math.min(1, ac.dot(ab) / abDotAb));
      const closest = m.a.add(ab.mul(t));
      
      return c.sub(closest).len() >= minFromMirrors;
    });

    if (!farFromMirrors) continue;

    // For reflection levels, validate that target can be hit with a reflection
    // (Skip this check if mirrors already exist, as they might be pre-placed)
    if (mirrors.length === 0 && levelId.includes('level_')) {
      if (!canHitWithReflection(source.p, c, bounds)) {
        continue; // Try another position
      }
    }

    // Valid position found!
    return c;
  }

  // Fallback: ensure it's a valid reflection position
  console.warn('Could not find valid target position after 200 tries, using fallback');
  const fallbackX = bounds.x + bounds.w * 0.75;
  const fallbackY = bounds.y + bounds.h * 0.35;
  const fallback = new Vec2(fallbackX, fallbackY);
  
  // If fallback doesn't work for reflection, try a better position
  if (mirrors.length === 0 && levelId.includes('level_')) {
    // Try upper-right or lower-right quadrant
    const sourceX = source.p.x;
    const sourceY = source.p.y;
    
    // Try positions that are definitely reachable via reflection
    const goodPositions = [
      new Vec2(sourceX + 300, sourceY - 100), // Upper right
      new Vec2(sourceX + 300, sourceY + 100), // Lower right
      new Vec2(sourceX + 250, sourceY - 150),  // Upper right (more angle)
      new Vec2(sourceX + 250, sourceY + 150), // Lower right (more angle)
    ];
    
    for (const pos of goodPositions) {
      // Check if within bounds
      if (pos.x >= bounds.x + minEdgePad && pos.x <= bounds.x + bounds.w - minEdgePad &&
          pos.y >= bounds.y + minEdgePad && pos.y <= bounds.y + bounds.h - minEdgePad) {
        if (canHitWithReflection(source.p, pos, bounds)) {
          return pos;
        }
      }
    }
  }
  
  return fallback;
}

/**
 * Get the seed string used for placement (for debug display)
 */
export function getPlacementSeed(levelId: string, attempt: number, dailyMode: boolean = false): string {
  const seedValue = dailyMode ? getDailySeed() : attempt;
  return `${levelId}:${seedValue}`;
}

