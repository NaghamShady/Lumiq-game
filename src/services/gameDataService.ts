/**
 * Comprehensive game data service for saving all game events to Firebase
 */

import { db } from '../utils/firebase';
import { collection, addDoc, serverTimestamp, doc, setDoc, getDoc, query, where, getDocs, orderBy, limit, writeBatch, runTransaction } from 'firebase/firestore';
import { auth } from './auth';
import { getLevelTheme } from '../utils/levelThemes';

// Game Event Types
export type GameEventType = 
  | 'level_start'
  | 'level_complete'
  | 'level_failed'
  | 'time_up'
  | 'element_placed'
  | 'element_removed'
  | 'simulation_run'
  | 'hint_used'
  | 'level_retry';

// Base game event structure
export interface BaseGameEvent {
  eventType: GameEventType;
  timestamp: any; // Firestore timestamp
  playerId: string; // Firebase Auth UID (for authenticated users) or guest ID
  playerName: string; // Display name (always readable, not random IDs)
  playerEmail?: string; // Email address (for authenticated users only)
  levelId: number;
  levelName: string;
  sessionId: string; // Unique session ID for grouping events
  isGuest: boolean; // Whether this is a guest user
}

// Level Start Event
export interface LevelStartEvent extends BaseGameEvent {
  eventType: 'level_start';
  timeLimit: number;
  optimalElements: number;
}

// Level Complete Event
export interface LevelCompleteEvent extends BaseGameEvent {
  eventType: 'level_complete';
  score: number; // Base score
  totalScore: number; // Base score + speed bonus
  speedBonus: number; // Speed bonus amount
  noHintsMultiplier: boolean; // Whether no-hints multiplier was applied
  firstTryBonus: number; // First try bonus
  stars: number;
  timeRemaining: number;
  timeSpent: number;
  hintsUsed: number;
  elementsUsed: number;
  optimalElements: number;
  efficiency: number;
  targetHit: boolean;
  accuracy: number;
  isFirstAttempt: boolean;
  reflections?: number;
  refractions?: number;
  pathLength?: number;
  // XP and bonuses
  xpGained?: number;
  baseXP?: number;
  timeBonusXP?: number;
  accuracyBonusXP?: number;
  starsBonusXP?: number;
  challengeBonusXP?: number;
  hintsPenaltyXP?: number;
  completedChallenges?: Array<{
    id: string;
    name: string;
    bonusXP: number;
  }>;
}

// Time Up Event
export interface TimeUpEvent extends BaseGameEvent {
  eventType: 'time_up';
  score: number;
  elementsUsed: number;
  optimalElements: number;
  efficiency: number;
  targetHit: boolean;
  hintsUsed: number;
  reflections?: number;
  refractions?: number;
  pathLength?: number;
}

// Level Failed Event
export interface LevelFailedEvent extends BaseGameEvent {
  eventType: 'level_failed';
  reason: string; // 'time_up' | 'target_missed' | 'requirements_not_met'
  score: number;
  elementsUsed: number;
  hintsUsed: number;
}

// Element Placed Event
export interface ElementPlacedEvent extends BaseGameEvent {
  eventType: 'element_placed';
  elementType: string;
  elementId: string;
  position: { x: number; y: number };
  angle: number;
}

// Element Removed Event
export interface ElementRemovedEvent extends BaseGameEvent {
  eventType: 'element_removed';
  elementId: string;
}

// Simulation Run Event
export interface SimulationRunEvent extends BaseGameEvent {
  eventType: 'simulation_run';
  targetHit: boolean;
  reflections: number;
  refractions: number;
  pathLength: number;
}

// Hint Used Event
export interface HintUsedEvent extends BaseGameEvent {
  eventType: 'hint_used';
  hintCost: number;
  totalHintsUsed: number;
}

// Level Retry Event
export interface LevelRetryEvent extends BaseGameEvent {
  eventType: 'level_retry';
  previousAttempts: number;
}

// User Registration Event (not a game event, but tracked separately)
export interface UserRegistrationEvent {
  eventType: 'user_registration';
  timestamp: any;
  userId: string;
  userName: string;
  userEmail: string;
  registrationMethod: 'email_password';
}

// User Login Event
export interface UserLoginEvent {
  eventType: 'user_login';
  timestamp: any;
  userId: string;
  userName: string;
  userEmail: string;
  loginMethod: 'email_password';
  isFirstLogin?: boolean;
}

export type GameEvent = 
  | LevelStartEvent
  | LevelCompleteEvent
  | TimeUpEvent
  | LevelFailedEvent
  | ElementPlacedEvent
  | ElementRemovedEvent
  | SimulationRunEvent
  | HintUsedEvent
  | LevelRetryEvent;

// World ID mapping
export function getWorldIdFromLevelId(levelId: number): string {
  if (levelId === 1) return 'mirrorLab';
  if (levelId === 3) return 'refractionBay';
  if (levelId === 9) return 'prismGarden';
  return 'unknown';
}

export function getWorldNameFromLevelId(levelId: number): string {
  if (levelId === 1) return 'Mirror Lab';
  if (levelId === 3) return 'Refraction Bay';
  if (levelId === 9) return 'Prism Garden';
  return 'Unknown';
}

// World Progress Document (users/{uid}/worlds/{worldId})
export interface WorldProgress {
  worldId: string;
  worldName: string;
  unlocked: boolean;
  completed: boolean;
  completionPercent: number; // 0-100
  starsEarned: number; // 0-3
  bestTimeSec?: number;
  attemptsCount: number;
  lastPlayedAt: any; // Firestore timestamp
  updatedAt: any; // Firestore timestamp
}

// Mission Progress Document (users/{uid}/worlds/{worldId}/missions/{missionId})
export interface MissionProgress {
  missionId: string;
  worldId: string;
  status: 'locked' | 'in_progress' | 'completed';
  starsEarned: number; // 0-3
  bestScore?: number;
  bestTimeSec?: number;
  attemptsCount: number;
  completedAt?: any; // Firestore timestamp
  updatedAt: any; // Firestore timestamp
}

// Player Stats Document (users/{uid}/stats/main)
export interface PlayerStats {
  totalXP: number;
  totalStars: number;
  worldsCompletedCount: number;
  streakDays?: number;
  lastRewardAt?: any; // Firestore timestamp
  updatedAt: any; // Firestore timestamp
}

// Player Progress Document (legacy - kept for backward compatibility)
export interface PlayerProgress {
  playerId: string;
  playerName: string;
  levelsCompleted: number[];
  totalScore: number;
  totalTimeSpent: number;
  totalHintsUsed: number;
  totalAttempts: number;
  lastPlayed: any; // Firestore timestamp
  bestScores: Record<number, number>; // levelId -> best score
  bestTimes: Record<number, number>; // levelId -> best time
  updatedAt: any; // Firestore timestamp
}

