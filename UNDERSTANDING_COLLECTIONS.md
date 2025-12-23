# Understanding Your Collections

## 📊 What's in Each Collection

### 1. `levelAttempts` Sub-collection
**Purpose**: Stores all level-related events

**What you'll see**:
- Document IDs (like `8w6sjYKLExAUgsSHolfj`)
- Each document represents one level event

**Document Types**:
- `level_start` - When you start a level
- `level_complete` - When you complete a level successfully
- `level_failed` - When you fail a level
- `time_up` - When time runs out
- `level_retry` - When you retry a level

**Fields in Each Document**:
```javascript
{
  eventType: "level_start" | "level_complete" | "level_failed" | "time_up" | "level_retry",
  timestamp: Timestamp,
  playerId: "your-firebase-uid",
  playerName: "Your Name",
  playerEmail: "your@email.com",
  isGuest: false,
  levelId: 1,
  levelName: "Mirror Lab - First Reflection",
  sessionId: "session-...",
  
  // For level_start:
  timeLimit: 120,
  optimalElements: 1,
  
  // For level_complete:
  score: 450,
  totalScore: 500,
  stars: 3,
  timeRemaining: 45,
  timeSpent: 75,
  hintsUsed: 0,
  elementsUsed: 1,
  efficiency: 95,
  targetHit: true,
  accuracy: 90,
  // ... more fields
}
```

### 2. `elementActions` Sub-collection
**Purpose**: Stores all element placement and removal events

**What you'll see**:
- Document IDs (like `fikfmih44p3VrYCBSN9X`)
- Each document represents one element action

**Document Types**:
- `element_placed` - When you place a mirror/lens/prism
- `element_removed` - When you remove an element

**Fields in Each Document**:
```javascript
{
  eventType: "element_placed" | "element_removed",
  timestamp: Timestamp,
  playerId: "your-firebase-uid",
  playerName: "Your Name",
  playerEmail: "your@email.com",
  isGuest: false,
  levelId: 1,
  levelName: "Mirror Lab - First Reflection",
  sessionId: "session-...",
  
  // For element_placed:
  elementType: "mirror" | "lens" | "prism",
  elementId: "mirror-1234567890",
  position: { x: 100, y: 200 },
  angle: 45,
  
  // For element_removed:
  elementId: "mirror-1234567890"
}
```

### 3. `simulations` Sub-collection
**Purpose**: Stores beam simulation runs

**What you'll see**:
- Document IDs for each simulation run
- Each document represents one simulation

**Fields in Each Document**:
```javascript
{
  eventType: "simulation_run",
  timestamp: Timestamp,
  playerId: "your-firebase-uid",
  playerName: "Your Name",
  playerEmail: "your@email.com",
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

### 4. `hints` Sub-collection
**Purpose**: Stores hint usage

**What you'll see**:
- Document IDs for each hint used
- Each document represents one hint usage

**Fields in Each Document**:
```javascript
{
  eventType: "hint_used",
  timestamp: Timestamp,
  playerId: "your-firebase-uid",
  playerName: "Your Name",
  playerEmail: "your@email.com",
  isGuest: false,
  levelId: 1,
  levelName: "Mirror Lab - First Reflection",
  sessionId: "session-...",
  hintCost: 10,
  totalHintsUsed: 1
}
```

### 5. `progress` Sub-collection
**Purpose**: Stores aggregated player progress

**What you'll see**:
- One document named `summary`
- Contains all your aggregated stats

**Fields in the Document**:
```javascript
{
  playerId: "your-firebase-uid",
  playerName: "Your Name",
  levelsCompleted: [1, 2, 3],
  totalScore: 5000,
  totalTimeSpent: 3600,
  totalHintsUsed: 5,
  totalAttempts: 10,
  lastPlayed: Timestamp,
  bestScores: { 1: 500, 2: 450, 3: 400 },
  bestTimes: { 1: 60, 2: 75, 3: 90 },
  updatedAt: Timestamp
}
```

## 🔍 How to View the Data

### In Firebase Console:

1. **Click on a document ID** (like `8w6sjYKLExAUgsSHolfj`)
2. **See all fields** in the right panel
3. **Expand nested objects** (like `position: { x, y }`)

### Example: Viewing a Level Complete Event

1. Go to: `users` → Your user → `levelAttempts`
2. Click on a document ID
3. You'll see:
   - `eventType: "level_complete"`
   - `playerName: "Your Name"`
   - `levelName: "Mirror Lab - First Reflection"`
   - `score: 450`
   - `stars: 3`
   - `timeSpent: 75`
   - `hintsUsed: 0`
   - etc.

### Example: Viewing an Element Placement

1. Go to: `users` → Your user → `elementActions`
2. Click on a document ID
3. You'll see:
   - `eventType: "element_placed"`
   - `elementType: "mirror"`
   - `position: { x: 100, y: 200 }`
   - `angle: 45`
   - etc.

## 📝 Summary

- **`levelAttempts`**: All your level events (start, complete, fail, etc.)
- **`elementActions`**: All your element placements/removals
- **`simulations`**: All your simulation runs
- **`hints`**: All your hint usage
- **`progress`**: Your aggregated stats

Each document contains detailed information about that specific event!

