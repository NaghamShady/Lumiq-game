// src/data/stats.ts
import { db } from "../utils/firebase";
import {
  addDoc, collection, serverTimestamp,
  query, orderBy, limit, getDocs, onSnapshot
} from "firebase/firestore";

export type PlayerStat = {
  playerId: string;          // "guest-123" or auth uid
  playerName?: string;        // optional display name
  level: string;             // e.g. "Mirror Lab - L1"
  score: number;             // 0..∞
  accuracy: number;          // 0..100
  timeRemaining: number;     // seconds
  hintsUsed: number;         // count
  completed: boolean;        // level passed?
  seed?: string;             // puzzle seed (optional)
  pathLengthPx?: number;     // optional extra analytics
  reflections?: number;      // optional
  refractions?: number;      // optional (for Refraction Bay)
  incidentDeg?: number;      // optional
  reflectedDeg?: number;     // optional
  refractedDeg?: number;     // optional (for refraction)
  refractiveIndex?: number;  // optional (n2 for refraction)
};

const statsRef = collection(db, "playerStats");

/** Save one finished run */
export async function savePlayerStat(s: PlayerStat) {
  try {
    // Filter out undefined values (Firebase doesn't allow undefined)
    const cleanData: any = {
      playerId: s.playerId,
      level: s.level,
      score: s.score,
      accuracy: s.accuracy,
      timeRemaining: s.timeRemaining,
      hintsUsed: s.hintsUsed,
      completed: s.completed,
      completedAt: serverTimestamp(),
    };
    
    // Only add optional fields if they are defined
    if (s.playerName !== undefined) cleanData.playerName = s.playerName;
    if (s.seed !== undefined) cleanData.seed = s.seed;
    if (s.pathLengthPx !== undefined) cleanData.pathLengthPx = s.pathLengthPx;
    if (s.reflections !== undefined) cleanData.reflections = s.reflections;
    if (s.refractions !== undefined) cleanData.refractions = s.refractions;
    if (s.incidentDeg !== undefined) cleanData.incidentDeg = s.incidentDeg;
    if (s.reflectedDeg !== undefined) cleanData.reflectedDeg = s.reflectedDeg;
    if (s.refractedDeg !== undefined) cleanData.refractedDeg = s.refractedDeg;
    if (s.refractiveIndex !== undefined) cleanData.refractiveIndex = s.refractiveIndex;
    
    await addDoc(statsRef, cleanData);
    console.log("✅ Saved player stat to Firestore");
  } catch (error) {
    console.error("❌ Failed to save stat:", error);
    throw error;
  }
}

/** One-time leaderboard fetch */
export async function getTopScores(top = 10) {
  try {
    const q = query(statsRef, orderBy("score", "desc"), limit(top));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (error) {
    console.error("❌ Failed to fetch leaderboard:", error);
    return [];
  }
}

/** Live leaderboard subscription (call unsubscribe when leaving screen) */
export function subscribeTopScores(top: number, cb: (rows: any[]) => void) {
  const q = query(statsRef, orderBy("score", "desc"), limit(top));
  return onSnapshot(q, (snap) =>
    cb(snap.docs.map(d => ({ id: d.id, ...d.data() })))
  );
}

/** Simple convenience function for quick saves */
export async function savePlayerResult(
  score: number,
  accuracy: number,
  timeLeft: number,
  playerName: string = "Nagham"
) {
  try {
    await addDoc(statsRef, {
      playerName,
      score,
      accuracy,
      timeLeft,
      completedAt: serverTimestamp(),
    });
    console.log("✅ Saved player result to Firestore");
  } catch (error) {
    console.error("❌ Failed to save result:", error);
    throw error;
  }
}