// NEW: User Totals (users/{uid}) - Minimal structure for dashboard
export interface UserTotals {
  totalXP: number;
  totalPoints?: number; // Optional if using points separately
  missionsCompleted: number; // or levelsCompleted
  overallProgress?: number; // Optional, can be computed
  updatedAt: any; // Firestore timestamp
}

// NEW: World Progress (users/{uid}/worldProgress/{worldId})
export interface WorldProgressNew {
  worldId: string; // "mirrorLab" | "refractionBay" | "prismGarden"
  completed: boolean;
  progressPercent: number; // 0-100
  starsEarned: number; // 0-3
  bestScore?: number; // or bestXP
  bestTimeMs?: number; // milliseconds
  attempts: number;
  lastPlayedAt: any; // Firestore timestamp
  updatedAt: any; // Firestore timestamp
}

// NEW: Attempt Log (users/{uid}/attempts) - Optional history
export interface AttemptLog {
  worldId: string;
  levelId: number;
  success: boolean;
  xpEarned?: number; // or scoreEarned
  scoreEarned?: number;
  timeMs: number;
  stars: number; // 0-3
  createdAt: any; // Firestore timestamp
}

// Generate or get session ID
function getSessionId(): string {
  if (typeof window === 'undefined') return `session-${Date.now()}`;
  
  let sessionId = sessionStorage.getItem('gameSessionId');
  if (!sessionId) {
    sessionId = `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    sessionStorage.setItem('gameSessionId', sessionId);
  }
  return sessionId;
}

// Get player ID from Firebase Auth or generate guest ID
function getPlayerId(): string {
  const currentSession = auth.current();
  
  // If user is authenticated with Firebase, use their UID
  if (currentSession && !currentSession.isGuest) {
    return currentSession.id; // This is the Firebase Auth UID
  }
  
  // For guests, generate or retrieve guest ID
  if (typeof window === 'undefined') return `guest-${Date.now()}`;
  
  let playerId = localStorage.getItem('guest:playerId');
  if (!playerId) {
    playerId = `guest-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    localStorage.setItem('guest:playerId', playerId);
  }
  return playerId;
}

// Get player name from Firebase Auth or fallback
function getPlayerName(): string {
  const currentSession = auth.current();
  
  // If user is authenticated with Firebase, use their display name
  if (currentSession && !currentSession.isGuest) {
    return currentSession.name; // This is the Firebase Auth display name
  }
  
  // For guests, use guest name from session or localStorage
  if (currentSession && currentSession.isGuest) {
    return currentSession.name || 'Guest';
  }
  
  // Fallback to localStorage
  if (typeof window !== 'undefined') {
    const guestSession = localStorage.getItem('guest:session');
    if (guestSession) {
      try {
        const parsed = JSON.parse(guestSession);
        if (parsed.name) return parsed.name;
      } catch {
        // Invalid session
      }
    }
  }
  
  return 'Guest';
}

// Get player email (only for authenticated users)
function getPlayerEmail(): string | undefined {
  const currentSession = auth.current();
  if (currentSession && !currentSession.isGuest) {
    return currentSession.email;
  }
  return undefined;
}

// Check if current user is guest
function isGuestUser(): boolean {
  const currentSession = auth.current();
  return !currentSession || currentSession.isGuest;
}

// Common fields for all events
interface CommonEventFields {
  timestamp: any;
  playerId: string;
  playerName: string;
  playerEmail?: string;
  levelId: number;
  levelName: string;
  sessionId: string;
  isGuest: boolean;
}

/**
 * Get common event fields
 */
function getCommonFields(): CommonEventFields {
  return {
    timestamp: serverTimestamp(),
    playerId: getPlayerId(),
    playerName: getPlayerName(),
    playerEmail: getPlayerEmail(),
    sessionId: getSessionId(),
    isGuest: isGuestUser(),
    levelId: 0, // Will be overridden
    levelName: '', // Will be overridden
  };
}

/**
 * Save level attempt event (start, complete, failed, time_up, retry)
 * Saves to user sub-collection: users/{userId}/levelAttempts
 */
async function saveLevelAttempt(event: LevelStartEvent | LevelCompleteEvent | TimeUpEvent | LevelFailedEvent | LevelRetryEvent): Promise<void> {
  try {
    const common = getCommonFields();
    const eventData: any = {
      ...event,
      ...common,
      levelId: event.levelId,
      levelName: event.levelName,
      timestamp: serverTimestamp(), // Ensure timestamp is set
    };
    
    // Remove playerEmail if undefined (for guest users)
    if (!common.playerEmail) {
      delete eventData.playerEmail;
    }
    
    // Ensure user document exists
    const userId = common.playerId;
    await ensureUserDocumentExists(userId, common.playerName, common.playerEmail);
    
    // Save to user sub-collection: users/{userId}/levelAttempts
    const docRef = await addDoc(collection(db, 'users', userId, 'levelAttempts'), eventData);
    console.log(`✅ Saved level attempt: ${event.eventType} for level ${event.levelId} (${event.levelName})`, {
      docId: docRef.id,
      levelId: event.levelId,
      levelName: event.levelName,
      eventType: event.eventType,
      playerId: userId,
      hasTotalScore: !!(event as any).totalScore,
      totalScore: (event as any).totalScore || (event as any).score,
    });
  } catch (error) {
    console.error(`❌ Failed to save level attempt (${event.eventType}):`, error);
    console.error('Event data:', event);
    throw error; // Re-throw to allow caller to handle
  }
}

/**
 * Save element action (placed, removed)
 * Saves to user sub-collection: users/{userId}/elementActions
 */
async function saveElementAction(event: ElementPlacedEvent | ElementRemovedEvent): Promise<void> {
  try {
    const common = getCommonFields();
    const eventData: any = {
      ...event,
      ...common,
      levelId: event.levelId,
      levelName: event.levelName,
    };
    
    // Remove playerEmail if undefined (for guest users)
    if (!common.playerEmail) {
      delete eventData.playerEmail;
    }
    
    // Ensure user document exists
    const userId = common.playerId;
    await ensureUserDocumentExists(userId, common.playerName, common.playerEmail);
    
    // Save to user sub-collection: users/{userId}/elementActions
    await addDoc(collection(db, 'users', userId, 'elementActions'), eventData);
    console.log(`✅ Saved element action: ${event.eventType} for ${common.playerName}`);
  } catch (error) {
    console.error(`❌ Failed to save element action (${event.eventType}):`, error);
  }
}

/**
 * Save simulation run
 * Saves to user sub-collection: users/{userId}/simulations
 */
