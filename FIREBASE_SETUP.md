# Firebase Authentication Setup Guide

## Error: API Key Not Valid

If you're seeing the error:
```
API key not valid. Please pass a valid API key.
```

Follow these steps to fix it:

## Step 1: Get Your Correct Firebase Config

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: `eduproject-cbd21`
3. Click the gear icon ⚙️ next to "Project Overview"
4. Select "Project settings"
5. Scroll down to "Your apps" section
6. If you don't have a web app, click "Add app" → Web (</> icon)
7. Copy the **complete** `firebaseConfig` object

## Step 2: Enable Required APIs

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select project: `eduproject-cbd21`
3. Go to **APIs & Services** → **Library**
4. Search for and enable:
   - ✅ **Identity Toolkit API** (required for Authentication)
   - ✅ **Firestore API** (if not already enabled)

## Step 3: Check API Key Restrictions

1. In Google Cloud Console, go to **APIs & Services** → **Credentials**
2. Find your API key (starts with `AIzaSy...`)
3. Click on it to edit
4. Under **API restrictions**:
   - If "Restrict key" is selected, make sure these APIs are allowed:
     - Identity Toolkit API
     - Firestore API
   - OR select "Don't restrict key" (for development only)
5. Under **Application restrictions**:
   - For development: Select "None" or add `localhost` to HTTP referrers
   - For production: Add your domain
6. Click **Save**

## Step 4: Enable Authentication Methods

1. Go back to [Firebase Console](https://console.firebase.google.com/)
2. Select your project
3. Go to **Authentication** → **Sign-in method**
4. Enable the providers you want:
   - ✅ **Email/Password** (click → Enable → Save)
   - ✅ **Google** (click → Enable → Configure → Save)

## Step 5: Update Your Code

Replace the config in `src/utils/firebase.ts` with your correct config from Step 1:

```typescript
const firebaseConfig = {
  apiKey: "YOUR_ACTUAL_API_KEY",
  authDomain: "eduproject-cbd21.firebaseapp.com",
  projectId: "eduproject-cbd21",
  storageBucket: "eduproject-cbd21.appspot.com",
  messagingSenderId: "762970108399",
  appId: "YOUR_ACTUAL_APP_ID",
  measurementId: "G-3FJRHCV92D",
};
```

## Step 6: Test

1. Restart your dev server
2. Try to register/login
3. Check browser console for errors

## Alternative: Use Environment Variables (Recommended)

For better security, use environment variables:

1. Create `.env` file in project root:
```env
VITE_FIREBASE_API_KEY=your_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=eduproject-cbd21.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=eduproject-cbd21
VITE_FIREBASE_STORAGE_BUCKET=eduproject-cbd21.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=762970108399
VITE_FIREBASE_APP_ID=your_app_id_here
VITE_FIREBASE_MEASUREMENT_ID=G-3FJRHCV92D
```

2. Update `src/utils/firebase.ts`:
```typescript
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};
```

3. Add `.env` to `.gitignore` (don't commit secrets!)

## Troubleshooting

### Still getting API key errors?
- Double-check the API key is correct (no extra spaces)
- Make sure Identity Toolkit API is enabled
- Check API key restrictions allow your domain/localhost
- Try creating a new API key if the current one is corrupted

### Authentication not working?
- Verify Email/Password is enabled in Firebase Console
- Check browser console for specific error messages
- Make sure you're using the correct project

### Need help?
Check Firebase documentation: https://firebase.google.com/docs/auth/web/start

