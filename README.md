# 🦊 Safari Bookings Request Monitor - Firefox Edition

## Firefox-Specific Extension

This is the **Firefox-optimized version** of the Safari Bookings Request Monitor extension.

---

## 🚀 Installation (Firefox)

### **Temporary Installation** (for development/testing):

1. Open Firefox and navigate to:
   ```
   about:debugging#/runtime/this-firefox
   ```

2. Click **"Load Temporary Add-on..."**

3. Browse to this directory and select **`manifest.json`**

4. Extension will load and appear in your toolbar

⚠️ **Note**: Temporary add-ons are removed when Firefox closes. You'll need to reload after each restart.

### **Permanent Installation** (requires signing):

For permanent installation, the extension must be signed by Mozilla:
- Visit https://addons.mozilla.org/developers/
- Submit the extension for signing
- Download the signed .xpi file

---

## ✨ Features

- ✅ Real-time request monitoring
- ✅ Desktop notifications
- ✅ Sound alerts
- ✅ Telegram integration
- ✅ Auto page refresh
- ✅ Customizable intervals
- ✅ Badge counter
- ✅ Settings persistence

---

## 🔧 Firefox-Specific Details

### **What's Different from Chrome Version:**

1. **Browser Polyfill Included**
   - `browser-polyfill.js` provides Chrome API compatibility
   - Loaded in all contexts (background, content, popup)

2. **Firefox Configuration**
   - `browser_specific_settings` in manifest.json
   - Extension ID: `safari-monitor@safaribookings.com`
   - Minimum Firefox version: 109

3. **No Offscreen API**
   - Chrome-specific `offscreen` permission removed
   - Not needed for current functionality

---

## 📋 Requirements

- **Firefox**: Version 109 or higher
- **Website Access**: operators.safaribookings.com
- **Permissions**: Notifications, Storage

---

## 🐛 Troubleshooting

### Extension Won't Load:
- Ensure Firefox version is 109+ (check `about:support`)
- Verify you selected `manifest.json` (not the folder)
- Check Browser Console (Ctrl+Shift+J) for errors

### No Notifications:
- Check Firefox Settings → Privacy & Security → Permissions → Notifications
- Grant permission when prompted
- Test with "Test Sound" in settings

### Console Shows Errors:
- Look for "Firefox Edition" in console messages to confirm correct version
- Check that browser-polyfill.js is loading successfully

---

## 🔄 Updates

To update after making changes:
1. Go to `about:debugging#/runtime/this-firefox`
2. Click **"Reload"** next to the extension
3. Changes take effect immediately

---

## 📚 Documentation

- See `../EXTENSION_VERSIONS.md` for Chrome vs Firefox comparison
- See parent directory README for general extension documentation

---

## ✅ Verification

You're running the Firefox version if you see:
- Console: "Background script loaded **(Firefox Edition)**"
- Manifest name: "Safari Bookings Request Monitor **(Firefox)**"
- browser-polyfill.js is loaded

---

**This is the Firefox-optimized version. For Chrome/Edge/Brave, use the `safari-monitor-extension` directory instead.**