async function saveSimulation(event: SimulationRunEvent): Promise<void> {
  try {
    const common = getCommonFields();
    const eventData: any = {
      ...event,
      ...common,
      levelId: event.levelId,
      levelName: event.levelName,
    };
    
    // Remove playerEmail if undefined (for guest users)
    if (!common.playerEmail) {
      delete eventData.playerEmail;
    }
    
    // Ensure user document exists
    const userId = common.playerId;
    await ensureUserDocumentExists(userId, common.playerName, common.playerEmail);
    
    // Save to user sub-collection: users/{userId}/simulations
    await addDoc(collection(db, 'users', userId, 'simulations'), eventData);
    console.log(`✅ Saved simulation: ${event.eventType} for ${common.playerName}`);
  } catch (error) {
    console.error(`❌ Failed to save simulation:`, error);
  }
}

/**
 * Save hint usage
 * Saves to user sub-collection: users/{userId}/hints
 */
async function saveHint(event: HintUsedEvent): Promise<void> {
  try {
    const common = getCommonFields();
    const eventData: any = {
      ...event,
      ...common,
      levelId: event.levelId,
      levelName: event.levelName,
    };
    
    // Remove playerEmail if undefined (for guest users)
    if (!common.playerEmail) {
      delete eventData.playerEmail;
    }
    
    // Ensure user document exists
    const userId = common.playerId;
    await ensureUserDocumentExists(userId, common.playerName, common.playerEmail);
    
    // Save to user sub-collection: users/{userId}/hints
    await addDoc(collection(db, 'users', userId, 'hints'), eventData);
    console.log(`✅ Saved hint usage for ${common.playerName}`);
  } catch (error) {
    console.error(`❌ Failed to save hint usage:`, error);
  }
}

/**
 * Save any game event to appropriate collection (backward compatibility)
 */
export async function saveGameEvent(event: Omit<GameEvent, 'timestamp' | 'playerId' | 'playerName' | 'playerEmail' | 'sessionId' | 'isGuest'>): Promise<void> {
  const common = getCommonFields();
  const eventWithCommon = {
    ...event,
    ...common,
  } as GameEvent;

  // Route to appropriate collection based on event type
  switch (event.eventType) {
    case 'level_start':
    case 'level_complete':
    case 'level_failed':
    case 'time_up':
    case 'level_retry':
      await saveLevelAttempt(eventWithCommon as LevelStartEvent | LevelCompleteEvent | TimeUpEvent | LevelFailedEvent | LevelRetryEvent);
      break;
    
    case 'element_placed':
    case 'element_removed':
      await saveElementAction(eventWithCommon as ElementPlacedEvent | ElementRemovedEvent);
      break;
    
    case 'simulation_run':
      await saveSimulation(eventWithCommon as SimulationRunEvent);
      break;
    
    case 'hint_used':
      await saveHint(eventWithCommon as HintUsedEvent);
      break;
    
    default:
      console.warn(`Unknown event type: ${event.eventType}`);
  }
}

/**
 * Save level start event
 */
export async function saveLevelStart(
  levelId: number,
  levelName: string,
  timeLimit: number,
  optimalElements: number
): Promise<void> {
  await saveGameEvent({
    eventType: 'level_start',
    levelId,
    levelName,
    timeLimit,
    optimalElements,
  });
}

/**
 * Save level complete event
 */
export async function saveLevelComplete(
  levelId: number,
  levelName: string,
  result: {
    score: number; // Base score
    totalScore?: number; // Base score + speed bonus
    speedBonus?: number;
    noHintsMultiplier?: boolean;
    firstTryBonus?: number;
    stars: number;
    timeRemaining: number;
    timeSpent: number;
    hintsUsed: number;
    elementsUsed: number;
    optimalElements: number;
    efficiency: number;
    targetHit: boolean;
    accuracy: number;
    isFirstAttempt: boolean;
    reflections?: number;
    refractions?: number;
    pathLength?: number;
    // XP and bonuses
    xpGained?: number;
    baseXP?: number;
    timeBonusXP?: number;
    accuracyBonusXP?: number;
    starsBonusXP?: number;
    challengeBonusXP?: number;
    hintsPenaltyXP?: number;
    completedChallenges?: Array<{
      id: string;
      name: string;
      bonusXP: number;
    }>;
  }
): Promise<void> {
  try {
    const totalScore = result.totalScore ?? result.score;
    console.log('💾 Saving level complete event:', {
      levelId,
      levelName,
      score: result.score,
      totalScore,
      targetHit: result.targetHit,
    });
    
    await saveGameEvent({
      eventType: 'level_complete',
      levelId,
      levelName,
      ...result,
      // Ensure totalScore defaults to score if not provided
      totalScore,
    });
    
    console.log('✅ Level complete event saved successfully');
  } catch (error) {
    console.error('❌ Failed to save level complete event:', error);
    throw error; // Re-throw to allow caller to handle
  }
}

/**
 * Save time up event
 */
export async function saveTimeUp(
  levelId: number,
  levelName: string,
  data: {
    score: number;
    elementsUsed: number;
    optimalElements: number;
    efficiency: number;
    targetHit: boolean;
    hintsUsed: number;
    reflections?: number;
    refractions?: number;
    pathLength?: number;
  }
): Promise<void> {
  await saveGameEvent({
    eventType: 'time_up',
    levelId,
    levelName,
    ...data,
  });
}

/**
 * Save level failed event
 */
export async function saveLevelFailed(
  levelId: number,
  levelName: string,
  reason: string,
  data: {
    score: number;
    elementsUsed: number;
    hintsUsed: number;
  }
): Promise<void> {
  await saveGameEvent({
    eventType: 'level_failed',
    levelId,
    levelName,
    reason,
    ...data,
  });
}

/**
 * Save element placed event
 */
export async function saveElementPlaced(
  levelId: number,
  levelName: string,
  elementType: string,
  elementId: string,
  position: { x: number; y: number },
  angle: number
): Promise<void> {
  await saveGameEvent({
    eventType: 'element_placed',
    levelId,
    levelName,
    elementType,
    elementId,
    position,
    angle,
  });
}

/**
 * Save element removed event
 */
export async function saveElementRemoved(
  levelId: number,
  levelName: string,
  elementId: string
): Promise<void> {
  await saveGameEvent({
    eventType: 'element_removed',
    levelId,
    levelName,
    elementId,
  });
}

/**
 * Save simulation run event
 */
export async function saveSimulationRun(
  levelId: number,
  levelName: string,
  data: {
    targetHit: boolean;
    reflections: number;
    refractions: number;
    pathLength: number;
  }
): Promise<void> {
  await saveGameEvent({
    eventType: 'simulation_run',
    levelId,
    levelName,
    ...data,
  });
}

