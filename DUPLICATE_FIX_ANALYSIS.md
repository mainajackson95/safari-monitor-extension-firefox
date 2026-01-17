# Duplicate Notification Issue - Analysis

## Problem Description
Extension sends duplicate Telegram notifications for the same Safari Bookings request.

## Current ID Extraction Methods (content.js lines 312-336)

The extension tries 3 methods to identify unique requests:

### Method 1: data-id attribute
```javascript
if (row.dataset.id) {
    return row.dataset.id;
}
```
**Issue:** Safari Bookings may not have this attribute.

### Method 2: ID from URL link
```javascript
const link = row.querySelector('a[href*="/requests/"]');
if (link) {
    const match = link.href.match(/\/requests\/(\d+)/);
    if (match) {
        return match[1];
    }
}
```
**Best method** - uses the actual request ID from the link URL.

### Method 3: Hash of first 3 cells (fallback)
```javascript
const cells = row.querySelectorAll('td');
if (cells.length > 0) {
    const text = Array.from(cells).slice(0, 3).map(c => c.textContent.trim()).join('|');
    return hashCode(text).toString();
}
```
**Issue:** If cell content changes (e.g., time updates, status changes), the hash changes, making it look like a new request!

## Potential Causes of Duplicates

1. **Method 3 is being used** - If there's no link in the row, it falls back to hashing cell content
2. **Cell content changes** - Time fields, status fields, or other dynamic content causes hash to change
3. **Page refresh clears detection** - Known IDs might be lost on refresh
4. **Multiple rows for same request** - Page might have duplicate rows

## Solution Strategy

1. **Improve logging** - Track which method is used and what IDs are generated
2. **Make Method 2 more robust** - Try multiple selectors to find the request link
3. **Improve Method 3** - Use only stable fields (customer name, date) for hashing
4. **Add persistence check** - Ensure known IDs survive page refresh
5. **Add diagnostic tool** - Show current requests and their IDs
