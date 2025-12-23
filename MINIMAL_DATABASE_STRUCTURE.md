# ✅ Minimal Database Structure - Clean & Simple

## 🎯 What We Keep (Minimal Structure)

Everything is saved under `users/{userId}/` with only essential data:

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
    ├── worlds/                      # Sub-collection: World progress
    │   ├── mirrorLab/               # Document: Mirror Lab world
    │   │   ├── worldId: "mirrorLab"
    │   │   ├── worldName: "Mirror Lab"
    │   │   ├── unlocked: true
    │   │   ├── completed: true
    │   │   ├── completionPercent: 100
    │   │   ├── starsEarned: 3
    │   │   ├── bestTimeSec: 45
    │   │   ├── attemptsCount: 5
    │   │   ├── lastPlayedAt: Timestamp
    │   │   └── updatedAt: Timestamp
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
    │               ├── bestTimeSec: 45
    │               ├── attemptsCount: 5
    │               ├── completedAt: Timestamp
    │               └── updatedAt: Timestamp
    │
    └── stats/                        # Sub-collection: Player stats
        └── main/                    # Document: Aggregated player stats
            ├── totalXP: 1507
            ├── totalStars: 6
            ├── worldsCompletedCount: 2
            ├── streakDays: 5 (optional)
            ├── lastRewardAt: Timestamp (optional)
            └── updatedAt: Timestamp
```

## ❌ What We Removed (Old Collections)

These collections are **NO LONGER USED** and can be safely deleted from Firebase:

1. ❌ `elementActions` - Element placement/removal events
2. ❌ `levelAttempts` - Level start/complete/failed events  
3. ❌ `simulations` - Simulation run events
4. ❌ `hints` - Hint usage events
5. ❌ `playerProgress` (root collection) - Legacy progress
6. ❌ `playerStats` (root collection) - Legacy stats
7. ❌ `userEvents` (root collection) - Legacy events
8. ❌ `testCollection` - Test data

## ✅ What Happens Now

### When a User Completes a Level:

1. **World Progress Updated:** `users/{userId}/worlds/{worldId}`
   - `completed: true`
   - `starsEarned: 3`
   - `completionPercent: 100`
   - `bestTimeSec: 45`
   - `attemptsCount: +1`

2. **Mission Progress Updated:** `users/{userId}/worlds/{worldId}/missions/mission-{levelId}`
   - `status: "completed"`
   - `starsEarned: 3`
   - `bestScore: 500`
   - `bestTimeSec: 45`

3. **Player Stats Updated:** `users/{userId}/stats/main`
   - `totalXP: +265`
   - `totalStars: +3`
   - `worldsCompletedCount: +1`

### No More Event Logging:
- ❌ No `level_start` events
- ❌ No `level_complete` events
- ❌ No `element_placed` events
- ❌ No `simulation_run` events
- ❌ No `hint_used` events
- ❌ No `level_retry` events

## 📊 Dashboard Data Sources

The Progress Dashboard now reads **ONLY** from:
1. `users/{userId}/worlds/*` - World progress
2. `users/{userId}/stats/main` - Player stats

No fallback to event-based calculations. Clean and simple!

## 🎯 Benefits

✅ **Minimal Structure** - Only essential data
✅ **Clean Organization** - World-based hierarchy
✅ **Fast Queries** - No need to scan thousands of events
✅ **Easy to Understand** - Clear data model
✅ **Less Storage** - No redundant event logging

## 🔧 Settings

Settings are stored in **localStorage** (not Firebase):
- Key: `lumina.gameSettings`
- Contains: volume, music, SFX, tutorial mode, text size, contrast, etc.

