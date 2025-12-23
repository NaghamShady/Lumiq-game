/**
 * 2D Vector class for geometry calculations
 * Coordinate system: origin top-left, +x right, +y down
 */

export class Vec2 {
  constructor(public x: number, public y: number) {}

  static fromAngle(rad: number, len: number = 1): Vec2 {
    return new Vec2(Math.cos(rad) * len, Math.sin(rad) * len);
  }

  static zero(): Vec2 {
    return new Vec2(0, 0);
  }

  add(v: Vec2): Vec2 {
    return new Vec2(this.x + v.x, this.y + v.y);
  }

  sub(v: Vec2): Vec2 {
    return new Vec2(this.x - v.x, this.y - v.y);
  }

  mul(s: number): Vec2 {
    return new Vec2(this.x * s, this.y * s);
  }

  dot(v: Vec2): number {
    return this.x * v.x + this.y * v.y;
  }

  len(): number {
    return Math.sqrt(this.x * this.x + this.y * this.y);
  }

  lenSq(): number {
    return this.x * this.x + this.y * this.y;
  }

  norm(): Vec2 {
    const l = this.len();
    if (l < 1e-10) return new Vec2(0, 0);
    return new Vec2(this.x / l, this.y / l);
  }

  rotate(rad: number): Vec2 {
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    return new Vec2(
      this.x * cos - this.y * sin,
      this.x * sin + this.y * cos
    );
  }

  perp(): Vec2 {
    return new Vec2(-this.y, this.x);
  }

  angle(): number {
    return Math.atan2(this.y, this.x);
  }

  clone(): Vec2 {
    return new Vec2(this.x, this.y);
  }

  equals(v: Vec2, eps: number = 1e-6): boolean {
    return Math.abs(this.x - v.x) < eps && Math.abs(this.y - v.y) < eps;
  }
}
