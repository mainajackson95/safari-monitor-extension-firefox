# 🚀 How to Use the Diagnostic Tool

## Problem with Previous Tool
The `tmp_rovodev_test_telegram_config.html` file can't access extension APIs when opened as a regular file. 

## Solution: Use diagnostic.html

I've created a proper diagnostic tool: **`diagnostic.html`**

---

## 📋 Step-by-Step Instructions

### Method 1: Open Via Extension Popup (Recommended)

Since `diagnostic.html` is in your extension folder, you can access it:

1. **Right-click on any page**
2. **Select "Inspect Element"** (or press `Ctrl+Shift+I`)
3. **Go to Console tab**
4. **Type this command and press Enter:**
   ```javascript
   browser.tabs.create({ url: browser.runtime.getURL('diagnostic.html') });
   ```

This will open the diagnostic page with full extension API access.

### Method 2: Add to Manifest (Permanent Solution)

Add the diagnostic page to your extension for easy access:

1. **Open `manifest.json`**
2. **Find the `action` section** (around line 35)
3. **Add this after the `action` section:**
   ```json
   "options_ui": {
     "page": "diagnostic.html",
     "open_in_tab": true
   }
   ```
4. **Reload the extension**
5. **Right-click extension icon → "Manage Extension"**
6. **Scroll down and click "Options" or "Preferences"**

### Method 3: Create a Button in Popup

You can add a link to diagnostic page in your `popup.html`:

1. Open `popup.html`
2. Add this button somewhere in the body:
   ```html
   <button id="diagnosticBtn" class="btn btn-secondary">🔍 Diagnostics</button>
   ```
3. Open `popup.js`
4. Add this at the bottom:
   ```javascript
   document.getElementById('diagnosticBtn').addEventListener('click', () => {
       chrome.tabs.create({ url: chrome.runtime.getURL('diagnostic.html') });
   });
   ```

---

## 🎯 Using the Diagnostic Tool

Once you have `diagnostic.html` open:

### Step 1: Check Configuration ✅
1. Click **"🔍 Check Config"** button
2. Look for ✅ green checkmarks or ❌ red errors
3. **What to look for:**
   - Telegram Enabled: Should be ✅ YES
   - Bot Token: Should be ✅ Set
   - Chat ID: Should be ✅ Set
   - Notification Flag: Should be ✅ TRUE or ⚠️ UNDEFINED (both are OK)

### Step 2: Test Telegram API 📤
1. Enter your **Bot Token** (from @BotFather)
2. Enter your **Chat ID** (from @userinfobot)
3. Click **"📤 Send Test Message"**
4. Check your Telegram app for the test message
5. **If successful:** Your credentials are correct
6. **If failed:** Check the error message for details

### Step 3: Simulate Notification 🚀
1. Click **"🚀 Simulate Notification"**
2. This sends a test notification through the background script
3. **Check your Telegram app** - you should receive a notification
4. **Check background console** (Step 4) for detailed logs

### Step 4: Check Background Console 🔧
1. Click **"🔧 Open about:debugging"** button (or manually open `about:debugging#/runtime/this-firefox`)
2. Find "Safari Bookings Request Monitor (Firefox)"
3. Click **"Inspect"** button
4. Go to **"Console"** tab
5. Look for logs starting with `Safari Monitor (BG):`

**What you should see when notification works:**
```
Safari Monitor (BG): Processing 1 new request(s)
Safari Monitor (BG): Current config state: {telegram_enabled: true, ...}
Safari Monitor (BG): ✅ Telegram conditions met - sending notification
Safari Monitor (BG): sendTelegramNotification called
Safari Monitor (BG): Sending to Telegram API...
Safari Monitor (BG): Response status: 200
Safari Monitor (BG): ✅ Telegram notification sent successfully!
```

---

## 🔧 Quick Method to Test Right Now

If you don't want to modify files, just do this:

1. **Load the extension** (it's already loaded if you're using it)
2. **Open Firefox Developer Console** (`Ctrl+Shift+K`)
3. **Paste this command:**
   ```javascript
   browser.tabs.create({ url: browser.runtime.getURL('diagnostic.html') });
   ```
4. **Press Enter**
5. The diagnostic page will open!

---

## ✅ Expected Results

### If Everything is Working:
- ✅ Step 1: All green checkmarks
- ✅ Step 2: Test message received in Telegram
- ✅ Step 3: Notification received in Telegram
- ✅ Step 4: Logs show "✅ Telegram notification sent successfully!"

### If Something is Wrong:
The diagnostic tool will show you EXACTLY what's wrong:
- Missing configuration → Go to Settings and save
- Wrong credentials → Check bot token and chat ID
- API errors → Detailed error message with explanation
- Network issues → Check internet connection

---

## 🆘 Still Not Working?

After running the diagnostic, share with me:
1. Screenshot or text from Step 1 (Check Config)
2. Error message from Step 2 (if it fails)
3. Console logs from Step 4 (background console)

The detailed logs will tell us exactly what's wrong! 🎯

---

## Files Summary

- ✅ **diagnostic.html** - Use this! (Proper extension page)
- ❌ **tmp_rovodev_test_telegram_config.html** - Don't use (has API issues)
- 📖 **TELEGRAM_FIX_GUIDE.md** - Detailed troubleshooting guide
- 📖 **HOW_TO_USE_DIAGNOSTIC.md** - This file
- 📄 **tmp_rovodev_ACTION_PLAN.txt** - Step-by-step plan
