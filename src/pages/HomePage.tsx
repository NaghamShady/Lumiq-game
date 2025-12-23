import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MainMenu } from "../components/MainMenu";
import { OnboardingScreen } from "../components/OnboardingScreen";

export default function HomePage() {
  const navigate = useNavigate();
  
  // Check if onboarding was already seen
  const checkOnboardingSeen = () => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('lumina.onboarding.seen') === 'true';
  };

  const [showOnboarding, setShowOnboarding] = useState(!checkOnboardingSeen());

  const handleOnboardingComplete = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('lumina.onboarding.seen', 'true');
    }
    setShowOnboarding(false);
  };

  if (showOnboarding) {
    return <OnboardingScreen onComplete={handleOnboardingComplete} />;
  }

  return (
    <MainMenu
      onPlay={() => navigate("/game")}
      onTutorial={() => navigate("/tutorial")}
      onProgress={() => navigate("/progress")}
      onSettings={() => navigate("/settings")}
    />
  );
}
