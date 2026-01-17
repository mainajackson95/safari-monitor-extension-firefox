# 📱 Telegram Testing Guide - Firefox Extension

## Complete guide to test Telegram integration in the Firefox extension

---

## Prerequisites

Before testing, you need:

### 1. **Telegram Bot Token**
If you don't have one:
1. Open Telegram app
2. Search for `@BotFather`
3. Send `/newbot`
4. Follow instructions to create a bot
5. Copy the bot token (format: `123456789:ABCdefGHIjklMNOpqrsTUVwxyz`)

### 2. **Telegram Chat ID**
Get your chat ID:
1. Search for `@userinfobot` in Telegram
2. Send `/start`
3. Bot will reply with your User ID (this is your chat ID)
4. Copy the number (format: `123456789`)

---

## Step-by-Step Testing

### **Step 1: Install Firefox Extension**

1. Open `about:debugging#/runtime/this-firefox`
2. Click "Load Temporary Add-on"
3. Select `safari-monitor-extension-firefox/manifest.json`
4. Extension should load successfully

### **Step 2: Configure Telegram Settings**

1. **Click the extension icon** in Firefox toolbar
2. **Click "⚙️ Settings"** link in the popup
3. **Enable Telegram:**
   - Check ✅ "Enable Telegram Notifications"
4. **Enter Bot Token:**
   - Paste your bot token in the "Bot Token" field
   - Format: `123456789:ABCdefGHIjklMNOpqrsTUVwxyz`
5. **Enter Chat ID:**
   - Paste your chat ID in the "Chat ID" field
   - Format: `123456789` (just numbers)
6. **Click "💾 Save Settings"**

### **Step 3: Test Telegram Connection**

Still on the Settings page:

1. **Click "📤 Send Test Message"** button
2. **Check for feedback:**
   - Success: "✅ Test message sent successfully!"
   - Error: "❌ Failed to send test message" (with error details)
3. **Check your Telegram:**
   - Open Telegram app
   - Look for message from your bot
   - Should say: "🔔 Test notification from Safari Monitor Extension"

**If test message arrives → Telegram is working! ✅**

---

## Step 4: Test with Real Monitoring

### **A. Navigate to Monitoring Page**
```
https://operators.safaribookings.com/requests?pt=today&st=still-open
```

### **B. Open Browser Console**
1. Press `Ctrl+Shift+K` (Windows/Linux) or `Cmd+Option+K` (Mac)
2. Or right-click → Inspect → Console tab

### **C. Start Monitoring**
1. Click extension icon
2. Click "Start Monitoring"
3. Watch console for messages

### **D. Trigger a Notification**

**Option 1: Wait for Real Request**
- Keep the page open
- Wait for a new request to appear
- Telegram should receive notification

**Option 2: Simulate New Request (Developer Method)**
- Open browser console
- Paste this code to simulate detection:
  ```javascript
  // Manually trigger notification (for testing)
  chrome.runtime.sendMessage({
      action: 'newRequestsFound',
      requests: [{
          id: 'TEST-' + Date.now(),
          client: 'Test Client',
          destination: 'Test Safari Park',
          date: new Date().toISOString(),
          status: 'New',
          html: '<td>Test Request</td>'
      }],
      count: 1
  });
  ```
- Check Telegram for notification

**Option 3: Clear Known Requests and Refresh**
1. Stop monitoring
2. Click "Clear Known Requests" in popup
3. Start monitoring again
4. Page refreshes and detects "new" requests
5. Notifications sent to Telegram

---

## Monitoring Console Output

### **When Test Message is Sent:**

**Success:**
```
Sending Telegram notification...
Telegram notification sent successfully
```

**Failure:**
```
Sending Telegram notification...
Failed to send Telegram notification: [error details]
```

### **When New Request is Detected:**

**With Telegram Enabled:**
```
Safari Monitor: New Request 1: [request details]
Safari Monitor (BG): Received message: newRequestsFound
Sending desktop notification...
Sending Telegram notification...
Telegram notification sent successfully
```

---

## Checking Background Script Console

For detailed logs:

1. Go to `about:debugging#/runtime/this-firefox`
2. Find "Safari Bookings Request Monitor (Firefox)"
3. Click **"Inspect"** button
4. Go to **Console** tab
5. Look for messages like:
   ```
   Safari Monitor (BG): Received message: newRequestsFound
   Sending Telegram notification...
   Telegram response: [object Object]
   Telegram notification sent successfully
   ```

---

## Expected Telegram Message Format

When a new request is detected, you should receive:

```
🔔 New Safari Booking Request!

📊 1 new request(s) detected

⏰ Time: [timestamp]
🌐 Page: Safari Bookings Requests

📝 Details:
[Request information if available]
```

---

## Troubleshooting

### **Issue 1: Test Message Button Does Nothing**

**Check:**
1. Open browser console (`Ctrl+Shift+K`)
2. Look for error messages
3. Common issues:
   - Bot token is invalid (wrong format)
   - Chat ID is invalid (not numbers)
   - Network blocked (firewall/proxy)

