import React from "react";
import { useNavigate } from "react-router-dom";
import { TutorialScreen } from "../components/TutorialScreen";

export default function TutorialPage() {
  const navigate = useNavigate();
  return <TutorialScreen onBack={() => navigate("/")} />;
}
