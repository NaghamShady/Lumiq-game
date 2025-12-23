# Database Structure Guide

## Overview
The database is now organized with clean, readable user information and comprehensive event tracking.

## Collections

### 1. `users` Collection
**Purpose**: Store user information in a clean, readable format

**Document Structure** (document ID = Firebase Auth UID):
```javascript
{
  userId: string,           // Firebase Auth UID
  userName: string,         // Display name (always readable, e.g., "John Doe")
  userEmail: string,       // Email address
  isGuest: boolean,        // false for authenticated users
  createdAt: Timestamp,    // When user was first created
  lastLoginAt: Timestamp,  // Last login time
  updatedAt: Timestamp     // Last update time
}
```

**Example**:
```javascript
{
  userId: "m5cXl7g3aTO7rWOtpMxXNkR...",
  userName: "John Doe",
  userEmail: "john@example.com",
  isGuest: false,
  createdAt: Timestamp(...),
  lastLoginAt: Timestamp(...),
  updatedAt: Timestamp(...)
}
```

### 2. `userEvents` Collection
**Purpose**: Track authentication events (registration, login)

**Event Types**:
- `user_registration`: When a user creates an account
- `user_login`: When a user logs in

**Document Structure**:
```javascript
{
  eventType: "user_registration" | "user_login",
  timestamp: Timestamp,
  userId: string,          // Firebase Auth UID
  userName: string,        // Display name
  userEmail: string,       // Email address
  registrationMethod?: "email_password",
  loginMethod?: "email_password",
  isFirstLogin?: boolean  // Only for login events
}
```

**Example Registration**:
```javascript
{
  eventType: "user_registration",
  timestamp: Timestamp(...),
  userId: "m5cXl7g3aTO7rWOtpMxXNkR...",
  userName: "John Doe",
  userEmail: "john@example.com",
  registrationMethod: "email_password"
}
```

**Example Login**:
```javascript
{
  eventType: "user_login",
  timestamp: Timestamp(...),
  userId: "m5cXl7g3aTO7rWOtpMxXNkR...",
  userName: "John Doe",
  userEmail: "john@example.com",
  loginMethod: "email_password",
  isFirstLogin: false
}
```

### 3. `gameEvents` Collection
**Purpose**: Track all game-related events

**Key Fields** (all events include these):
```javascript
{
  eventType: GameEventType,
  timestamp: Timestamp,
  playerId: string,        // Firebase Auth UID (for authenticated) or guest ID
  playerName: string,      // Display name (ALWAYS readable, never random IDs)
  playerEmail?: string,    // Email (only for authenticated users)
  isGuest: boolean,        // true if guest user
  levelId: number,
  levelName: string,
  sessionId: string
}
```

**Event Types**:
- `level_start`: When a level begins
- `level_complete`: When a level is completed successfully
- `time_up`: When time runs out
- `level_failed`: When a level fails
- `element_placed`: When a mirror/lens/prism is placed
- `element_removed`: When an element is removed
- `simulation_run`: When the beam simulation runs
- `hint_used`: When a hint is used
- `level_retry`: When a level is retried

**Example Game Event**:
```javascript
{
  eventType: "level_complete",
  timestamp: Timestamp(...),
  playerId: "m5cXl7g3aTO7rWOtpMxXNkR...",
  playerName: "John Doe",              // ✅ Readable name
  playerEmail: "john@example.com",     // ✅ Email for easy identification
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

### 4. `playerProgress` Collection
**Purpose**: Aggregate player progress and statistics

**Document Structure** (document ID = Firebase Auth UID or guest ID):
```javascript
{
  playerId: string,                    // Firebase Auth UID or guest ID
  playerName: string,                  // Display name (always readable)
  levelsCompleted: number[],           // Array of completed level IDs
  totalScore: number,                  // Total score across all levels
  totalTimeSpent: number,              // Total time spent (seconds)
  totalHintsUsed: number,              // Total hints used
  totalAttempts: number,               // Total level attempts
  lastPlayed: Timestamp,              // Last play time
  bestScores: Record<number, number>,  // levelId -> best score
  bestTimes: Record<number, number>,   // levelId -> best time (seconds)
  updatedAt: Timestamp
}
```

## Key Improvements

### ✅ Readable Names Everywhere
- **Before**: `playerId: "player-1763287098908-ixtrwui92"` (random)
- **After**: `playerName: "John Doe"` (readable) + `playerEmail: "john@example.com"`

### ✅ Easy User Identification
- All game events include `playerName` and `playerEmail` (for authenticated users)
- `isGuest` flag clearly identifies guest vs authenticated users
- User documents store clean, readable information

### ✅ Authentication Tracking
- Registration events tracked in `userEvents` collection
- Login events tracked with `isFirstLogin` flag
- User documents updated on every login

### ✅ Clean Database Structure
- Separate collections for different purposes (`users`, `userEvents`, `gameEvents`, `playerProgress`)
- Consistent field naming (`userName`, `playerName`, `userEmail`, `playerEmail`)
- Timestamps for all events

## Viewing Data in Firebase Console

### To see user information:
1. Go to **Firestore Database** → `users` collection
2. Click on any user document
3. See: `userName`, `userEmail`, `lastLoginAt`, etc.

### To see authentication events:
1. Go to **Firestore Database** → `userEvents` collection
2. Filter by `eventType: "user_registration"` or `"user_login"`
3. See: `userName`, `userEmail`, `isFirstLogin`, etc.

### To see game events:
1. Go to **Firestore Database** → `gameEvents` collection
2. Each event shows:
   - `playerName`: Readable name (e.g., "John Doe")
   - `playerEmail`: Email address (if authenticated)
   - `isGuest`: true/false
   - `eventType`: Type of event
   - `levelName`: Which level

### To see player progress:
1. Go to **Firestore Database** → `playerProgress` collection
2. Document ID = user's Firebase Auth UID
3. See: `playerName`, `totalScore`, `levelsCompleted`, etc.

## Tips for Database Management

1. **Search by Name**: Use Firebase Console search to find events by `playerName` or `playerEmail`
2. **Filter Guests**: Filter `gameEvents` by `isGuest: true` to see guest activity
3. **Track New Users**: Check `userEvents` with `eventType: "user_registration"` to see new signups
4. **User Activity**: Query `gameEvents` by `playerId` to see all activity for a specific user

