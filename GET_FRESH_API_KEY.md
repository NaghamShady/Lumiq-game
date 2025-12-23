# Get Fresh API Key from Firebase Console

## The Problem
Your current API key is being rejected. Let's get a fresh one directly from Firebase Console.

## ✅ SOLUTION - Get Fresh Config

### Step 1: Get Your Firebase Config

1. **Go to Firebase Console:**
   - https://console.firebase.google.com/project/eduproject-cbd21/settings/general

2. **Scroll down to "Your apps" section**

3. **If you see a web app:**
   - Click on it
   - You'll see the `firebaseConfig` code block
   - Copy the ENTIRE config object

4. **If you DON'T see a web app:**
   - Click **"Add app"** button
   - Select **Web** (</> icon)
   - Give it a nickname: "Lumina Game"
   - Click **"Register app"**
   - Copy the `firebaseConfig` that appears

### Step 2: Update Your Code

Open `src/utils/firebase.ts` and replace lines 9-17 with your fresh config:

```typescript
const firebaseConfig = {
  apiKey: "PASTE_YOUR_NEW_API_KEY_HERE",
  authDomain: "eduproject-cbd21.firebaseapp.com",
  projectId: "eduproject-cbd21",
  storageBucket: "eduproject-cbd21.appspot.com",
  messagingSenderId: "762970108399",
  appId: "PASTE_YOUR_NEW_APP_ID_HERE",
  measurementId: "G-3FJRHCV92D",
};
```

### Step 3: Wait & Test

1. **Save the file**
2. **Wait 1-2 minutes** (for changes to propagate)
3. **Restart your dev server**
4. **Try registering again**

## 🔍 Why This Works

Firebase Console generates API keys that are automatically configured correctly for your project. This is more reliable than manually configuring restrictions.

