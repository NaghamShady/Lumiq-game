# Database Organization Proposal

## Current Structure (Everything in `gameEvents`)
❌ All events mixed together:
- Level events (start, complete, failed, time_up)
- Element events (placed, removed)
- Simulation events
- Hint events

## Proposed Structure (Organized Collections)

### 1. `levelAttempts` Collection
**Purpose**: Track all level-related events (most important data)

**Events**:
- `level_start` - When a level begins
- `level_complete` - When a level is completed successfully
- `level_failed` - When a level fails
- `time_up` - When time runs out
- `level_retry` - When a level is retried

**Benefits**:
- Easy to query all level attempts for a user
- Easy to see completion rates
- Clean separation of important game data

### 2. `elementActions` Collection
**Purpose**: Track element placement and removal

**Events**:
- `element_placed` - When a mirror/lens/prism is placed
- `element_removed` - When an element is removed

**Benefits**:
- Separate frequent, less critical events
- Easier to analyze element usage patterns
- Reduces clutter in level attempts

### 3. `simulations` Collection
**Purpose**: Track beam simulation runs

**Events**:
- `simulation_run` - When the beam simulation executes

**Benefits**:
- Technical/debugging data separated
- Can be queried separately for analysis
- Less noise in main collections

### 4. `hints` Collection
**Purpose**: Track hint usage

**Events**:
- `hint_used` - When a hint is used

**Benefits**:
- Easy to track hint usage patterns
- Can analyze which hints are most used
- Separate from gameplay events

### 5. `userEvents` Collection (Already exists)
**Purpose**: Track authentication events
- `user_registration`
- `user_login`

### 6. `users` Collection (Already exists)
**Purpose**: User profiles

### 7. `playerProgress` Collection (Already exists)
**Purpose**: Aggregated player statistics

## Benefits of This Structure

✅ **Better Organization**: Related events grouped together
✅ **Easier Queries**: Query only what you need (e.g., just level attempts)
✅ **Better Performance**: Smaller collections = faster queries
✅ **Cleaner Console**: Easier to navigate in Firebase Console
✅ **Scalability**: Can add indexes per collection as needed

## Migration Strategy

1. Update code to save to new collections
2. Old `gameEvents` collection remains (for historical data)
3. New events go to organized collections
4. Can migrate old data later if needed

