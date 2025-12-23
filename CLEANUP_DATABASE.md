# Database Cleanup Guide

## What to Delete

### Old Collections (Can be deleted):
1. `gameEvents` - Old collection with mixed events (now split into organized collections)
2. `playerStats` - Old stats collection (if not needed)
3. `testCollection` - Test data (if not needed)

### Keep These Collections:
- ✅ `users` - User profiles
- ✅ `userEvents` - Authentication events
- ✅ `playerProgress` - Player progress (aggregated stats)
- ✅ `levelAttempts` - NEW: Level events
- ✅ `elementActions` - NEW: Element events
- ✅ `simulations` - NEW: Simulation events
- ✅ `hints` - NEW: Hint events

## How to Delete Collections in Firebase Console

### Option 1: Delete via Firebase Console (Recommended)

1. **Go to Firebase Console**
   - Navigate to: https://console.firebase.google.com/project/eduproject-cbd21/firestore

2. **Delete `gameEvents` Collection**
   - Click on `gameEvents` collection in the left sidebar
   - Click the three dots (⋮) next to the collection name
   - Select "Delete collection"
   - Type the collection name to confirm: `gameEvents`
   - Click "Delete"

3. **Delete `playerStats` Collection** (if exists and not needed)
   - Same process as above

4. **Delete `testCollection`** (if exists and not needed)
   - Same process as above

### Option 2: Delete via Firebase CLI (Advanced)

If you have Firebase CLI installed:

```bash
# Install Firebase CLI if not installed
npm install -g firebase-tools

# Login to Firebase
firebase login

# Delete collection (WARNING: This deletes ALL documents)
firebase firestore:delete gameEvents --yes
firebase firestore:delete playerStats --yes
firebase firestore:delete testCollection --yes
```

## After Cleanup

Once you delete the old collections:

1. **New events will automatically go to organized collections**:
   - Level events → `levelAttempts`
   - Element events → `elementActions`
   - Simulations → `simulations`
   - Hints → `hints`

2. **Test the new structure**:
   - Log in to your app
   - Play a level
   - Place an element
   - Check Firebase Console → You should see new collections populated!

## Important Notes

⚠️ **Warning**: Deleting collections is **permanent** and cannot be undone!

✅ **Safe to delete**: Old `gameEvents` collection (new events go to organized collections)

✅ **Keep**: `users`, `userEvents`, `playerProgress` (these are still used)

## Verify New Structure

After cleanup and playing a level, you should see:

1. `levelAttempts` collection with level events
2. `elementActions` collection with element placements
3. `simulations` collection with simulation runs
4. `hints` collection with hint usage

All with:
- ✅ Readable `playerName` (not "Player")
- ✅ `playerEmail` field (for authenticated users)
- ✅ `isGuest` field
- ✅ Clean, organized structure

