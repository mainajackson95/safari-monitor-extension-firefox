// Telegram Diagnostic Tool - JavaScript

// Wait for page to load
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM Content Loaded');
    initDiagnostic();
    attachEventListeners();
});

// Attach event listeners (CSP-compliant way)
function attachEventListeners() {
    document.getElementById('btnCheckConfig').addEventListener('click', checkConfig);
    document.getElementById('btnTestTelegram').addEventListener('click', testTelegram);
    document.getElementById('btnSimulate').addEventListener('click', simulateNotification);
    document.getElementById('btnTestStored').addEventListener('click', testStoredCredentials);
    document.getElementById('btnGetBgConfig').addEventListener('click', getBackgroundConfig);
    document.getElementById('btnSettings').addEventListener('click', openSettings);
    document.getElementById('btnReloadConfig').addEventListener('click', reloadBackgroundConfig);
    document.getElementById('btnDebug').addEventListener('click', openDebug);
    console.log('Event listeners attached');
}

// Initialize
function initDiagnostic() {
    console.log('Initializing diagnostic...');
    
    const debugDiv = document.getElementById('debugInfo');
    let debugInfo = 'Debug Info:\n';
    
    debugInfo += 'typeof browser: ' + typeof browser + '\n';
    debugInfo += 'typeof chrome: ' + typeof chrome + '\n';
    
    if (typeof browser !== 'undefined' && browser.runtime) {
        debugInfo += 'Browser API: Available ✅\n';
        debugInfo += 'Extension ID: ' + browser.runtime.id;
        debugDiv.innerHTML = '<pre>' + debugInfo + '</pre>';
        debugDiv.className = 'success';
    } else if (typeof chrome !== 'undefined' && chrome.runtime) {
        debugInfo += 'Chrome API: Available ✅\n';
        debugDiv.innerHTML = '<pre>' + debugInfo + '</pre>';
        debugDiv.className = 'success';
    } else {
        debugInfo += 'Extension API: NOT AVAILABLE ❌';
        debugDiv.innerHTML = '<pre>' + debugInfo + '</pre>';
        debugDiv.className = 'error';
    }
    
    console.log(debugInfo);
}

function getAPI() {
    if (typeof browser !== 'undefined' && browser.runtime) {
        return browser;
    } else if (typeof chrome !== 'undefined' && chrome.runtime) {
        return chrome;
    }
    return null;
}

function checkConfig() {
    console.log('checkConfig called');
    const api = getAPI();
    const resultDiv = document.getElementById('configResult');
    
    if (!api) {
        resultDiv.innerHTML = '<p class="error">❌ API not available</p>';
        return;
    }
    
    resultDiv.innerHTML = '<p>Checking...</p>';
    
    api.storage.sync.get(['extensionConfig'], function(result) {
        console.log('Got config:', result);
        
        if (!result.extensionConfig) {
            resultDiv.innerHTML = '<p class="error">❌ No config found. Go to Settings first.</p>';
            return;
        }
        
        const config = result.extensionConfig;
        let html = '<h3>Configuration:</h3><pre>' + JSON.stringify(config, null, 2) + '</pre>';
        
        html += '<h3>Status:</h3><ul>';
        html += '<li>Telegram Enabled: ' + (config.telegram?.enabled ? '✅ YES' : '❌ NO') + '</li>';
        html += '<li>Bot Token: ' + (config.telegram?.botToken ? '✅ SET' : '❌ MISSING') + '</li>';
        html += '<li>Chat ID: ' + (config.telegram?.chatId ? '✅ SET' : '❌ MISSING') + '</li>';
        html += '</ul>';
        
        if (config.telegram?.enabled && config.telegram?.botToken && config.telegram?.chatId) {
            html += '<p class="success">✅ Configuration looks good! If notifications still don\'t work, check Step 2 and 3.</p>';
        } else {
            html += '<p class="error">❌ Please configure Telegram in Settings first.</p>';
        }
        
        resultDiv.innerHTML = html;
    });
}

async function testTelegram() {
    console.log('testTelegram called');
    const botToken = document.getElementById('botToken').value.trim();
    const chatId = document.getElementById('chatId').value.trim();
    const resultDiv = document.getElementById('telegramResult');
    
    if (!botToken || !chatId) {
        resultDiv.innerHTML = '<p class="error">❌ Enter token and chat ID</p>';
        return;
    }
    
    resultDiv.innerHTML = '<p>Sending...</p>';
    
    try {
        const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: chatId,
                text: '🧪 *Test from Diagnostic Tool*\n\nIf you see this, your credentials are correct!\n\n⏰ ' + new Date().toLocaleString(),
                parse_mode: 'Markdown'
            })
        });
        
        const data = await response.json();
        console.log('Telegram response:', data);
        
        if (data.ok) {
            resultDiv.innerHTML = '<p class="success">✅ SUCCESS! Check your Telegram app.</p>' +
                '<p>Your Bot Token and Chat ID are correct.</p>';
        } else {
            resultDiv.innerHTML = '<p class="error">❌ Telegram API Error: ' + data.description + '</p>' +
                '<h3>Common Issues:</h3><ul>' +
                '<li><strong>Unauthorized (401):</strong> Bot Token is incorrect</li>' +
                '<li><strong>Bad Request (400):</strong> Chat ID is wrong or you haven\'t started the bot</li>' +
                '<li><strong>Forbidden (403):</strong> Start a chat with your bot first</li></ul>';
        }
    } catch (error) {
        console.error('Telegram error:', error);
        resultDiv.innerHTML = '<p class="error">❌ Network error: ' + error.message + '</p>' +
            '<p>Check your internet connection or if Telegram is blocked.</p>';
    }
}

