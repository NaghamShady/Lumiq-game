import { useState, useEffect, useRef, useCallback } from 'react';
import { GuideEvent, GuideLine, GuideScript } from '../types/guide';
import { guideScripts } from '../data/guideScripts';

interface UseGuideOptions {
  world: "mirror" | "refraction" | "prism";
  level: number;
}

export function useGuide({ world, level }: UseGuideOptions) {
  const [isOpen, setIsOpen] = useState(false);
  const [currentLineIndex, setCurrentLineIndex] = useState(0);
  const [queue, setQueue] = useState<GuideLine[]>([]);
  const [muted, setMuted] = useState(false);
  const [dontShowAgain, setDontShowAgain] = useState(false);
  const lastEventTime = useRef<Map<GuideEvent, number>>(new Map());
  const debounceDelay = 3000; // 3 seconds

  // Check localStorage for "don't show again" preference
  useEffect(() => {
    const key = `guide.hide.${world}.${level}`;
    const hidden = localStorage.getItem(key) === 'true';
    setDontShowAgain(hidden);
  }, [world, level]);

  // Save "don't show again" preference
  const handleDontShowAgain = useCallback((value: boolean) => {
    setDontShowAgain(value);
    const key = `guide.hide.${world}.${level}`;
    if (value) {
      localStorage.setItem(key, 'true');
    } else {
      localStorage.removeItem(key);
    }
  }, [world, level]);

  const show = useCallback((event: GuideEvent) => {
    // Don't show if user disabled it
    if (dontShowAgain) return;

    // Debounce: don't spam same event within 3 seconds
    const now = Date.now();
    const lastTime = lastEventTime.current.get(event);
    if (lastTime && (now - lastTime) < debounceDelay) {
      return;
    }
    lastEventTime.current.set(event, now);

    // Find script for this world/level
    const script = guideScripts.find(s => s.world === world && s.level === level);
    if (!script) return;

    // Get lines for this event
    const lines = script.sequences[event];
    if (!lines || lines.length === 0) return;

    // Add to queue
    setQueue(prev => [...prev, ...lines]);
    setIsOpen(true);
    setCurrentLineIndex(0);
  }, [world, level, dontShowAgain]);

  const queueLines = useCallback((lines: GuideLine[]) => {
    setQueue(prev => [...prev, ...lines]);
    setIsOpen(true);
    if (queue.length === 0) {
      setCurrentLineIndex(0);
    }
  }, [queue.length]);

  const next = useCallback(() => {
    if (currentLineIndex < queue.length - 1) {
      setCurrentLineIndex(prev => prev + 1);
    } else {
      // End of queue
      dismiss();
    }
  }, [currentLineIndex, queue.length]);

  const dismiss = useCallback(() => {
    setIsOpen(false);
    setQueue([]);
    setCurrentLineIndex(0);
  }, []);

  const currentLine = queue[currentLineIndex] || null;
  const hasNext = currentLineIndex < queue.length - 1;

  return {
    show,
    queue: queueLines,
    dismiss,
    isOpen,
    currentLine,
    next,
    hasNext,
    muted,
    setMuted,
    dontShowAgain,
    setDontShowAgain: handleDontShowAgain,
  };
}

