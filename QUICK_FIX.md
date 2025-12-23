# 🔥 QUICK FIX - API Key Error

## The Problem
Your API key `AIzaSyABS6zzNqVmD0BUtL5ME3aPnptPz3dmU` is being rejected by Firebase.

## ✅ SOLUTION - Get Fresh Config from Firebase

### Step 1: Get Your Correct Firebase Config

1. **Go to Firebase Console:**
   - https://console.firebase.google.com/
   - Select project: **`eduproject-cbd21`**

2. **Get Web App Config:**
   - Click the ⚙️ **gear icon** (top left)
   - Click **"Project settings"**
   - Scroll down to **"Your apps"** section
   - If you see a web app (</> icon), click on it
   - If you DON'T see a web app:
     - Click **"Add app"** → Select **Web** (</> icon)
     - Give it a nickname (e.g., "Lumina Game")
     - Click **"Register app"**
   
3. **Copy the Config:**
   - You'll see a code block with `firebaseConfig`
   - Copy the **ENTIRE** object including all values

### Step 2: Update Your Code

Open `src/utils/firebase.ts` and replace lines 9-17 with your fresh config:

```typescript
const firebaseConfig = {
  apiKey: "YOUR_NEW_API_KEY_HERE",
  authDomain: "eduproject-cbd21.firebaseapp.com",
  projectId: "eduproject-cbd21",
  storageBucket: "eduproject-cbd21.appspot.com",
  messagingSenderId: "762970108399",
  appId: "YOUR_NEW_APP_ID_HERE",
  measurementId: "G-3FJRHCV92D",
};
```

### Step 3: Enable Identity Toolkit API

**CRITICAL STEP - Do this:**

1. Go to: https://console.cloud.google.com/apis/library/identitytoolkit.googleapis.com
2. Make sure **`eduproject-cbd21`** is selected (top dropdown)
3. Click the big blue **"ENABLE"** button
4. Wait for confirmation

### Step 4: Configure API Key (After Getting New One)

1. Go to: https://console.cloud.google.com/apis/credentials
2. Find your NEW API key (from Step 1)
3. Click to edit
4. **API restrictions:**
   - Select "Restrict key"
   - Add: **Identity Toolkit API**
   - Add: **Cloud Firestore API**
5. **Application restrictions:**
   - Select "None" (for development)
6. Click **SAVE**

### Step 5: Enable Authentication

1. Go to: https://console.firebase.google.com/project/eduproject-cbd21/authentication
2. Click **"Get started"** (if first time)
3. Go to **"Sign-in method"** tab
4. Click **"Email/Password"**
5. Toggle **"Enable"** ON
6. Click **"Save"**

### Step 6: Restart & Test

1. **Stop** your dev server (Ctrl+C)
2. **Start** it again
3. **Clear browser cache** or use incognito
4. Try registering again

## 🚨 Still Not Working?

### Check API Key Status:
1. Go to: https://console.cloud.google.com/apis/credentials
2. Find your API key
3. Check if it says "Enabled" or "Disabled"
4. If disabled, enable it

### Verify APIs Enabled:
1. Go to: https://console.cloud.google.com/apis/dashboard
2. Check if these show as "Enabled":
   - ✅ Identity Toolkit API
   - ✅ Cloud Firestore API

### Test API Key Directly:
Try this URL in your browser (replace YOUR_API_KEY):
```
https://identitytoolkit.googleapis.com/v1/projects?key=YOUR_API_KEY
```

If you get an error, the API key is definitely invalid or restricted.

## 💡 Alternative: Create New API Key

If the current one doesn't work:

1. Go to: https://console.cloud.google.com/apis/credentials
2. Click **"+ CREATE CREDENTIALS"** → **"API key"**
3. Copy the new key
4. Click on it to edit
5. Set restrictions (as in Step 4 above)
6. Update `firebase.ts` with new key