/**
 * Save hint used event
 */
export async function saveHintUsed(
  levelId: number,
  levelName: string,
  hintCost: number,
  totalHintsUsed: number
): Promise<void> {
  await saveGameEvent({
    eventType: 'hint_used',
    levelId,
    levelName,
    hintCost,
    totalHintsUsed,
  });
}

/**
 * Save level retry event
 */
export async function saveLevelRetry(
  levelId: number,
  levelName: string,
  previousAttempts: number
): Promise<void> {
  await saveGameEvent({
    eventType: 'level_retry',
    levelId,
    levelName,
    previousAttempts,
  });
}

/**
 * Update world progress (NEW structure)
 * Saves to: users/{userId}/worlds/{worldId}
 */
export async function updateWorldProgress(
  levelId: number,
  data: {
    completed?: boolean;
    starsEarned?: number;
    timeSpent?: number;
    score?: number;
  }
): Promise<void> {
  try {
    const playerId = getPlayerId();
    const worldId = getWorldIdFromLevelId(levelId);
    const worldName = getWorldNameFromLevelId(levelId);
    
    const worldRef = doc(db, 'users', playerId, 'worlds', worldId);
    const worldDoc = await getDoc(worldRef);
    const existingWorld = worldDoc.exists() 
      ? (worldDoc.data() as WorldProgress)
      : null;

    // If world is completed, ensure stars match completion (100% = 3 stars)
    // Always take the maximum stars earned across all attempts
    let finalStarsEarned = Math.max(data.starsEarned ?? 0, existingWorld?.starsEarned ?? 0);
    
    // If world is being marked as completed, ensure it has at least 3 stars
    // (100% completion should mean 3 stars)
    if (data.completed === true) {
      finalStarsEarned = Math.max(finalStarsEarned, 3);
      console.log('⭐ World completed - ensuring 3 stars:', {
        worldId,
        starsFromData: data.starsEarned,
        existingStars: existingWorld?.starsEarned,
        finalStars: finalStarsEarned,
      });
    }

    const updatedWorld: WorldProgress = {
      worldId,
      worldName,
      unlocked: existingWorld?.unlocked ?? true, // Unlock by default
      completed: data.completed ?? existingWorld?.completed ?? false,
      completionPercent: data.completed ? 100 : (existingWorld?.completionPercent ?? 0),
      starsEarned: finalStarsEarned,
      bestTimeSec: data.timeSpent && (!existingWorld?.bestTimeSec || data.timeSpent < existingWorld.bestTimeSec)
        ? data.timeSpent
        : existingWorld?.bestTimeSec,
      attemptsCount: (existingWorld?.attemptsCount ?? 0) + 1,
      lastPlayedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(worldRef, updatedWorld, { merge: true });
    console.log('✅ Updated world progress:', {
      worldId,
      worldName,
      completed: updatedWorld.completed,
      starsEarned: updatedWorld.starsEarned,
    });
  } catch (error) {
    console.error('❌ Failed to update world progress:', error);
  }
}

/**
 * Update mission progress (NEW structure)
 * Saves to: users/{userId}/worlds/{worldId}/missions/{missionId}
 */
export async function updateMissionProgress(
  levelId: number,
  data: {
    status: 'locked' | 'in_progress' | 'completed';
    starsEarned?: number;
    score?: number;
    timeSpent?: number;
  }
): Promise<void> {
  try {
    const playerId = getPlayerId();
    const worldId = getWorldIdFromLevelId(levelId);
    const missionId = `mission-${levelId}`; // Use levelId as missionId for now
    
    const missionRef = doc(db, 'users', playerId, 'worlds', worldId, 'missions', missionId);
    const missionDoc = await getDoc(missionRef);
    const existingMission = missionDoc.exists() 
      ? (missionDoc.data() as MissionProgress)
      : null;

    const updatedMission: MissionProgress = {
      missionId,
      worldId,
      status: data.status,
      starsEarned: Math.max(data.starsEarned ?? 0, existingMission?.starsEarned ?? 0),
      bestScore: data.score && (!existingMission?.bestScore || data.score > existingMission.bestScore)
        ? data.score
        : existingMission?.bestScore,
      bestTimeSec: data.timeSpent && (!existingMission?.bestTimeSec || data.timeSpent < existingMission.bestTimeSec)
        ? data.timeSpent
        : existingMission?.bestTimeSec,
      attemptsCount: (existingMission?.attemptsCount ?? 0) + 1,
      completedAt: data.status === 'completed' ? serverTimestamp() : existingMission?.completedAt,
      updatedAt: serverTimestamp(),
    };

    await setDoc(missionRef, updatedMission, { merge: true });
    console.log('✅ Updated mission progress:', {
      missionId,
      worldId,
      status: updatedMission.status,
      starsEarned: updatedMission.starsEarned,
    });
  } catch (error) {
    console.error('❌ Failed to update mission progress:', error);
  }
}

/**
 * Update player stats (NEW structure)
 * Saves to: users/{userId}/stats/main
 */
export async function updatePlayerStats(data: {
  xpGained?: number;
  starsEarned?: number;
  worldCompleted?: boolean;
}): Promise<void> {
  try {
    const playerId = getPlayerId();
    const statsRef = doc(db, 'users', playerId, 'stats', 'main');
    const statsDoc = await getDoc(statsRef);
    const existingStats = statsDoc.exists() 
      ? (statsDoc.data() as PlayerStats)
      : null;

    // Calculate worlds completed count from world progress
    const worldsRef = collection(db, 'users', playerId, 'worlds');
    const worldsSnapshot = await getDocs(worldsRef);
    const worldsCompletedCount = worldsSnapshot.docs.filter(
      doc => doc.data().completed === true
    ).length;

    // Ensure we have valid numbers (handle undefined/null)
    const existingXP = existingStats?.totalXP ?? 0;
    const existingStars = existingStats?.totalStars ?? 0;
    const xpToAdd = data.xpGained ?? 0;
    const starsToAdd = data.starsEarned ?? 0;

    const updatedStats: PlayerStats = {
      totalXP: existingXP + xpToAdd,
      totalStars: existingStars + starsToAdd,
      worldsCompletedCount: data.worldCompleted 
        ? Math.max(worldsCompletedCount, (existingStats?.worldsCompletedCount ?? 0) + 1)
        : Math.max(worldsCompletedCount, existingStats?.worldsCompletedCount ?? 0),
      streakDays: existingStats?.streakDays,
      lastRewardAt: data.xpGained ? serverTimestamp() : existingStats?.lastRewardAt,
      updatedAt: serverTimestamp(),
    };

    await setDoc(statsRef, updatedStats, { merge: true });
    console.log('✅ Updated player stats:', {
      totalXP: updatedStats.totalXP,
      totalStars: updatedStats.totalStars,
      worldsCompletedCount: updatedStats.worldsCompletedCount,
    });
  } catch (error) {
    console.error('❌ Failed to update player stats:', error);
  }
}

/**
 * Update player progress document (LEGACY - kept for backward compatibility)
 * Saves to user document: users/{userId}/progress (as a document, not sub-collection)
 */
export async function updatePlayerProgress(
  levelId: number,
  data: {
    completed?: boolean;
    score?: number;
    timeSpent?: number;
    hintsUsed?: number;
  }
): Promise<void> {
  try {
    const playerId = getPlayerId();
    const playerName = getPlayerName();
    // Save progress as a document in user sub-collection: users/{userId}/progress
    const progressRef = doc(db, 'users', playerId, 'progress', 'summary');

    // Get existing progress
    const progressDoc = await getDoc(progressRef);
    const existingProgress = progressDoc.exists() 
      ? (progressDoc.data() as PlayerProgress)
      : null;

    const updatedProgress: PlayerProgress = {
      playerId,
      playerName,
      levelsCompleted: existingProgress?.levelsCompleted || [],
      totalScore: (existingProgress?.totalScore || 0) + (data.score || 0),
      totalTimeSpent: (existingProgress?.totalTimeSpent || 0) + (data.timeSpent || 0),
      totalHintsUsed: (existingProgress?.totalHintsUsed || 0) + (data.hintsUsed || 0),
      totalAttempts: (existingProgress?.totalAttempts || 0) + 1,
      lastPlayed: serverTimestamp(),
      bestScores: {
        ...existingProgress?.bestScores,
        ...(data.score && (!existingProgress?.bestScores?.[levelId] || data.score > existingProgress.bestScores[levelId])
          ? { [levelId]: data.score }
          : {}),
      },
      bestTimes: {
        ...existingProgress?.bestTimes,
        ...(data.timeSpent && (!existingProgress?.bestTimes?.[levelId] || data.timeSpent < existingProgress.bestTimes[levelId])
          ? { [levelId]: data.timeSpent }
          : {}),
      },
      updatedAt: serverTimestamp(),
    };

    if (data.completed && !updatedProgress.levelsCompleted.includes(levelId)) {
      updatedProgress.levelsCompleted.push(levelId);
    }

    await setDoc(progressRef, updatedProgress, { merge: true });
    console.log('✅ Updated player progress (legacy):', {
      levelId,
      scoreAdded: data.score,
      newTotalScore: updatedProgress.totalScore,
      bestScore: updatedProgress.bestScores[levelId],
    });
  } catch (error) {
    console.error('❌ Failed to update player progress:', error);
  }
}

/**
 * Get world progress for the current authenticated user
 * Reads from: users/{userId}/worlds/{worldId}
 */
export async function getWorldProgress(): Promise<WorldProgress[]> {
  try {
    const playerId = getPlayerId();
    const worldsRef = collection(db, 'users', playerId, 'worlds');
    const worldsSnapshot = await getDocs(worldsRef);
    
    return worldsSnapshot.docs.map(doc => doc.data() as WorldProgress);
  } catch (error) {
    console.error('❌ Failed to get world progress:', error);
    return [];
  }
}

/**
 * Get player stats for the current authenticated user
 * Reads from: users/{userId}/stats/main
 */
export async function getPlayerStats(): Promise<PlayerStats | null> {
  try {
    const playerId = getPlayerId();
    const statsRef = doc(db, 'users', playerId, 'stats', 'main');
    const statsDoc = await getDoc(statsRef);
    
    if (statsDoc.exists()) {
      const data = statsDoc.data() as PlayerStats;
      // Ensure all required fields exist with defaults
      return {
        totalXP: data.totalXP ?? 0,
        totalStars: data.totalStars ?? 0,
        worldsCompletedCount: data.worldsCompletedCount ?? 0,
        streakDays: data.streakDays,
        lastRewardAt: data.lastRewardAt,
        updatedAt: data.updatedAt,
      };
    }
    // Return default stats if document doesn't exist yet
    return {
      totalXP: 0,
      totalStars: 0,
      worldsCompletedCount: 0,
      updatedAt: serverTimestamp(),
    };
  } catch (error) {
    console.error('❌ Failed to get player stats:', error);
    return {
      totalXP: 0,
      totalStars: 0,
      worldsCompletedCount: 0,
      updatedAt: serverTimestamp(),
    };
  }
}

/**
 * Get player progress for the current authenticated user (LEGACY)
 * Reads from user sub-collection: users/{userId}/progress/summary
 */
export async function getPlayerProgress(): Promise<PlayerProgress | null> {
  try {
    const playerId = getPlayerId();
    // Read from user sub-collection: users/{userId}/progress/summary
    const progressRef = doc(db, 'users', playerId, 'progress', 'summary');
    const progressDoc = await getDoc(progressRef);
    
    if (progressDoc.exists()) {
      return progressDoc.data() as PlayerProgress;
    }
    return null;
  } catch (error) {
    console.error('❌ Failed to get player progress:', error);
    return null;
  }
}

/**
 * Get level attempts for the current authenticated user
 * Queries from user sub-collection: users/{userId}/levelAttempts
 */
export async function getUserLevelAttempts(options?: {
  limit?: number;
  eventType?: 'level_start' | 'level_complete' | 'level_failed' | 'time_up' | 'level_retry';
  levelId?: number;
}): Promise<(LevelStartEvent | LevelCompleteEvent | TimeUpEvent | LevelFailedEvent | LevelRetryEvent)[]> {
  try {
    const playerId = getPlayerId();
    console.log('📖 Fetching user level attempts:', { playerId, options });
    
    // Query user sub-collection: users/{userId}/levelAttempts
    let q = query(
      collection(db, 'users', playerId, 'levelAttempts'),
      orderBy('timestamp', 'desc')
    );
    
    if (options?.eventType) {
      q = query(q, where('eventType', '==', options.eventType));
    }
    
    if (options?.levelId !== undefined) {
      q = query(q, where('levelId', '==', options.levelId));
    }
    
    if (options?.limit) {
      q = query(q, limit(options.limit));
    }
    
    const querySnapshot = await getDocs(q);
    const attempts = querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        ...data,
        id: doc.id, // Include document ID for reference
      } as LevelStartEvent | LevelCompleteEvent | TimeUpEvent | LevelFailedEvent | LevelRetryEvent;
    });
    
    console.log(`✅ Retrieved ${attempts.length} level attempts`, {
      total: attempts.length,
      completed: attempts.filter(a => a.eventType === 'level_complete').length,
      uniqueLevels: new Set(attempts.filter(a => a.eventType === 'level_complete').map(a => a.levelId)).size,
    });
    
    return attempts;
  } catch (error) {
    console.error('❌ Failed to get user level attempts:', error);
    // If timestamp index doesn't exist, try without orderBy
    if (error instanceof Error && error.message.includes('index')) {
      console.warn('⚠️ Timestamp index missing, trying without orderBy...');
      try {
        const playerId = getPlayerId();
        let q = query(collection(db, 'users', playerId, 'levelAttempts'));
        
        if (options?.eventType) {
          q = query(q, where('eventType', '==', options.eventType));
        }
        
        if (options?.levelId !== undefined) {
          q = query(q, where('levelId', '==', options.levelId));
        }
        
        if (options?.limit) {
          q = query(q, limit(options.limit));
        }
        
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => doc.data() as LevelStartEvent | LevelCompleteEvent | TimeUpEvent | LevelFailedEvent | LevelRetryEvent);
      } catch (retryError) {
        console.error('❌ Retry also failed:', retryError);
      }
    }
    return [];
  }
}