**Solution:**
- Verify bot token format: `123456789:ABCdefGHIjklMNOpqrsTUVwxyz`
- Verify chat ID is only numbers: `123456789`
- Try accessing `https://api.telegram.org` in browser

---

### **Issue 2: Test Works but Real Monitoring Doesn't Send**

**Check:**
1. Is monitoring actually running?
   - Badge should show "ON" in green
2. Are new requests being detected?
   - Check console for "New Request" messages
3. Is Telegram enabled in config?
   - Check settings page

**Solution:**
1. Stop and restart monitoring
2. Check background script console for errors
3. Verify config is saved: Click extension icon → should show "Telegram: Enabled"

---

### **Issue 3: "Failed to send Telegram notification"**

**Common Errors:**

**A. "Unauthorized" or "401"**
- Bot token is wrong
- Solution: Double-check token from @BotFather

**B. "Bad Request" or "400"**
- Chat ID is wrong
- Solution: Verify chat ID from @userinfobot

**C. "Forbidden" or "403"**
- Bot blocked by user
- Solution: Start a conversation with your bot first

**D. Network Error**
- Can't reach Telegram API
- Solution: Check internet connection, try VPN if Telegram is blocked

---

### **Issue 4: Message Arrives but Content is Wrong**

**Check background.js:**
The Telegram message is sent in `sendTelegramNotification()` function.

**Default message format:**
```javascript
const message = `🔔 New Safari Booking Request!\n\n` +
    `📊 ${count} new request(s) detected\n\n` +
    `⏰ Time: ${new Date().toLocaleString()}\n` +
    `🌐 Page: Safari Bookings Requests`;
```

You can customize this in `background.js` if needed.

---

## Advanced Testing

### **Test with cURL (Verify Token/Chat ID)**

Open terminal and test Telegram API directly:

```bash
# Replace YOUR_BOT_TOKEN and YOUR_CHAT_ID
curl -X POST "https://api.telegram.org/botYOUR_BOT_TOKEN/sendMessage" \
  -H "Content-Type: application/json" \
  -d '{"chat_id": "YOUR_CHAT_ID", "text": "Test from curl"}'
```

**Success response:**
```json
{
  "ok": true,
  "result": {
    "message_id": 123,
    "text": "Test from curl"
  }
}
```

**Error response:**
```json
{
  "ok": false,
  "error_code": 401,
  "description": "Unauthorized"
}
```

---

## Testing Checklist

Use this to verify everything works:

- [ ] Extension installed in Firefox
- [ ] Settings page opens
- [ ] Can enable Telegram
- [ ] Can enter bot token
- [ ] Can enter chat ID
- [ ] Settings save successfully
- [ ] "Send Test Message" button works
- [ ] Test message arrives in Telegram
- [ ] Can navigate to requests page
- [ ] Can start monitoring
- [ ] Console shows no errors
- [ ] New requests are detected
- [ ] Telegram notifications arrive for new requests
- [ ] Message format is correct
- [ ] Badge updates properly

---

## Debug Commands

### **Check Stored Config:**

In browser console (F12):
```javascript
chrome.storage.sync.get(['extensionConfig'], (result) => {
    console.log('Stored config:', result.extensionConfig);
});
```

Should show:
```javascript
{
  telegram: {
    enabled: true,
    botToken: "123456789:ABC...",
    chatId: "123456789"
  },
  notifications: { ... },
  monitoring: { ... }
}
```

### **Manually Send Test Notification:**

In background script console (about:debugging → Inspect):
```javascript
// Test the sendTelegramNotification function directly
sendTelegramNotification('🔔 Manual test notification', 1);
```

---

## Success Indicators

### **✅ Everything Working:**

1. **Settings Page:**
   - Test message button sends successfully
   - Green success message appears
   - Message arrives in Telegram within seconds

2. **Monitoring:**
   - Console shows "Telegram notification sent successfully"
   - Background console shows successful API response
   - Telegram receives notifications for new requests
   - Messages contain request details

3. **Popup:**
   - Shows "Telegram: Enabled" or "Telegram: Configured ✓"
   - Badge updates when monitoring starts

---

## Getting Help

If Telegram still isn't working after following this guide:

**Provide this information:**

1. **Firefox version:** (from `about:support`)
2. **Test message result:** (works/doesn't work)
3. **Console errors:** (copy exact error message)
4. **Background console output:** (from about:debugging → Inspect)
5. **Bot token format:** (first 10 chars: `123456789:`)
6. **Chat ID format:** (is it just numbers?)
7. **cURL test result:** (does direct API call work?)

---

## Summary

**Quick Test Workflow:**
1. Install extension
2. Configure Telegram in settings
3. Click "Send Test Message"
4. Check Telegram app
5. If test works → Real monitoring will work too!

**The test message feature is the easiest way to verify Telegram integration is working correctly.** 🎉

If test message arrives in Telegram, everything is configured correctly! 📱✅
