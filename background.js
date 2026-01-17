/**
 * Safari Bookings Request Monitor - Background Script (Firefox Edition)
 * Handles notifications and persistent state
 */

// Polyfill is loaded via manifest.json scripts array
console.log('Safari Monitor: Background script loaded (Firefox Edition)');

// Load configuration
let config = {
    telegram: { enabled: false, botToken: '', chatId: '' },
    email: { enabled: false, gatewayUrl: '', secretKey: '' },
    notifications: { sound: true, desktop: true, telegram: true, email: true },
    sound: { enabled: true, volume: 0.8, frequency: 800, duration: 500 }
};

// Load config from storage
chrome.storage.sync.get(['extensionConfig'], (result) => {
    if (result.extensionConfig) {
        config = { ...config, ...result.extensionConfig };
        console.log('Safari Monitor: Config loaded', config);
    }
});

/**
 * Listen for messages from content script
 */
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('Safari Monitor (BG): Received message:', request.action);
    
    switch (request.action) {
        case 'newRequestsFound':
            handleNewRequests(request.requests, request.count);
            sendResponse({ success: true });
            break;
            
        case 'monitoringStarted':
            updateBadge('ON', '#4CAF50');
            sendResponse({ success: true });
            break;
            
        case 'monitoringStopped':
            updateBadge('OFF', '#9E9E9E');
            sendResponse({ success: true });
            break;
            
        case 'reloadConfig':
            // Reload configuration from storage
            chrome.storage.sync.get(['extensionConfig'], (result) => {
                if (result.extensionConfig) {
                    config = { ...config, ...result.extensionConfig };
                    console.log('Safari Monitor: Config reloaded', config);
                }
            });
            sendResponse({ success: true });
            break;
            
        case 'getConfig':
            // Return current config for diagnostics
            console.log('Safari Monitor (BG): Sending config to diagnostic tool');
            sendResponse({ success: true, config: config });
            break;
            
        case 'testEmail':
            // Test email notification
            console.log('Safari Monitor (BG): Received testEmail request');
            testEmailNotification(request.config).then(result => {
                console.log('Safari Monitor (BG): testEmail result:', result);
                sendResponse(result);
            }).catch(error => {
                console.error('Safari Monitor (BG): testEmail error:', error);
                sendResponse({ success: false, error: error.message });
            });
            return true; // Keep channel open for async response
            
        default:
            sendResponse({ success: false, error: 'Unknown action' });
    }
    
    // Return true to indicate we will send a response asynchronously
    return true;
});

/**
 * Handle new requests - send notifications
 */
async function handleNewRequests(requests, count) {
    console.log(`Safari Monitor (BG): Processing ${count} new request(s)`);
    console.log('Safari Monitor (BG): Current config state:', {
        telegram_enabled: config.telegram?.enabled,
        telegram_botToken: config.telegram?.botToken ? 'SET' : 'NOT SET',
        telegram_chatId: config.telegram?.chatId ? 'SET' : 'NOT SET',
        notifications_telegram: config.notifications?.telegram,
        notifications_desktop: config.notifications?.desktop,
        sound_enabled: config.sound?.enabled
    });
    
    // Update badge with count
    updateBadge(count.toString(), '#FF5722');
    
    // Create notification
    const title = count === 1 ? 'New Safari Bookings Request!' : `${count} New Safari Bookings Requests!`;
    
    let message = '';
    if (requests.length > 0 && requests[0].customerName) {
        message = requests.length === 1 
            ? `Customer: ${requests[0].customerName}`
            : `${requests.length} new requests received`;
    } else {
        message = `Check the requests page for details`;
    }
    
    // Desktop notification (if enabled)
    if (config.notifications.desktop) {
        console.log('Safari Monitor (BG): Sending desktop notification');
        try {
            chrome.notifications.create({
                type: 'basic',
                iconUrl: 'icons/icon128.png',
                title: title,
                message: message,
                priority: 2
                // Note: requireInteraction not supported in Firefox
            });
        } catch (error) {
            console.error('Safari Monitor (BG): Error creating notification:', error);
        }
    }
    
    // Play sound (if enabled)
    if (config.sound.enabled) {
        console.log('Safari Monitor (BG): Playing notification sound');
        playNotificationSound();
    }
    
    // Send to Telegram (if enabled)
    console.log('Safari Monitor (BG): Checking Telegram conditions...');
    console.log('  - config.telegram.enabled:', config.telegram?.enabled);
    console.log('  - config.notifications.telegram:', config.notifications?.telegram);
    
    if (config.telegram?.enabled && config.notifications?.telegram !== false) {
        console.log('Safari Monitor (BG): ✅ Telegram conditions met - sending notification');
        sendTelegramNotification(requests, count);
    } else {
        console.log('Safari Monitor (BG): ❌ Telegram conditions NOT met - skipping notification');
        if (!config.telegram?.enabled) {
            console.log('  Reason: config.telegram.enabled is false or undefined');
        }
        if (config.notifications?.telegram === false) {
            console.log('  Reason: config.notifications.telegram is explicitly false');
        }
    }
    
    // Send to Email (if enabled)
    console.log('Safari Monitor (BG): Checking Email conditions...');
    console.log('  - config.email.enabled:', config.email?.enabled);
    console.log('  - config.notifications.email:', config.notifications?.email);
    
    if (config.email?.enabled && config.notifications?.email !== false) {
        console.log('Safari Monitor (BG): ✅ Email conditions met - sending notification');
        sendEmailNotification(requests, count);
    } else {
        console.log('Safari Monitor (BG): ❌ Email conditions NOT met - skipping notification');
        if (!config.email?.enabled) {
            console.log('  Reason: config.email.enabled is false or undefined');
        }
        if (config.notifications?.email === false) {
            console.log('  Reason: config.notifications.email is explicitly false');
        }
    }
    
    // Store notification in history
    storeNotification({
        timestamp: new Date().toISOString(),
        count: count,
        requests: requests
    });
}