/**
 * Get element actions for the current authenticated user
 * Queries from user sub-collection: users/{userId}/elementActions
 */
export async function getUserElementActions(options?: {
  limit?: number;
  levelId?: number;
}): Promise<(ElementPlacedEvent | ElementRemovedEvent)[]> {
  try {
    const playerId = getPlayerId();
    // Query user sub-collection: users/{userId}/elementActions
    let q = query(
      collection(db, 'users', playerId, 'elementActions'),
      orderBy('timestamp', 'desc')
    );
    
    if (options?.levelId !== undefined) {
      q = query(q, where('levelId', '==', options.levelId));
    }
    
    if (options?.limit) {
      q = query(q, limit(options.limit));
    }
    
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => doc.data() as ElementPlacedEvent | ElementRemovedEvent);
  } catch (error) {
    console.error('❌ Failed to get user element actions:', error);
    return [];
  }
}

/**
 * Get simulations for the current authenticated user
 * Queries from user sub-collection: users/{userId}/simulations
 */
export async function getUserSimulations(options?: {
  limit?: number;
  levelId?: number;
}): Promise<SimulationRunEvent[]> {
  try {
    const playerId = getPlayerId();
    // Query user sub-collection: users/{userId}/simulations
    let q = query(
      collection(db, 'users', playerId, 'simulations'),
      orderBy('timestamp', 'desc')
    );
    
    if (options?.levelId !== undefined) {
      q = query(q, where('levelId', '==', options.levelId));
    }
    
    if (options?.limit) {
      q = query(q, limit(options.limit));
    }
    
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => doc.data() as SimulationRunEvent);
  } catch (error) {
    console.error('❌ Failed to get user simulations:', error);
    return [];
  }
}

