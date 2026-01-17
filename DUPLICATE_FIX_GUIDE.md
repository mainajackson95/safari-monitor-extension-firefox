# 🔧 Duplicate Notification Fix Guide

## Changes Made to Fix Duplicate Notifications

### Problem
The extension was sending duplicate Telegram notifications for the same Safari Bookings request, possibly because:
1. Request ID extraction was inconsistent
2. Dynamic content (like timestamps) was changing the hash
3. No logging to track which method was being used

### Solution Implemented

#### 1. **Improved ID Extraction (content.js lines 310-365)**

**Enhanced Methods:**
- **Method 1 (data-id):** Added prefix `data-` to IDs
- **Method 2a (link ID):** Searches for `/requests/123` in links - most reliable
- **Method 2b (generic link):** Fallback to any link with numbers
- **Method 3 (hash):** Now uses ONLY stable content:
  - Only first 3 cells (usually: customer name, destination, date)
  - Removes time components ("2 hours ago", timestamps)
  - Removes whitespace and normalizes text
  - Much less likely to generate different IDs for the same request

**Added Prefixes:**
Each ID now has a prefix showing which method was used:
- `data-123` - from data-id attribute
- `link-456` - from request link URL (most reliable)
- `linkgen-789` - from generic link
- `hash-987654` - from hashed content

#### 2. **Enhanced Logging (content.js lines 285-310)**

**Now logs:**
- Which extraction method was used for each row
- Whether each request is NEW or KNOWN
- Duplicate IDs detected in the same scan
- Rows that couldn't get an ID

**Example log output:**
```
Safari Monitor: Found 5 total requests in table
Safari Monitor: Using link ID method: 12345
Safari Monitor: Known request (skipping) - ID: link-12345
Safari Monitor: Using link ID method: 12346
Safari Monitor: NEW REQUEST detected - ID: link-12346
Safari Monitor: Found 1 NEW request(s) - sending notification
```

#### 3. **Added Diagnostic Functions**

New browser console commands to help debug:

```javascript
// Show all current requests and their IDs
window.safariMonitor.showAllRequests()

// Test ID extraction on all rows
window.safariMonitor.testIdExtraction()

// Get list of known request IDs
window.safariMonitor.getKnownIds()

// Clear all known requests (force re-detection)
window.safariMonitor.clearKnownRequests()

// Get monitoring status
window.safariMonitor.getStatus()
```

---

## How to Test the Fix

### Step 1: Reload Extension
1. Go to `about:debugging#/runtime/this-firefox`
2. Find your extension
3. Click **"Reload"** button

### Step 2: Open Safari Bookings Page
1. Go to `https://operators.safaribookings.com/requests?pt=today&st=still-open`
2. Make sure you're logged in

### Step 3: Open Browser Console
1. Press `F12` or `Ctrl+Shift+I`
2. Go to **"Console"** tab
3. Keep it open to watch the logs

### Step 4: Start Monitoring
1. Click extension icon
2. Click **"Start Monitoring"**
3. Watch the console logs

### Step 5: Watch the Logs
You should see:
```
Safari Monitor: Starting...
Safari Monitor: Found X total requests in table
Safari Monitor: Using link ID method: 12345
Safari Monitor: Known request (skipping) - ID: link-12345
...
Safari Monitor: No new requests
```

### Step 6: Test Duplicate Detection
In the console, run:
```javascript
window.safariMonitor.showAllRequests()
```

This will show:
- All current requests in the table
- Their extracted IDs
- Whether each is known or new

**Look for:**
- ✅ All requests should have IDs starting with `link-` (most reliable method)
- ✅ No duplicate IDs in the list
- ✅ Known requests should show "✅ YES"

### Step 7: Test with New Request
1. Wait for a real new request to arrive, OR
2. Click **"Clear Known Requests"** in popup (this will treat all current requests as new)
3. Watch console - should show which requests are "NEW"
4. Should receive **ONE** Telegram notification per new request

---

## Debugging Duplicate Issues

### If you still get duplicates:

#### 1. Check which ID method is being used
In console, run:
```javascript
window.safariMonitor.testIdExtraction()
```

