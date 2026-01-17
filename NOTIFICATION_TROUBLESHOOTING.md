# Telegram & Email Notification Troubleshooting Guide

## 🔧 Issues Fixed

I've identified and fixed the following issues that were preventing Telegram and Email notifications:

### 1. **Browser Polyfill Issue (Chrome)**
- ❌ **Problem**: Chrome edition was trying to load `browser-polyfill.js` which doesn't exist
- ✅ **Fixed**: Removed references from `diagnostic.html`, `popup.html`, and `settings.html`
- Chrome uses native `chrome.*` API and doesn't need the polyfill

### 2. **Missing Email Notification Flag**
- ❌ **Problem**: Settings weren't saving the `notifications.email` flag
- ✅ **Fixed**: Added `email: document.getElementById('emailEnabled').checked` to settings.js
- This flag controls whether email notifications are sent

## 🚀 How to Fix Your Extension

### Step 1: Reload the Extension

**Chrome/Edge/Brave:**
1. Go to `chrome://extensions/`
2. Find "Safari Bookings Request Monitor (Chrome)"
3. Click the **refresh/reload** icon (🔄)

**Firefox:**
1. Go to `about:debugging#/runtime/this-firefox`
2. Find "Safari Bookings Request Monitor"
3. Click **Reload**

### Step 2: Clear Old Configuration (Recommended)

Open browser console (F12) and run:
```javascript
// Clear stored config
chrome.storage.sync.remove('extensionConfig', () => {
    console.log('Config cleared, please reconfigure');
});
```

### Step 3: Reconfigure Notifications

1. Click the extension icon
2. Click "Settings" or "Diagnostics"
3. Fill in your credentials:

**For Telegram:**
- ✅ Enable Telegram checkbox
- Bot Token: `123456789:ABCdefGHIjklMNOpqrsTUVwxyz`
- Chat ID: `987654321`

**For Email:**
- ✅ Enable Email checkbox
- Gateway URL: `https://yourdomain.com/safari-monitor-emailer.php`
- Secret Key: `your-secret-key`

4. Click **Save Settings**

### Step 4: Test Notifications

**Test Telegram:**
1. Go to Settings page
2. Click "Test Telegram" button
3. Check your Telegram for test message

**Test Email:**
1. Go to Settings page
2. Click "Test Email" button
3. Check your email inbox

## 🔍 Verification Checklist

Use this checklist to verify everything is working:

### Configuration Check

Open the **background service worker console**:
- Chrome: `chrome://extensions/` → Click "Service worker" link
- Firefox: Browser console (F12)

Look for these logs when extension loads:
```
Safari Monitor: Background script loaded
Safari Monitor: Config loaded {telegram: {...}, email: {...}, notifications: {...}}
```

Verify the config shows:
```javascript
{
  telegram: {
    enabled: true,
    botToken: "YOUR_TOKEN",
    chatId: "YOUR_CHAT_ID"
  },
  email: {
    enabled: true,
    gatewayUrl: "YOUR_URL",
    secretKey: "YOUR_KEY"
  },
  notifications: {
    desktop: true,
    telegram: true,
    email: true
  }
}
```

### Notification Flow Check

When a new request appears, you should see:

```
Safari Monitor (BG): Processing 1 new request(s)
Safari Monitor (BG): Current config state: {
  telegram_enabled: true,
  telegram_botToken: 'SET',
  telegram_chatId: 'SET',
  notifications_telegram: true
}
Safari Monitor (BG): Checking Telegram conditions...
  - config.telegram.enabled: true
  - config.notifications.telegram: true
Safari Monitor (BG): ✅ Telegram conditions met - sending notification
Safari Monitor (BG): sendTelegramNotification called
  Bot Token: SET (123456789:ABC...)
  Chat ID: SET (987654321)
Safari Monitor (BG): Sending to Telegram API...
Safari Monitor (BG): Response status: 200
Safari Monitor (BG): ✅ Telegram notification sent successfully!
```

Similar logs for email:
```
Safari Monitor (BG): Checking Email conditions...
Safari Monitor (BG): ✅ Email conditions met - sending notification
Safari Monitor (BG): sendEmailNotification called
Safari Monitor (BG): Sending email via gateway: https://...
Safari Monitor (BG): ✅ Email sent successfully
```

## 🐛 Common Issues & Solutions

### Issue 1: "Telegram conditions NOT met"

**Symptoms:**
```
Safari Monitor (BG): ❌ Telegram conditions NOT met - skipping notification
  Reason: config.telegram.enabled is false or undefined
```

**Solution:**
1. Go to Settings page
2. Check the "Enable Telegram Notifications" checkbox
3. Enter Bot Token and Chat ID
4. Click "Save Settings"
5. Verify checkbox stays checked after page reload

### Issue 2: "Telegram not configured properly"

**Symptoms:**
```
Safari Monitor (BG): ❌ Telegram not configured properly!
  - Bot Token: MISSING
  - Chat ID: MISSING
```

**Solution:**
1. Open Settings page
2. Fill in Bot Token (get from @BotFather)
3. Fill in Chat ID (get from @userinfobot)
4. Click "Save Settings"
5. Reload extension

### Issue 3: "Extension context invalidated"

**Symptoms:**
```
Safari Monitor: Extension context invalidated
```