/**
 * Get hints for the current authenticated user
 * Queries from user sub-collection: users/{userId}/hints
 */
export async function getUserHints(options?: {
  limit?: number;
  levelId?: number;
}): Promise<HintUsedEvent[]> {
  try {
    const playerId = getPlayerId();
    // Query user sub-collection: users/{userId}/hints
    let q = query(
      collection(db, 'users', playerId, 'hints'),
      orderBy('timestamp', 'desc')
    );
    
    if (options?.levelId !== undefined) {
      q = query(q, where('levelId', '==', options.levelId));
    }
    
    if (options?.limit) {
      q = query(q, limit(options.limit));
    }
    
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => doc.data() as HintUsedEvent);
  } catch (error) {
    console.error('❌ Failed to get user hints:', error);
    return [];
  }
}

/**
 * Get game events for the current authenticated user (aggregates from all collections)
 * @deprecated Use specific collection functions instead (getUserLevelAttempts, getUserElementActions, etc.)
 */
export async function getUserGameEvents(options?: {
  limit?: number;
  eventType?: GameEventType;
  levelId?: number;
}): Promise<GameEvent[]> {
  try {
    // Aggregate from all collections
    const [attempts, elements, simulations, hints] = await Promise.all([
      getUserLevelAttempts({ limit: options?.limit, eventType: options?.eventType as any, levelId: options?.levelId }),
      getUserElementActions({ limit: options?.limit, levelId: options?.levelId }),
      getUserSimulations({ limit: options?.limit, levelId: options?.levelId }),
      getUserHints({ limit: options?.limit, levelId: options?.levelId }),
    ]);
    
    // Combine and sort by timestamp
    const allEvents: GameEvent[] = [
      ...attempts,
      ...elements,
      ...simulations,
      ...hints,
    ] as GameEvent[];
    
    // Filter by eventType if specified
    const filtered = options?.eventType 
      ? allEvents.filter(e => e.eventType === options.eventType)
      : allEvents;
    
    // Sort by timestamp descending
    filtered.sort((a, b) => {
      const aTime = a.timestamp?.toMillis?.() || 0;
      const bTime = b.timestamp?.toMillis?.() || 0;
      return bTime - aTime;
    });
    
    // Apply limit
    return options?.limit ? filtered.slice(0, options.limit) : filtered;
  } catch (error) {
    console.error('❌ Failed to get user game events:', error);
    return [];
  }
}

/**
 * Get user statistics aggregated from game events
 */
export async function getUserStats(): Promise<{
  totalEvents: number;
  levelsCompleted: number;
  totalScore: number;
  averageAccuracy: number;
  totalTimeSpent: number;
  hintsUsed: number;
  eventsByType: Record<GameEventType, number>;
}> {
  try {
    // Get data from organized collections
    const [attempts, elements, simulations, hints] = await Promise.all([
      getUserLevelAttempts(),
      getUserElementActions(),
      getUserSimulations(),
      getUserHints(),
    ]);
    
    const completedEvents = attempts.filter(e => e.eventType === 'level_complete') as LevelCompleteEvent[];
    const totalScore = completedEvents.reduce((sum, e) => sum + (e.totalScore || e.score || 0), 0);
    const totalTimeSpent = completedEvents.reduce((sum, e) => sum + (e.timeSpent || 0), 0);
    const hintsUsed = hints.reduce((sum, e) => sum + (e.totalHintsUsed || 0), 0);
    const averageAccuracy = completedEvents.length > 0
      ? completedEvents.reduce((sum, e) => sum + (e.accuracy || 0), 0) / completedEvents.length
      : 0;
    
    // Combine all events for counting
    const allEvents: GameEvent[] = [
      ...attempts,
      ...elements,
      ...simulations,
      ...hints,
    ] as GameEvent[];
    
    const eventsByType = allEvents.reduce((acc, e) => {
      acc[e.eventType] = (acc[e.eventType] || 0) + 1;
      return acc;
    }, {} as Record<GameEventType, number>);
    
    return {
      totalEvents: allEvents.length,
      levelsCompleted: completedEvents.length,
      totalScore,
      averageAccuracy,
      totalTimeSpent,
      hintsUsed,
      eventsByType,
    };
  } catch (error) {
    console.error('❌ Failed to get user stats:', error);
    return {
      totalEvents: 0,
      levelsCompleted: 0,
      totalScore: 0,
      averageAccuracy: 0,
      totalTimeSpent: 0,
      hintsUsed: 0,
      eventsByType: {} as Record<GameEventType, number>,
    };
  }
}

