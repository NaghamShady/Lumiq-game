# How to See the Database Changes

## Important Notes

### ⚠️ Old Documents Won't Change
The documents you see in Firebase Console (like `0MhuAbaxSMUvVMXbyr5H`) were created **before** the changes. They still have:
- `playerName: "Player"` (old generic name)
- `playerId: "player-1763287098908-ixtrwui92"` (old random ID)
- No `playerEmail` field
- No `isGuest` field

**These old documents will NOT change automatically.**

### ✅ New Documents Will Have the New Structure
When you play a level **after** logging in, new documents will have:
- `playerName`: Your actual name (e.g., "John Doe")
- `playerEmail`: Your email address
- `playerId`: Your Firebase Auth UID (not random)
- `isGuest`: false

## Steps to See the Changes

### Step 1: Make Sure You're Logged In
1. Go to `http://localhost:5173/auth`
2. **Log in** with your Firebase account (don't use guest mode)
3. You should see your name in the top right corner

### Step 2: Play a Level
1. Go to `/home`
2. Click "Play"
3. Select a world and level
4. Play and complete the level (or place an element)

### Step 3: Check Firebase Console
1. Go to Firebase Console → Firestore Database
2. Open the `gameEvents` collection
3. Look for the **newest document** (should be at the top)
4. You should see:
   - `playerName`: Your actual name ✅
   - `playerEmail`: Your email address ✅
   - `playerId`: Your Firebase Auth UID (not random) ✅
   - `isGuest`: false ✅

### Step 4: Check User Documents
1. Go to `users` collection
2. You should see a document with your Firebase Auth UID
3. It should have:
   - `userName`: Your name
   - `userEmail`: Your email
   - `lastLoginAt`: Timestamp

### Step 5: Check User Events
1. Go to `userEvents` collection
2. You should see:
   - `user_registration` event (when you registered)
   - `user_login` events (every time you log in)

## Troubleshooting

### If you still see "Player" or "Guest":
- **Make sure you're logged in** (not guest mode)
- Check the browser console for any errors
- Try logging out and logging back in

### If you don't see `playerEmail`:
- You must be logged in with Firebase Auth (not guest)
- Check that your Firebase Auth account has an email

### If you don't see new collections (`users`, `userEvents`):
- These are created automatically when you register/login
- Try logging out and logging back in
- Or register a new account

## Quick Test

1. **Log in** to your app
2. **Place a mirror** in any level (this creates an `element_placed` event)
3. **Check Firebase Console** → `gameEvents` → newest document
4. You should see your name and email! 🎉

