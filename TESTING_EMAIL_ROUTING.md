# Testing Email Routing System

## Overview

This guide explains how to test the company-based email routing system to ensure it's working correctly before deploying to production.

## Test Tools Available

### 1. PHP Test Script (Server-Side)
**File**: `tmp_rovodev_test_email_routing.php`

Tests the routing logic without sending actual emails. Perfect for:
- Verifying routing configuration
- Testing before deployment
- Quick validation of changes

#### How to Use:

```bash
# From project root
php tmp_rovodev_test_email_routing.php
```

#### What It Tests:
- ✅ Ndutu Green Explorers → arrabisglinda9@gmail.com + kajackpiper@gmail.com
- ✅ Baby Bird Tours and Safaris → dumambakhairudin2025@gmail.com + kajackpiper@gmail.com
- ✅ Hyrax Safaris → dumambakhairudin2025@gmail.com + kajackpiper@gmail.com
- ✅ Unknown Company → kajackpiper@gmail.com (master only)
- ✅ Null Company → kajackpiper@gmail.com (master only)

#### Expected Output:

```
╔══════════════════════════════════════════════════════════════════════════════╗
║                    EMAIL ROUTING TEST SUITE                                  ║
╚══════════════════════════════════════════════════════════════════════════════╝

Configuration:
--------------------------------------------------------------------------------
Master Recipient (receives all):
  📧 kajackpiper@gmail.com

Company Email Mapping:
  • Ndutu Green Explorers
    → arrabisglinda9@gmail.com
  • Baby Bird Tours and Safaris
    → dumambakhairudin2025@gmail.com
  • Hyrax Safaris
    → dumambakhairudin2025@gmail.com

[TEST] Test 1: Ndutu Green Explorers
================================================================================
Company Name: Ndutu Green Explorers

Routing Decisions:
  • Company-specific: arrabisglinda9@gmail.com (for Ndutu Green Explorers)
  • Master: kajackpiper@gmail.com (receives all)

Recipients:
  📧 arrabisglinda9@gmail.com
  📧 kajackpiper@gmail.com

Validation:
  Expected: arrabisglinda9@gmail.com, kajackpiper@gmail.com
  Actual:   arrabisglinda9@gmail.com, kajackpiper@gmail.com
  ✅ PASS: Routing is correct!

...

================================================================================
Test Summary
================================================================================
Total Tests:  5
Passed:       5
Failed:       0
Pass Rate:    100%

🎉 ALL TESTS PASSED! 🎉
```

### 2. HTML Test Suite (Browser-Based)
**File**: `safari-monitor-extension-firefox/tmp_rovodev_test_email_routing.html`

Interactive web-based testing that actually sends test emails. Perfect for:
- End-to-end testing
- Verifying actual email delivery
- Debugging routing issues
- Testing after deployment

#### How to Use:

1. **Open the test file** in your browser:
   ```
   firefox safari-monitor-extension-firefox/tmp_rovodev_test_email_routing.html
   ```

2. **Configure settings**:
   - Enter your Email Gateway URL (e.g., `https://your-server.com/safari-monitor-emailer.php`)
   - Enter Secret Key (default: `pussylicking`)

3. **Run tests**:
   - **Test Single Company**: Select a company and click "🧪 Test Selected Company"
   - **Test All Companies**: Click "🚀 Run All Tests" to test all routing scenarios

#### Features:

- 📊 **Real-time statistics**: Shows pass/fail rates
- 🎯 **Visual results**: Color-coded test results
- 📧 **Email verification**: Actually sends test emails
- 🔍 **Detailed logging**: Shows routing decisions and recipients
- ✅ **Validation**: Compares actual vs expected routing

#### Test Cases:

1. **Ndutu Green Explorers**
   - Should send to: arrabisglinda9@gmail.com + kajackpiper@gmail.com

2. **Baby Bird Tours and Safaris**
   - Should send to: dumambakhairudin2025@gmail.com + kajackpiper@gmail.com

