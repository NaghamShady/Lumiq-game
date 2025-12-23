# ✅ Complete Data Flow - Registration → Gameplay → Dashboard

## 🎯 Flow Overview

1. **User Registers** → Creates user document
2. **User Plays Level** → Saves XP, stars, progress
3. **Dashboard Displays** → Reads from database and shows real data

---

## 1️⃣ User Registration Flow

### When User Registers:
**File:** `src/services/auth.ts` → `register()`

1. Creates Firebase Auth account
2. Calls `trackUserRegistration()` → `createOrUpdateUser()`
3. **Saves to:** `users/{userId}` document

**Data Saved:**
```javascript
{
  userId: "firebase-auth-uid",
  userName: "John Doe",
  userEmail: "john@example.com",
  isGuest: false,
  createdAt: Timestamp,
  lastLoginAt: Timestamp,
  updatedAt: Timestamp
}
```

✅ **User document created in Firebase**

---

## 2️⃣ Gameplay Flow (Level Completion)

### When User Completes a Level:
**File:** `src/components/GameplayScreenEnhanced.tsx` → `handleComplete()`

**Saves to 3 places:**

### A) World Progress
**Function:** `updateWorldProgress(levelId, {...})`
**Saves to:** `users/{userId}/worlds/{worldId}`

**Data Saved:**
```javascript
{
  worldId: "mirrorLab" | "refractionBay" | "prismGarden",
  worldName: "Mirror Lab" | "Refraction Bay" | "Prism Garden",
  unlocked: true,
  completed: true,
  completionPercent: 100,
  starsEarned: 3,
  bestTimeSec: 45,
  attemptsCount: 5,
  lastPlayedAt: Timestamp,
  updatedAt: Timestamp
}
```

### B) Mission Progress
**Function:** `updateMissionProgress(levelId, {...})`
**Saves to:** `users/{userId}/worlds/{worldId}/missions/mission-{levelId}`

**Data Saved:**
```javascript
{
  missionId: "mission-1" | "mission-3" | "mission-9",
  missionName: "Level Name",
  worldId: "mirrorLab" | "refractionBay" | "prismGarden",
  status: "completed",
  starsEarned: 3,
  bestScore: 500,
  bestTimeSec: 45,
  attemptsCount: 5,
  completedAt: Timestamp,
  updatedAt: Timestamp
}
```

### C) Player Stats
**Function:** `updatePlayerStats({...})`
**Saves to:** `users/{userId}/stats/main`

**Data Saved:**
```javascript
{
  totalXP: 1507,              // Accumulated XP
  totalStars: 6,              // Accumulated stars
  worldsCompletedCount: 2,    // Number of completed worlds
  streakDays: 5,              // Optional
  lastRewardAt: Timestamp,    // Optional
  updatedAt: Timestamp
}
```

✅ **XP, stars, and progress saved to Firebase**

---

## 3️⃣ Dashboard Display Flow

### When User Opens Dashboard:
**File:** `src/components/ProgressDashboard.tsx` → `loadUserData()`

**Reads from 2 places:**

### A) World Progress
**Function:** `getWorldProgress()`
**Reads from:** `users/{userId}/worlds/*`

**Displays:**
- World name
- Completion percentage
- Stars earned
- Progress bar

### B) Player Stats
**Function:** `getPlayerStats()`
**Reads from:** `users/{userId}/stats/main`

**Displays:**
- **Total XP** → `playerStats.totalXP`
- **Worlds Completed** → `playerStats.worldsCompletedCount`
- **Overall Progress %** → Calculated from world progress

**Calculations:**
```javascript
// Total XP
totalXP = playerStatsData?.totalXP ?? 0

// Worlds Completed
worldsCompletedCount = worldProgressData.filter(w => w.completed).length

// Overall Progress %
overallCompletion = Math.round((completed / TOTAL_WORLDS) * 100)
```

✅ **Dashboard displays real data from Firebase**

---

## 🔄 Auto-Refresh

The dashboard automatically refreshes:
1. **On mount** - When component loads
2. **On user change** - When user logs in/out
3. **On window focus** - When user returns to tab
4. **Manual refresh** - When user clicks refresh button

---

## 📊 Complete Example Flow

### Step 1: User Registers
```
User: "John Doe" (john@example.com)
→ Firebase Auth creates account
→ Creates: users/{userId} document
```

### Step 2: User Completes Level 1 (Mirror Lab)
```
Level Complete:
- Score: 500
- Stars: 3
- XP: 265
- Time: 45 seconds

Saves:
→ users/{userId}/worlds/mirrorLab
  { completed: true, starsEarned: 3, ... }

→ users/{userId}/worlds/mirrorLab/missions/mission-1
  { status: "completed", starsEarned: 3, ... }

→ users/{userId}/stats/main
  { totalXP: 265, totalStars: 3, worldsCompletedCount: 1 }
```

### Step 3: User Opens Dashboard
```
Dashboard reads:
→ users/{userId}/worlds/* → Shows world progress
→ users/{userId}/stats/main → Shows XP, stars, completion

Displays:
- Total XP: 265
- Worlds Completed: 1 / 3
- Overall Progress: 33%
- Mirror Lab: ★★★ 100%
```

---

## ✅ Verification Checklist

- [x] User registration creates `users/{userId}` document
- [x] Level completion saves to `users/{userId}/worlds/{worldId}`
- [x] Level completion saves to `users/{userId}/worlds/{worldId}/missions/{missionId}`
- [x] Level completion updates `users/{userId}/stats/main`
- [x] Dashboard reads from `users/{userId}/worlds/*`
- [x] Dashboard reads from `users/{userId}/stats/main`
- [x] Dashboard displays real XP, stars, and progress
- [x] Dashboard auto-refreshes on mount and focus

---

## 🎯 Summary

**Everything is saved to Firebase under `users/{userId}/`:**
- User profile → `users/{userId}`
- World progress → `users/{userId}/worlds/{worldId}`
- Mission progress → `users/{userId}/worlds/{worldId}/missions/{missionId}`
- Player stats → `users/{userId}/stats/main`

**Dashboard reads from Firebase and displays real data:**
- Total XP from `stats/main.totalXP`
- Worlds completed from `worlds/*` (filter completed)
- Overall progress calculated from world completion
- World progress bars and stars from `worlds/*`

✅ **Complete flow is working!**

