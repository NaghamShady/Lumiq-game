/**
 * Mini-challenges system for bonus XP and engagement
 */

import { getLevelTheme } from './levelThemes';

export interface MiniChallenge {
  id: string;
  name: string;
  description: string;
  icon: string;
  bonusXP: number;
  check: (params: ChallengeCheckParams) => boolean;
}

export interface ChallengeCheckParams {
  elementsUsed: number;
  hintsUsed: number;
  timeSpent: number; // seconds
  timeLimit: number;
  mirrorRotations?: number; // Approximate count of mirror rotations
  firstTry?: boolean;
  accuracy?: number;
}

// Define mini-challenges
export const MINI_CHALLENGES: MiniChallenge[] = [
  {
    id: 'speed_demon',
    name: 'Speed Demon',
    description: 'Solve in under 20 seconds',
    icon: '⚡',
    bonusXP: 40,
    check: (params) => params.timeSpent < 20,
  },
  {
    id: 'lightning',
    name: 'Lightning Fast',
    description: 'Solve in under 10 seconds',
    icon: '⚡⚡',
    bonusXP: 60,
    check: (params) => params.timeSpent < 10,
  },
  {
    id: 'first_try',
    name: 'First Try Champion',
    description: 'Complete on first attempt',
    icon: '🏆',
    bonusXP: 50,
    check: (params) => params.firstTry === true,
  },
];

/**
 * Get available challenges for a level
 */
export function getAvailableChallenges(levelId: number): MiniChallenge[] {
  const theme = getLevelTheme(levelId);
  
  // Filter challenges based on level type
  const available: MiniChallenge[] = [];
  
  // All levels can have these
  const speedDemon = MINI_CHALLENGES.find(c => c.id === 'speed_demon');
  const lightning = MINI_CHALLENGES.find(c => c.id === 'lightning');
  const firstTry = MINI_CHALLENGES.find(c => c.id === 'first_try');
  
  if (speedDemon) available.push(speedDemon);
  if (lightning) available.push(lightning);
  if (firstTry) available.push(firstTry);
  
  return available;
}

/**
 * Check which challenges were completed
 */
export function checkCompletedChallenges(
  challenges: MiniChallenge[],
  params: ChallengeCheckParams
): MiniChallenge[] {
  return challenges.filter(challenge => challenge.check(params));
}

/**
 * Calculate total bonus XP from completed challenges
 */
export function calculateChallengeBonusXP(completedChallenges: MiniChallenge[]): number {
  return completedChallenges.reduce((total, challenge) => total + challenge.bonusXP, 0);
}

