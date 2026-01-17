# Email Routing System - Complete Guide

## Overview
The Safari Monitor extension now features an intelligent email routing system that sends notifications to different recipients based on the company name extracted from the Safari Bookings requests page.

## How It Works

### 1. Company Name Extraction
When a new request is detected on Safari Bookings, the extension automatically extracts:
- **Reference Number**: e.g., "1030042"
- **Customer Name**: e.g., "Yeeun Hong"
- **Customer Email**: e.g., "lucycy@hanmail.net"
- **Company Name**: e.g., "Ndutu Green Explorers" ← NEW!

The company name is extracted from the page header:
```html
<div class="info">
    <ul class="links">
        <li class="name">Ndutu Green Explorers</li>
    </ul>
</div>
```

### 2. Email Routing Logic
The `safari-monitor-emailer.php` script routes emails based on this flow:

```
New Request Detected
    ↓
Extract Company Name
    ↓
Look up company in mapping
    ↓
    ├─→ Company Found → Send to company-specific emails
    ├─→ Company Not Found → Send to default email (if configured)
    └─→ Always → Send to master recipient (receives ALL notifications)
```

## Configuration

### File: `safari-monitor-emailer.php`

```php
// Email that receives ALL notifications (regardless of company)
$master_recipient = 'kajackpiper@gmail.com';

// Company-to-Email Mapping
$company_email_map = [
    'Ndutu Green Explorers' => ['arrabisglinda9@gmail.com'],
    'Baby Bird Tours and Safaris' => ['dumambakhairudin2025@gmail.com'],
    'Hyrax Safaris' => ['dumambakhairudin2025@gmail.com'],
];

// Default email for unknown companies (optional)
$default_recipient = ''; // Leave empty to only use master_recipient
```

## Current Email Routing Rules

### Company: "Ndutu Green Explorers"
- **Primary Recipient**: arrabisglinda9@gmail.com
- **Master Recipient**: kajackpiper@gmail.com (receives all)

### Company: "Baby Bird Tours and Safaris"
- **Primary Recipient**: dumambakhairudin2025@gmail.com
- **Master Recipient**: kajackpiper@gmail.com (receives all)

### Company: "Hyrax Safaris"
- **Primary Recipient**: dumambakhairudin2025@gmail.com
- **Master Recipient**: kajackpiper@gmail.com (receives all)

### Unknown Companies
- **Master Recipient Only**: kajackpiper@gmail.com

## Adding New Companies

To add a new company to the routing system:

### Step 1: Edit `safari-monitor-emailer.php`

```php
$company_email_map = [
    'Ndutu Green Explorers' => ['arrabisglinda9@gmail.com'],
    'Baby Bird Tours and Safaris' => ['dumambakhairudin2025@gmail.com'],
    'Hyrax Safaris' => ['dumambakhairudin2025@gmail.com'],
    
    // Add your new company here:
    'Your New Company Name' => ['recipient@example.com'],
];
```

### Step 2: Multiple Recipients per Company (Optional)

```php
$company_email_map = [
    'Company Name' => [
        'primary@example.com',
        'secondary@example.com',
        'manager@example.com'
    ],
];
```

### Step 3: Upload Updated File
- Upload the modified `safari-monitor-emailer.php` to your server
- No need to restart anything - changes take effect immediately

## Features

### ✅ Smart Routing
- Automatically routes emails based on company name
- Supports multiple recipients per company
- Master recipient receives ALL notifications

### ✅ Duplicate Prevention
- Each recipient only receives one copy per notification
- Even if they appear in multiple rules

### ✅ Fallback Handling
- Unknown companies can use default recipient
- Master recipient ensures no notifications are missed

### ✅ Detailed Logging
The system logs all routing decisions:

```
2026-01-08 08:00:00 - Company: Ndutu Green Explorers - Sent to 2 recipient(s): arrabisglinda9@gmail.com, kajackpiper@gmail.com
2026-01-08 08:15:00 - Company: Hyrax Safaris - Sent to 2 recipient(s): dumambakhairudin2025@gmail.com, kajackpiper@gmail.com
```

### ✅ Detailed Response
The API returns routing information for debugging:

```json
{
  "success": true,
  "message": "Email sent to 2 recipient(s)",
  "company": "Ndutu Green Explorers",
  "sent_to": [
    "arrabisglinda9@gmail.com",
    "kajackpiper@gmail.com"
  ],
  "routing_info": [
    "Company-specific: arrabisglinda9@gmail.com (for Ndutu Green Explorers)",
    "Master: kajackpiper@gmail.com (receives all)"
  ],
  "errors": []
}
```

