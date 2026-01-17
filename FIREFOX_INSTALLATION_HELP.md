# 🦊 Firefox Installation Troubleshooting

## Common Installation Issues & Solutions

### ❓ **What error are you seeing?**

---

## Issue 1: "This add-on could not be installed because it appears to be corrupt"

### **Cause:**
- Manifest.json syntax error
- Missing required files
- Invalid icon files

### **Solution:**
```bash
# Verify manifest
cd safari-monitor-extension-firefox
python3 -m json.tool manifest.json

# Check all files exist
ls manifest.json background.js content.js popup.html icons/icon128.png
```

**Status:** ✅ Our manifest is valid, all files exist

---

## Issue 2: "This add-on is not compatible with your version of Firefox"

### **Cause:**
Firefox version is older than 109 (Manifest V3 requires Firefox 109+)

### **Solution:**
Check your Firefox version:
1. Open Firefox
2. Type `about:support` in address bar
3. Look for "Version" in the first section

**Required:** Firefox 109 or higher

**If your version is older:**
- Update Firefox to latest version
- Or use the Chrome version of the extension instead

---

## Issue 3: "There was an error during installation"

### **Possible Causes:**

#### A. **Service Worker Not Supported**
Some Firefox versions have limited service worker support.

**Solution:** Try this alternative manifest configuration:

```json
"background": {
    "scripts": ["browser-polyfill.js", "background.js"]
}
```

Instead of:
```json
"background": {
    "service_worker": "background.js"
}
```

#### B. **Extension ID Conflict**
Another extension with the same ID is already installed.

**Solution:**
1. Go to `about:addons`
2. Look for "Safari Bookings Request Monitor"
3. Remove any existing versions
4. Try installing again

---

## Issue 4: "Manifest version 3 is not supported"

### **Cause:**
Your Firefox version is too old (< 109)

### **Solution:**
- Update Firefox to version 109 or higher
- **OR** use a Manifest V2 compatible version
- **OR** use the Chrome extension version

---

## Issue 5: Can't find manifest.json when loading

### **Cause:**
Selecting wrong file or folder

### **Correct Method:**
1. Go to `about:debugging#/runtime/this-firefox`
2. Click "Load Temporary Add-on..."
3. Navigate to `safari-monitor-extension-firefox` folder
4. Select the **`manifest.json`** file (not the folder!)
5. Click "Open"

**Important:** Must select the manifest.json FILE, not the directory.

---

## Issue 6: Extension loads but doesn't work

### **Possible Causes:**

#### A. **Browser Console Errors**
Check for JavaScript errors:
1. Go to `about:debugging#/runtime/this-firefox`
2. Find your extension
3. Click "Inspect"
4. Check Console tab for errors

#### B. **Permissions Not Granted**
1. Go to `about:addons`
2. Click on the extension
3. Click "Permissions" tab
4. Ensure all permissions are granted

#### C. **Wrong Website**
Extension only works on:
```
https://operators.safaribookings.com/requests*
```

---

## Issue 7: "Reading manifest: Error processing background"

### **Cause:**
Firefox has stricter service worker requirements than Chrome

### **Solution:**
Let's try a Firefox-optimized background script approach:

**Option A:** Use background scripts array (older but more compatible)
```json
"background": {
    "scripts": ["browser-polyfill.js", "background.js"]
}
```

**Option B:** Ensure service worker is MV3 compliant
- Our current implementation should work on Firefox 109+

---

## Quick Diagnostic

Run through this checklist:

### **Environment Check:**
- [ ] Firefox version 109 or higher
- [ ] `about:debugging#/runtime/this-firefox` page opens
- [ ] "Load Temporary Add-on" button is visible

### **File Check:**
- [ ] manifest.json exists and is valid JSON
- [ ] background.js exists
- [ ] browser-polyfill.js exists
- [ ] All icon files exist (icon16.png, icon48.png, icon128.png)

### **Installation Steps:**
- [ ] Clicked "Load Temporary Add-on"
- [ ] Selected manifest.json file (not folder)
- [ ] Clicked "Open"

### **Post-Installation:**
- [ ] Extension appears in extension list
- [ ] No red error messages
- [ ] Extension icon visible in toolbar

---

## Alternative: Use Chrome Version

If Firefox installation continues to fail, you can:

1. **Use Firefox's Chrome extension compatibility:**
   - Some Chromium extensions work in Firefox Developer Edition
   
2. **Use Chrome/Chromium instead:**
   - Install Chromium, Brave, or Chrome
   - Use the `safari-monitor-extension` folder
   - Full compatibility guaranteed

3. **Wait for Firefox Manifest V3 Maturity:**
   - Firefox's MV3 support is relatively new (as of v109)
   - Some features may not be fully stable yet

---

## Getting Help

### **When reporting issues, please provide:**

1. **Firefox Version:**
   - Go to `about:support`
   - Copy the version number

2. **Error Message:**
   - Exact error text shown
   - Screenshot if possible

3. **Browser Console:**
   - Open `about:debugging#/runtime/this-firefox`
   - Click "Inspect" on the extension
   - Copy any error messages from Console

4. **Installation Method:**
   - Temporary add-on or permanent?
   - Which file did you select?

---

## Manual Fix Attempts

### **Try Alternative Manifest (Firefox-Specific):**

If service worker approach fails, try this:

1. **Backup current manifest:**
   ```bash
   cp manifest.json manifest.json.backup
   ```

2. **Edit manifest.json:**
   
   Change this:
   ```json
   "background": {
       "service_worker": "background.js"
   }
   ```
   
   To this:
   ```json
   "background": {
       "scripts": ["browser-polyfill.js", "background.js"],
       "type": "module"
   }
   ```

3. **Try loading again**

---

## Known Firefox Limitations

### **Manifest V3 in Firefox:**
- Service worker support added in Firefox 109
- Some features may be unstable in early versions (109-115)
- Recommended: Firefox 115+ (ESR) or latest stable

### **Differences from Chrome:**
- Service worker lifecycle differs
- Some APIs have subtle behavior differences
- Browser polyfill helps but doesn't cover everything

---

## Success Indicators

### **Extension Loaded Successfully:**
✅ Extension appears in list with green "Inspect" button  
✅ No red error messages  
✅ Extension icon visible in toolbar  
✅ Can open popup by clicking icon  

### **Extension Working:**
✅ Navigate to safaribookings.com/requests  
✅ Console shows: "Content script loaded (Firefox Edition)"  
✅ Can start/stop monitoring  
✅ Badge updates  

---

## Still Having Issues?

Please provide:
1. Firefox version number
2. Exact error message
3. Screenshot of the error
4. Browser console output

We can then provide specific guidance for your situation!
