import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { GameplayScreenEnhanced } from "../components/GameplayScreenEnhanced";
import { ResultsScreen } from "../components/ResultsScreen";
import { PhotonBuddyV2 } from "../ui/GuideHUD/PhotonBuddyV2";
import { ReflectionTutorial } from "../components/tutorial/ReflectionTutorial";
import { RefractionTutorial } from "../components/tutorial/RefractionTutorial";
import { getSettings } from "../utils/settings";

export default function GamePage() {
  const { levelId } = useParams<{ levelId: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [gameResult, setGameResult] = useState<any>(null);
  const [showResults, setShowResults] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [settings, setSettings] = useState(getSettings());

  const level = levelId ? parseInt(levelId, 10) : null;

  // Listen for settings changes
  useEffect(() => {
    const handleSettingsChange = () => {
      setSettings(getSettings());
    };
    window.addEventListener('settingsChanged', handleSettingsChange);
    window.addEventListener('storage', handleSettingsChange);
    return () => {
      window.removeEventListener('settingsChanged', handleSettingsChange);
      window.removeEventListener('storage', handleSettingsChange);
    };
  }, []);

  // Show tutorial for level 1 (reflection) and level 3 (refraction) only if tutorialMode is enabled
  useEffect(() => {
    if ((level === 1 || level === 3) && settings.tutorialMode) {
      setShowTutorial(true);
    } else {
      setShowTutorial(false);
    }
  }, [level, settings.tutorialMode]);

  const handleGameComplete = (result: any) => {
    setGameResult(result);
    setShowResults(true);
  };

  const handleRetry = () => {
    setShowResults(false);
  };

  const handleNextLevel = () => {
    if (level) {
      let nextLevel: number;
      
      // After completing Level 1 (Mirror Lab), go directly to Level 3 (Refraction Bay - Through the Glass)
      // Skip Level 2 (Moving Target)
      if (level === 1) {
        nextLevel = 3;
      }
      // After completing Level 3 (Refraction Bay - Through the Glass), go directly to Level 9 (Prism Garden - Rainbow Split)
      // Skip levels 4-8
      else if (level === 3) {
        nextLevel = 9;
      }
      // For all other levels, go to next level
      else {
        nextLevel = level + 1;
      }
      
      navigate(`/game/level/${nextLevel}`);
      setShowResults(false);
    }
  };

  if (showResults && gameResult) {
    return (
      <ResultsScreen
        result={gameResult}
        levelId={level || 1}
        onRetry={handleRetry}
        onNextLevel={handleNextLevel}
        onBackToLevels={() => navigate("/game")}
      />
    );
  }

  if (!level) {
    return null;
  }

  // Show tutorial for level 1 (reflection) or level 3 (refraction)
  if (showTutorial && level === 1) {
    return (
      <ReflectionTutorial
        onComplete={() => {
          setShowTutorial(false);
        }}
        onSkip={() => {
          setShowTutorial(false);
        }}
      />
    );
  }

  if (showTutorial && level === 3) {
    return (
      <RefractionTutorial
        onComplete={() => {
          setShowTutorial(false);
        }}
        onSkip={() => {
          setShowTutorial(false);
        }}
      />
    );
  }

  return (
    <>
      <GameplayScreenEnhanced
        levelId={level}
        onComplete={handleGameComplete}
        onBack={() => navigate("/game")}
      />
      <PhotonBuddyV2 levelId={level} />
    </>
  );
}
