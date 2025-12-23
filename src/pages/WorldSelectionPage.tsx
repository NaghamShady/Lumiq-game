import React from "react";
import { useNavigate } from "react-router-dom";
import { WorldSelection } from "../components/WorldSelection";

export default function WorldSelectionPage() {
  const navigate = useNavigate();

  const handleWorldSelect = (worldId: number) => {
    // For world 1 (mirror-lab) and world 2 (refraction-bay), skip story and go directly to tutorial
    if (worldId === 1) {
      navigate('/game/level/1');
    } else if (worldId === 2) {
      navigate('/game/level/3');
    } else if (worldId === 3) {
      navigate('/game/story/prism-garden');
    } else {
      // Fallback for other worlds - go directly to level
      const firstLevelId = (worldId - 1) * 2 + 1;
      navigate(`/game/level/${firstLevelId}`);
    }
  };

  return (
    <WorldSelection
      onSelectWorld={handleWorldSelect}
      onBack={() => navigate("/home")}
    />
  );
}
