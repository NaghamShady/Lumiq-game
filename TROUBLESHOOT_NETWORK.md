# Troubleshoot Network Error - Everything Configured Correctly

## ✅ Your Configuration is Correct:
- ✅ Identity Toolkit API is selected
- ✅ Cloud Firestore API is selected  
- ✅ Application restrictions is "None"
- ✅ Email/Password is enabled in Firebase

But you're still getting `ERR_CONNECTION_CLOSED`. Let's troubleshoot:

## 🔧 Troubleshooting Steps

### Step 1: Save and Wait
1. On the API key page, click **"Finish update"** or **"SAVE"** button (even if nothing changed)
2. **Wait 2-3 minutes** for changes to fully propagate

### Step 2: Test API Key Directly
Open this URL in a **new browser tab**:
```
https://identitytoolkit.googleapis.com/v1/projects?key=AIzaSyABS6zz2nqVmD0BULt5ME3aPnptPz3dzmU
```

**What you should see:**
- ✅ **JSON data** = API key works!
- ❌ **Error message** = API key is blocked

### Step 3: Clear Everything and Restart
1. **Stop your dev server** completely (Ctrl+C)
2. **Close all browser tabs** with your app
3. **Clear browser cache**:
   - Chrome: Settings → Privacy → Clear browsing data → Cached images and files
   - Or use **Incognito mode** (Cmd+Shift+N)
4. **Restart dev server**: `npm run dev` or `yarn dev`
5. **Open app in incognito**: `http://localhost:5173/auth`
6. **Try logging in**

### Step 4: Check Browser Console
1. Open browser console (F12)
2. Go to **Network** tab
3. Try logging in
4. Look for the failed request to `identitytoolkit.googleapis.com`
5. Click on it and check:
   - **Status code** (should be 200 if working)
   - **Response** tab (what error message?)
   - **Headers** tab (check if API key is being sent)

### Step 5: Try "Don't Restrict Key" Temporarily
To rule out API restrictions completely:

1. Go back to API key settings
2. Under "API restrictions"
3. Select **"Don't restrict key"**
4. Click **"SAVE"**
5. Wait 2 minutes
6. Try logging in again

If this works, then there's something wrong with the API restrictions list.

## 🚨 Alternative: Check if Account Was Actually Created

Since registration seemed to work, let's verify:

1. Go to Firebase Console: https://console.firebase.google.com/project/eduproject-cbd21/authentication/users
2. Check if your email `naghamshady200@gmail.com` appears in the users list
3. If it's there, the registration worked!
4. If login still fails, it might be a different issue

## 💡 Last Resort: Create Fresh API Key

If nothing works:

1. Go to: https://console.cloud.google.com/apis/credentials
2. Click **"+ CREATE CREDENTIALS"** → **"API key"**
3. Copy the new key
4. **Don't set any restrictions** (for testing)
5. Update `src/utils/firebase.ts` with new key
6. Test again