/**
 * Update extension badge
 */
function updateBadge(text, color) {
    chrome.action.setBadgeText({ text: text });
    chrome.action.setBadgeBackgroundColor({ color: color });
}

/**
 * Play notification sound using Web Audio API
 */
function playNotificationSound() {
    try {
        // Create audio context
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        
        // Create oscillator for beep sound
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        // Connect nodes
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        // Configure sound
        oscillator.frequency.value = config.sound.frequency; // Frequency in Hz
        oscillator.type = 'sine'; // Sine wave for pleasant sound
        
        // Volume envelope (fade in/out)
        const now = audioContext.currentTime;
        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(config.sound.volume, now + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + (config.sound.duration / 1000));
        
        // Play sound
        oscillator.start(now);
        oscillator.stop(now + (config.sound.duration / 1000));
        
        console.log('Safari Monitor: Notification sound played');
    } catch (error) {
        console.error('Safari Monitor: Error playing sound:', error);
    }
}

/**
 * Escape special characters for Telegram Markdown
 */
function escapeTelegramMarkdown(text) {
    if (!text) return '';
    // Escape special Markdown characters
    return text.toString().replace(/([_*\[\]()~`>#+\-=|{}.!\\])/g, '\\$1');
}

/**
 * Send notification to Telegram
 */
async function sendTelegramNotification(requests, count) {
    console.log('Safari Monitor (BG): sendTelegramNotification called');
    console.log('  Bot Token:', config.telegram?.botToken ? 'SET (' + config.telegram.botToken.substring(0, 15) + '...)' : 'NOT SET');
    console.log('  Chat ID:', config.telegram?.chatId ? 'SET (' + config.telegram.chatId + ')' : 'NOT SET');
    
    if (!config.telegram?.botToken || !config.telegram?.chatId) {
        console.error('Safari Monitor (BG): ❌ Telegram not configured properly!');
        console.error('  - Bot Token:', config.telegram?.botToken ? 'SET' : 'MISSING');
        console.error('  - Chat ID:', config.telegram?.chatId ? 'SET' : 'MISSING');
        return;
    }
    
    try {
        console.log('Safari Monitor (BG): Building Telegram message...');
        
        // Build message
        let text = count === 1 
            ? '🔔 *New Safari Bookings Request!*\n\n'
            : `🔔 *${count} New Safari Bookings Requests!*\n\n`;
        
        // Add request details
        requests.forEach((request, index) => {
            text += `━━━━━━━━━━━━━━━━━━\n`;
            text += `*Request ${index + 1}*\n`;
            text += `━━━━━━━━━━━━━━━━━━\n\n`;
            
            // Reference Number
            if (request.referenceNumber) {
                text += `📋 *Ref\\. No\\.:* ${escapeTelegramMarkdown(request.referenceNumber)}\n`;
            }
            
            // Customer Info
            if (request.customerName) {
            text += `👤 *Customer:* ${escapeTelegramMarkdown(request.customerName)}\n`;
            }
            
            if (request.customerEmail) {
                text += `📧 *Email:* ${escapeTelegramMarkdown(request.customerEmail)}\n`;
            }
            
            if (request.country) {
                text += `🌍 *Country:* ${escapeTelegramMarkdown(request.country)}\n`;
            }
            
            if (request.phoneNumber) {
                text += `📞 *Phone No\\.:* ${escapeTelegramMarkdown(request.phoneNumber)}\n`;
            }
            
            text += '\n';
            
            // Tour Details
            if (request.tour) {
                text += `🎯 *Tour:* ${escapeTelegramMarkdown(request.tour)}`;
                if (request.tourUrl) {
                    text += ` \\(${escapeTelegramMarkdown(request.tourUrl)}\\)`;
                }
                text += '\n';
            }
            
            if (request.travelers) {
                text += `👥 *Travelers:* ${escapeTelegramMarkdown(request.travelers)}\n`;
            }
            
            if (request.travelDate) {
                text += `📅 *Travel Date:* ${escapeTelegramMarkdown(request.travelDate)}`;
                if (request.dateFlexible) {
                    text += ` _\\(flexible\\)_`;
                }
                text += '\n';
            }
            
            // Estimated Value
            if (request.estimatedValueUSD || request.estimatedValueEUR) {
                text += `💰 *Estimated Value:* `;
                if (request.estimatedValueUSD) {
                    text += `$${escapeTelegramMarkdown(request.estimatedValueUSD)}`;
                }
                if (request.estimatedValueEUR) {
                    text += ` / €${escapeTelegramMarkdown(request.estimatedValueEUR)}`;
                }
                text += '\n';
            }
            
            text += '\n';
            
            // Client's Request (limit length to avoid huge messages)
            if (request.clientRequest) {
                let clientMsg = request.clientRequest.trim();
                if (clientMsg.length > 200) {
                    clientMsg = clientMsg.substring(0, 200) + '...';
                }
                text += `💬 *Client's Request:*\n_${escapeTelegramMarkdown(clientMsg)}_\n`;
                text += '\n';
            }
            
            // Link to request
            if (request.link) {
                text += `🔗 [View Full Request](${escapeTelegramMarkdown(request.link)})\n`;
            }
                
                text += '\n';
        });
        
        text += `⏰ ${escapeTelegramMarkdown(new Date().toLocaleString())}\n`;
        text += `🔗 [Open Requests Page](https://operators.safaribookings.com/requests?pt=today&st=still-open)`;
        
        console.log('Safari Monitor (BG): Message built, length:', text.length);
        
        // Send to Telegram
        const url = `${config.telegram.apiUrl}${config.telegram.botToken}/sendMessage`;
        console.log('Safari Monitor (BG): Sending to Telegram API...');
        console.log('  URL:', url.substring(0, 50) + '...');
        
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                chat_id: config.telegram.chatId,
                text: text,
                parse_mode: 'Markdown',
                disable_web_page_preview: false
            })
        });
        
        console.log('Safari Monitor (BG): Response status:', response.status);
        const data = await response.json();
        console.log('Safari Monitor (BG): Response data:', data);
        
        if (data.ok) {
            console.log('Safari Monitor (BG): ✅ Telegram notification sent successfully!');
            console.log('  Message ID:', data.result?.message_id);
        } else {
            console.error('Safari Monitor (BG): ❌ Telegram API error:', data.description);
            console.error('  Error code:', data.error_code);
        }
        
    } catch (error) {
        console.error('Safari Monitor (BG): ❌ Exception sending Telegram notification:', error);
        console.error('  Error name:', error.name);
        console.error('  Error message:', error.message);
    }
}

