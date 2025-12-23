import { Vec2 } from '../geometry/vec2';
import type { Lens } from '../../types/optics';
import type { Prism } from '../physics/prism';

/**
 * Scene object types for different minigames
 */

export interface Mirror {
  type: 'mirror';
  a: Vec2;
  b: Vec2;
  movable: boolean;
}

export interface Boundary {
  type: 'boundary';
  a: Vec2;
  b: Vec2;
  n1: number;  // Refractive index medium 1
  n2: number;  // Refractive index medium 2
}

export interface LensObject {
  type: 'lens';
  center: Vec2;
  angle: number;  // Rotation in radians
  f: number;      // Focal length (px)
  lensType: 'convex' | 'concave';
}

export interface PrismObject {
  type: 'prism';
  vertices: Vec2[];
  rotation: number;
}

export interface Target {
  type: 'target';
  c: Vec2;
  r: number;
  color?: 'white' | 'red' | 'green' | 'blue';
}

export interface Source {
  type: 'source';
  p: Vec2;
  dir: Vec2;  // Normalized direction
}

export type SceneObject = Mirror | Boundary | LensObject | PrismObject | Target | Source;
