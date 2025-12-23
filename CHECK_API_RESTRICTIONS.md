# Check API Restrictions - Network Error Fix

## Your Application Restrictions are Already "None" ✅

Since Application restrictions is set to "None", the issue is likely with **API restrictions**.

## ✅ SOLUTION - Check API Restrictions

### Step 1: Verify Identity Toolkit API is Selected

In the API key settings page you're on:

1. **Look at "API restrictions" section**
2. **Make sure "Restrict key" is selected** (not "Don't restrict key")
3. **Click on the dropdown** that says "24 APIs"
4. **Scroll through the list** and verify:
   - ✅ **Identity Toolkit API** is checked
   - ✅ **Cloud Firestore API** is checked

### Step 2: If Identity Toolkit API is Missing

1. Click **"Select APIs"** button
2. Search for **"Identity Toolkit API"**
3. Make sure it's **checked** ✅
4. Also check **"Cloud Firestore API"** ✅
5. Click **"SAVE"**

### Step 3: Alternative - Don't Restrict Key (For Development)

If you want to test quickly:

1. Under "API restrictions"
2. Select **"Don't restrict key"**
3. Click **"SAVE"**
4. Wait 1-2 minutes
5. Try again

### Step 4: Test the API Key Directly

Open this URL in a new browser tab (replace with your actual API key):
```
https://identitytoolkit.googleapis.com/v1/projects?key=AIzaSyABS6zz2nqVmD0BULt5ME3aPnptPz3dzmU
```

**Expected result:** You should see JSON data with project info
**If you see an error:** The API key restrictions are blocking it

## 🔍 Still Not Working?

Check browser console (F12) for the exact error code. It might be:
- `auth/api-key-not-valid` - API key is wrong
- `auth/network-request-failed` - Network/restrictions issue
- `ERR_CONNECTION_CLOSED` - Usually means API restrictions blocking

