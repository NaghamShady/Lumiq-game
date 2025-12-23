import { Vec2 } from '../geometry/vec2';
import { SceneObject } from './scene';

/**
 * Sample levels for each minigame
 */

// Mirror Lab Levels
export const mirrorLabLevels: SceneObject[][] = [
  // Level 1: Single fixed wall + 1 movable
  [
    {
      type: 'mirror',
      a: new Vec2(400, 300),
      b: new Vec2(500, 350),
      movable: false,
    },
    {
      type: 'mirror',
      a: new Vec2(600, 200),
      b: new Vec2(700, 250),
      movable: true,
    },
    {
      type: 'source',
      p: new Vec2(100, 300),
      dir: new Vec2(1, 0),
    },
    {
      type: 'target',
      c: new Vec2(750, 400),
      r: 24,
    },
  ],
  
  // Level 2: Two bounces
  [
    {
      type: 'mirror',
      a: new Vec2(300, 200),
      b: new Vec2(400, 250),
      movable: true,
    },
    {
      type: 'mirror',
      a: new Vec2(500, 350),
      b: new Vec2(600, 400),
      movable: true,
    },
    {
      type: 'source',
      p: new Vec2(100, 250),
      dir: new Vec2(1, 0),
    },
    {
      type: 'target',
      c: new Vec2(700, 450),
      r: 24,
    },
  ],
  
  // Level 3: Corridor at ~45°
  [
    {
      type: 'mirror',
      a: new Vec2(350, 200),
      b: new Vec2(450, 300),
      movable: true,
    },
    {
      type: 'source',
      p: new Vec2(100, 300),
      dir: new Vec2(1, 0),
    },
    {
      type: 'target',
      c: new Vec2(600, 100),
      r: 24,
    },
  ],
];

// Refraction Bay Levels
export const refractionBayLevels: SceneObject[][] = [
  // Level 1: Air→Glass bend toward normal
  [
    {
      type: 'boundary',
      a: new Vec2(400, 100),
      b: new Vec2(400, 500),
      n1: 1.0003, // Air
      n2: 1.5,   // Glass
    },
    {
      type: 'source',
      p: new Vec2(100, 300),
      dir: new Vec2(1, 0),
    },
    {
      type: 'target',
      c: new Vec2(650, 250),
      r: 24,
    },
  ],
  
  // Level 2: Glass→Air TIR
  [
    {
      type: 'boundary',
      a: new Vec2(300, 100),
      b: new Vec2(300, 500),
      n1: 1.5,   // Glass
      n2: 1.0003, // Air
    },
    {
      type: 'source',
      p: new Vec2(100, 300),
      dir: new Vec2(1, 0),
    },
    {
      type: 'target',
      c: new Vec2(200, 450),
      r: 24,
    },
  ],
  
  // Level 3: Air→Water→Air two boundaries
  [
    {
      type: 'boundary',
      a: new Vec2(300, 100),
      b: new Vec2(300, 500),
      n1: 1.0003, // Air
      n2: 1.333,  // Water
    },
    {
      type: 'boundary',
      a: new Vec2(500, 100),
      b: new Vec2(500, 500),
      n1: 1.333,  // Water
      n2: 1.0003, // Air
    },
    {
      type: 'source',
      p: new Vec2(100, 300),
      dir: new Vec2(1, 0),
    },
    {
      type: 'target',
      c: new Vec2(650, 280),
      r: 24,
    },
  ],
];

// Prism Garden Levels
export const prismGardenLevels: SceneObject[][] = [
  // Level 1: Rotate only
  [
    {
      type: 'prism',
      vertices: [
        new Vec2(400, 250),
        new Vec2(450, 350),
        new Vec2(350, 350),
      ],
      rotation: 0,
    },
    {
      type: 'source',
      p: new Vec2(100, 300),
      dir: new Vec2(1, 0),
    },
    {
      type: 'target',
      c: new Vec2(600, 200),
      r: 24,
      color: 'red',
    },
    {
      type: 'target',
      c: new Vec2(620, 220),
      r: 24,
      color: 'green',
    },
    {
      type: 'target',
      c: new Vec2(640, 240),
      r: 24,
      color: 'blue',
    },
  ],
  
  // Level 2: Rotate+translate
  [
    {
      type: 'prism',
      vertices: [
        new Vec2(350, 200),
        new Vec2(400, 300),
        new Vec2(300, 300),
      ],
      rotation: Math.PI / 6,
    },
    {
      type: 'source',
      p: new Vec2(100, 250),
      dir: new Vec2(1, 0),
    },
    {
      type: 'target',
      c: new Vec2(550, 150),
      r: 24,
      color: 'red',
    },
    {
      type: 'target',
      c: new Vec2(570, 170),
      r: 24,
      color: 'green',
    },
    {
      type: 'target',
      c: new Vec2(590, 190),
      r: 24,
      color: 'blue',
    },
  ],
  
  // Level 3: Narrow aperture
  [
    {
      type: 'prism',
      vertices: [
        new Vec2(400, 280),
        new Vec2(420, 320),
        new Vec2(380, 320),
      ],
      rotation: 0,
    },
    {
      type: 'source',
      p: new Vec2(100, 300),
      dir: new Vec2(1, 0),
    },
    {
      type: 'target',
      c: new Vec2(600, 250),
      r: 24,
      color: 'red',
    },
    {
      type: 'target',
      c: new Vec2(610, 260),
      r: 24,
      color: 'green',
    },
    {
      type: 'target',
      c: new Vec2(620, 270),
      r: 24,
      color: 'blue',
    },
  ],
];
