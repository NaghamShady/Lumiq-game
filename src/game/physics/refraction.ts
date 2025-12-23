import { Vec2 } from '../geometry/vec2';

/**
 * Refract ray using Snell's law
 * n1 * sin(θ1) = n2 * sin(θ2)
 * I = incident direction (normalized)
 * N = surface normal (normalized, should oppose I)
 * Returns { dir, tir } where tir=true if Total Internal Reflection occurred
 */
export function refract(I: Vec2, N: Vec2, n1: number, n2: number): { dir: Vec2; tir: boolean } {
  const i = I.norm();
  const n = N.norm();
  
  const eta = n1 / n2;
  const cosi = -i.dot(n); // cos of incident angle (negative dot means normal opposes ray)
  
  const k = 1 - eta * eta * (1 - cosi * cosi);
  
  // Total Internal Reflection
  if (k < 0) {
    // Return reflected direction
    const reflected = i.sub(n.mul(2 * i.dot(n)));
    return { dir: reflected.norm(), tir: true };
  }
  
  // Vector form of Snell's law: T = η*I + (η*cosi - √k)*N
  const t = i.mul(eta).add(n.mul(eta * cosi - Math.sqrt(k)));
  return { dir: t.norm(), tir: false };
}
