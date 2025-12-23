/**
 * Settings management with localStorage persistence
 */

export interface GameSettings {
  // Display Settings (for backwards compatibility)
  highContrast: boolean;
  reduceMotion: boolean;
  showRuler: boolean;
  showAngleHUD: boolean;
  particleDensity: 'low' | 'off' | 'normal';
  
  // Audio Settings
  masterVolume: number;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  muteAll: boolean;
  
  // Game Preferences
  showHints: boolean;
  tutorialMode: boolean;
  
  // Accessibility
  textSize: 'small' | 'medium' | 'large';
}

const DEFAULT_SETTINGS: GameSettings = {
  highContrast: false,
  reduceMotion: false,
  showRuler: false,
  showAngleHUD: true,
  particleDensity: 'normal',
  masterVolume: 75,
  musicEnabled: true,
  sfxEnabled: true,
  muteAll: false,
  showHints: true,
  tutorialMode: true,
  textSize: 'medium',
};

const SETTINGS_KEY = 'lumina.gameSettings';

export function getSettings(): GameSettings {
  try {
    const stored = localStorage.getItem(SETTINGS_KEY);
    if (stored) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
    }
  } catch (e) {
    console.error('Failed to load settings from localStorage', e);
  }
  return DEFAULT_SETTINGS;
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    // Dispatch event immediately so components update in the same tab
    window.dispatchEvent(new Event('settingsChanged'));
    window.dispatchEvent(new Event('storage'));
  } catch (e) {
    console.error('Failed to save settings to localStorage', e);
  }
}

export function updateSetting<K extends keyof GameSettings>(
  key: K,
  value: GameSettings[K]
): void {
  const settings = getSettings();
  settings[key] = value;
  saveSettings(settings);
  // Dispatch event immediately so components update in the same tab
  window.dispatchEvent(new Event('settingsChanged'));
  window.dispatchEvent(new Event('storage'));
}

