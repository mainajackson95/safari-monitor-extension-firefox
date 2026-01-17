# Telegram Markdown Parsing Error Fix

## Problem
The extension was encountering Telegram API errors:
```
Bad Request: can't parse entities: Can't find end of the entity starting at byte offset...
```

## Root Cause
The Telegram message was using Markdown formatting (`parse_mode: 'Markdown'`) but user-generated content (customer names, tour details, client messages, etc.) contained special Markdown characters that weren't escaped.

Special characters in Telegram Markdown that need escaping:
- `_` (underscore) - used for italic
- `*` (asterisk) - used for bold
- `[` `]` (square brackets) - used for links
- `(` `)` (parentheses) - used for link URLs
- `~` (tilde) - used for strikethrough
- `` ` `` (backtick) - used for code
- `>` (greater than) - used for quotes
- `#` `+` `-` `=` `|` `{` `}` `.` `!` - various formatting

## Solution
Added an `escapeTelegramMarkdown()` function that escapes all special Markdown characters before including user-generated content in the message.

### Changes Made

1. **Added escape function** (line 225-230):
```javascript
function escapeTelegramMarkdown(text) {
    if (!text) return '';
    // Escape special Markdown characters
    return text.toString().replace(/([_*\[\]()~`>#+\-=|{}.!\\])/g, '\\$1');
}
```

2. **Applied escaping to all user-generated content**:
   - Reference numbers
   - Customer names
   - Customer emails
   - Country names
   - Tour names and URLs
   - Traveler counts
   - Travel dates
   - Estimated values
   - Client request messages
   - Request links
   - Timestamps

3. **Escaped literal special characters in static text**:
   - `Ref. No.:` → `Ref\. No\.:`
   - `(flexible)` → `\(flexible\)`
   - `...and` → `\.\.\.and`

## Testing
After reloading the extension, Telegram notifications should now work without parsing errors, even when user data contains special characters like:
- Parentheses in tour descriptions
- Periods in names and messages
- Underscores in emails
- Hyphens and other punctuation

## Files Modified
- `safari-monitor-extension-firefox/background.js`

## How to Apply
1. Save the changes to `background.js`
2. Go to Firefox → `about:debugging`
3. Click "Reload" on the Safari Monitor extension
4. Test with new booking requests

The fix ensures all special characters are properly escaped while preserving the Markdown formatting for the message structure.
