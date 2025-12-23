import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { StoryModal } from '../../components/story/StoryModal';
import { useStoryGate } from '../../hooks/useStoryGate';

export default function StoryScreenRefraction() {
  const navigate = useNavigate();
  const { shouldShow } = useStoryGate('refraction');

  const handleStartMission = () => {
    navigate('/game/level/3');
  };

  const handleSkip = () => {
    navigate('/game/level/3');
  };

  // If story was already seen, go directly to level
  useEffect(() => {
    if (!shouldShow) {
      navigate('/game/level/3');
    }
  }, [shouldShow, navigate]);

  if (!shouldShow) {
    return null; // Will redirect
  }

  return (
    <StoryModal
      world="refraction"
      onStart={handleStartMission}
      onSkip={handleSkip}
    />
  );
}
