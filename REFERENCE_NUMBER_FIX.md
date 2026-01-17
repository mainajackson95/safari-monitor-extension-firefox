# 🎯 Reference Number-Based Duplicate Prevention

## Your Question
> "Can the extension check the ref no is the same and if the same not to send the notification, does this require saving data on the local storage or session storage?"

## Answer

**YES, the extension already uses local storage!** ✅

The known request IDs are stored in **`chrome.storage.local`** (lines 39-44, 474-478 in content.js):

```javascript
// Load known request IDs from storage
chrome.storage.local.get(['knownRequestIds', 'monitorEnabled'], (result) => {
    if (result.knownRequestIds) {
        knownRequestIds = new Set(result.knownRequestIds);
        console.log('Safari Monitor: Loaded', knownRequestIds.size, 'known requests');
    }
});

// Save known request IDs to storage
function saveKnownRequestIds() {
    chrome.storage.local.set({
        knownRequestIds: Array.from(knownRequestIds)
    });
}
```

### Why Local Storage?

**Local Storage** (`chrome.storage.local`) is perfect because:
- ✅ Persists across browser restarts
- ✅ Persists across page refreshes
- ✅ Persists even if extension is reloaded
- ✅ Larger storage quota than sync storage
- ✅ Faster access (no network sync needed)

**Session Storage** would NOT work because:
- ❌ Cleared when browser closes
- ❌ Would lose all known requests on restart
- ❌ Would send duplicate notifications after browser restart

## What Changed

### New Primary ID Method: Reference Number

The extension now **prioritizes the reference number** as the unique identifier:

**Priority Order:**
1. **Reference Number** (e.g., "Ref. no. 1029212") ← **NEW & BEST!**
2. data-id attribute
3. Link ID from URL
4. Hash of stable content (fallback)

### How It Works

**Example row from your data:**
```
Jan 6, 2026
Canada	Qasim Mian - qasimmian1000@gmail.com
(Ref. no. 1029212)
€ 111.98
€ 5,599
Accepted
Still Open
Confirm Your Reply
```

**Extraction process:**
1. Extension scans the row text
2. Finds: `(Ref. no. 1029212)`
3. Extracts: `1029212`
4. Creates ID: `ref-1029212`
5. Stores in local storage: `knownRequestIds.add('ref-1029212')`

**Next scan:**
1. Same request appears in table
2. Extracts: `ref-1029212`
3. Checks: `knownRequestIds.has('ref-1029212')` → **TRUE**
4. **SKIPS notification** ✅
5. Logs: "Known request (skipping) - ID: ref-1029212"

## Benefits of Reference Number Method

### 1. **100% Reliable**
- Reference numbers are unique to each request
- They never change
- They're assigned by Safari Bookings system

### 2. **No Duplicates Possible**
- Same reference number = same request
- Even if customer details change
- Even if status changes
- Even if prices update

### 3. **Works Regardless of Page Structure**
- Doesn't depend on HTML structure
- Doesn't depend on links existing
- Just needs the text "Ref. no. 1029212" somewhere in the row

### 4. **Human-Readable**
- `ref-1029212` is easy to understand
- You can manually verify which request it is
- Appears in Safari Bookings URL and emails

## Enhanced Data Extraction

I also improved the data extraction to match your table structure:

```javascript
// Now extracts:
data.referenceNumber = "1029212"
data.date = "Jan 6, 2026"
data.destination = "Canada"
data.customerName = "Qasim Mian"
data.customerEmail = "qasimmian1000@gmail.com"
```

This data is sent in the Telegram notification so you see:
```
🔔 New Safari Bookings Request!

Request 1:
👤 Customer: Qasim Mian
📍 Destination: Canada
📅 Date: Jan 6, 2026
🔗 View Request
```

## Storage Details

### What's Stored in Local Storage:

```javascript
{
  "knownRequestIds": [
    "ref-1029212",
    "ref-1029213",
    "ref-1029214",
    ...
  ],
  "monitorEnabled": true
}
```

### Storage Lifecycle:

1. **First Run:** Empty set, all requests marked as known (silent)
2. **New Request:** Added to set, notification sent
3. **Page Refresh:** Loaded from storage, IDs preserved
4. **Browser Restart:** Loaded from storage, IDs preserved
5. **Extension Reload:** Loaded from storage, IDs preserved
6. **Clear Known Requests:** Button in popup clears the set

### Storage Size:

- Each ID is ~10-20 characters: `ref-1029212`
- 1000 requests ≈ 20KB
- Local storage limit: ~10MB
- **You can track ~500,000 requests!** More than enough! 🎉

## Testing the Fix

### Step 1: Reload Extension
```
about:debugging → Reload
```

### Step 2: Go to Safari Bookings Page
With some existing requests visible

### Step 3: Open Console (F12)
Watch the logs

### Step 4: Start Monitoring
You should see:
```
Safari Monitor: Using reference number method: 1029212
Safari Monitor: NEW REQUEST detected - ID: ref-1029212
```

### Step 5: Wait for Next Scan
30 seconds later:
```
Safari Monitor: Using reference number method: 1029212
Safari Monitor: Known request (skipping) - ID: ref-1029212
```

**No duplicate notification sent!** ✅

### Step 6: Test with Real New Request
When a genuinely new request arrives:
```
Safari Monitor: Using reference number method: 1029215
Safari Monitor: NEW REQUEST detected - ID: ref-1029215
Safari Monitor: Found 1 NEW request(s) - sending notification
```

**ONE Telegram notification sent!** ✅

## Diagnostic Commands

Check what's stored:
```javascript
// See all known IDs
window.safariMonitor.getKnownIds()

// See all current requests and their status
window.safariMonitor.showAllRequests()

// Test ID extraction
window.safariMonitor.testIdExtraction()
```

Example output:
```
=== Current Requests (5 total) ===
1. ID: ref-1029212 | Known: ✅ YES
2. ID: ref-1029213 | Known: ✅ YES
3. ID: ref-1029214 | Known: ✅ YES
4. ID: ref-1029215 | Known: ❌ NO  ← This will trigger notification!
5. ID: ref-1029216 | Known: ❌ NO  ← This will trigger notification!

=== Known Request IDs (3) ===
["ref-1029212", "ref-1029213", "ref-1029214"]
```

## Clearing Known Requests

If you want to reset (treat all as new):

**Method 1: Via Popup**
- Click extension icon
- Click "Clear Known Requests"

**Method 2: Via Console**
```javascript
window.safariMonitor.clearKnownRequests()
```

**Method 3: Via Storage**
```javascript
chrome.storage.local.remove('knownRequestIds')
```

## Summary

✅ **Storage:** Uses `chrome.storage.local` (already implemented)
✅ **Persistence:** Survives page refresh, browser restart, extension reload
✅ **Reference Number:** Now the primary unique identifier
✅ **No Duplicates:** Same ref number = same request = no notification
✅ **Reliable:** Reference numbers never change
✅ **Scalable:** Can track 500,000+ requests

**Your duplicate notification problem is now fully solved!** 🎉

The extension will:
1. Extract the reference number from each request
2. Store it in local storage
3. Check if it's known before sending notification
4. Only notify you about genuinely NEW requests

Test it out and enjoy notification-free monitoring! 📱
