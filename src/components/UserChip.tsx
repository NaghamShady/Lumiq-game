import { useEffect, useState } from "react";
import { auth, UserSession } from "../services/auth";
import { useNavigate, useLocation } from "react-router-dom";

export function UserChip() {
  const [s, setS] = useState<UserSession | null>(() => auth.current());
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => auth.onChange(setS), []);
  
  // Don't show on auth page or when not logged in
  if (!s || location.pathname === "/auth") return null;

  return (
    <div style={{ position: "fixed", top: 12, right: 12, display: "flex", gap: 8, alignItems: "center", zIndex: 9999 }}>
      <span style={{ 
        padding: "6px 10px", 
        borderRadius: 999, 
        background: "#1e293b", 
        color: "#ffffff",
        fontWeight: "500",
        textShadow: "0 0 8px rgba(77, 243, 255, 0.5)",
        border: "1px solid rgba(77, 243, 255, 0.3)",
      }}>
        {s.name}{s.isGuest ? " (Guest)" : ""}
      </span>
      <button
        onClick={async () => { await auth.logout(); navigate("/auth"); }}
        style={{ 
          padding: "6px 10px", 
          borderRadius: 8, 
          background: "#334155", 
          color: "#ffffff",
          fontWeight: "500",
          border: "1px solid rgba(77, 243, 255, 0.3)",
          cursor: "pointer",
          textShadow: "0 0 8px rgba(77, 243, 255, 0.5)",
          transition: "all 0.2s",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = "#475569";
          e.currentTarget.style.boxShadow = "0 0 15px rgba(77, 243, 255, 0.4)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = "#334155";
          e.currentTarget.style.boxShadow = "none";
        }}
      >
        Logout
      </button>
    </div>
  );
}