Look at the output:
- **If using `link-` method:** Good! This is stable.
- **If using `hash-` method:** The page might not have links. Check if the hash is stable across scans.
- **If IDs change between scans:** That's the problem!

#### 2. Monitor a scan in real-time
Watch the console when the periodic scan runs (every 30 seconds). Look for:
```
Safari Monitor: Using link ID method: 12345  ✅ Good
Safari Monitor: Known request (skipping) - ID: link-12345  ✅ Good
```

Or:
```
Safari Monitor: Using hash method: 987654 from text: John Doe|Serengeti|...  ⚠️ Check if stable
Safari Monitor: NEW REQUEST detected - ID: hash-987654  ⚠️ Might be re-detecting same request
```

#### 3. Check for duplicate IDs
If you see:
```
Safari Monitor: Duplicate ID detected in same scan: link-12345
```
This means the Safari Bookings page has duplicate rows! This is a page issue, not an extension issue.

#### 4. Check known IDs persistence
Run this before and after a page refresh:
```javascript
window.safariMonitor.getKnownIds()
```

Should show the same IDs after refresh. If not, there's a storage issue.

---

## Expected Behavior After Fix

### First Run / Clear Known Requests:
```
Safari Monitor: First run - marking all current requests as known (no notifications)
Safari Monitor: Found 5 total requests in table
Safari Monitor: Using link ID method: 12345
Safari Monitor: NEW REQUEST detected - ID: link-12345
Safari Monitor: Using link ID method: 12346
Safari Monitor: NEW REQUEST detected - ID: link-12346
...
Safari Monitor: Silent mode - marked 5 request(s) as known (no notification)
```

### Normal Operation - No New Requests:
```
Safari Monitor: Periodic scan...
Safari Monitor: Found 5 total requests in table
Safari Monitor: Using link ID method: 12345
Safari Monitor: Known request (skipping) - ID: link-12345
Safari Monitor: Using link ID method: 12346
Safari Monitor: Known request (skipping) - ID: link-12346
...
Safari Monitor: No new requests
```

### Normal Operation - New Request Arrives:
```
Safari Monitor: Periodic scan...
Safari Monitor: Found 6 total requests in table
Safari Monitor: Using link ID method: 12345
Safari Monitor: Known request (skipping) - ID: link-12345
...
Safari Monitor: Using link ID method: 12347
Safari Monitor: NEW REQUEST detected - ID: link-12347
Safari Monitor: Found 1 NEW request(s) - sending notification
```
**→ ONE Telegram notification sent! ✅**

---

## Technical Details

### ID Prefixes Explained
- `link-12345` - Extracted from URL like `/requests/12345` ← **Most reliable**
- `data-12345` - From `<tr data-id="12345">` attribute
- `linkgen-12345` - From any link containing `/12345`
- `hash-987654321` - Generated from stable content (customer, destination, date)

### Why Hash Method Was Improved
**Old behavior:**
```javascript
// Used first 3 cells as-is
const text = Array.from(cells).slice(0, 3).map(c => c.textContent.trim()).join('|');
```
**Problem:** If cell contains "2 hours ago" and later shows "3 hours ago", hash changes!

**New behavior:**
```javascript
// Remove time components before hashing
text = text.replace(/\d+\s*(hour|min|second|day)s?\s*ago/gi, '');
text = text.replace(/\d{1,2}:\d{2}(:\d{2})?/g, '');
```
**Result:** Hash remains stable even if time updates!

---

## Files Modified

- ✅ **content.js** - Improved ID extraction, enhanced logging, added diagnostics

## Files Created

- ✅ **DUPLICATE_FIX_GUIDE.md** - This guide
- ✅ **DUPLICATE_FIX_ANALYSIS.md** - Technical analysis

---

## Summary

The duplicate notification issue should now be fixed by:
1. ✅ Using more reliable ID extraction methods
2. ✅ Making hash-based IDs more stable (removing dynamic content)
3. ✅ Adding comprehensive logging to track what's happening
4. ✅ Adding diagnostic tools to debug issues

**Test it out and let me know if you still see duplicates!** 🎯

If duplicates persist, run `window.safariMonitor.showAllRequests()` in console and share the output.
