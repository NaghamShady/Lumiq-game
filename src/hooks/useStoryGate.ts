import { useState, useEffect } from 'react';

type World = 'reflection' | 'refraction' | 'prism';

export function useStoryGate(world: World) {
  // Check localStorage synchronously during initialization
  const checkIfSeen = () => {
    if (typeof window === 'undefined') return false;
    const seen = localStorage.getItem(`lumina.story.${world}`);
    return !seen; // Show if NOT seen
  };

  const [shouldShow, setShouldShow] = useState(checkIfSeen);

  const dismiss = (dontShowAgain: boolean = false) => {
    if (dontShowAgain && typeof window !== 'undefined') {
      localStorage.setItem(`lumina.story.${world}`, 'true');
    }
    setShouldShow(false);
  };

  return { shouldShow, dismiss };
}

