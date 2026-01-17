# Data Extraction Troubleshooting Guide

## Issue: Data Not Being Retrieved from Details Page

If you're seeing that data is not being retrieved from the individual enquiry pages (like `https://operators.safaribookings.com/requests/showenquiry?e=1030796&h=...`), this guide will help you diagnose and fix the problem.

## How the Extension Works

The extension follows this process:

1. **Monitor Main Page**: Watches `https://operators.safaribookings.com/requests`
2. **Extract Basic Info**: Gets customer name, email, reference number from the table rows
3. **Build Details URL**: Creates URL like `showenquiry?e={id}&h={hash}` using `data-enquiry-id` and `data-hash` attributes
4. **Fetch Details**: Makes an AJAX request to the details URL
5. **Parse HTML**: Extracts tour info, travelers, dates, client message, estimated value
6. **Send Notifications**: Combines all data and sends to Telegram/Email

## Common Issues

### Issue 1: Details URL Not Being Generated

**Symptoms:**
- No detailed information in notifications
- Console shows: "No detailsUrl" or doesn't attempt to fetch

**Causes:**
- The customer link in the table row is missing `data-enquiry-id` or `data-hash` attributes
- HTML structure of the requests table has changed

**Solution:**
1. Inspect the customer link in the requests table
2. Check if it has both `data-enquiry-id` and `data-hash` attributes
3. If missing, update the selector in `extractRequestData()` function (content.js line 477)

### Issue 2: Fetch Request Fails

**Symptoms:**
- Console shows: "Failed to fetch quote details: 401" or "403"
- HTML is not retrieved

**Causes:**
- Not logged in to Safari Bookings
- Session expired
- Permission issues

**Solution:**
1. Make sure you're logged in to Safari Bookings
2. Refresh the page
3. Check browser cookies are enabled

### Issue 3: Data Elements Not Found

**Symptoms:**
- Fetch succeeds (HTML received)
- But no data is extracted (missing tour, travelers, etc.)
- Console shows: "Extracted quote details: {}" (empty object)

**Causes:**
- Safari Bookings changed the HTML structure of the details page
- Selectors in `fetchQuoteDetails()` no longer match the page structure

**Solution:**
Update the selectors in `fetchQuoteDetails()` function (content.js lines 551-650):

Current selectors:
```javascript
// Tour
doc.querySelector('a[href*="safaribookings.com/tours/"]')

// Travelers
Array.from(doc.querySelectorAll('td')).find(td => td.textContent.includes('Travelers:'))

// Travel Date
Array.from(doc.querySelectorAll('td')).find(td => td.textContent.includes('Travel Date:'))

// Client Request
doc.querySelector('td.no-link[bgcolor="#fceec9"]')

// Estimated Value
doc.getElementById('value-and-cost')
```

## Diagnostic Tools

### Tool 1: Browser Console Test (Quick)

Run this diagnostic script to identify the issue:

1. Go to `https://operators.safaribookings.com/requests`
2. Open browser console (F12)
3. Copy and paste the contents of `tmp_rovodev_diagnose_data_extraction.js`
4. Press Enter
5. Review the output to see what's failing

### Tool 2: Manual Test (Detailed)

Open the test page: `tmp_rovodev_test_details_extraction.html`

This provides:
- Explanation of the extraction process
- Step-by-step testing instructions
- Common issues checklist

### Tool 3: Extension Console Logs

Watch the browser console while the extension runs:

1. Go to `about:debugging` → This Firefox
2. Click "Inspect" on Safari Monitor extension
3. Go to Console tab
4. Navigate to requests page
5. Look for these messages:

```
✅ Good signs:
Safari Monitor: Fetching quote details from: https://...
Safari Monitor: Quote details HTML received, length: [large number]
Safari Monitor: Extracted quote details: {tour: "...", travelers: "..."}

❌ Problem signs:
Safari Monitor: Failed to fetch quote details: 401
Safari Monitor: Quote details HTML received, length: 0
Safari Monitor: Extracted quote details: {} (empty)
```

## Fixing Selector Issues

If selectors need updating:

1. **Inspect the details page HTML**:
   - Open a details page manually
   - Right-click → Inspect Element
   - Find the data you need (tour, travelers, etc.)
   - Note the element's structure, classes, IDs

2. **Update the selector in content.js**:
   ```javascript
   // Example: If tour link changed
   // Old: doc.querySelector('a[href*="safaribookings.com/tours/"]')
   // New: doc.querySelector('.tour-name a')
   ```

3. **Test the change**:
   - Reload extension
   - Run diagnostic script
   - Check if data is now extracted

## Testing After Fixes

1. Reload the extension in Firefox (`about:debugging` → Reload)
2. Go to requests page
3. Wait for a new request (or refresh to simulate)
4. Check console for extraction logs
5. Verify notification includes all data fields

## File Locations

- Main extraction code: `safari-monitor-extension-firefox/content.js`
  - `extractRequestData()` - Line 423 (basic data from table)
  - `fetchQuoteDetails()` - Line 551 (detailed data from enquiry page)
- Diagnostic script: `tmp_rovodev_diagnose_data_extraction.js`
- Test page: `tmp_rovodev_test_details_extraction.html`

## Need Help?

If you've run the diagnostics and still have issues, provide:
1. Browser console output from the diagnostic script
2. A screenshot of the requests table row HTML
3. A screenshot of the details page HTML
4. Any error messages from the extension console
