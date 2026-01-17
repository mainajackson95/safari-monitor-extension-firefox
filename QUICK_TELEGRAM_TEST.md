# 🚀 Quick Telegram Test (5 Minutes)

## Fastest way to test if Telegram works in Firefox extension

---

## Step 1: Get Your Credentials (2 min)

### **Get Bot Token:**
1. Open Telegram
2. Search: `@BotFather`
3. Send: `/newbot`
4. Follow instructions
5. Copy token: `123456789:ABCdefGHIjklMNOpqrsTUVwxyz`

### **Get Chat ID:**
1. Search: `@userinfobot`
2. Send: `/start`
3. Copy your User ID (numbers only): `123456789`

---

## Step 2: Configure Extension (1 min)

1. Click extension icon in Firefox
2. Click "⚙️ Settings"
3. Check ✅ "Enable Telegram Notifications"
4. Paste Bot Token
5. Paste Chat ID
6. Click "💾 Save Settings"

---

## Step 3: Test It! (30 seconds)

1. Still on Settings page
2. Click **"📤 Send Test Message"** button
3. Wait 2-3 seconds
4. Check Telegram app

**✅ Success:** Message says "🔔 Test notification from Safari Monitor Extension"

**❌ Failed:** Check console (F12) for error message

---

## That's It!

If test message arrives → Telegram is working! 🎉

When you monitor requests, new ones will automatically send to Telegram.

---

## Quick Troubleshooting

**Nothing happens:**
- Check browser console (F12) for errors
- Verify bot token format (should have a colon)
- Verify chat ID is only numbers

**"Unauthorized" error:**
- Bot token is wrong, get new one from @BotFather

**"Bad Request" error:**
- Chat ID is wrong, verify from @userinfobot

**"Forbidden" error:**
- Send `/start` to your bot in Telegram first

---

## Need More Help?

See full guide: `TELEGRAM_TESTING_GUIDE.md`