/**
 * Ensure user document exists (helper function)
 */
async function ensureUserDocumentExists(userId: string, userName: string, userEmail?: string): Promise<void> {
  try {
    const userRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userRef);
    
    if (!userDoc.exists()) {
      // Create user document if it doesn't exist
      const userDocument = {
        userId,
        userName,
        userEmail: userEmail || '',
        isGuest: !userEmail, // If no email, it's a guest
        createdAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      
      await setDoc(userRef, userDocument);
      console.log(`✅ Created user document: ${userName}`);
    }
  } catch (error) {
    console.error('❌ Failed to ensure user document exists:', error);
  }
}

/**
 * Create or update user document with clean structure
 */
export async function createOrUpdateUser(userId: string, userData: {
  name: string;
  email: string;
  isGuest: boolean;
}): Promise<void> {
  try {
    const userRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userRef);
    
    const userDocument = {
      userId,
      userName: userData.name, // Always readable name
      userEmail: userData.email,
      isGuest: userData.isGuest,
      createdAt: userDoc.exists() ? userDoc.data().createdAt : serverTimestamp(),
      lastLoginAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    
    await setDoc(userRef, userDocument, { merge: true });
    console.log(`✅ User document updated: ${userData.name}`);
  } catch (error) {
    console.error('❌ Failed to create/update user document:', error);
  }
}

/**
 * Track user registration
 */
export async function trackUserRegistration(userId: string, userName: string, userEmail: string): Promise<void> {
  try {
    // Create user document (everything saved in users collection only)
    await createOrUpdateUser(userId, {
      name: userName,
      email: userEmail,
      isGuest: false,
    });
    
    // No longer saving to userEvents - everything in users/{uid}
    console.log(`✅ User registered: ${userName} (${userEmail}) - saved to users/{uid} only`);
  } catch (error) {
    console.error('❌ Failed to track user registration:', error);
  }
}

/**
 * Track user login
 */
export async function trackUserLogin(userId: string, userName: string, userEmail: string): Promise<void> {
  try {
    // Check if this is first login BEFORE updating
    const userRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userRef);
    const isFirstLogin = !userDoc.exists();
    
    // Update user document
    await createOrUpdateUser(userId, {
      name: userName,
      email: userEmail,
      isGuest: false,
    });
    
    // No longer saving to userEvents - everything in users/{uid} only
    console.log(`✅ User logged in: ${userName} (${userEmail}) - saved to users/{uid} only`);
  } catch (error) {
    console.error('❌ Failed to track user login:', error);
  }
}

/**
 * NEW: Atomic save function - saves attempt results atomically
 * Uses Firestore batch write to ensure consistency
 * 
 * Structure:
 * - users/{uid} - User totals (totalXP, missionsCompleted)
 * - users/{uid}/worldProgress/{worldId} - World progress
 * - users/{uid}/attempts - Attempt log (optional)
 */
