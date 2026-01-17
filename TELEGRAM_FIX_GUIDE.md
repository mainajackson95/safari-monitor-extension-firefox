# 🔧 Telegram Notification Fix Guide

## Changes Made

I've enhanced the extension with **detailed logging** to help diagnose why Telegram notifications aren't being sent. The background script now logs every step of the notification process.

## Key Issue Identified

**The main problem:** The Telegram notification condition in `background.js` was too strict:

### Original Code (Line 103-105):
```javascript
if (config.telegram.enabled && config.notifications.telegram) {
    sendTelegramNotification(requests, count);
}
```

**Problem:** Both conditions must be `true`, but `config.notifications.telegram` might be `undefined` when first configured.

### Fixed Code:
```javascript
if (config.telegram?.enabled && config.notifications?.telegram !== false) {
    console.log('Safari Monitor (BG): ✅ Telegram conditions met - sending notification');
    sendTelegramNotification(requests, count);
} else {
    console.log('Safari Monitor (BG): ❌ Telegram conditions NOT met - skipping notification');
    // ... detailed logging of why ...
}
```

**Fix:** Now checks if `notifications.telegram` is NOT explicitly `false` (allows `true` or `undefined`).

---

## How to Debug Your Issue

### Step 1: Reload the Extension

1. Go to `about:debugging#/runtime/this-firefox`
2. Find "Safari Bookings Request Monitor (Firefox)"
3. Click **"Reload"** button
4. This loads the updated code with enhanced logging

### Step 2: Open Background Script Console

1. Still on `about:debugging#/runtime/this-firefox`
2. Find "Safari Bookings Request Monitor (Firefox)"
3. Click **"Inspect"** button
4. Go to **Console** tab
5. Keep this window open

### Step 3: Use the Diagnostic Tool

1. Open the diagnostic page I created: `tmp_rovodev_test_telegram_config.html`
2. Load it as a temporary add-on OR open it in Firefox
3. Run through the diagnostic steps:

#### A. Check Stored Configuration
- Click "Check Config" button
- Look for any ❌ errors
- Verify Telegram is enabled
- Verify Bot Token and Chat ID are set

#### B. Test Telegram API Direct Call
- Enter your Bot Token and Chat ID
- Click "Send Test Message"
- This tests if your credentials work with Telegram API

#### C. Trigger Background Test
- Click "Simulate New Request"
- Check background console for detailed logs

### Step 4: Check the Logs

In the **background script console**, you should now see detailed logs like:

```
Safari Monitor (BG): Processing 1 new request(s)
Safari Monitor (BG): Current config state: {
  telegram_enabled: true,
  telegram_botToken: 'SET',
  telegram_chatId: 'SET',
  notifications_telegram: true,
  notifications_desktop: true,
  sound_enabled: true
}
Safari Monitor (BG): Sending desktop notification
Safari Monitor (BG): Playing notification sound
Safari Monitor (BG): Checking Telegram conditions...
  - config.telegram.enabled: true
  - config.notifications.telegram: true
Safari Monitor (BG): ✅ Telegram conditions met - sending notification
Safari Monitor (BG): sendTelegramNotification called
  Bot Token: SET (123456789:ABCD...)
  Chat ID: SET (123456789)
Safari Monitor (BG): Building Telegram message...
Safari Monitor (BG): Message built, length: 234
Safari Monitor (BG): Sending to Telegram API...
Safari Monitor (BG): Response status: 200
Safari Monitor (BG): Response data: {ok: true, result: {...}}
Safari Monitor (BG): ✅ Telegram notification sent successfully!
  Message ID: 12345
```

---

## Common Issues and Solutions

### Issue 1: "Telegram conditions NOT met"

**Log shows:**
```
Safari Monitor (BG): ❌ Telegram conditions NOT met - skipping notification
  Reason: config.telegram.enabled is false or undefined
```

**Solution:**
1. Go to Settings (click extension icon → ⚙️ Settings)
2. Check ✅ "Enable Telegram Notifications"
3. Click "💾 Save Settings"
4. Reload the extension

### Issue 2: "Telegram not configured properly"

