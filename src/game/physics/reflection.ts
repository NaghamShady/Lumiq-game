import { Vec2 } from '../geometry/vec2';

const EPS = 1e-6;
const GRAZING_THRESHOLD = Math.cos(89 * Math.PI / 180); // cos(89°) ≈ 0.017

/**
 * Reflect direction vector off a normal
 * Law of reflection: r = d - 2(d·n)n
 * where d is incident direction, n is normal, r is reflected direction
 * 
 * This is a stable, robust implementation that:
 * - Normalizes all vectors
 * - Uses the standard reflection formula
 * - Returns normalized result
 */
export function reflect(incident: Vec2, normal: Vec2): Vec2 {
  // Normalize inputs
  const d = incident.norm();
  const n = normal.norm();
  
  // Calculate dot product: d · n
  const dotProduct = d.dot(n);
  
  // Reflection formula: r = d - 2(d·n)n
  const reflected = d.sub(n.mul(2 * dotProduct));
  
  // Return normalized result
  return reflected.norm();
}

/**
 * Check if ray is approaching the front face of a mirror
 * Returns true if dot(dir, normal) < -EPS (ray approaching front)
 */
export function isApproachingFront(dir: Vec2, normal: Vec2): boolean {
  const d = dir.norm();
  const n = normal.norm();
  return d.dot(n) < -EPS;
}

/**
 * Check if incidence angle is too grazing (nearly parallel)
 * Returns true if abs(dot(dir, normal)) < GRAZING_THRESHOLD
 */
export function isGrazing(dir: Vec2, normal: Vec2): boolean {
  const d = dir.norm();
  const n = normal.norm();
  return Math.abs(d.dot(n)) < GRAZING_THRESHOLD;
}

/**
 * Clamp incidence angle to prevent grazing issues
 * If angle is too shallow, clamp to 89° max
 */
export function clampIncidenceAngle(dir: Vec2, normal: Vec2): Vec2 {
  const d = dir.norm();
  const n = normal.norm();
  const dot = d.dot(n);
  
  // If too grazing, adjust direction to have max 89° incidence
  if (Math.abs(dot) < GRAZING_THRESHOLD) {
    // Clamp to 89°: create new direction with cos(89°) dot product
    const clampedDot = Math.sign(dot) * GRAZING_THRESHOLD;
    // Project d onto plane perpendicular to n, then add clamped component
    const perpComponent = d.sub(n.mul(dot));
    const clampedComponent = n.mul(clampedDot);
    return perpComponent.add(clampedComponent).norm();
  }
  
  return d;
}
