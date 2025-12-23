// Firebase Authentication service
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
  updateProfile
} from "firebase/auth";
import { auth as firebaseAuth } from "../utils/firebase";
import { trackUserRegistration, trackUserLogin } from "./gameDataService";

// Check if Firebase Auth is properly initialized
const isAuthAvailable = () => {
  try {
    return firebaseAuth && firebaseAuth.app;
  } catch {
    return false;
  }
};

export type UserSession = {
  id: string;
  name: string;
  email?: string;
  isGuest: boolean;
  createdAt: number;
};

type Listener = (s: UserSession | null) => void;
const listeners = new Set<Listener>();

function emit(s: UserSession | null) {
  for (const l of listeners) l(s);
}

function firebaseUserToSession(user: FirebaseUser | null): UserSession | null {
  if (!user) return null;
  
  return {
    id: user.uid,
    name: user.displayName || user.email?.split("@")[0] || "User",
    email: user.email || undefined,
    isGuest: false,
    createdAt: user.metadata.creationTime ? new Date(user.metadata.creationTime).getTime() : Date.now(),
  };
}

function randomId() {
  return (crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2));
}

// Initialize auth state listener
onAuthStateChanged(firebaseAuth, (user) => {
  const session = user ? firebaseUserToSession(user) : null;
  emit(session);
});

export const auth = {
  current(): UserSession | null {
    const user = firebaseAuth.currentUser;
    return user ? firebaseUserToSession(user) : null;
  },

  async login(email: string, password: string): Promise<UserSession> {
    if (!isAuthAvailable()) {
      throw new Error("Firebase Authentication is not properly configured. Please check your Firebase setup.");
    }
    
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Invalid email format.");
    }
    if (password.length < 6) {
      throw new Error("Password must be at least 6 characters.");
    }
    
    try {
      const userCredential = await signInWithEmailAndPassword(firebaseAuth, email, password);
      const session = firebaseUserToSession(userCredential.user);
      if (!session) throw new Error("Failed to create session.");
      
      // Track login event
      if (session.email) {
        trackUserLogin(session.id, session.name, session.email).catch(err => 
          console.error("Failed to track login:", err)
        );
      }
      
      return session;
    } catch (error: any) {
      // Handle Firebase auth errors
      console.error("Firebase login error:", error);
      
      if (error.code === "auth/api-key-not-valid" || error.message?.includes("API key")) {
        throw new Error("Firebase API key is invalid. Please check FIX_API_KEY.md for setup instructions.");
      } else if (error.code === "auth/user-not-found") {
        throw new Error("No account found with this email.");
      } else if (error.code === "auth/wrong-password") {
        throw new Error("Incorrect password.");
      } else if (error.code === "auth/invalid-email") {
        throw new Error("Invalid email format.");
      } else if (error.code === "auth/too-many-requests") {
        throw new Error("Too many failed attempts. Please try again later.");
      } else if (error.code === "auth/network-request-failed") {
        throw new Error("Network error. This might be due to API key restrictions. Please check FIX_NETWORK_ERROR.md - make sure 'localhost:*' is added to HTTP referrers or set Application restrictions to 'None'.");
      }
      throw new Error(error.message || "Login failed. Please try again.");
    }
  },

  async register(name: string, email: string, password: string): Promise<UserSession> {
    if (!name.trim()) {
      throw new Error("Name is required.");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Invalid email format.");
    }
    if (password.length < 6) {
      throw new Error("Password must be at least 6 characters.");
    }
    
    try {
      const userCredential = await createUserWithEmailAndPassword(firebaseAuth, email, password);
      
      // Update display name
      await updateProfile(userCredential.user, {
        displayName: name.trim()
      });
      
      const session = firebaseUserToSession(userCredential.user);
      if (!session) throw new Error("Failed to create session.");
      
      // Track registration event
      if (session.email) {
        trackUserRegistration(session.id, session.name, session.email).catch(err => 
          console.error("Failed to track registration:", err)
        );
      }
      
      return session;
    } catch (error: any) {
      // Handle Firebase auth errors
      console.error("Firebase registration error:", error);
      
      if (error.code === "auth/api-key-not-valid" || error.message?.includes("API key")) {
        throw new Error("Firebase API key is invalid. Please check FIX_API_KEY.md for setup instructions.");
      } else if (error.code === "auth/email-already-in-use") {
        throw new Error("An account with this email already exists.");
      } else if (error.code === "auth/invalid-email") {
        throw new Error("Invalid email format.");
      } else if (error.code === "auth/weak-password") {
        throw new Error("Password is too weak. Please use a stronger password.");
      } else if (error.code === "auth/network-request-failed") {
        throw new Error("Network error. This might be due to API key restrictions. Please check FIX_NETWORK_ERROR.md - make sure 'localhost:*' is added to HTTP referrers or set Application restrictions to 'None'.");
      }
      throw new Error(error.message || "Registration failed. Please try again.");
    }
  },

  async continueAsGuest(displayName?: string): Promise<UserSession> {
    // Guest mode uses localStorage (no Firebase auth)
    const session: UserSession = {
      id: randomId(),
      name: (displayName?.trim() || "Guest"),
      isGuest: true,
      createdAt: Date.now(),
    };
    // Store guest session in localStorage
    localStorage.setItem("guest:session", JSON.stringify(session));
    emit(session);
    return session;
  },

  async logout(): Promise<void> {
    try {
      // If user is authenticated with Firebase, sign out
      if (firebaseAuth.currentUser) {
        await signOut(firebaseAuth);
      } else {
        // If guest, clear localStorage
        localStorage.removeItem("guest:session");
        emit(null);
      }
    } catch (error: any) {
      console.error("Logout error:", error);
      // Still clear local state even if Firebase signout fails
      localStorage.removeItem("guest:session");
      emit(null);
    }
  },

  onChange(listener: Listener) {
    listeners.add(listener);
    
    // Immediately call listener with current auth state
    const currentUser = firebaseAuth.currentUser;
    const currentSession = currentUser ? firebaseUserToSession(currentUser) : null;
    console.log("🔐 Auth onChange: Initial state", currentSession ? `Logged in as ${currentSession.name}` : "Not logged in");
    listener(currentSession);
    
    // Also listen to Firebase auth state changes
    const unsubscribe = onAuthStateChanged(firebaseAuth, (user) => {
      const session = user ? firebaseUserToSession(user) : null;
      console.log("🔐 Auth state changed:", session ? `Logged in as ${session.name}` : "Logged out");
      listener(session);
    });
    
    return () => {
      listeners.delete(listener);
      unsubscribe();
    };
  }
};