**Log shows:**
```
Safari Monitor (BG): ❌ Telegram not configured properly!
  - Bot Token: MISSING
  - Chat ID: MISSING
```

**Solution:**
1. Go to Settings
2. Enter your Bot Token from @BotFather
3. Enter your Chat ID from @userinfobot
4. Check ✅ "Enable Telegram Notifications"
5. Click "💾 Save Settings"
6. Click "📤 Send Test Message" to verify it works

### Issue 3: Config Shows Empty Values

**Diagnostic tool shows:**
```
Telegram config missing!
```

**Solution:**
This means settings weren't saved properly.
1. Open Settings page
2. Fill in ALL fields (don't leave bot token or chat id empty)
3. Enable Telegram checkbox
4. Click Save
5. Check the console for "Settings saved:" message
6. Run diagnostic tool again

### Issue 4: Telegram API Error

**Log shows:**
```
Safari Monitor (BG): ❌ Telegram API error: Unauthorized
  Error code: 401
```

**Possible causes:**
- **401 Unauthorized**: Bot token is wrong
- **400 Bad Request**: Chat ID is wrong or invalid format
- **403 Forbidden**: You haven't started a conversation with your bot

**Solution:**
1. Verify bot token from @BotFather (should be like: `123456789:ABCdefGHIjklMNO`)
2. Verify chat ID from @userinfobot (should be just numbers: `123456789`)
3. Open Telegram, search for your bot, click START
4. Try sending test message again

### Issue 5: Network Error

**Log shows:**
```
Safari Monitor (BG): ❌ Exception sending Telegram notification: TypeError: Failed to fetch
```

**Solution:**
- Check internet connection
- Check if Telegram is blocked in your country (try VPN)
- Check Firefox permissions for network access
- Try accessing `https://api.telegram.org` directly in browser

---

## Quick Test Workflow

1. **Reload extension** (about:debugging → Reload)
2. **Open background console** (about:debugging → Inspect)
3. **Open diagnostic tool** (`tmp_rovodev_test_telegram_config.html`)
4. **Check config** - should show all green ✅
5. **Test direct API** - should receive message in Telegram
6. **Simulate notification** - should trigger background script
7. **Check logs** - should see "✅ Telegram notification sent successfully!"

---

## Testing with Real Monitoring

Once diagnostics pass:

1. Go to `https://operators.safaribookings.com/requests?pt=today&st=still-open`
2. Click extension icon → "Start Monitoring"
3. Open browser console (`Ctrl+Shift+K`)
4. Keep background console open too
5. Wait for new request OR:
   - Click "Stop Monitoring"
   - Click "Clear Known Requests"
   - Click "Start Monitoring"
   - All current requests will be detected as "new"
   - Telegram notification should be sent

---

## What I Changed

### 1. Enhanced Logging in `handleNewRequests()`
- Logs current config state
- Logs each notification type being processed
- Logs Telegram condition checks
- Logs WHY Telegram notification is skipped

### 2. Enhanced Logging in `sendTelegramNotification()`
- Logs when function is called
- Logs bot token and chat ID status (without exposing full values)
- Logs message building
- Logs API request details
- Logs API response status and data
- Logs success or detailed error messages

### 3. Fixed Telegram Condition Check
- Changed from strict `&&` check to allow `undefined`
- Uses optional chaining `config.telegram?.enabled`
- Checks `!== false` instead of `=== true`

---

## Next Steps

1. **Reload the extension** to get the new logging code
2. **Run the diagnostic tool** to check your configuration
3. **Watch the logs** when testing or monitoring
4. **Report back** with the log output if it still doesn't work

The enhanced logging will tell us EXACTLY where the problem is! 🎯

---

## Files Modified

- ✅ `background.js` - Added detailed logging to notification functions
- ✅ Created `tmp_rovodev_test_telegram_config.html` - Diagnostic tool
- ✅ Created `TELEGRAM_FIX_GUIDE.md` - This guide

## Files to Test With

- `tmp_rovodev_test_telegram_config.html` - Run diagnostics
- `settings.html` - Configure Telegram settings
