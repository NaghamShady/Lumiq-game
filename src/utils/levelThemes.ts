import { LucideIcon, Sparkles, Glasses, Gem, Rainbow, Palette, Waves } from 'lucide-react';

export interface LevelTheme {
  id: number;
  name: string;
  category: 'reflection' | 'refraction' | 'lenses' | 'dispersion' | 'color' | 'interference';
  world: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Expert';
  caption: string;
  icon: LucideIcon;
  
  // Visual theme
  colorGradient: string;
  accentColor: string;
  glowColor: string;
  beamColor: string;
  backgroundColor: string;
  
  // Objectives
  objectives: string[];
  learningFocus: string;
  
  // Game mechanics
  optimalElements: number;
  timeLimit: number;
  
  // Unlocking
  unlocked: boolean;
  stars: number;
  
  // UI-specific controls
  specialControl?: 'angle-meter' | 'refractive-index' | 'focal-length' | 'rgb-control' | 'phase-control' | 'wavelength';
}

export const LEVEL_THEMES: LevelTheme[] = [
  // REFLECTION LEVELS (1)
  {
    id: 1,
    name: 'First Reflection',
    category: 'reflection',
    world: 'Mirror Lab',
    difficulty: 'Easy',
    caption: 'Learn how light bounces off mirrors',
    icon: Sparkles,
    colorGradient: 'from-cyan-500 via-blue-500 to-cyan-600',
    accentColor: '#22d3ee',
    glowColor: 'rgba(34, 211, 238, 0.6)',
    beamColor: '#67e8f9',
    backgroundColor: 'from-slate-900 via-cyan-950 to-blue-950',
    objectives: ['Reflect beam onto target', 'Use only 1 mirror', 'Complete in 60 seconds'],
    learningFocus: 'Angle of incidence = Angle of reflection',
    optimalElements: 1,
    timeLimit: 60, // Reduced for more pressure
    unlocked: true,
    stars: 3,
    specialControl: 'angle-meter',
  },
  
  // NEW MIRROR LAB LEVELS
  {
    id: 2,
    name: 'Moving Target',
    category: 'reflection',
    world: 'Mirror Lab',
    difficulty: 'Easy',
    caption: 'Target position changes each attempt',
    icon: Sparkles,
    colorGradient: 'from-cyan-500 via-blue-500 to-cyan-600',
    accentColor: '#22d3ee',
    glowColor: 'rgba(34, 211, 238, 0.6)',
    beamColor: '#67e8f9',
    backgroundColor: 'from-slate-900 via-cyan-950 to-blue-950',
    objectives: ['Hit the randomized target', 'Adapt to new positions', 'Complete in 60 seconds'],
    learningFocus: 'Angle is relative to mirror position',
    optimalElements: 1,
    timeLimit: 60,
    unlocked: true,
    stars: 0,
    specialControl: 'angle-meter',
  },
  {
    id: 4,
    name: 'Double Bounce',
    category: 'reflection',
    world: 'Mirror Lab',
    difficulty: 'Medium',
    caption: 'Require exactly 2 reflections',
    icon: Sparkles,
    colorGradient: 'from-cyan-600 via-blue-600 to-cyan-700',
    accentColor: '#06b6d4',
    glowColor: 'rgba(6, 182, 212, 0.6)',
    beamColor: '#67e8f9',
    backgroundColor: 'from-slate-900 via-cyan-950 to-blue-950',
    objectives: ['Use exactly 2 mirrors', 'Multi-step reasoning', 'Complete in 90 seconds'],
    learningFocus: 'Multi-step reflection planning',
    optimalElements: 2,
    timeLimit: 90,
    unlocked: true,
    stars: 0,
    specialControl: 'angle-meter',
  },
  {
    id: 5,
    name: 'Fixed Strategy',
    category: 'reflection',
    world: 'Mirror Lab',
    difficulty: 'Hard',
    caption: 'One mirror is fixed - work around it',
    icon: Sparkles,
    colorGradient: 'from-cyan-700 via-blue-700 to-cyan-800',
    accentColor: '#0891b2',
    glowColor: 'rgba(8, 145, 178, 0.6)',
    beamColor: '#67e8f9',
    backgroundColor: 'from-slate-900 via-cyan-950 to-blue-950',
    objectives: ['Use the fixed mirror', 'Add movable mirrors', 'Strategic planning'],
    learningFocus: 'Strategy and planning with constraints',
    optimalElements: 2,
    timeLimit: 120,
    unlocked: false,
    stars: 0,
    specialControl: 'angle-meter',
  },
  
  // REFRACTION LEVELS (3+)
  {
    id: 3,
    name: 'Through the Glass',
    category: 'refraction',
    world: 'Refraction Bay',
    difficulty: 'Medium',
    caption: 'Discover how light bends in glass',
    icon: Glasses,
    colorGradient: 'from-purple-500 via-violet-500 to-purple-600',
    accentColor: '#a855f7',
    glowColor: 'rgba(168, 85, 247, 0.6)',
    beamColor: '#c084fc',
    backgroundColor: 'from-slate-900 via-purple-950 to-violet-950',
    objectives: ['Bend light with a lens', 'Hit target accurately', 'Understand Snell\'s Law'],
    learningFocus: 'Light bends when entering different materials',
    optimalElements: 1,
    timeLimit: 60,
    unlocked: true,
    stars: 1,
    specialControl: 'refractive-index',
  },
  {
    id: 6,
    name: 'Refractive Puzzle',
    category: 'refraction',
    world: 'Refraction Bay',
    difficulty: 'Medium',
    caption: 'Control the bend with precision',
    icon: Glasses,
    colorGradient: 'from-purple-600 via-fuchsia-600 to-purple-700',
    accentColor: '#d946ef',
    glowColor: 'rgba(217, 70, 239, 0.6)',
    beamColor: '#e879f9',
    backgroundColor: 'from-slate-900 via-fuchsia-950 to-purple-950',
    objectives: ['Adjust refractive index', 'Navigate through obstacles', 'Achieve 95% accuracy'],
    learningFocus: 'Different materials bend light differently',
    optimalElements: 2,
    timeLimit: 100,
    unlocked: true,
    stars: 0,
    specialControl: 'refractive-index',
  },
  
  // DISPERSION LEVELS (9-10)
  {
    id: 9,
    name: 'Rainbow Split',
    category: 'dispersion',
    world: 'Prism Garden',
    difficulty: 'Hard',
    caption: 'Split white light into colors',
    icon: Rainbow,
    colorGradient: 'from-pink-500 via-orange-500 to-yellow-500',
    accentColor: '#f97316',
    glowColor: 'rgba(249, 115, 22, 0.6)',
    beamColor: 'linear-gradient(90deg, #ef4444, #f97316, #eab308, #22c55e, #3b82f6, #8b5cf6)',
    backgroundColor: 'from-slate-900 via-pink-950 to-orange-950',
    objectives: ['Split light with prism', 'Direct all colors to targets', 'Understand dispersion'],
    learningFocus: 'White light contains all colors',
    optimalElements: 1,
    timeLimit: 120,
    unlocked: true,
    stars: 0,
    specialControl: 'wavelength',
  },
  {
    id: 10,
    name: 'Spectrum Master',
    category: 'dispersion',
    world: 'Prism Garden',
    difficulty: 'Hard',
    caption: 'Control the full spectrum',
    icon: Rainbow,
    colorGradient: 'from-red-500 via-yellow-500 to-green-500',
    accentColor: '#eab308',
    glowColor: 'rgba(234, 179, 8, 0.6)',
    beamColor: 'linear-gradient(90deg, #dc2626, #ea580c, #facc15, #16a34a, #2563eb, #7c3aed)',
    backgroundColor: 'from-slate-900 via-amber-950 to-green-950',
    objectives: ['Separate and recombine colors', 'Create specific wavelengths', 'Perfect spectrum'],
    learningFocus: 'Controlling individual wavelengths',
    optimalElements: 2,
    timeLimit: 180,
    unlocked: false,
    stars: 0,
    specialControl: 'wavelength',
  },
  
  // COLOR MIXING LEVELS (11-12)
  {
    id: 11,
    name: 'Color Mixer',
    category: 'color',
    world: 'Color Laboratory',
    difficulty: 'Hard',
    caption: 'Mix light colors to create new ones',
    icon: Palette,
    colorGradient: 'from-red-500 via-green-500 to-blue-500',
    accentColor: '#ec4899',
    glowColor: 'rgba(236, 72, 153, 0.6)',
    beamColor: '#f472b6',
    backgroundColor: 'from-slate-900 via-pink-950 to-rose-950',
    objectives: ['Combine RGB beams', 'Create target color', 'Use additive color mixing'],
    learningFocus: 'Red + Green + Blue = White light',
    optimalElements: 3,
    timeLimit: 120,
    unlocked: false,
    stars: 0,
    specialControl: 'rgb-control',
  },
  {
    id: 12,
    name: 'Additive Symphony',
    category: 'color',
    world: 'Color Laboratory',
    difficulty: 'Expert',
    caption: 'Master additive color theory',
    icon: Palette,
    colorGradient: 'from-cyan-500 via-magenta-500 to-yellow-500',
    accentColor: '#06b6d4',
    glowColor: 'rgba(6, 182, 212, 0.6)',
    beamColor: '#22d3ee',
    backgroundColor: 'from-slate-900 via-cyan-950 to-teal-950',
    objectives: ['Mix precise colors', 'Match RGB values', 'Complete in 100 seconds'],
    learningFocus: 'Precise control of RGB channels',
    optimalElements: 3,
    timeLimit: 100,
    unlocked: false,
    stars: 0,
    specialControl: 'rgb-control',
  },
  
  // INTERFERENCE LEVELS (13-14)
  {
    id: 13,
    name: 'Wave Patterns',
    category: 'interference',
    world: 'Wave Chamber',
    difficulty: 'Expert',
    caption: 'Create interference patterns',
    icon: Waves,
    colorGradient: 'from-teal-500 via-cyan-500 to-blue-500',
    accentColor: '#14b8a6',
    glowColor: 'rgba(20, 184, 166, 0.6)',
    beamColor: '#5eead4',
    backgroundColor: 'from-slate-900 via-teal-950 to-cyan-950',
    objectives: ['Align wave phases', 'Create constructive interference', 'Advanced optics'],
    learningFocus: 'Waves can add or cancel each other',
    optimalElements: 2,
    timeLimit: 180,
    unlocked: false,
    stars: 0,
    specialControl: 'phase-control',
  },
  {
    id: 14,
    name: 'Master Challenge',
    category: 'interference',
    world: 'Optical Mastery',
    difficulty: 'Expert',
    caption: 'Ultimate optics challenge',
    icon: Waves,
    colorGradient: 'from-yellow-500 via-orange-500 to-red-500',
    accentColor: '#f59e0b',
    glowColor: 'rgba(245, 158, 11, 0.6)',
    beamColor: '#fbbf24',
    backgroundColor: 'from-slate-900 via-orange-950 to-red-950',
    objectives: ['Use all optical principles', 'Complete in 120 seconds', 'Perfect accuracy', 'Zero hints'],
    learningFocus: 'Master all concepts together',
    optimalElements: 4,
    timeLimit: 120,
    unlocked: false,
    stars: 0,
    specialControl: undefined,
  },
];

export function getLevelTheme(levelId: number): LevelTheme {
  return LEVEL_THEMES.find(theme => theme.id === levelId) || LEVEL_THEMES[0];
}

export function getCategoryIcon(category: LevelTheme['category']): LucideIcon {
  const iconMap: Record<LevelTheme['category'], LucideIcon> = {
    reflection: Sparkles,
    refraction: Glasses,
    lenses: Gem,
    dispersion: Rainbow,
    color: Palette,
    interference: Waves,
  };
  return iconMap[category];
}

export function getCategoryColor(category: LevelTheme['category']): string {
  const colorMap: Record<LevelTheme['category'], string> = {
    reflection: '#22d3ee',
    refraction: '#a855f7',
    lenses: '#6366f1',
    dispersion: '#f97316',
    color: '#ec4899',
    interference: '#14b8a6',
  };
  return colorMap[category];
}
