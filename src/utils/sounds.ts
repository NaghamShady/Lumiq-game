/**
 * Lightweight sound effects manager
 * Uses Web Audio API for performance sounds
 */

const audioContext = typeof window !== 'undefined' && window.AudioContext 
  ? new (window.AudioContext || (window as any).webkitAudioContext)()
  : null;

// Get volume settings helper
function getVolumeSettings() {
  try {
    const settings = localStorage.getItem('lumina.gameSettings');
    if (settings) {
      const parsed = JSON.parse(settings);
      const masterVolume = (parsed.masterVolume ?? 75) / 100;
      const musicEnabled = parsed.musicEnabled !== false; // Default to true
      const sfxEnabled = parsed.sfxEnabled !== false; // Default to true
      
      return {
        master: masterVolume,
        music: musicEnabled ? masterVolume : 0,
        sfx: sfxEnabled ? masterVolume : 0,
      };
    }
  } catch {
    // Fallback to defaults
  }
  return { master: 0.75, music: 0.75, sfx: 0.75 };
}

/**
 * Play a soft chime sound
 */
export function playChime(frequency: number = 800, duration: number = 200) {
  if (!audioContext || isSoundMuted()) return;
  
  try {
    const volumes = getVolumeSettings();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = frequency;
    oscillator.type = 'sine';
    
    const baseGain = 0.3 * volumes.master * volumes.music;
    gainNode.gain.setValueAtTime(baseGain, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration / 1000);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + duration / 1000);
  } catch (e) {
    // Silently fail if audio context is suspended
  }
}

/**
 * Play a click sound
 */
export function playClick() {
  if (!audioContext || isSoundMuted()) return;
  
  try {
    const volumes = getVolumeSettings();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = 600;
    oscillator.type = 'sine';
    
    const baseGain = 0.2 * volumes.master * volumes.sfx;
    gainNode.gain.setValueAtTime(baseGain, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.05);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.05);
  } catch (e) {
    // Silently fail
  }
}

/**
 * Play a star pulse sound
 */
export function playStarPulse(frequency: number = 1000) {
  if (!audioContext || isSoundMuted()) return;
  
  try {
    const volumes = getVolumeSettings();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = frequency;
    oscillator.type = 'sine';
    
    const baseGain = 0.25 * volumes.master * volumes.music;
    gainNode.gain.setValueAtTime(baseGain, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.15);
  } catch (e) {
    // Silently fail
  }
}

/**
 * Play a mirror rotate click sound
 */
export function playMirrorClick() {
  if (!audioContext || isSoundMuted()) return;
  
  try {
    const volumes = getVolumeSettings();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = 400;
    oscillator.type = 'sine';
    
    const baseGain = 0.15 * volumes.master * volumes.sfx;
    gainNode.gain.setValueAtTime(baseGain, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.08);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.08);
  } catch (e) {
    // Silently fail
  }
}

/**
 * Play an error pop sound
 */
export function playErrorPop() {
  if (!audioContext || isSoundMuted()) return;
  
  try {
    const volumes = getVolumeSettings();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = 200;
    oscillator.type = 'sine';
    
    const baseGain = 0.1 * volumes.master * volumes.sfx;
    gainNode.gain.setValueAtTime(baseGain, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.1);
  } catch (e) {
    // Silently fail
  }
}

/**
 * Resume audio context (required for user interaction)
 */
export function resumeAudioContext() {
  if (audioContext && audioContext.state === 'suspended') {
    audioContext.resume();
  }
}

/**
 * Check if sounds are muted
 */
export function isSoundMuted(): boolean {
  try {
    // Check legacy mute setting
    const legacyMuted = localStorage.getItem('lumina.sound.muted') === 'true';
    if (legacyMuted) return true;
    
    // Check muteAll from game settings
    const settings = localStorage.getItem('lumina.gameSettings');
    if (settings) {
      const parsed = JSON.parse(settings);
      if (parsed.muteAll === true) return true;
    }
    
    return false;
  } catch {
    return false;
  }
}

/**
 * Set sound mute state
 */
export function setSoundMuted(muted: boolean): void {
  try {
    localStorage.setItem('lumina.sound.muted', muted ? 'true' : 'false');
  } catch {
    // Silently fail
  }
}

/**
 * Play a sparkle sound (for correct angle match)
 */
export function playSparkle() {
  if (!audioContext || isSoundMuted()) return;

  try {
    const volumes = getVolumeSettings();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = 1000;
    oscillator.type = 'sine';

    const baseGain = 0.2 * volumes.master * volumes.sfx;
    gainNode.gain.setValueAtTime(baseGain, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.15);
  } catch (e) {
    // Silently fail
  }
}

/**
 * Play a soft ding sound (for approaching correct angle)
 */
export function playDing() {
  if (!audioContext || isSoundMuted()) return;

  try {
    const volumes = getVolumeSettings();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = 600;
    oscillator.type = 'sine';

    const baseGain = 0.15 * volumes.master * volumes.sfx;
    gainNode.gain.setValueAtTime(baseGain, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.1);
  } catch (e) {
    // Silently fail
  }
}

/**
 * Play a level success melody
 */
export function playSuccessMelody() {
  if (!audioContext || isSoundMuted()) return;

  try {
    const volumes = getVolumeSettings();
    const frequencies = [523.25, 659.25, 783.99]; // C, E, G
    const baseGain = 0.2 * volumes.master * volumes.music;
    frequencies.forEach((freq, idx) => {
      setTimeout(() => {
        const oscillator = audioContext!.createOscillator();
        const gainNode = audioContext!.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext!.destination);

        oscillator.frequency.value = freq;
        oscillator.type = 'sine';

        gainNode.gain.setValueAtTime(baseGain, audioContext!.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext!.currentTime + 0.2);

        oscillator.start(audioContext!.currentTime);
        oscillator.stop(audioContext!.currentTime + 0.2);
      }, idx * 100);
    });
  } catch (e) {
    // Silently fail
  }
}

/**
 * Play a soft pop sound (for UI open)
 */
export function playPop() {
  if (!audioContext || isSoundMuted()) return;

  try {
    const volumes = getVolumeSettings();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = 500;
    oscillator.type = 'sine';

    const baseGain = 0.15 * volumes.master * volumes.sfx;
    gainNode.gain.setValueAtTime(baseGain, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.12);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.12);
  } catch (e) {
    // Silently fail
  }
}

/**
 * Play a tick sound (for UI next)
 */
export function playTick() {
  if (!audioContext || isSoundMuted()) return;

  try {
    const volumes = getVolumeSettings();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = 800;
    oscillator.type = 'sine';

    const baseGain = 0.1 * volumes.master * volumes.sfx;
    gainNode.gain.setValueAtTime(baseGain, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.08);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.08);
  } catch (e) {
    // Silently fail
  }
}

