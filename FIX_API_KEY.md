# Fix Firebase API Key Error - Step by Step Guide

## Error: `auth/api-key-not-valid` or `400 Bad Request`

This error means your Firebase API key is either invalid or the required APIs aren't enabled.

## ✅ SOLUTION - Follow These Steps:

### Step 1: Enable Identity Toolkit API (REQUIRED)

1. Go to: https://console.cloud.google.com/apis/library
2. Make sure project **`eduproject-cbd21`** is selected (top dropdown)
3. Search for: **"Identity Toolkit API"**
4. Click on it
5. Click the big blue **"ENABLE"** button
6. Wait for it to enable (may take 10-30 seconds)

### Step 2: Check Your API Key

1. Go to: https://console.cloud.google.com/apis/credentials
2. Make sure project **`eduproject-cbd21`** is selected
3. Find your API key (starts with `AIzaSy...`)
4. Click on it to edit

### Step 3: Configure API Key Restrictions

In the API key settings:

**Under "API restrictions":**
- Select: **"Restrict key"**
- Click **"Select APIs"**
- Check these boxes:
  - ✅ **Identity Toolkit API** (MUST HAVE!)
  - ✅ **Cloud Firestore API** (if you're using Firestore)
- Click **"SAVE"**

**Under "Application restrictions":**
- For development: Select **"None"** (easiest)
- OR select **"HTTP referrers"** and add:
  - `localhost:*`
  - `127.0.0.1:*`
- Click **"SAVE"**

### Step 4: Get Your Correct Firebase Config

1. Go to: https://console.firebase.google.com/
2. Select project: **`eduproject-cbd21`**
3. Click the ⚙️ gear icon → **"Project settings"**
4. Scroll down to **"Your apps"** section
5. If you see a web app, click on it
6. If you DON'T see a web app:
   - Click **"Add app"** → Select **Web** (</> icon)
   - Register the app
7. Copy the **complete** `firebaseConfig` object

### Step 5: Update Your Code

Open `src/utils/firebase.ts` and replace the config with your correct one:

```typescript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY_FROM_STEP_4",
  authDomain: "eduproject-cbd21.firebaseapp.com",
  projectId: "eduproject-cbd21",
  storageBucket: "eduproject-cbd21.appspot.com",
  messagingSenderId: "762970108399",
  appId: "YOUR_APP_ID_FROM_STEP_4",
  measurementId: "G-3FJRHCV92D",
};
```

### Step 6: Enable Authentication in Firebase

1. Go to: https://console.firebase.google.com/project/eduproject-cbd21/authentication
2. Click **"Get started"** (if first time)
3. Go to **"Sign-in method"** tab
4. Click on **"Email/Password"**
5. Toggle **"Enable"** to ON
6. Click **"Save"**

### Step 7: Test

1. **Restart your dev server** (stop and start again)
2. Clear browser cache or use incognito mode
3. Try to register a new account
4. Check browser console for errors

## 🔍 Still Not Working?

### Check These:

1. **Is Identity Toolkit API enabled?**
   - Go to: https://console.cloud.google.com/apis/library/identitytoolkit.googleapis.com
   - Should say "API enabled"

2. **Is your API key correct?**
   - Compare the API key in your code with the one in Google Cloud Console
   - Make sure there are no extra spaces or characters

3. **Are API restrictions correct?**
   - Identity Toolkit API MUST be in the allowed list
   - Application restrictions should allow localhost

4. **Is Email/Password enabled in Firebase?**
   - Firebase Console → Authentication → Sign-in method
   - Email/Password should be enabled

## 🚨 Quick Test

After making changes, test in browser console:

```javascript
// Open browser console and run:
import { auth } from './utils/firebase';
console.log(auth.app.name); // Should print "eduproject-cbd21"
```

## Need More Help?

If still not working, check:
- Browser console for specific error messages
- Firebase Console → Authentication → Users (to see if accounts are being created)
- Google Cloud Console → APIs & Services → Enabled APIs (should list Identity Toolkit API)