/**
 * Send notification via Email using PHP Gateway
 */
async function sendEmailNotification(requests, count) {
    console.log('Safari Monitor (BG): sendEmailNotification called');
    console.log('  Gateway URL:', config.email?.gatewayUrl ? 'SET' : 'NOT SET');
    console.log('  Secret Key:', config.email?.secretKey ? 'SET' : 'NOT SET');
    
    if (!config.email?.gatewayUrl || !config.email?.secretKey) {
        console.error('Safari Monitor (BG): ❌ Email gateway not configured properly!');
        return;
    }
    
    try {
        // Build email content (plain text version of Telegram message)
        let emailBody = count === 1 
            ? 'New Safari Bookings Request!\n\n'
            : `${count} New Safari Bookings Requests!\n\n`;
        
        // Add request details
        requests.forEach((request, index) => {
            emailBody += `==================\n`;
            emailBody += `Request ${index + 1}\n`;
            emailBody += `==================\n\n`;
            
            if (request.referenceNumber) {
                emailBody += `Ref. No.: ${request.referenceNumber}\n`;
            }
            if (request.customerName) {
                emailBody += `Customer: ${request.customerName}\n`;
            }
            if (request.customerEmail) {
                emailBody += `Email: ${request.customerEmail}\n`;
            }
            if (request.country) {
                emailBody += `Country: ${request.country}\n`;
            }
            if (request.phoneNumber) {
                emailBody += `Phone No.: ${request.phoneNumber}\n`;
            }
            emailBody += '\n';
            
            if (request.tour) {
                emailBody += `Tour: ${request.tour}`;
                if (request.tourUrl) {
                    emailBody += ` (${request.tourUrl})`;
                }
                emailBody += '\n';
            }
            if (request.travelers) {
                emailBody += `Travelers: ${request.travelers}\n`;
            }
            if (request.travelDate) {
                emailBody += `Travel Date: ${request.travelDate}`;
                if (request.dateFlexible) {
                    emailBody += ` (flexible)`;
                }
                emailBody += '\n';
            }
            
            if (request.estimatedValueUSD || request.estimatedValueEUR) {
                emailBody += `Estimated Value: `;
                if (request.estimatedValueUSD) {
                    emailBody += `$${request.estimatedValueUSD}`;
                }
                if (request.estimatedValueEUR) {
                    emailBody += ` / €${request.estimatedValueEUR}`;
                }
                emailBody += '\n';
            }
            
            emailBody += '\n';
            
            if (request.clientRequest) {
                let clientMsg = request.clientRequest.trim();
                if (clientMsg.length > 200) {
                    clientMsg = clientMsg.substring(0, 200) + '...';
                }
                emailBody += `Client's Request:\n${clientMsg}\n`;
                emailBody += '\n';
            }
            
            if (request.link) {
                emailBody += `View Full Request: ${request.link}\n`;
            }
            
                emailBody += '\n';
        });
        
        emailBody += `Time: ${new Date().toLocaleString()}\n`;
        emailBody += `Open Requests Page: https://operators.safaribookings.com/requests?pt=today&st=still-open`;
        
        const subject = count === 1 
            ? '🔔 New Safari Bookings Request!'
            : `🔔 ${count} New Safari Bookings Requests!`;
        
        // Extract company name from first request (all requests should be from same company)
        const companyName = requests.length > 0 ? requests[0].companyName : null;
        
        // Send via PHP gateway
        await sendEmailViaGateway(
            config.email.gatewayUrl,
            config.email.secretKey,
            subject,
            emailBody,
            companyName
        );
        
    } catch (error) {
        console.error('Safari Monitor (BG): ❌ Exception sending email notification:', error);
    }
}

