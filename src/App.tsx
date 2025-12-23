import React, { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { db } from "./utils/firebase";
import { auth } from "./services/auth";
import AuthPage from "./pages/auth/AuthPage";
import AuthGate from "./components/AuthGate";
import { UserChip } from "./components/UserChip";
import HomePage from "./pages/HomePage";
import WorldSelectionPage from "./pages/WorldSelectionPage";
import GamePage from "./pages/GamePage";
import TutorialPage from "./pages/TutorialPage";
import ProgressPage from "./pages/ProgressPage";
import SettingsPage from "./pages/SettingsPage";
import BeamPhysicsMockup from "./components/BeamPhysicsMockup";
import StoryScreenReflection from "./pages/story/StoryScreenReflection";
import StoryScreenRefraction from "./pages/story/StoryScreenRefraction";
import StoryScreenPrism from "./pages/story/StoryScreenPrism";
import { getSettings } from "./utils/settings";
import "./utils/testFirebase"; // Import test function

console.log("🔥 Firebase connected successfully:", db);

// Smart root redirect that checks auth state
const RootRedirect: React.FC = () => {
  const [destination, setDestination] = useState<string | null>(null);

  useEffect(() => {
    // Check auth immediately and synchronously
    const currentSession = auth.current();
    setDestination(currentSession ? "/home" : "/auth");
    
    // Also listen for changes (in case auth state updates)
    const unsubscribe = auth.onChange((session) => {
      setDestination(session ? "/home" : "/auth");
    });

    return unsubscribe;
  }, []);

  // Don't render anything until we know where to go
  if (!destination) {
    return null; // No flash, just blank screen for a split second
  }

  return <Navigate to={destination} replace />;
};

// Protected route wrappers
const ProtectedHomePage: React.FC = () => (
  <AuthGate>
    <HomePage />
  </AuthGate>
);

const ProtectedWorldSelection: React.FC = () => (
  <AuthGate>
    <WorldSelectionPage />
  </AuthGate>
);

const ProtectedGamePage: React.FC = () => (
  <AuthGate>
    <GamePage />
  </AuthGate>
);

const ProtectedTutorial: React.FC = () => (
  <AuthGate>
    <TutorialPage />
  </AuthGate>
);

const ProtectedProgress: React.FC = () => (
  <AuthGate>
    <ProgressPage />
  </AuthGate>
);

const ProtectedSettings: React.FC = () => (
  <AuthGate>
    <SettingsPage />
  </AuthGate>
);

const ProtectedStoryReflection: React.FC = () => (
  <AuthGate>
    <StoryScreenReflection />
  </AuthGate>
);

const ProtectedStoryRefraction: React.FC = () => (
  <AuthGate>
    <StoryScreenRefraction />
  </AuthGate>
);

const ProtectedStoryPrism: React.FC = () => (
  <AuthGate>
    <StoryScreenPrism />
  </AuthGate>
);

export default function App() {
  // Global settings listener - applies settings across the entire app
  useEffect(() => {
    const applyGlobalSettings = () => {
      const settings = getSettings();
      
      // Apply text size globally
      const sizeMap = {
        small: '14px',
        medium: '16px',
        large: '18px',
      };
      document.documentElement.style.fontSize = sizeMap[settings.textSize];
      
      // Apply high contrast mode globally via CSS variable or class
      if (settings.highContrast) {
        document.documentElement.classList.add('high-contrast');
      } else {
        document.documentElement.classList.remove('high-contrast');
      }
    };

    // Apply settings on mount
    applyGlobalSettings();

    // Listen for settings changes
    const handleSettingsChange = () => {
      applyGlobalSettings();
    };
    
    window.addEventListener('settingsChanged', handleSettingsChange);
    window.addEventListener('storage', handleSettingsChange);

    return () => {
      window.removeEventListener('settingsChanged', handleSettingsChange);
      window.removeEventListener('storage', handleSettingsChange);
    };
  }, []);

  return (
    <BrowserRouter>
      <UserChip />
      <div className="min-h-screen bg-[#0B0C20] text-white overflow-hidden">
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/mockup" element={<BeamPhysicsMockup />} />

          {/* Home/Menu - Auth protected */}
          <Route path="/home" element={<ProtectedHomePage />} />

          {/* Game routes - Auth protected */}
          <Route path="/game" element={<ProtectedWorldSelection />} />
          <Route path="/game/story/mirror-lab" element={<ProtectedStoryReflection />} />
          <Route path="/game/story/refraction-bay" element={<ProtectedStoryRefraction />} />
          <Route path="/game/story/prism-garden" element={<ProtectedStoryPrism />} />
          <Route path="/game/level/:levelId" element={<ProtectedGamePage />} />

          {/* Other routes - Auth protected */}
          <Route path="/tutorial" element={<ProtectedTutorial />} />
          <Route path="/progress" element={<ProtectedProgress />} />
          <Route path="/settings" element={<ProtectedSettings />} />

          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}