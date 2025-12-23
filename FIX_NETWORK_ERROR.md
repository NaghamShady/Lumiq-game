# Fix Network Error (ERR_CONNECTION_CLOSED)

## The Problem
You're getting `ERR_CONNECTION_CLOSED` when trying to login. This is usually caused by API key application restrictions blocking localhost requests.

## ✅ SOLUTION - Add localhost to API Key Restrictions

### Step 1: Go to API Key Settings

1. Go to: https://console.cloud.google.com/apis/credentials
2. Make sure project **`eduproject-cbd21`** is selected
3. Find your API key: `AIzaSyABS6zz2nqVmD0BULt5ME3aPnptPz3dzmU`
4. Click on it to edit

### Step 2: Configure Application Restrictions

**Under "Application restrictions":**
- Select **"HTTP referrers (web sites)"**
- Click **"Add an item"**
- Add these referrers (one per line):
  ```
  localhost:*
  127.0.0.1:*
  http://localhost:*
  http://127.0.0.1:*
  ```
- Click **"SAVE"**

**OR** (Easier for development):
- Select **"None"** (no restrictions)
- Click **"SAVE"**

### Step 3: Wait & Test

1. **Wait 1-2 minutes** for changes to propagate
2. **Restart your dev server**
3. **Clear browser cache** (Cmd+Shift+R)
4. **Try logging in again**

## 🔍 Alternative: Check API Restrictions

Make sure under "API restrictions":
- "Restrict key" is selected
- "Identity Toolkit API" is checked ✅
- "Cloud Firestore API" is checked ✅

## 💡 Quick Test

After updating, test if the API key works:
Open this URL in your browser (replace with your API key):
```
https://identitytoolkit.googleapis.com/v1/projects?key=AIzaSyABS6zz2nqVmD0BULt5ME3aPnptPz3dzmU
```

If you see JSON data, the API key is working!
If you see an error, the restrictions need adjustment.

