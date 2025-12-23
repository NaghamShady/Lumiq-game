import { Vec2 } from './vec2';

/**
 * Ray: origin point + normalized direction vector
 */
export class Ray {
  constructor(public p: Vec2, public dir: Vec2) {
    // Ensure direction is normalized
    this.dir = dir.norm();
  }

  static fromPointDir(p: Vec2, dir: Vec2): Ray {
    return new Ray(p, dir);
  }

  static fromAngle(p: Vec2, angleRad: number): Ray {
    return new Ray(p, Vec2.fromAngle(angleRad));
  }

  at(t: number): Vec2 {
    return this.p.add(this.dir.mul(t));
  }

  clone(): Ray {
    return new Ray(this.p.clone(), this.dir.clone());
  }
}