export async function saveAttemptResult(data: {
  levelId: number;
  worldId: string;
  success: boolean;
  xpEarned: number;
  scoreEarned?: number;
  timeMs: number;
  stars: number; // 0-3
  isFirstCompletion?: boolean; // Only increment missionsCompleted if true
}): Promise<void> {
  try {
    const playerId = getPlayerId();
    const batch = writeBatch(db);
    
    // 1. Update user totals (users/{uid})
    const userRef = doc(db, 'users', playerId);
    const userDoc = await getDoc(userRef);
    const existingUser = userDoc.exists() ? userDoc.data() : {};
    
    // Get existing XP from new structure ONLY (no legacy migration to prevent double-counting)
    const existingTotalXP = Number(existingUser.totalXP) || 0;
    const existingMissionsCompleted = Number(existingUser.missionsCompleted) || 0;
    
    // Only add XP on successful attempts
    const xpToAdd = data.success ? (Number(data.xpEarned) || 0) : 0;
    const newTotalXP = existingTotalXP + xpToAdd;
    
    const updatedUserTotals: Partial<UserTotals> = {
      totalXP: newTotalXP,
      missionsCompleted: data.isFirstCompletion && data.success
        ? existingMissionsCompleted + 1 
        : existingMissionsCompleted,
      updatedAt: serverTimestamp(),
    };
    
    console.log('💾 Updating user totals:', {
      existingTotalXP,
      xpEarned: data.xpEarned,
      xpToAdd,
      success: data.success,
      newTotalXP: updatedUserTotals.totalXP,
      calculation: `${existingTotalXP} + ${xpToAdd} = ${updatedUserTotals.totalXP}`,
      existingMissionsCompleted,
      isFirstCompletion: data.isFirstCompletion,
      newMissionsCompleted: updatedUserTotals.missionsCompleted,
      rawExistingUser: existingUser,
    });
    
    batch.set(userRef, updatedUserTotals, { merge: true });
    
    // 2. Update world progress (users/{uid}/worldProgress/{worldId})
    const worldProgressRef = doc(db, 'users', playerId, 'worldProgress', data.worldId);
    const worldProgressDoc = await getDoc(worldProgressRef);
    const existingWorld = worldProgressDoc.exists() 
      ? (worldProgressDoc.data() as WorldProgressNew)
      : null;
    
    const wasCompleted = existingWorld?.completed ?? false;
    const isNowCompleted = data.success && !wasCompleted; // First time completing
    
    // Calculate stars - only update on success, keep max
    let starsEarned = existingWorld?.starsEarned ?? 0;
    if (data.success) {
      starsEarned = Math.max(data.stars, starsEarned);
    }
    
    // Calculate progress percent based on stars earned
    // 0 stars = 0%, 1 star = 33%, 2 stars = 67%, 3 stars = 100%
    let progressPercent = existingWorld?.progressPercent ?? 0;
    if (data.success) {
      // Base progress on stars: each star = 33.33%
      progressPercent = Math.round((starsEarned / 3) * 100);
    } else {
      // If attempted but failed, set to 25% if not already higher (shows attempt was made)
      progressPercent = Math.max(progressPercent, 25);
    }
    
    // Update best score only on success
    let bestScore = existingWorld?.bestScore;
    if (data.success && data.scoreEarned) {
      if (!bestScore || data.scoreEarned > bestScore) {
        bestScore = data.scoreEarned;
      }
    }
    
    // Update best time only on success
    let bestTimeMs = existingWorld?.bestTimeMs;
    if (data.success && data.timeMs) {
      if (!bestTimeMs || data.timeMs < bestTimeMs) {
        bestTimeMs = data.timeMs;
      }
    }
    
    const updatedWorldProgress: WorldProgressNew = {
      worldId: data.worldId,
      completed: data.success ? true : (existingWorld?.completed ?? false),
      progressPercent,
      starsEarned,
      bestScore,
      bestTimeMs,
      attempts: (existingWorld?.attempts ?? 0) + 1,
      lastPlayedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    
    console.log('💾 Updating world progress:', {
      worldId: data.worldId,
      success: data.success,
      stars: data.stars,
      starsEarned,
      progressPercent,
      calculation: `Stars: ${starsEarned}/3 = ${progressPercent}%`,
      completed: updatedWorldProgress.completed,
      progressPercent,
      bestScore,
      bestTimeMs,
      attempts: updatedWorldProgress.attempts,
    });
    
    batch.set(worldProgressRef, updatedWorldProgress);
    
    // 3. Save attempt log (users/{uid}/attempts) - Optional history
    const attemptRef = doc(collection(db, 'users', playerId, 'attempts'));
    const attemptLog: AttemptLog = {
      worldId: data.worldId,
      levelId: data.levelId,
      success: data.success,
      xpEarned: data.xpEarned,
      scoreEarned: data.scoreEarned,
      timeMs: data.timeMs,
      stars: data.stars,
      createdAt: serverTimestamp(),
    };
    
    batch.set(attemptRef, attemptLog);
    
    // Commit all writes atomically
    await batch.commit();
    
    console.log('✅ Atomic save completed:', {
      totalXP: updatedUserTotals.totalXP,
      missionsCompleted: updatedUserTotals.missionsCompleted,
      worldId: data.worldId,
      completed: updatedWorldProgress.completed,
      starsEarned: updatedWorldProgress.starsEarned,
    });
  } catch (error) {
    console.error('❌ Failed to save attempt result atomically:', error);
    throw error; // Re-throw so caller knows it failed
  }
}

/**
 * Get user totals for dashboard
 * Reads from: users/{uid}
 */
export async function getUserTotals(): Promise<UserTotals | null> {
  try {
    const playerId = getPlayerId();
    const userRef = doc(db, 'users', playerId);
    const userDoc = await getDoc(userRef);
    
    if (userDoc.exists()) {
      const data = userDoc.data();
      const totalXP = data.totalXP ?? 0;
      
      console.log('📖 Reading user totals:', {
        totalXP,
        missionsCompleted: data.missionsCompleted ?? 0,
        rawData: data,
      });
      
      return {
        totalXP,
        totalPoints: data.totalPoints,
        missionsCompleted: data.missionsCompleted ?? 0,
        overallProgress: data.overallProgress,
        updatedAt: data.updatedAt,
      };
    }
    
    console.log('📖 No user totals document found, returning defaults');
    return {
      totalXP: 0,
      missionsCompleted: 0,
      updatedAt: serverTimestamp(),
    };
  } catch (error) {
    console.error('❌ Failed to get user totals:', error);
    return {
      totalXP: 0,
      missionsCompleted: 0,
      updatedAt: serverTimestamp(),
    };
  }
}

/**
 * Get world progress for dashboard
 * Reads from: users/{uid}/worldProgress/{worldId}
 */
export async function getWorldProgressNew(): Promise<WorldProgressNew[]> {
  try {
    const playerId = getPlayerId();
    const worldProgressRef = collection(db, 'users', playerId, 'worldProgress');
    const snapshot = await getDocs(worldProgressRef);
    
    return snapshot.docs.map(doc => doc.data() as WorldProgressNew);
  } catch (error) {
    console.error('❌ Failed to get world progress:', error);
    return [];
  }
}

/**
 * XP Breakdown by Level
 */
export interface XPBreakdown {
  levelId: number;
  worldId: string;
  worldName: string;
  levelName: string;
  totalXP: number;
  completionCount: number;
  attempts: Array<{
    xpEarned: number;
    stars: number;
    timeMs: number;
    createdAt: any;
  }>;
}

/**
 * Get XP breakdown from attempts
 * Reads from: users/{uid}/attempts
 */
export async function getXPBreakdown(): Promise<XPBreakdown[]> {
  try {
    const playerId = getPlayerId();
    const attemptsRef = collection(db, 'users', playerId, 'attempts');
    
    // Get all successful attempts (handle index missing gracefully)
    let attempts: AttemptLog[] = [];
    try {
      const q = query(
        attemptsRef,
        where('success', '==', true),
        orderBy('createdAt', 'desc')
      );
      const snapshot = await getDocs(q);
      attempts = snapshot.docs.map(doc => doc.data() as AttemptLog);
    } catch (error) {
      // If query fails (index missing), get all attempts and filter manually
      console.warn('⚠️ Index missing, fetching all attempts:', error);
      const snapshot = await getDocs(attemptsRef);
      attempts = snapshot.docs
        .map(doc => doc.data() as AttemptLog)
        .filter(attempt => attempt.success === true)
        .sort((a, b) => {
          // Sort by createdAt descending
          const aTime = a.createdAt?.toMillis?.() || 0;
          const bTime = b.createdAt?.toMillis?.() || 0;
          return bTime - aTime;
        });
    }
    
    // Group by levelId
    const levelMap = new Map<number, XPBreakdown>();
    
    attempts.forEach(attempt => {
      if (!attempt.xpEarned || attempt.xpEarned === 0) return;
      
      const levelId = attempt.levelId;
      const worldName = getWorldNameFromLevelId(levelId);
      
      // Get actual level name from level themes
      const levelTheme = getLevelTheme(levelId);
      const levelName = levelTheme?.name || `Level ${levelId}`;
      
      if (!levelMap.has(levelId)) {
        levelMap.set(levelId, {
          levelId,
          worldId: attempt.worldId,
          worldName,
          levelName,
          totalXP: 0,
          completionCount: 0,
          attempts: [],
        });
      }
      
      const breakdown = levelMap.get(levelId)!;
      breakdown.totalXP += attempt.xpEarned;
      breakdown.completionCount += 1;
      breakdown.attempts.push({
        xpEarned: attempt.xpEarned,
        stars: attempt.stars,
        timeMs: attempt.timeMs,
        createdAt: attempt.createdAt,
      });
    });
    
    // Convert to array and sort by levelId
    return Array.from(levelMap.values()).sort((a, b) => a.levelId - b.levelId);
  } catch (error) {
    console.error('❌ Failed to get XP breakdown:', error);
    // If query fails (index missing), return empty array
    return [];
  }
}

