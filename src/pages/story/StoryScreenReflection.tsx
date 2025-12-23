import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { StoryModal } from '../../components/story/StoryModal';
import { useStoryGate } from '../../hooks/useStoryGate';

export default function StoryScreenReflection() {
  const navigate = useNavigate();
  const { shouldShow } = useStoryGate('reflection');

  const handleStartMission = () => {
    navigate('/game/level/1');
  };

  const handleSkip = () => {
    navigate('/game/level/1');
  };

  // If story was already seen, go directly to level
  useEffect(() => {
    if (!shouldShow) {
      navigate('/game/level/1');
    }
  }, [shouldShow, navigate]);

  if (!shouldShow) {
    return null; // Will redirect
  }

  return (
    <StoryModal
      world="reflection"
      onStart={handleStartMission}
      onSkip={handleSkip}
    />
  );
}
