# Quick Guide: Adding New Companies to Email Routing

## Simple 3-Step Process

### Step 1: Open the emailer file
Edit `safari-monitor-emailer.php` on your server (around line 24)

### Step 2: Add the company to the mapping

```php
$company_email_map = [
    'Ndutu Green Explorers' => ['arrabisglinda9@gmail.com'],
    'Baby Bird Tours and Safaris' => ['dumambakhairudin2025@gmail.com'],
    'Hyrax Safaris' => ['dumambakhairudin2025@gmail.com'],
    
    // ADD YOUR NEW COMPANY HERE:
    'Exact Company Name' => ['recipient@example.com'],
];
```

### Step 3: Save and upload
- Save the file
- Upload to your server
- Done! Changes take effect immediately

## Important Notes

⚠️ **Company name must match exactly** (case-sensitive):
- ✅ Correct: `'Ndutu Green Explorers'`
- ❌ Wrong: `'ndutu green explorers'`
- ❌ Wrong: `'Ndutu Green Explorer'` (missing 's')

💡 **Find the exact company name**:
1. Open browser console on Safari Bookings page
2. Look for: `Safari Monitor: Extracted company name: [Company Name]`
3. Copy that exact name

## Examples

### Single recipient:
```php
'Safari Adventures Ltd' => ['john@example.com'],
```

### Multiple recipients:
```php
'Safari Adventures Ltd' => [
    'john@example.com',
    'manager@example.com',
    'admin@example.com'
],
```

## Current Configuration

```php
// Master recipient (receives ALL notifications)
$master_recipient = 'kajackpiper@gmail.com';

// Company mappings
$company_email_map = [
    'Ndutu Green Explorers' => ['arrabisglinda9@gmail.com'],
    'Baby Bird Tours and Safaris' => ['dumambakhairudin2025@gmail.com'],
    'Hyrax Safaris' => ['dumambakhairudin2025@gmail.com'],
];
```

## Testing

After adding a company:
1. Visit Safari Bookings requests page
2. Find a request from that company
3. Check that the email was sent to correct recipients
4. Check the log: `safari-monitor-email.log`

---

**Need help?** See full documentation in `EMAIL_ROUTING_GUIDE.md`
