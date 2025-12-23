import { useState, useCallback, useEffect } from 'react';
import { playPop, playTick } from '../../utils/sounds';
import { GUIDE_LINES } from './lines';

interface GuideState {
  isOpen: boolean;
  line: string | null;
  step: number;
  dismissed: boolean;
}

export function useGuide(levelId: number) {
  const [state, setState] = useState<GuideState>({
    isOpen: false,
    line: null,
    step: 0,
    dismissed: false,
  });

  // Get level key from levelId
  const getLevelKey = (id: number): 'reflection' | 'refraction' | 'prism' => {
    if (id === 1 || id === 2 || id === 4 || id === 5) return 'reflection';
    if (id === 3 || id === 6) return 'refraction';
    if (id === 9 || id === 10) return 'prism';
    return 'reflection'; // default
  };

  const levelKey = getLevelKey(levelId);
  const storageKey = `photonGuide:level-${levelId}`;

  // Check if dismissed for this level
  useEffect(() => {
    const dismissed = sessionStorage.getItem(storageKey) === 'true';
    setState(prev => ({ ...prev, dismissed }));
  }, [levelId, storageKey]);

  const open = useCallback(() => {
    // Don't open if dismissed
    const isDismissed = sessionStorage.getItem(storageKey) === 'true';
    if (isDismissed) {
      return;
    }

    setState(prev => {
      return {
        ...prev,
        isOpen: true,
        line: null,
        step: 0,
      };
    });

    // Play sound
    playPop();
  }, [storageKey, levelId]);

  const close = useCallback(() => {
    setState(prev => ({
      ...prev,
      isOpen: false,
      line: null,
      step: 0,
    }));
  }, []);

  const next = useCallback(() => {
    setState(prev => {
      const newStep = prev.step + 1;
      playTick();
      return { ...prev, step: newStep };
    });
  }, []);

  const show = useCallback((line: string) => {
    setState(prev => ({
      ...prev,
      isOpen: true,
      line,
      step: 0,
    }));
    playPop();
  }, []);

  const setDismissed = useCallback((value: boolean) => {
    if (value) {
      sessionStorage.setItem(storageKey, 'true');
    } else {
      sessionStorage.removeItem(storageKey);
    }
    setState(prev => ({ ...prev, dismissed: value }));
  }, [storageKey]);

  return {
    isOpen: state.isOpen,
    line: state.line,
    step: state.step,
    dismissed: state.dismissed,
    levelKey,
    open,
    close,
    next,
    show,
    setDismissed,
  };
}

