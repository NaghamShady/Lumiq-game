/**
 * Core optics types for Lens Factory
 * Matches specification: types/optics.ts
 */

export type Vec2 = { x: number; y: number };

export type Ray = { 
  origin: Vec2; 
  dir: Vec2;  // dir normalized
};

export enum LensType { 
  Convex = 'convex', 
  Concave = 'concave' 
}

export interface Lens {
  center: Vec2;
  angleRad: number;      // lens optical axis direction (in radians)
  focalLengthPx: number; // f (signed: >0 convex, <0 concave)
  widthPx: number;       // visual only
  heightPx: number;      // visual only
  type: LensType;
  nLens?: number;        // Refractive index of lens material (default 1.50)
}

export interface Medium {
  name: string;
  n: number; // Refractive index
}

export interface RefractionEvent {
  p: Vec2;
  thetaI: number;  // Incident angle in degrees
  thetaT: number;  // Transmitted angle in degrees
  n1: number;
  n2: number;
  surface?: 'entry' | 'exit';
}

export interface ThinLensResult {
  outgoing: Ray | null;
  do: number;        // Object distance
  di: number;        // Image distance (signed: + real, - virtual)
  imageReal: boolean;
  magnification?: number;
}

export interface FMarkers {
  F1: Vec2;    // Focus on object side
  F2: Vec2;    // Focus on image side
  twoF1: Vec2; // 2F on object side
  twoF2: Vec2; // 2F on image side
}

