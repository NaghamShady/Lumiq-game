import React from "react";
import { useNavigate } from "react-router-dom";
import { MainMenu } from "../components/MainMenu";

export default function HomePage() {
  const navigate = useNavigate();

  return (
    <MainMenu
      onPlay={() => navigate("/game")}
      onTutorial={() => navigate("/tutorial")}
      onProgress={() => navigate("/progress")}
      onSettings={() => navigate("/settings")}
    />
  );
}
