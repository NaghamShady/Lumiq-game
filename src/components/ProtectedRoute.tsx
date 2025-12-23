import React from "react";
import AuthGate from "./AuthGate";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  return <AuthGate>{children}</AuthGate>;
}

// Helper to create protected route wrappers
export function createProtectedRoute(Component: React.ComponentType) {
  return () => (
    <AuthGate>
      <Component />
    </AuthGate>
  );
}