**Solution:**
1. Reload the extension (`chrome://extensions/` → Reload)
2. Reload all Safari Bookings tabs
3. Check console for "Content script loaded" message

### Issue 4: "Service worker inactive" (Chrome)

**Symptoms:**
- No logs in service worker console
- Extension seems unresponsive

**Solution:**
1. Go to `chrome://extensions/`
2. Click "Service worker (inactive)" to activate it
3. Open a Safari Bookings tab (this keeps service worker active)

### Issue 5: Telegram API Error 400

**Symptoms:**
```
Safari Monitor (BG): ❌ Telegram API error: Bad Request: chat not found
  Error code: 400
```

**Solution:**
- Chat ID is wrong
- Open Telegram, search for @userinfobot
- Send any message, it will show your correct Chat ID
- Update in Settings

### Issue 6: Email Gateway Error

**Symptoms:**
```
Safari Monitor (BG): ❌ Gateway error: 403
```

**Solutions:**
1. **Check Secret Key**: Must match the one in your PHP gateway
2. **Check Gateway URL**: Should be full URL including `https://`
3. **Check PHP Script**: Ensure `safari-monitor-emailer.php` is deployed
4. **Check Server Logs**: Look for PHP errors

## 🧪 Manual Testing

### Test Telegram Directly

Open browser console and run:
```javascript
async function testTelegram() {
    const botToken = 'YOUR_BOT_TOKEN';
    const chatId = 'YOUR_CHAT_ID';
    
    const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            chat_id: chatId,
            text: '✅ Manual test from console'
        })
    });
    
    const data = await response.json();
    console.log('Result:', data);
}

testTelegram();
```

### Test Email Gateway Directly

```javascript
async function testEmail() {
    const gatewayUrl = 'YOUR_GATEWAY_URL';
    const secretKey = 'YOUR_SECRET_KEY';
    
    const response = await fetch(gatewayUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            secret: secretKey,
            subject: '✅ Manual test from console',
            message: 'Testing email gateway directly'
        })
    });
    
    const data = await response.json();
    console.log('Result:', data);
}

testEmail();
```

## 📊 Diagnostic Page

The extension includes a diagnostic page for testing:

1. Right-click extension icon → Options
2. Or navigate to the diagnostic page directly
3. Use the built-in test buttons:
   - **Test Telegram**: Sends test message
   - **Test Email**: Sends test email
   - **Check Config**: Shows current configuration
   - **Get Background Config**: Shows what background script has loaded

## ✅ Verification Steps

Follow these steps to confirm everything is working:

1. **Install/Reload Extension**
   - [ ] Extension loaded without errors
   - [ ] No red errors in extension page

2. **Configure Settings**
   - [ ] Settings page opens
   - [ ] Telegram enabled checkbox checked
   - [ ] Bot Token entered
   - [ ] Chat ID entered
   - [ ] Email enabled checkbox checked
   - [ ] Gateway URL entered
   - [ ] Secret Key entered
   - [ ] "Save Settings" clicked

3. **Verify Configuration**
   - [ ] Settings stay after page reload
   - [ ] Background console shows config loaded
   - [ ] Config shows `enabled: true` for telegram/email

4. **Test Notifications**
   - [ ] "Test Telegram" button works
   - [ ] Telegram message received
   - [ ] "Test Email" button works
   - [ ] Email received

5. **Test Real Notifications**
   - [ ] Open Safari Bookings requests page
   - [ ] Monitoring starts (check console)
   - [ ] Wait for new request (or simulate)
   - [ ] Desktop notification appears
   - [ ] Telegram notification received
   - [ ] Email notification received

## 🔍 Advanced Debugging

### Enable Verbose Logging

In background.js, the extension already has verbose logging. Check:

**Chrome:**
1. `chrome://extensions/`
2. Click "Service worker" under the extension
3. Console shows all logs

**Firefox:**
1. `about:debugging#/runtime/this-firefox`
2. Click "Inspect" under the extension
3. Console tab shows all logs

### Check Storage

Verify settings are saved:
```javascript
chrome.storage.sync.get(['extensionConfig'], (result) => {
    console.log('Stored config:', JSON.stringify(result, null, 2));
});
```

### Force Config Reload

```javascript
chrome.runtime.sendMessage({ action: 'reloadConfig' }, (response) => {
    console.log('Config reloaded:', response);
});
```

### Get Current Config

```javascript
chrome.runtime.sendMessage({ action: 'getConfig' }, (response) => {
    console.log('Current config:', response.config);
});
```

## 📞 Still Not Working?

If notifications still don't work after following this guide:

1. **Check Background Console Logs**: Look for error messages
2. **Check Safari Bookings Page Console**: Look for content script errors
3. **Verify Network Requests**: Open Network tab, look for Telegram/Email requests
4. **Test Credentials Separately**: Use manual testing scripts above
5. **Check Browser Permissions**: Ensure notifications allowed
6. **Try Different Browser**: Test in Chrome vs Firefox

## 📝 Summary of Fixes

The following fixes were applied to both Chrome and Firefox editions:

1. ✅ Removed `browser-polyfill.js` references from Chrome edition
2. ✅ Added `email` notification flag to settings save function
3. ✅ Verified configuration structure is correct
4. ✅ Confirmed notification conditions are properly checked

**Your notifications should now work!** Follow the verification steps above to confirm.

---

**Need more help?** Check the console logs - they provide detailed information about what's happening at each step.
