import { useState, useCallback, useEffect, useRef } from 'react';
import { playPop, playTick } from '../../utils/sounds';
import { GUIDE_SCRIPTS } from './scripts';
import type { PBStep, GuideScript } from './stepTypes';

interface GuideState {
  isOpen: boolean;
  currentStepId: string | null;
  step: number;
  dismissed: boolean;
  waitingForEvent: 'beam_hit' | 'beam_miss' | null;
}

export function useGuideV2(levelId: number) {
  const [state, setState] = useState<GuideState>({
    isOpen: false,
    currentStepId: null,
    step: 0,
    dismissed: false,
    waitingForEvent: null,
  });

  // Get script for this level
  const getScript = (id: number): GuideScript | null => {
    // Only show guide for reflection levels (levels 1, 2, 4, 5)
    // Refraction and prism levels don't have guides yet - return null to disable
    if (id === 1 || id === 2 || id === 4 || id === 5) {
      return GUIDE_SCRIPTS['reflection-1'];
    }
    // Return null for refraction/prism levels - no guide shown
    return null;
  };

  const script = getScript(levelId);
  const storageKey = `pb_seen_level_${levelId}`;
  const stepKey = `pb_step_level_${levelId}`;

  // Check if dismissed for this level
  useEffect(() => {
    const dismissed = sessionStorage.getItem(storageKey) === 'true';
    const savedStep = sessionStorage.getItem(stepKey);
    setState(prev => ({
      ...prev,
      dismissed,
      currentStepId: savedStep || (script ? script.startId : null),
    }));
  }, [levelId, storageKey, stepKey, script]);

  // Listen for gameplay events
  useEffect(() => {
    if (!state.waitingForEvent || !script) return;

    const handleBeamHit = () => {
      setState(prev => {
        if (prev.waitingForEvent !== 'beam_hit') return prev;
        const currentStep = script!.steps.find(s => s.id === prev.currentStepId);
        if (!currentStep) return prev;
        const currentIndex = script!.steps.findIndex(s => s.id === prev.currentStepId);
        if (currentIndex < script!.steps.length - 1) {
          const nextStepId = script!.steps[currentIndex + 1].id;
          sessionStorage.setItem(stepKey, nextStepId);
          return {
            ...prev,
            currentStepId: nextStepId,
            step: prev.step + 1,
            waitingForEvent: null,
          };
        }
        return prev;
      });
    };

    const handleBeamMiss = () => {
      setState(prev => {
        if (prev.waitingForEvent !== 'beam_miss') return prev;
        const currentStep = script!.steps.find(s => s.id === prev.currentStepId);
        if (!currentStep) return prev;
        const currentIndex = script!.steps.findIndex(s => s.id === prev.currentStepId);
        if (currentIndex < script!.steps.length - 1) {
          const nextStepId = script!.steps[currentIndex + 1].id;
          sessionStorage.setItem(stepKey, nextStepId);
          return {
            ...prev,
            currentStepId: nextStepId,
            step: prev.step + 1,
            waitingForEvent: null,
          };
        }
        return prev;
      });
    };

    window.addEventListener('beam_hit', handleBeamHit);
    window.addEventListener('beam_miss', handleBeamMiss);

    return () => {
      window.removeEventListener('beam_hit', handleBeamHit);
      window.removeEventListener('beam_miss', handleBeamMiss);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.waitingForEvent, state.currentStepId, script, stepKey]);

  const getCurrentStep = useCallback((): PBStep | null => {
    if (!script || !state.currentStepId) return null;
    return script.steps.find(s => s.id === state.currentStepId) || null;
  }, [script, state.currentStepId]);

  const advanceToNext = useCallback((nextId?: string) => {
    if (!script) return;

    const currentStep = script.steps.find(s => s.id === state.currentStepId);
    if (!currentStep) return;

    let nextStepId: string | null = null;

    if (nextId) {
      nextStepId = nextId;
    } else if (currentStep.type === 'goto') {
      nextStepId = currentStep.next;
    } else if (currentStep.type === 'waitForEvent') {
      // Stay on this step until event fires
      return;
    } else {
      // Find next step in sequence
      const currentIndex = script.steps.findIndex(s => s.id === state.currentStepId);
      if (currentIndex < script.steps.length - 1) {
        nextStepId = script.steps[currentIndex + 1].id;
      } else {
        // End of script
        close();
        return;
      }
    }

    if (nextStepId === 'end') {
      close();
      return;
    }

    const nextStep = script.steps.find(s => s.id === nextStepId);
    if (nextStep?.type === 'waitForEvent') {
      setState(prev => ({
        ...prev,
        currentStepId: nextStepId,
        waitingForEvent: nextStep.event,
      }));
    } else {
      setState(prev => ({
        ...prev,
        currentStepId: nextStepId,
        step: prev.step + 1,
        waitingForEvent: null,
      }));
    }

    // Save progress
    if (nextStepId) {
      sessionStorage.setItem(stepKey, nextStepId);
    }
  }, [script, state.currentStepId, stepKey]);

  const open = useCallback(() => {
    // Don't open if there's no script for this level
    if (!script) {
      console.log('No script for level', levelId, 'skipping open');
      return;
    }

    const isDismissed = sessionStorage.getItem(storageKey) === 'true';
    if (isDismissed) {
      console.log('Guide dismissed for level', levelId, 'skipping open');
      return;
    }

    console.log('Opening guide for level', levelId);
    const startId = script.startId;
    setState(prev => ({
      ...prev,
      isOpen: true,
      currentStepId: startId,
      step: 0,
      waitingForEvent: null,
    }));

    playPop();
  }, [storageKey, levelId, script]);

  const close = useCallback(() => {
    setState(prev => ({
      ...prev,
      isOpen: false,
      waitingForEvent: null,
    }));
  }, []);

  const next = useCallback(() => {
    playTick();
    advanceToNext();
  }, [advanceToNext]);

  const selectOption = useCallback((optionId: string) => {
    const currentStep = script?.steps.find(s => s.id === state.currentStepId);
    if (currentStep?.type !== 'ask') return;

    const option = currentStep.options.find(o => o.id === optionId);
    if (!option) return;

    playTick();

    if (option.correct && option.onCorrect) {
      advanceToNext(option.onCorrect);
    } else if (!option.correct && option.onWrong) {
      advanceToNext(option.onWrong);
    } else {
      next();
    }
  }, [script, state.currentStepId, advanceToNext, next]);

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
    currentStep: getCurrentStep(),
    step: state.step,
    dismissed: state.dismissed,
    waitingForEvent: state.waitingForEvent,
    open,
    close,
    next,
    selectOption,
    setDismissed,
  };
}