/**
 * Send email via PHP Gateway
 */
async function sendEmailViaGateway(gatewayUrl, secretKey, subject, message, companyName = null) {
    try {
        console.log('Safari Monitor (BG): Sending email via gateway:', gatewayUrl);
        
        const payload = {
            secret: secretKey,
            subject: subject,
            message: message
        };
        
        // Add company name for routing if available
        if (companyName) {
            payload.companyName = companyName;
            console.log('Safari Monitor (BG): Company Name:', companyName);
        }
        
        console.log('Safari Monitor (BG): Sending payload to gateway');
        
        const response = await fetch(gatewayUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload)
        });
        
        console.log('Safari Monitor (BG): Gateway response status:', response.status);
        
        if (response.ok) {
            const result = await response.json();
            console.log('Safari Monitor (BG): ✅ Email sent successfully:', result.message);
        } else {
            const errorText = await response.text();
            console.error('Safari Monitor (BG): ❌ Gateway error:', errorText);
            throw new Error(`Gateway error: ${response.status}`);
        }
        
    } catch (error) {
        console.error('Safari Monitor (BG): ❌ Exception sending email via gateway:', error);
        throw error;
    }
}

/**
 * Test email notification
 */
async function testEmailNotification(emailConfig) {
    try {
        const subject = '✅ Safari Monitor Test Email';
        const message = 'Email integration is working correctly!\n\nYou will receive notifications here when new Safari Bookings requests appear.';
        
        await sendEmailViaGateway(
            emailConfig.gatewayUrl,
            emailConfig.secretKey,
            subject,
            message
        );
        
        return { success: true, message: 'Test email sent successfully' };
        
    } catch (error) {
        return { success: false, error: error.message };
    }
}

/**
 * Store notification in history
 */
function storeNotification(notification) {
    chrome.storage.local.get(['notificationHistory'], (result) => {
        const history = result.notificationHistory || [];
        history.unshift(notification); // Add to beginning
        
        // Keep only last 50 notifications
        if (history.length > 50) {
            history.length = 50;
        }
        
        chrome.storage.local.set({ notificationHistory: history });
    });
}

/**
 * Handle notification clicks
 */
chrome.notifications.onClicked.addListener((notificationId) => {
    // Open the requests page
    chrome.tabs.create({
        url: 'https://operators.safaribookings.com/requests?pt=today&st=still-open'
    });
    
    // Clear the badge
    updateBadge('', '#000000');
});

/**
 * Initialize on install
 */
chrome.runtime.onInstalled.addListener((details) => {
    if (details.reason === 'install') {
        console.log('Safari Monitor: First install');
        
        // Set default settings
        chrome.storage.local.set({
            monitorEnabled: true,
            checkInterval: 30,
            notificationEnabled: true
        });
        
        // Open welcome page
        chrome.tabs.create({
            url: chrome.runtime.getURL('welcome.html')
        });
    }
});

// Initialize badge
updateBadge('', '#000000');
