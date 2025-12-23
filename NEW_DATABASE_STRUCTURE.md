# New Database Structure - Organized Collections

## Overview
Events are now organized into separate collections for better organization and easier querying.

## Collections

### 1. `levelAttempts` Collection ⭐
**Purpose**: Track all level-related events (most important data)

**Events Stored**:
- `level_start` - When a level begins
- `level_complete` - When a level is completed successfully  
- `level_failed` - When a level fails
- `time_up` - When time runs out
- `level_retry` - When a level is retried

**Example Document**:
```javascript
{
  eventType: "level_complete",
  timestamp: Timestamp(...),
  playerId: "m5cXl7g3aTO7rWOtpMxXNkR...",
  playerName: "John Doe",
  playerEmail: "john@example.com",
  isGuest: false,
  levelId: 1,
  levelName: "Mirror Lab - First Reflection",
  sessionId: "session-...",
  score: 450,
  totalScore: 500,
  stars: 3,
  // ... other level-specific fields
}
```

### 2. `elementActions` Collection
**Purpose**: Track element placement and removal

**Events Stored**:
- `element_placed` - When a mirror/lens/prism is placed
- `element_removed` - When an element is removed

**Example Document**:
```javascript
{
  eventType: "element_placed",
  timestamp: Timestamp(...),
  playerId: "m5cXl7g3aTO7rWOtpMxXNkR...",
  playerName: "John Doe",
  playerEmail: "john@example.com",
  isGuest: false,
  levelId: 1,
  levelName: "Mirror Lab - First Reflection",
  sessionId: "session-...",
  elementType: "mirror",
  elementId: "mirror-123",
  position: { x: 100, y: 200 },
  angle: 45
}
```

### 3. `simulations` Collection
**Purpose**: Track beam simulation runs

**Events Stored**:
- `simulation_run` - When the beam simulation executes

**Example Document**:
```javascript
{
  eventType: "simulation_run",
  timestamp: Timestamp(...),
  playerId: "m5cXl7g3aTO7rWOtpMxXNkR...",
  playerName: "John Doe",
  playerEmail: "john@example.com",
  isGuest: false,
  levelId: 1,
  levelName: "Mirror Lab - First Reflection",
  sessionId: "session-...",
  targetHit: true,
  reflections: 2,
  refractions: 0,
  pathLength: 350
}
```

### 4. `hints` Collection
**Purpose**: Track hint usage

**Events Stored**:
- `hint_used` - When a hint is used

**Example Document**:
```javascript
{
  eventType: "hint_used",
  timestamp: Timestamp(...),
  playerId: "m5cXl7g3aTO7rWOtpMxXNkR...",
  playerName: "John Doe",
  playerEmail: "john@example.com",
  isGuest: false,
  levelId: 1,
  levelName: "Mirror Lab - First Reflection",
  sessionId: "session-...",
  hintCost: 10,
  totalHintsUsed: 1
}
```

### 5. `userEvents` Collection
**Purpose**: Track authentication events
- `user_registration`
- `user_login`

### 6. `users` Collection
**Purpose**: User profiles with readable information

### 7. `playerProgress` Collection
**Purpose**: Aggregated player statistics

## Benefits

✅ **Better Organization**: Related events grouped together
✅ **Easier Queries**: Query only what you need (e.g., just level attempts)
✅ **Better Performance**: Smaller collections = faster queries
✅ **Cleaner Console**: Easier to navigate in Firebase Console
✅ **Scalability**: Can add indexes per collection as needed

## Migration Notes

- **Old `gameEvents` collection**: Still exists with old data (for historical reference)
- **New events**: Automatically go to organized collections
- **Backward compatible**: Old code still works, routes to new collections

## Viewing in Firebase Console

1. **Level Attempts**: Firestore → `levelAttempts` → See all level starts, completes, failures
2. **Element Actions**: Firestore → `elementActions` → See all element placements/removals
3. **Simulations**: Firestore → `simulations` → See all simulation runs
4. **Hints**: Firestore → `hints` → See all hint usage
5. **User Events**: Firestore → `userEvents` → See registrations/logins

## Query Examples

### Get all level completions for a user:
```javascript
getUserLevelAttempts({ eventType: 'level_complete' })
```

### Get all element placements:
```javascript
getUserElementActions()
```

### Get all simulations:
```javascript
getUserSimulations()
```

### Get all hints used:
```javascript
getUserHints()
```

