export type AchievementId = 
  | 'precision_master'
  | 'no_hints_hero'
  | 'quick_thinker'
  | 'angle_genius'
  | 'scientist_sensei';

export interface Achievement {
  id: AchievementId;
  name: string;
  description: string;
  luminaMessage: string;
  icon: string;
}

export const ACHIEVEMENTS: Record<AchievementId, Achievement> = {
  precision_master: {
    id: 'precision_master',
    name: 'Precision Master',
    description: 'Hit target on first try',
    luminaMessage: 'That was so smooth! Your moves were super precise ✨',
    icon: '🎯',
  },
  no_hints_hero: {
    id: 'no_hints_hero',
    name: 'No-Hints Hero',
    description: 'Complete 3 levels without hints',
    luminaMessage: 'Whoa! You solved it all on your own! 🌟',
    icon: '🦸',
  },
  quick_thinker: {
    id: 'quick_thinker',
    name: 'Quick Thinker',
    description: 'Complete level under 10 seconds',
    luminaMessage: 'Speed AND skill?! You\'re unstoppable! ⚡',
    icon: '⚡',
  },
  angle_genius: {
    id: 'angle_genius',
    name: 'Angle Genius',
    description: 'Rotate mirror less than 5° error',
    luminaMessage: 'Perfect angle! You\'re a natural! 💫',
    icon: '📐',
  },
  scientist_sensei: {
    id: 'scientist_sensei',
    name: 'Scientist SENSEI',
    description: '100% completion',
    luminaMessage: 'You\'ve mastered everything! True scientist! 🏆',
    icon: '🏆',
  },
};

export interface PlayerAchievements {
  unlocked: AchievementId[];
  stats: {
    levelsCompleted: number;
    levelsWithoutHints: number;
    fastestTime: number;
    perfectFirstTries: number;
  };
}

const STORAGE_KEY = 'lumina.achievements';

export function getPlayerAchievements(): PlayerAchievements {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.error('Failed to load achievements:', e);
  }
  
  return {
    unlocked: [],
    stats: {
      levelsCompleted: 0,
      levelsWithoutHints: 0,
      fastestTime: Infinity,
      perfectFirstTries: 0,
    },
  };
}

export function savePlayerAchievements(achievements: PlayerAchievements): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(achievements));
  } catch (e) {
    console.error('Failed to save achievements:', e);
  }
}

export function checkAchievements(
  levelResult: {
    isCorrect: boolean;
    hintsUsed: number;
    timeRemaining: number;
    timeLimit?: number;
    firstTry?: boolean;
  }
): AchievementId[] {
  const achievements = getPlayerAchievements();
  const newlyUnlocked: AchievementId[] = [];

  // Update stats
  if (levelResult.isCorrect) {
    achievements.stats.levelsCompleted += 1;
    
    if (levelResult.hintsUsed === 0) {
      achievements.stats.levelsWithoutHints += 1;
    }
    
    const timeSpent = levelResult.timeLimit 
      ? levelResult.timeLimit - levelResult.timeRemaining 
      : 0;
    
    if (timeSpent < achievements.stats.fastestTime) {
      achievements.stats.fastestTime = timeSpent;
    }
    
    if (levelResult.firstTry) {
      achievements.stats.perfectFirstTries += 1;
    }
  }

  // Check for achievements
  if (levelResult.isCorrect && levelResult.firstTry && !achievements.unlocked.includes('precision_master')) {
    achievements.unlocked.push('precision_master');
    newlyUnlocked.push('precision_master');
  }

  if (achievements.stats.levelsWithoutHints >= 3 && !achievements.unlocked.includes('no_hints_hero')) {
    achievements.unlocked.push('no_hints_hero');
    newlyUnlocked.push('no_hints_hero');
  }

  const timeSpent = levelResult.timeLimit 
    ? levelResult.timeLimit - levelResult.timeRemaining 
    : 0;
  if (timeSpent < 10 && !achievements.unlocked.includes('quick_thinker')) {
    achievements.unlocked.push('quick_thinker');
    newlyUnlocked.push('quick_thinker');
  }

  // Save updated achievements
  savePlayerAchievements(achievements);

  return newlyUnlocked;
}

