// src/utils/player.ts
const KEY = "playerName";

export function getPlayerName(): string {
  return localStorage.getItem(KEY) ?? "";
}

export function setPlayerName(name: string): void {
  localStorage.setItem(KEY, name);
}

/**
 * Prompt user for player name if not set
 * Returns the player name (or empty string if cancelled)
 */
export function promptPlayerName(): string | null {
  const current = getPlayerName();
  if (current) return current;
  
  const name = prompt("Enter your name for the leaderboard:");
  if (name && name.trim()) {
    setPlayerName(name.trim());
    return name.trim();
  }
  return null;
}

