/**
 * Prism Garden levels
 * Levels focusing on dispersion and color separation
 */

import type { Band } from '../../game/physics/dispersion';
import type { DispersiveMaterial } from '../../game/physics/dispersion';
import { Vec2 } from '../../game/geometry/vec2';

export interface PrismTarget {
  id: string;
  pos: Vec2;
  radius: number;
  accepts: Band[]; // Which color bands this target accepts
}

export interface PrismLevelGoal {
  requiredBands: Band[]; // e.g., ['G'] or ['R','V']
  allowOthers?: boolean; // default true, set false to require only these
}

export interface PrismLevel {
  id: string;
  name: string;
  start: { source: Vec2; directionDeg: number };
  targets: PrismTarget[];
  available: { mirror: number; prism: number };
  prismDefaults?: { 
    material: DispersiveMaterial; 
    apexAngleDeg: number; 
    width: number;
  };
  goal: PrismLevelGoal;
  learningFocus?: string;
}

export const PRISM_LEVELS: PrismLevel[] = [
  {
    id: 'rainbow-split',
    name: 'Rainbow Split',
    start: { 
      source: new Vec2(50, 300), // Far left like other games
      directionDeg: 0 
    },
    targets: [
      { 
        id: 't1', 
        pos: new Vec2(850, 320), // Right side, center vertically
        radius: 22, 
        accepts: ['O'] // Accept Orange light
      }
    ],
    available: { mirror: 0, prism: 1 },
    prismDefaults: { 
      material: 'flint', // Higher dispersion for better visibility
      apexAngleDeg: 65, 
      width: 120 
    },
    goal: { requiredBands: ['O'] }, // Require Orange light to hit
    learningFocus: 'White light contains all colors. A prism separates them by wavelength.',
  },
  {
    id: 'band-pass',
    name: 'Band Pass',
    start: { 
      source: new Vec2(220, 260), 
      directionDeg: 0 
    },
    targets: [
      { 
        id: 't1', 
        pos: new Vec2(820, 300), 
        radius: 22, 
        accepts: ['B'] 
      }
    ],
    available: { mirror: 1, prism: 1 },
    prismDefaults: { 
      material: 'flint', 
      apexAngleDeg: 60, 
      width: 120 
    },
    goal: { requiredBands: ['B'], allowOthers: false },
    learningFocus: 'Higher dispersion materials (Flint) create larger angular separation between colors.',
  },
  {
    id: 'double-prism',
    name: 'Double Prism',
    start: { 
      source: new Vec2(200, 280), 
      directionDeg: 0 
    },
    targets: [
      { 
        id: 'tR', 
        pos: new Vec2(880, 250), 
        radius: 22, 
        accepts: ['R'] 
      },
      { 
        id: 'tV', 
        pos: new Vec2(880, 360), 
        radius: 22, 
        accepts: ['V'] 
      },
    ],
    available: { mirror: 0, prism: 2 },
    prismDefaults: { 
      material: 'crown', 
      apexAngleDeg: 60, 
      width: 115 
    },
    goal: { requiredBands: ['R', 'V'] },
    learningFocus: 'Two prisms can route different colors to different targets.',
  },
  {
    id: 'tir-trick',
    name: 'TIR Trick',
    start: { 
      source: new Vec2(220, 280), 
      directionDeg: 0 
    },
    targets: [
      { 
        id: 't1', 
        pos: new Vec2(820, 330), 
        radius: 22, 
        accepts: ['Y'] 
      }
    ],
    available: { mirror: 0, prism: 1 },
    prismDefaults: { 
      material: 'diamond', 
      apexAngleDeg: 58, 
      width: 120 
    },
    goal: { requiredBands: ['Y'] },
    learningFocus: 'Total Internal Reflection can occur inside a prism, affecting different colors differently.',
  },
  {
    id: 'color-filter',
    name: 'Color Filter',
    start: { 
      source: new Vec2(200, 300), 
      directionDeg: 0 
    },
    targets: [
      { 
        id: 'tG', 
        pos: new Vec2(850, 280), 
        radius: 22, 
        accepts: ['G'] 
      },
      { 
        id: 'tB', 
        pos: new Vec2(850, 320), 
        radius: 22, 
        accepts: ['B'] 
      },
    ],
    available: { mirror: 1, prism: 1 },
    prismDefaults: { 
      material: 'flint', 
      apexAngleDeg: 62, 
      width: 125 
    },
    goal: { requiredBands: ['G', 'B'] },
    learningFocus: 'Use mirrors to redirect specific color bands after dispersion.',
  },
];

/**
 * Get level by ID
 */
export function getPrismLevel(id: string): PrismLevel | undefined {
  return PRISM_LEVELS.find(l => l.id === id);
}

/**
 * Get level by index
 */
export function getPrismLevelByIndex(idx: number): PrismLevel | undefined {
  return PRISM_LEVELS[idx];
}