3. **Hyrax Safaris**
   - Should send to: dumambakhairudin2025@gmail.com + kajackpiper@gmail.com

4. **Unknown Company**
   - Should send to: kajackpiper@gmail.com only

5. **No Company (null)**
   - Should send to: kajackpiper@gmail.com only

## Testing Workflow

### Pre-Deployment Testing (Recommended)

```bash
# Step 1: Test routing logic locally (no emails sent)
php tmp_rovodev_test_email_routing.php

# Expected: All 5 tests should pass
# Output: 🎉 ALL TESTS PASSED! 🎉
```

### Post-Deployment Testing

1. **Upload files to server**:
   ```bash
   # Upload the modified safari-monitor-emailer.php
   scp safari-monitor-emailer.php user@server:/path/to/file/
   ```

2. **Test with HTML suite**:
   - Open `tmp_rovodev_test_email_routing.html`
   - Enter your server's gateway URL
   - Run all tests
   - Check that emails are received

3. **Verify in inbox**:
   - Check arrabisglinda9@gmail.com for Ndutu Green Explorers test
   - Check dumambakhairudin2025@gmail.com for Baby Bird and Hyrax tests
   - Check kajackpiper@gmail.com for all tests

### Live Testing with Extension

1. **Load extension** in Firefox

2. **Configure extension**:
   - Open diagnostic page
   - Set email gateway URL
   - Set secret key
   - Enable email notifications

3. **Test with actual Safari Bookings**:
   ```
   https://operators.safaribookings.com/requests?pt=today&st=all
   ```

4. **Monitor console**:
   ```javascript
   // Look for these messages:
   Safari Monitor: Extracted company name: Ndutu Green Explorers
   Safari Monitor (BG): ✅ Email sent successfully
   Safari Monitor (BG): Email routing: [...]
   Safari Monitor (BG): Sent to: [...]
   ```

5. **Check server logs**:
   ```bash
   tail -f safari-monitor-email.log
   
   # Expected output:
   2026-01-08 10:30:00 - Company: Ndutu Green Explorers - Sent to 2 recipient(s): arrabisglinda9@gmail.com, kajackpiper@gmail.com
   ```

## Validation Checklist

### ✅ Pre-Deployment Checklist

- [ ] PHP test script passes all 5 tests
- [ ] Configuration matches requirements:
  - [ ] Master recipient: kajackpiper@gmail.com
  - [ ] Ndutu Green Explorers → arrabisglinda9@gmail.com
  - [ ] Baby Bird Tours → dumambakhairudin2025@gmail.com
  - [ ] Hyrax Safaris → dumambakhairudin2025@gmail.com
- [ ] Secret key is configured
- [ ] Files are ready for upload

### ✅ Post-Deployment Checklist

- [ ] HTML test suite connects to server successfully
- [ ] Test emails are received by correct recipients
- [ ] All 5 test cases pass in HTML suite
- [ ] Server logs show correct routing decisions
- [ ] Extension can connect to email gateway
- [ ] Browser console shows no errors

### ✅ Live Testing Checklist

- [ ] Extension extracts company name correctly
- [ ] Emails are sent when new requests appear
- [ ] Correct recipients receive emails based on company
- [ ] Master recipient receives all emails
- [ ] Email content includes all required information
- [ ] No duplicate emails are sent

## Troubleshooting

### Problem: PHP Tests Fail

**Possible Causes**:
- Configuration mismatch
- Expected routing is incorrect
- Logic error in routing function

**Solution**:
```bash
# Run test with detailed output
php tmp_rovodev_test_email_routing.php

# Check the validation section for each test
# It will show expected vs actual recipients
```

### Problem: HTML Tests Can't Connect

**Possible Causes**:
- Wrong gateway URL
- Server not accessible
- CORS issues
- Secret key mismatch

**Solution**:
1. Verify gateway URL is correct
2. Check server is running and accessible
3. Verify CORS headers in PHP file:
   ```php
   header('Access-Control-Allow-Origin: *');
   ```
4. Check secret key matches in both files

### Problem: Emails Not Received