function simulateNotification() {
    console.log('simulateNotification called');
    const api = getAPI();
    const resultDiv = document.getElementById('simulateResult');
    
    if (!api) {
        resultDiv.innerHTML = '<p class="error">❌ API not available</p>';
        return;
    }
    
    resultDiv.innerHTML = '<p>Sending to background script...</p>';
    
    api.runtime.sendMessage({
        action: 'newRequestsFound',
        requests: [{
            id: 'TEST-' + Date.now(),
            customerName: 'Test Customer (Diagnostic)',
            destination: 'Serengeti National Park',
            date: new Date().toLocaleDateString(),
            link: 'https://operators.safaribookings.com/requests/test-12345'
        }],
        count: 1
    }, function(response) {
        console.log('Background response:', response);
        
        let html = '<p class="success">✅ Notification sent to background script!</p>';
        html += '<h3>Response:</h3><pre>' + JSON.stringify(response, null, 2) + '</pre>';
        
        // Now get the current config to show what happened
        api.storage.sync.get(['extensionConfig'], function(result) {
            if (result.extensionConfig) {
                const config = result.extensionConfig;
                html += '<h3>What Should Have Happened:</h3>';
                
                if (config.telegram?.enabled && config.notifications?.telegram !== false) {
                    html += '<p class="success">✅ Telegram is ENABLED - notification should have been sent!</p>';
                    html += '<p><strong>Check your Telegram app now.</strong></p>';
                    html += '<p>If you didn\'t receive it, there may be an API error. Check background console for details:</p>';
                    html += '<ol><li>Open new tab → <code>about:debugging#/runtime/this-firefox</code></li>';
                    html += '<li>Find your extension → Click "Inspect"</li>';
                    html += '<li>Look for "Safari Monitor (BG):" logs</li></ol>';
                } else {
                    html += '<p class="error">❌ Telegram is NOT properly enabled!</p>';
                    html += '<h3>Issues Found:</h3><ul>';
                    if (!config.telegram?.enabled) {
                        html += '<li class="error">telegram.enabled = ' + config.telegram?.enabled + ' (should be true)</li>';
                    }
                    if (config.notifications?.telegram === false) {
                        html += '<li class="error">notifications.telegram = false (should be true or undefined)</li>';
                    }
                    html += '</ul>';
                    html += '<p><strong>FIX:</strong> Go to Settings → Enable Telegram → Save</p>';
                }
            }
            
            resultDiv.innerHTML = html;
        });
    });
}

function openSettings() {
    const api = getAPI();
    if (api) {
        api.tabs.create({ url: api.runtime.getURL('settings.html') });
    }
}

