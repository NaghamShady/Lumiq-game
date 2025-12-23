/**
 * Mirror skins system - cosmetic unlockables based on star count
 */

export interface MirrorSkin {
  id: string;
  name: string;
  description: string;
  icon: string;
  requiredStars: number;
  gradient: string;
  glowColor: string;
}

export const MIRROR_SKINS: MirrorSkin[] = [
  {
    id: 'default',
    name: 'Classic Mirror',
    description: 'The standard mirror',
    icon: '🪞',
    requiredStars: 0,
    gradient: 'linear-gradient(135deg, #e0e7ff, #c7d2fe)',
    glowColor: 'rgba(199, 210, 254, 0.5)',
  },
  {
    id: 'gold',
    name: 'Golden Mirror',
    description: 'Unlocked with 10 stars',
    icon: '✨',
    requiredStars: 10,
    gradient: 'linear-gradient(135deg, #fbbf24, #f59e0b)',
    glowColor: 'rgba(251, 191, 36, 0.6)',
  },
  {
    id: 'crystal',
    name: 'Crystal Mirror',
    description: 'Unlocked with 25 stars',
    icon: '💎',
    requiredStars: 25,
    gradient: 'linear-gradient(135deg, #a5f3fc, #67e8f9)',
    glowColor: 'rgba(165, 243, 252, 0.7)',
  },
  {
    id: 'neon',
    name: 'Neon Mirror',
    description: 'Unlocked with 50 stars',
    icon: '💡',
    requiredStars: 50,
    gradient: 'linear-gradient(135deg, #a78bfa, #8b5cf6)',
    glowColor: 'rgba(167, 139, 250, 0.8)',
  },
  {
    id: 'galaxy',
    name: 'Galaxy Mirror',
    description: 'Unlocked with 100 stars',
    icon: '🌌',
    requiredStars: 100,
    gradient: 'linear-gradient(135deg, #1e1b4b, #312e81, #1e1b4b)',
    glowColor: 'rgba(99, 102, 241, 0.9)',
  },
];

/**
 * Get total stars earned by player
 */
export function getTotalStars(): number {
  try {
    const stored = localStorage.getItem('lumina.totalStars');
    return stored ? parseInt(stored, 10) : 0;
  } catch {
    return 0;
  }
}

/**
 * Update total stars (call after level completion)
 */
export function updateTotalStars(levelId: number, stars: number): void {
  try {
    const current = getTotalStars();
    const levelKey = `lumina.level.${levelId}.stars`;
    const previousStars = parseInt(localStorage.getItem(levelKey) || '0', 10);
    
    // Only add the difference if stars increased
    if (stars > previousStars) {
      const newTotal = current + (stars - previousStars);
      localStorage.setItem('lumina.totalStars', String(newTotal));
      localStorage.setItem(levelKey, String(stars));
    }
  } catch {
    // Silently fail
  }
}

/**
 * Get unlocked mirror skins
 */
export function getUnlockedSkins(): string[] {
  const totalStars = getTotalStars();
  return MIRROR_SKINS
    .filter(skin => totalStars >= skin.requiredStars)
    .map(skin => skin.id);
}

/**
 * Get currently selected mirror skin
 */
export function getSelectedSkin(): string {
  try {
    const stored = localStorage.getItem('lumina.selectedMirrorSkin');
    const unlocked = getUnlockedSkins();
    if (stored && unlocked.includes(stored)) {
      return stored;
    }
    return 'default';
  } catch {
    return 'default';
  }
}

/**
 * Set selected mirror skin
 */
export function setSelectedSkin(skinId: string): void {
  try {
    const unlocked = getUnlockedSkins();
    if (unlocked.includes(skinId)) {
      localStorage.setItem('lumina.selectedMirrorSkin', skinId);
    }
  } catch {
    // Silently fail
  }
}

/**
 * Get skin by ID
 */
export function getSkinById(skinId: string): MirrorSkin | undefined {
  return MIRROR_SKINS.find(skin => skin.id === skinId);
}