**Possible Causes**:
- PHP `mail()` function not configured
- Emails going to spam
- Wrong recipient addresses
- Server mail issues

**Solution**:
1. Check PHP mail configuration:
   ```bash
   php -i | grep mail
   ```
2. Check spam folders
3. Verify email addresses are correct
4. Check server mail logs:
   ```bash
   tail -f /var/log/mail.log
   ```

### Problem: Wrong Recipients Receiving Emails

**Possible Causes**:
- Company name mismatch (case-sensitive)
- Configuration error
- Company not in mapping

**Solution**:
1. Check exact company name in browser console:
   ```
   Safari Monitor: Extracted company name: [exact name]
   ```
2. Verify spelling in `$company_email_map`
3. Company names are case-sensitive - must match exactly

### Problem: Duplicate Emails

**Possible Causes**:
- Recipient listed multiple times in configuration
- Logic error allowing duplicates

**Solution**:
- The system has duplicate prevention built-in
- Check configuration for duplicate entries
- Review routing logic in `determineRecipients()`

## Test Results Interpretation

### ✅ Success Indicators

- **PHP Test**: All 5 tests pass (100% pass rate)
- **HTML Test**: All test cases show green checkmarks
- **Server Log**: Shows correct company names and recipients
- **Console Log**: No errors, shows routing info
- **Email Inbox**: Correct recipients receive test emails

### ❌ Failure Indicators

- **PHP Test**: Any test fails (<100% pass rate)
- **HTML Test**: Red error messages or routing mismatches
- **Server Log**: Missing entries or error messages
- **Console Log**: Error messages or warnings
- **Email Inbox**: Wrong recipients or missing emails

## Advanced Testing

### Test Multiple Recipients Per Company

Update configuration:
```php
$company_email_map = [
    'Test Company' => [
        'recipient1@example.com',
        'recipient2@example.com',
        'recipient3@example.com'
    ],
];
```

Run tests to verify all recipients receive emails.

### Test Default Recipient

Update configuration:
```php
$default_recipient = 'admin@example.com';
```

Test with unknown company - should go to default + master.

### Stress Testing

Send multiple test emails quickly to ensure:
- No rate limiting issues
- No duplicate prevention issues
- Server can handle load

### Production Monitoring

After deployment, monitor for:
- Email delivery rates
- Routing accuracy
- Server performance
- Error rates

## Best Practices

1. **Always test locally first** - Run PHP script before deploying
2. **Test in staging environment** - Use HTML suite on test server
3. **Verify before production** - Check all emails are received
4. **Monitor logs** - Watch `safari-monitor-email.log` for issues
5. **Document changes** - Note any configuration modifications
6. **Keep backups** - Save previous configuration before changes

## Cleanup

After testing is complete, you can remove test files:

```bash
# Remove PHP test script
rm tmp_rovodev_test_email_routing.php

# Remove HTML test suite (optional - keep for future testing)
# rm safari-monitor-extension-firefox/tmp_rovodev_test_email_routing.html
```

**Note**: The HTML test suite can be useful for ongoing testing, so consider keeping it.

## Quick Reference Commands

```bash
# Run PHP tests
php tmp_rovodev_test_email_routing.php

# Check server logs
tail -f safari-monitor-email.log

# Test specific company (using curl)
curl -X POST https://your-server.com/safari-monitor-emailer.php \
  -H "Content-Type: application/json" \
  -d '{
    "secret": "pussylicking",
    "subject": "Test Email",
    "message": "Test message",
    "companyName": "Ndutu Green Explorers"
  }'

# View full PHP mail configuration
php -i | grep -A 20 mail
```

## Support

If tests fail or you encounter issues:

1. Check this documentation for troubleshooting steps
2. Review browser console for errors
3. Check server logs for detailed error messages
4. Verify configuration matches expected values
5. Run PHP test script to isolate routing logic issues

---

**Last Updated**: 2026-01-08  
**Test Tools Version**: 1.0.0  
**Status**: ✅ All tests passing
