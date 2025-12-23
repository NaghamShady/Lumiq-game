/**
 * Unified UI Color System
 * Centralized color definitions for consistent theming across the application
 */

// Base UI Colors - Dark theme focused
export const UI_COLORS = {
  // Background colors
  background: {
    primary: 'bg-slate-900',
    secondary: 'bg-slate-800',
    card: 'bg-slate-900/50',
    cardHover: 'bg-slate-800/50',
    overlay: 'bg-slate-900/80',
    backdrop: 'bg-slate-900/95',
  },
  
  // Text colors
  text: {
    primary: 'text-white',
    secondary: 'text-slate-300',
    tertiary: 'text-slate-400',
    muted: 'text-slate-500',
    accent: 'text-cyan-300', // Default accent, will be overridden by theme
  },
  
  // Border colors
  border: {
    default: 'border-slate-700',
    accent: 'border-cyan-400/30', // Default accent, will be overridden by theme
    accentStrong: 'border-cyan-500/50',
    muted: 'border-slate-600',
  },
  
  // Accent colors (theme-specific, defaults to cyan)
  accent: {
    // Reflection (cyan)
    reflection: {
      light: '#67e8f9', // cyan-300
      main: '#22d3ee', // cyan-400
      dark: '#06b6d4', // cyan-600
      glow: 'rgba(34, 211, 238, 0.6)',
    },
    // Refraction (purple)
    refraction: {
      light: '#c084fc', // purple-300
      main: '#a855f7', // purple-500
      dark: '#9333ea', // purple-600
      glow: 'rgba(168, 85, 247, 0.6)',
    },
    // Dispersion (orange)
    dispersion: {
      light: '#fb923c', // orange-400
      main: '#f97316', // orange-500
      dark: '#ea580c', // orange-600
      glow: 'rgba(249, 115, 22, 0.6)',
    },
    // Color mixing (pink)
    color: {
      light: '#f472b6', // pink-400
      main: '#ec4899', // pink-500
      dark: '#db2777', // pink-600
      glow: 'rgba(236, 72, 153, 0.6)',
    },
    // Interference (teal)
    interference: {
      light: '#5eead4', // teal-300
      main: '#14b8a6', // teal-500
      dark: '#0d9488', // teal-600
      glow: 'rgba(20, 184, 166, 0.6)',
    },
  },
  
  // Status colors
  status: {
    success: {
      bg: 'bg-green-600/20',
      text: 'text-green-300',
      border: 'border-green-500/30',
      glow: 'rgba(34, 197, 94, 0.4)',
    },
    warning: {
      bg: 'bg-yellow-600/20',
      text: 'text-yellow-300',
      border: 'border-yellow-500/30',
      glow: 'rgba(234, 179, 8, 0.4)',
    },
    error: {
      bg: 'bg-red-600/20',
      text: 'text-red-300',
      border: 'border-red-500/30',
      glow: 'rgba(239, 68, 68, 0.4)',
    },
    info: {
      bg: 'bg-blue-600/20',
      text: 'text-blue-300',
      border: 'border-blue-500/30',
      glow: 'rgba(59, 130, 246, 0.4)',
    },
  },
  
  // Interactive states
  interactive: {
    hover: 'hover:bg-slate-700/50',
    active: 'active:bg-slate-600/50',
    focus: 'focus:ring-cyan-500/50',
    disabled: 'opacity-50 cursor-not-allowed',
  },
  
  // Shadow/glow effects
  shadow: {
    card: 'shadow-[0_0_20px_rgba(34,211,238,0.15)]',
    accent: 'shadow-[0_0_25px_rgba(34,211,238,0.4)]',
    glow: 'shadow-[0_0_30px_rgba(34,211,238,0.6)]',
  },
} as const;

/**
 * Get theme-aware color classes
 */
export function getThemeColors(category: 'reflection' | 'refraction' | 'dispersion' | 'color' | 'interference' | 'lenses' = 'reflection') {
  const accentMap = {
    reflection: UI_COLORS.accent.reflection,
    refraction: UI_COLORS.accent.refraction,
    dispersion: UI_COLORS.accent.dispersion,
    color: UI_COLORS.accent.color,
    interference: UI_COLORS.accent.interference,
    lenses: UI_COLORS.accent.refraction, // Use refraction colors for lenses
  };
  
  const accent = accentMap[category];
  
  return {
    accent,
    text: {
      accent: `text-[${accent.main}]`,
      accentLight: `text-[${accent.light}]`,
      accentDark: `text-[${accent.dark}]`,
    },
    border: {
      accent: `border-[${accent.main}]/30`,
      accentStrong: `border-[${accent.main}]/50`,
    },
    bg: {
      accent: `bg-[${accent.main}]/20`,
      accentHover: `bg-[${accent.main}]/30`,
    },
    shadow: {
      accent: `shadow-[0_0_20px_${accent.glow}]`,
      glow: `shadow-[0_0_30px_${accent.glow}]`,
    },
  };
}

/**
 * Get theme-aware style object for inline styles
 */
export function getThemeStyles(accentColor: string) {
  return {
    accentColor,
    borderColor: `${accentColor}40`, // 25% opacity
    borderColorStrong: `${accentColor}80`, // 50% opacity
    backgroundColor: `${accentColor}20`, // 12.5% opacity
    backgroundColorHover: `${accentColor}30`, // 18.75% opacity
    textColor: accentColor,
    glowColor: accentColor.replace('#', 'rgba(').replace(/(.{2})(.{2})(.{2})/, '$1, $2, $3, 0.6)'),
    shadow: `0 0 20px ${accentColor}40`,
    shadowGlow: `0 0 30px ${accentColor}60`,
  };
}

