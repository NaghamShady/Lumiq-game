/**
 * Firebase/Firestore configuration and helpers
 */

import { initializeApp } from "firebase/app";
import { getFirestore, collection, addDoc, serverTimestamp } from "firebase/firestore";
import { getAuth, setPersistence, browserLocalPersistence } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyABS6zz2nqVmD0BULt5ME3aPnptPz3dzmU",
  authDomain: "eduproject-cbd21.firebaseapp.com",
  projectId: "eduproject-cbd21",
  storageBucket: "eduproject-cbd21.firebasestorage.app",
  messagingSenderId: "762970103839",
  appId: "1:762970103839:web:8eb28731e5725240a8352a",
  measurementId: "G-3FJRHCV92D",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

// Initialize Auth with error handling and persistence
let authInstance;
try {
  authInstance = getAuth(app);
  
  // Set persistence to LOCAL (survives page refreshes and browser restarts)
  setPersistence(authInstance, browserLocalPersistence)
    .then(() => {
      console.log("✅ Firebase Auth initialized successfully with LOCAL persistence");
    })
    .catch((error) => {
      console.error("⚠️ Failed to set auth persistence:", error);
      console.log("Auth will still work but may not persist across refreshes");
    });
} catch (error) {
  console.error("⚠️ Firebase Auth initialization error:", error);
  console.warn("Authentication features may not work. Please check your Firebase configuration.");
  console.warn("📖 See FIX_API_KEY.md for troubleshooting steps");
  // Create a fallback auth instance
  authInstance = getAuth(app);
}

export const auth = authInstance;

interface PlayerStats {
  player: string;
  level: string;
  score: number;
  accuracy: number;
  timeRemaining: number;
  hintsUsed: number;
  date: any; // Firestore timestamp
}

/**
 * Save player stats to Firestore
 */
export async function savePlayerStats(stats: Omit<PlayerStats, 'date'>) {
  try {
    await addDoc(collection(db, 'playerStats'), {
      ...stats,
      date: serverTimestamp(),
    });
    
    console.log('Stats saved to Firestore');
  } catch (error) {
    console.error('Error saving stats:', error);
    // Fallback to localStorage if Firestore fails
    if (typeof window !== 'undefined') {
      const statsWithDate: PlayerStats = {
        ...stats,
        date: new Date().toISOString(),
      };
      
      const existingStats = localStorage.getItem('playerStats');
      const statsArray: PlayerStats[] = existingStats ? JSON.parse(existingStats) : [];
      statsArray.push(statsWithDate);
      const recentStats = statsArray.slice(-100);
      localStorage.setItem('playerStats', JSON.stringify(recentStats));
      console.log('Stats saved locally as fallback');
    }
  }
}

/**
 * Get player name (from localStorage or prompt)
 */
export function getPlayerName(): string {
  if (typeof window === 'undefined') return 'Player';
  
  const stored = localStorage.getItem('playerName');
  if (stored) return stored;
  
  // Try to get from session storage
  const sessionName = sessionStorage.getItem('playerName');
  if (sessionName) return sessionName;
  
  return 'Player';
}

/**
 * Save player name
 */
export function setPlayerName(name: string) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('playerName', name);
  sessionStorage.setItem('playerName', name);
}