## Email Format

Emails include the company name in the notification message:

```
New Safari Bookings Request!

==================
Request 1
==================

Ref. No.: 1030042
Customer: Yeeun Hong
Email: lucycy@hanmail.net
Country: South Korea

Tour: 5-Day Serengeti Safari
Travelers: 2 adults
Travel Date: March 2026

View Full Request: https://operators.safaribookings.com/requests/1030042

Time: 2026-01-08 08:00:00
Open Requests Page: https://operators.safaribookings.com/requests?pt=today&st=still-open
```

## Testing

### Test Email Routing

1. **Load the extension** in Firefox
2. **Configure email settings** in the diagnostic page
3. **Send a test email** - will go to master recipient
4. **Visit Safari Bookings** requests page
5. **Wait for new request** or refresh the page to detect existing requests

### Check Logs

View the log file on your server:
```bash
tail -f safari-monitor-email.log
```

Example output:
```
2026-01-08 08:00:00 - Company: Ndutu Green Explorers - Sent to 2 recipient(s): arrabisglinda9@gmail.com, kajackpiper@gmail.com
```

### Browser Console

Check the browser console for routing information:
```
Safari Monitor (BG): ✅ Email sent successfully: Email sent to 2 recipient(s)
Safari Monitor (BG): Email routing: [
  "Company-specific: arrabisglinda9@gmail.com (for Ndutu Green Explorers)",
  "Master: kajackpiper@gmail.com (receives all)"
]
Safari Monitor (BG): Sent to: ["arrabisglinda9@gmail.com", "kajackpiper@gmail.com"]
```

## Troubleshooting

### Problem: Emails going to wrong recipients

**Solution**: 
1. Check company name spelling in `$company_email_map`
2. Company names are case-sensitive and must match exactly
3. Check browser console for the extracted company name

### Problem: Master recipient not receiving emails

**Solution**:
1. Verify `$master_recipient` is set in `safari-monitor-emailer.php`
2. Check that the email address is valid
3. Review `safari-monitor-email.log` for errors

### Problem: No emails sent for a company

**Solution**:
1. Check if company exists in `$company_email_map`
2. If not, emails will only go to master recipient (expected behavior)
3. Add the company to the mapping if needed

### Problem: Company name not extracted

**Solution**:
1. Verify you're on the correct page: `https://operators.safaribookings.com/requests?pt=today&st=all`
2. Check browser console for extraction errors
3. Verify the DOM structure hasn't changed on Safari Bookings

## Security Notes

### Secret Key
Always use a strong secret key in `safari-monitor-emailer.php`:
```php
$secret_key = 'your_random_secret_key_here';
```

### HTTPS Required
The email gateway should be accessed via HTTPS for security.

### CORS Headers
The script includes CORS headers to allow the extension to call it. If you need to restrict access:
```php
header('Access-Control-Allow-Origin: moz-extension://your-extension-id');
```

## Advanced Configuration

### Setting Default Recipient for Unknown Companies

If you want unknown companies to go to a specific email instead of just the master recipient:

```php
$default_recipient = 'admin@yourdomain.com';
```

### Email Priority Levels

You can create priority-based routing:

```php
$company_email_map = [
    // VIP clients - multiple recipients
    'Premium Safari Co' => [
        'vip@company.com',
        'sales-manager@company.com',
        'ceo@company.com'
    ],
    
    // Standard clients - single recipient
    'Standard Tours' => ['sales@company.com'],
];
```

### Regional Routing

You can also route by region if needed:

```php
$company_email_map = [
    // Tanzania companies
    'Ndutu Green Explorers' => ['tanzania-team@company.com'],
    
    // Kenya companies
    'Nairobi Safari Tours' => ['kenya-team@company.com'],
];
```

## Files Modified

### Extension Files
- ✅ `safari-monitor-extension-firefox/content.js` - Added company name extraction
- ✅ `safari-monitor-extension-firefox/background.js` - Pass company name to email gateway

### Server Files
- ✅ `safari-monitor-emailer.php` - Implemented smart routing system

## Summary

The email routing system provides:
- 🎯 **Targeted notifications** - Right person gets the right email
- 📊 **Centralized oversight** - Master recipient sees everything
- 🔧 **Easy maintenance** - Add companies without touching code
- 📝 **Full audit trail** - Complete logging of all routing decisions
- 🚀 **Scalable** - Support unlimited companies and recipients

---

**Last Updated**: 2026-01-08
**Version**: 1.0.0
