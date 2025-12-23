import React from "react";
import { useNavigate } from "react-router-dom";
import { ProgressDashboard } from "../components/ProgressDashboard";

export default function ProgressPage() {
  const navigate = useNavigate();
  return <ProgressDashboard onBack={() => navigate("/")} />;
}
