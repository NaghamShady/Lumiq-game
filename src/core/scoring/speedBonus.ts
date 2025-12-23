export interface SpeedBonusParams {
  timeRemaining: number;
  timeLimit: number;
  hintsUsed: number;
  firstTry: boolean;
}

export function calcSpeedBonus({
  timeRemaining,
  timeLimit,
  hintsUsed,
  firstTry,
}: SpeedBonusParams): {
  speedBonus: number;
  noHintsMultiplier: boolean;
  firstTryBonus: number;
  total: number;
} {
  // Base speed bonus: floor((timeRemaining / timeLimit) * 200)
  const raw = Math.floor((timeRemaining / Math.max(1, timeLimit)) * 200);

  // Apply no-hints multiplier (1.2x) if no hints used
  const noHintsMultiplier = hintsUsed === 0;
  const hinted = noHintsMultiplier ? Math.round(raw * 1.2) : raw;

  // First try bonus
  const firstTryBonus = firstTry ? 25 : 0;

  // Total bonus (clamped to >= 0)
  const total = Math.max(0, hinted + firstTryBonus);

  return {
    speedBonus: raw,
    noHintsMultiplier,
    firstTryBonus,
    total,
  };
}

