import React, { useEffect, useState, ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { auth, UserSession } from "../services/auth";

interface AuthGateProps {
  children?: ReactNode;
}

export default function AuthGate({ children }: AuthGateProps) {
  if (!children) return null;
  const [session, setSession] = useState<UserSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const location = useLocation();

  useEffect(() => {
    // Clear any guest sessions
    if (typeof window !== 'undefined') {
      localStorage.removeItem('guest:session');
      localStorage.removeItem('guest:playerId');
    }
    
    // Subscribe to Firebase auth changes
    // This will fire immediately with current auth state (from localStorage if persisted)
    const unsubscribe = auth.onChange((newSession) => {
      // Only allow authenticated users (no guests)
      if (newSession && !newSession.isGuest) {
        setSession(newSession);
      } else {
        setSession(null);
      }
      setIsLoading(false);
    });
    
    // Set a timeout fallback in case auth listener never fires
    const timeout = setTimeout(() => {
      setIsLoading(false);
    }, 2000);
    
    return () => {
      unsubscribe();
      clearTimeout(timeout);
    };
  }, []);
  
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-blue-900 to-cyan-900">
        <div className="flex flex-col items-center gap-4">
          <div className="text-white text-lg font-semibold">Loading...</div>
          <div className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      </div>
    );
  }
  
  if (!session) {
    // remember where the user wanted to go
    const search = new URLSearchParams({ intended: location.pathname + location.search });
    return <Navigate to={`/auth?${search.toString()}`} replace />;
  }
  return <>{children}</>;
}
