/**
 * Safari Monitor - Settings Page Script
 */

// Load settings on page load
document.addEventListener('DOMContentLoaded', loadSettings);

// Save button
document.getElementById('saveBtn').addEventListener('click', saveSettings);

// Test buttons
document.getElementById('testSound').addEventListener('click', testSound);
document.getElementById('testTelegram').addEventListener('click', testTelegram);
document.getElementById('testEmail').addEventListener('click', testEmail);

/**
 * Load settings from storage
 */
function loadSettings() {
    chrome.storage.sync.get(['extensionConfig'], (result) => {
        if (result.extensionConfig) {
            const config = result.extensionConfig;
            
            // Notification settings
            document.getElementById('desktopNotif').checked = config.notifications?.desktop !== false;
            document.getElementById('soundNotif').checked = config.sound?.enabled !== false;
            document.getElementById('soundVolume').value = (config.sound?.volume || 0.8) * 100;
            
            // Telegram settings
            document.getElementById('telegramEnabled').checked = config.telegram?.enabled || false;
            document.getElementById('botToken').value = config.telegram?.botToken || '';
            document.getElementById('chatId').value = config.telegram?.chatId || '';
            
            // Email settings
            document.getElementById('emailEnabled').checked = config.email?.enabled || false;
            document.getElementById('emailGatewayUrl').value = config.email?.gatewayUrl || '';
            document.getElementById('emailSecretKey').value = config.email?.secretKey || '';
            
            // Monitoring settings
            document.getElementById('checkInterval').value = (config.monitoring?.checkInterval || 30000) / 1000;
            document.getElementById('refreshInterval').value = (config.monitoring?.pageRefreshInterval || 30000) / 1000;
            document.getElementById('realTimeObserver').checked = config.monitoring?.realTimeObserver !== false;
            
            console.log('Settings loaded:', config);
        }
    });
}

/**
 * Save settings to storage
 */
function saveSettings() {
    const config = {
        notifications: {
            desktop: document.getElementById('desktopNotif').checked,
            sound: document.getElementById('soundNotif').checked,
            telegram: document.getElementById('telegramEnabled').checked,
            email: document.getElementById('emailEnabled').checked
        },
        sound: {
            enabled: document.getElementById('soundNotif').checked,
            volume: parseInt(document.getElementById('soundVolume').value) / 100,
            frequency: 800,
            duration: 500
        },
        telegram: {
            enabled: document.getElementById('telegramEnabled').checked,
            botToken: document.getElementById('botToken').value.trim(),
            chatId: document.getElementById('chatId').value.trim(),
            apiUrl: 'https://api.telegram.org/bot'
        },
        email: {
            enabled: document.getElementById('emailEnabled').checked,
            gatewayUrl: document.getElementById('emailGatewayUrl').value.trim(),
            secretKey: document.getElementById('emailSecretKey').value.trim()
        },
        monitoring: {
            checkInterval: parseInt(document.getElementById('checkInterval').value) * 1000,
            pageRefreshInterval: parseInt(document.getElementById('refreshInterval').value) * 1000,
            realTimeObserver: document.getElementById('realTimeObserver').checked
        }
    };
    
    chrome.storage.sync.set({ extensionConfig: config }, () => {
        showAlert('Settings saved successfully!', 'success');
        console.log('Settings saved:', config);
        
        // Notify background script to reload config
        chrome.runtime.sendMessage({ action: 'reloadConfig' });
    });
}

/**
 * Test sound
 */
function testSound() {
    const volume = parseInt(document.getElementById('soundVolume').value) / 100;
    
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = 800;
        oscillator.type = 'sine';
        
        const now = audioContext.currentTime;
        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(volume, now + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
        
        oscillator.start(now);
        oscillator.stop(now + 0.5);
        
        showAlert('Sound test played!', 'success');
    } catch (error) {
        showAlert('Error playing sound: ' + error.message, 'danger');
    }
}

/**
 * Test Telegram notification
 */
async function testTelegram() {
    const botToken = document.getElementById('botToken').value.trim();
    const chatId = document.getElementById('chatId').value.trim();
    
    if (!botToken || !chatId) {
        showAlert('Please enter both Bot Token and Chat ID', 'danger');
        return;
    }
    
    try {
        const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
        
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                chat_id: chatId,
                text: '✅ *Safari Monitor Test*\n\nTelegram integration is working correctly!\n\n🔔 You will receive notifications here when new requests appear.',
                parse_mode: 'Markdown'
            })
        });
        
        const data = await response.json();
        
        if (data.ok) {
            showAlert('✅ Test message sent successfully! Check your Telegram.', 'success');
        } else {
            showAlert('❌ Telegram error: ' + data.description, 'danger');
        }
    } catch (error) {
        showAlert('❌ Error: ' + error.message, 'danger');
    }
}

/**
 * Test Email notification
 */
async function testEmail() {
    const gatewayUrl = document.getElementById('emailGatewayUrl').value.trim();
    const secretKey = document.getElementById('emailSecretKey').value.trim();
    
    if (!gatewayUrl) {
        showAlert('Please enter the Email Gateway URL', 'danger');
        return;
    }
    
    if (!secretKey) {
        showAlert('Please enter the Secret Key', 'danger');
        return;
    }
    
    try {
        console.log('Sending test email request to background...');
        
        // Send test to background script
        chrome.runtime.sendMessage({
            action: 'testEmail',
            config: {
                gatewayUrl: gatewayUrl,
                secretKey: secretKey
            }
        }, (response) => {
            console.log('Response from background:', response);
            
            if (chrome.runtime.lastError) {
                console.error('Chrome runtime error:', chrome.runtime.lastError);
                showAlert('❌ Error: ' + chrome.runtime.lastError.message, 'danger');
                return;
            }
            
            if (response && response.success) {
                showAlert('✅ Test email sent successfully! Check your inbox.', 'success');
            } else if (response && response.error) {
                showAlert('❌ Error: ' + response.error, 'danger');
            } else {
                showAlert('❌ No response from background script', 'danger');
            }
        });
        
    } catch (error) {
        console.error('Exception in testEmail:', error);
        showAlert('❌ Error: ' + error.message, 'danger');
    }
}

/**
 * Show alert message
 */
function showAlert(message, type) {
    const alertContainer = document.getElementById('alertContainer');
    
    const alert = document.createElement('div');
    alert.className = `alert alert-${type}`;
    alert.textContent = message;
    
    alertContainer.innerHTML = '';
    alertContainer.appendChild(alert);
    
    // Auto-hide after 5 seconds
    setTimeout(() => {
        alert.style.opacity = '0';
        alert.style.transition = 'opacity 0.5s';
        setTimeout(() => alert.remove(), 500);
    }, 5000);
}
