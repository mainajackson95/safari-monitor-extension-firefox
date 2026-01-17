/**
 * Safari Monitor - Popup Script
 */

const statusIndicator = document.getElementById('statusIndicator');
const statusText = document.getElementById('statusText');
const requestCount = document.getElementById('requestCount');
const currentPage = document.getElementById('currentPage');
const toggleBtn = document.getElementById('toggleBtn');
const clearBtn = document.getElementById('clearBtn');
const openPageBtn = document.getElementById('openPageBtn');

let isMonitoring = false;

// Load current status
function loadStatus() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const currentTab = tabs[0];
        
        if (currentTab.url && currentTab.url.includes('operators.safaribookings.com')) {
            chrome.tabs.sendMessage(currentTab.id, { action: 'getStatus' }, (response) => {
                if (chrome.runtime.lastError) {
                    console.warn('Content script not ready:', chrome.runtime.lastError.message);
                    updateUI(false, 0, 'Extension not active');
                    return;
                }
                
                if (response) {
                    isMonitoring = response.isMonitoring;
                    updateUI(response.isMonitoring, response.knownRequestsCount, 
                            response.currentUrl.includes('/requests') ? 'On Requests Page' : 'Other Page');
                }
            });
        } else {
            updateUI(false, 0, 'Not on Safari Bookings');
        }
    });
}

// Update UI
function updateUI(monitoring, count, page) {
    isMonitoring = monitoring;
    
    if (monitoring) {
        statusIndicator.className = 'status-indicator active';
        statusText.textContent = 'Active';
        toggleBtn.textContent = 'Stop Monitoring';
        toggleBtn.className = 'btn btn-danger';
    } else {
        statusIndicator.className = 'status-indicator inactive';
        statusText.textContent = 'Inactive';
        toggleBtn.textContent = 'Start Monitoring';
        toggleBtn.className = 'btn btn-primary';
    }
    
    requestCount.textContent = count;
    currentPage.textContent = page;
}

// Toggle monitoring
toggleBtn.addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const action = isMonitoring ? 'stopMonitoring' : 'startMonitoring';
        
        chrome.tabs.sendMessage(tabs[0].id, { action: action }, (response) => {
            if (response && response.success) {
                setTimeout(loadStatus, 100);
            }
        });
    });
});

// Clear known requests
clearBtn.addEventListener('click', () => {
    if (confirm('Clear all known requests? This will show all current requests as new.')) {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            chrome.tabs.sendMessage(tabs[0].id, { action: 'clearKnownRequests' }, (response) => {
                if (response && response.success) {
                    alert('Known requests cleared!');
                    setTimeout(loadStatus, 100);
                }
            });
        });
    }
});

// Open requests page
openPageBtn.addEventListener('click', () => {
    chrome.tabs.create({
        url: 'https://operators.safaribookings.com/requests?pt=today&st=still-open'
    });
});

// View history
document.getElementById('viewHistory').addEventListener('click', (e) => {
    e.preventDefault();
    chrome.storage.local.get(['notificationHistory'], (result) => {
        const history = result.notificationHistory || [];
        if (history.length === 0) {
            alert('No notification history yet.');
        } else {
            let message = 'Recent Notifications:\n\n';
            history.slice(0, 10).forEach((item, index) => {
                const time = new Date(item.timestamp).toLocaleString();
                message += `${index + 1}. ${time} - ${item.count} new request(s)\n`;
            });
            alert(message);
        }
    });
});

// Open diagnostic tool
document.getElementById('diagnosticBtn').addEventListener('click', () => {
    chrome.tabs.create({ url: chrome.runtime.getURL('diagnostic.html') });
});

// Load status on popup open
loadStatus();

// Refresh every 2 seconds
setInterval(loadStatus, 2000);
