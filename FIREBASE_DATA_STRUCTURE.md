# 📊 Firebase Data Structure - Complete Guide

## 🎯 Everything is saved under `users` collection

All user data is organized hierarchically under `users/{userId}`. Here's the complete structure:

## 📁 Complete Firebase Structure

```
users/
  {userId}/                          # User profile document
    ├── userName: "John Doe"
    ├── userEmail: "john@example.com"
    ├── isGuest: false
    ├── createdAt: Timestamp
    ├── lastLoginAt: Timestamp
    ├── updatedAt: Timestamp
    │
    ├── levelAttempts/               # Sub-collection: All level events
    │   ├── {docId1}/
    │   │   ├── eventType: "level_complete"
    │   │   ├── levelId: 1
    │   │   ├── score: 500
    │   │   ├── stars: 3
    │   │   ├── xpGained: 265
    │   │   └── ...
    │   └── {docId2}/
    │
    ├── elementActions/              # Sub-collection: Element placements/removals
    │   ├── {docId1}/
    │   └── {docId2}/
    │
    ├── simulations/                 # Sub-collection: Simulation runs
    │   ├── {docId1}/
    │   └── {docId2}/
    │
    ├── hints/                       # Sub-collection: Hint usage
    │   ├── {docId1}/
    │   └── {docId2}/
    │
    ├── progress/                    # Sub-collection: Legacy progress (backward compatibility)
    │   └── summary/                 # Document: Aggregated stats
    │       ├── levelsCompleted: [1, 3]
    │       ├── totalScore: 1500
    │       └── ...
    │
    ├── worlds/                      # Sub-collection: World progress (NEW)
    │   ├── mirrorLab/               # Document: Mirror Lab world
    │   │   ├── worldId: "mirrorLab"
    │   │   ├── worldName: "Mirror Lab"
    │   │   ├── unlocked: true
    │   │   ├── completed: true
    │   │   ├── completionPercent: 100
    │   │   ├── starsEarned: 3
    │   │   ├── bestTimeSec: 45
    │   │   ├── attemptsCount: 5
    │   │   └── ...
    │   │
    │   ├── refractionBay/           # Document: Refraction Bay world
    │   │   └── ...
    │   │
    │   └── prismGarden/             # Document: Prism Garden world
    │       └── ...
    │       │
    │       └── missions/            # Sub-collection: Missions within world
    │           └── mission-3/       # Document: Mission progress
    │               ├── missionId: "mission-3"
    │               ├── worldId: "refractionBay"
    │               ├── status: "completed"
    │               ├── starsEarned: 3
    │               ├── bestScore: 500
    │               └── ...
    │
    └── stats/                        # Sub-collection: Player stats (NEW)
        └── main/                    # Document: Aggregated player stats
            ├── totalXP: 1507
            ├── totalStars: 6
            ├── worldsCompletedCount: 2
            └── ...
```

## 📍 Where Each Type of Data is Saved

### 1. **User Profile** 
**Location:** `users/{userId}` (main document)
- `userName`
- `userEmail`
- `isGuest`
- `createdAt`
- `lastLoginAt`
- `updatedAt`

### 2. **Game Events** (Detailed tracking)
**Location:** `users/{userId}/levelAttempts` (subcollection)
- Level start, complete, failed, time_up, retry events
- Each event includes: score, stars, XP, time, etc.

**Location:** `users/{userId}/elementActions` (subcollection)
- Element placed/removed events

**Location:** `users/{userId}/simulations` (subcollection)
- Simulation run events

**Location:** `users/{userId}/hints` (subcollection)
- Hint usage events

### 3. **World Progress** (NEW - Main progress tracking)
**Location:** `users/{userId}/worlds/{worldId}` (subcollection)
- `mirrorLab` - Mirror Lab world
- `refractionBay` - Refraction Bay world
- `prismGarden` - Prism Garden world

**Fields:**
- `unlocked`, `completed`, `completionPercent`
- `starsEarned` (0-3)
- `bestTimeSec`, `attemptsCount`
- `lastPlayedAt`, `updatedAt`

### 4. **Mission Progress** (NEW - Individual mission tracking)
**Location:** `users/{userId}/worlds/{worldId}/missions/{missionId}` (nested subcollection)
- `mission-1`, `mission-3`, `mission-9` (based on levelId)

**Fields:**
- `status`: "locked" | "in_progress" | "completed"
- `starsEarned`, `bestScore`, `bestTimeSec`
- `attemptsCount`, `completedAt`

### 5. **Player Stats** (NEW - Aggregated stats)
**Location:** `users/{userId}/stats/main` (subcollection document)
- `totalXP` - Total XP earned
- `totalStars` - Total stars earned
- `worldsCompletedCount` - Number of worlds completed
- `streakDays` (optional)
- `lastRewardAt` (optional)

### 6. **Legacy Progress** (Backward compatibility)
**Location:** `users/{userId}/progress/summary` (subcollection document)
- Kept for backward compatibility
- Contains: `levelsCompleted`, `totalScore`, `bestScores`, etc.

### 7. **Settings** ⚠️
**Location:** `localStorage` (NOT Firebase)
- Key: `lumina.gameSettings`
- Contains: volume, music, SFX, tutorial mode, text size, contrast, etc.
- **Note:** Settings are stored locally, not in Firebase

## 🔄 Data Flow When Completing a Level

When a user completes a level (e.g., level 3):

1. **Event saved:** `users/{userId}/levelAttempts/{docId}`
   - Contains: level_complete event with all details

2. **World progress updated:** `users/{userId}/worlds/refractionBay`
   - `completed: true`
   - `starsEarned: 3`
   - `completionPercent: 100`

3. **Mission progress updated:** `users/{userId}/worlds/refractionBay/missions/mission-3`
   - `status: "completed"`
   - `starsEarned: 3`

4. **Player stats updated:** `users/{userId}/stats/main`
   - `totalXP: +265`
   - `totalStars: +3`
   - `worldsCompletedCount: +1`

5. **Legacy progress updated:** `users/{userId}/progress/summary`
   - `levelsCompleted: [1, 3]`
   - `totalScore: +500`

## 📊 Dashboard Data Sources

The Progress Dashboard reads from:
1. **Primary:** `users/{userId}/worlds/*` (world progress)
2. **Primary:** `users/{userId}/stats/main` (player stats)
3. **Fallback:** `users/{userId}/levelAttempts` (event-based calculation)

## ✅ Summary

- ✅ **Everything is under `users` collection**
- ✅ **Each user has their own subcollections**
- ✅ **World-based structure for progress**
- ✅ **Mission-based tracking within worlds**
- ✅ **Aggregated stats for quick access**
- ⚠️ **Settings are in localStorage (not Firebase)**