async function testStoredCredentials() {
    console.log('testStoredCredentials called');
    const api = getAPI();
    const resultDiv = document.getElementById('testStoredResult');
    
    if (!api) {
        resultDiv.innerHTML = '<p class="error">❌ API not available</p>';
        return;
    }
    
    resultDiv.innerHTML = '<p>Loading stored credentials...</p>';
    
    api.storage.sync.get(['extensionConfig'], async function(result) {
        if (!result.extensionConfig) {
            resultDiv.innerHTML = '<p class="error">❌ No config found</p>';
            return;
        }
        
        const config = result.extensionConfig;
        const botToken = config.telegram?.botToken;
        const chatId = config.telegram?.chatId;
        
        if (!botToken || !chatId) {
            resultDiv.innerHTML = '<p class="error">❌ Bot Token or Chat ID not configured</p>' +
                '<p>Go to Settings and configure Telegram first.</p>';
            return;
        }
        
        resultDiv.innerHTML = '<p>Testing with stored credentials...</p>' +
            '<p>Bot Token: ' + botToken.substring(0, 20) + '...</p>' +
            '<p>Chat ID: ' + chatId + '</p>' +
            '<p>Sending test message...</p>';
        
        try {
            const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    chat_id: chatId,
                    text: '🧪 *Test with Stored Credentials*\n\nThis test uses the credentials saved in your extension settings.\n\n⏰ ' + new Date().toLocaleString() + '\n\n✅ If you see this, your stored credentials are correct!',
                    parse_mode: 'Markdown'
                })
            });
            
            const data = await response.json();
            console.log('Telegram API response:', data);
            
            let html = '<h3>API Response:</h3><pre>' + JSON.stringify(data, null, 2) + '</pre>';
            
            if (data.ok) {
                html = '<p class="success">✅ <strong>SUCCESS!</strong> Message sent with your stored credentials!</p>' +
                       '<p><strong>Check your Telegram app - you should see the test message.</strong></p>' +
                       '<p>This means your Bot Token and Chat ID in settings are CORRECT.</p>' +
                       '<h3>So why aren\'t you getting notifications from the extension?</h3>' +
                       '<p>The background script might have an error. To check:</p>' +
                       '<ol><li>Open new tab: <code>about:debugging#/runtime/this-firefox</code></li>' +
                       '<li>Find extension → Click "Inspect"</li>' +
                       '<li>Go to Console tab</li>' +
                       '<li>Click "Simulate" again and watch for errors</li></ol>' + html;
            } else {
                html = '<p class="error">❌ <strong>Telegram API Error!</strong></p>' +
                       '<p><strong>Error:</strong> ' + data.description + '</p>' +
                       '<h3>This is the problem!</h3>' +
                       '<ul><li><strong>Error code ' + data.error_code + ':</strong> ' + data.description + '</li></ul>' +
                       '<h3>Common Solutions:</h3><ul>' +
                       '<li><strong>401 Unauthorized:</strong> Bot Token is wrong - get new one from @BotFather</li>' +
                       '<li><strong>400 Bad Request:</strong> Chat ID is wrong or you haven\'t started the bot</li>' +
                       '<li><strong>403 Forbidden:</strong> Open Telegram, search for your bot, click START</li></ul>' + html;
            }
            
            resultDiv.innerHTML = html;
        } catch (error) {
            console.error('Network error:', error);
            resultDiv.innerHTML = '<p class="error">❌ <strong>Network Error!</strong></p>' +
                '<p>' + error.message + '</p>' +
                '<p>Check your internet connection or if Telegram is blocked in your region.</p>';
        }
    });
}

function getBackgroundConfig() {
    console.log('getBackgroundConfig called');
    const api = getAPI();
    const resultDiv = document.getElementById('bgConfigResult');
    
    if (!api) {
        resultDiv.innerHTML = '<p class="error">❌ API not available</p>';
        return;
    }
    
    resultDiv.innerHTML = '<p>Requesting config from background script...</p>';
    
    api.runtime.sendMessage({ action: 'getConfig' }, function(response) {
        console.log('Background config response:', response);
        
        if (response && response.config) {
            const config = response.config;
            let html = '<h3>Background Script Config:</h3><pre>' + JSON.stringify(config, null, 2) + '</pre>';
            
            html += '<h3>Analysis:</h3><ul>';
            html += '<li>telegram.enabled: <strong>' + config.telegram?.enabled + '</strong></li>';
            html += '<li>telegram.botToken: <strong>' + (config.telegram?.botToken ? 'SET (' + config.telegram.botToken.substring(0, 15) + '...)' : 'NOT SET') + '</strong></li>';
            html += '<li>telegram.chatId: <strong>' + (config.telegram?.chatId ? 'SET (' + config.telegram.chatId + ')' : 'NOT SET') + '</strong></li>';
            html += '<li>telegram.apiUrl: <strong>' + (config.telegram?.apiUrl || 'NOT SET') + '</strong></li>';
            html += '<li>notifications.telegram: <strong>' + config.notifications?.telegram + '</strong></li>';
            html += '</ul>';
            
            if (!config.telegram?.apiUrl) {
                html += '<p class="error">❌ <strong>FOUND THE PROBLEM!</strong></p>';
                html += '<p>telegram.apiUrl is missing! This is why Telegram notifications fail.</p>';
                html += '<p><strong>FIX:</strong> Click "🔄 Reload Background Config" below, or go to Settings and save again.</p>';
            } else if (config.telegram?.enabled && config.telegram?.botToken && config.telegram?.chatId) {
                html += '<p class="success">✅ Background script config looks correct!</p>';
            }
            
            resultDiv.innerHTML = html;
        } else {
            resultDiv.innerHTML = '<p class="error">❌ Background script did not return config. Action may not be implemented.</p>';
        }
    });
}

function reloadBackgroundConfig() {
    const api = getAPI();
    if (api) {
        api.runtime.sendMessage({ action: 'reloadConfig' }, function(response) {
            alert('✅ Sent reload signal to background script!\n\nNow click "🚀 Simulate" again to test.');
        });
    }
}

function openDebug() {
    const api = getAPI();
    if (api) {
        api.tabs.create({ url: 'about:debugging#/runtime/this-firefox' });
    }
}
