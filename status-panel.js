/**
 * Simple visual status panel for Safari Monitor
 * Shows live monitoring status directly on the page
 */

let statusPanel = null;
let statusUpdateInterval = null;

function createStatusPanel() {
    // Remove existing panel if any
    if (statusPanel) {
        statusPanel.remove();
    }
    
    // Create panel
    statusPanel = document.createElement('div');
    statusPanel.id = 'safari-monitor-status';
    statusPanel.style.cssText = `
        position: fixed;
        top: 10px;
        right: 10px;
        background: #1e1e1e;
        color: #d4d4d4;
        padding: 15px;
        border-radius: 8px;
        border-left: 4px solid #007ACC;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        font-family: monospace;
        font-size: 12px;
        z-index: 999999;
        min-width: 300px;
        max-width: 400px;
        max-height: 80vh;
        overflow-y: auto;
    `;
    
    document.body.appendChild(statusPanel);
    updateStatusPanel();
}

function updateStatusPanel() {
    if (!statusPanel) return;
    
    const status = window.safariMonitor?.getStatus();
    const knownIds = window.safariMonitor?.getKnownIds() || [];
    
    // Count current requests on page
    const tableBody = document.querySelector('tbody');
    const rows = tableBody ? tableBody.querySelectorAll('tr.list') : [];
    
    let html = '<div style="margin-bottom: 10px; padding-bottom: 10px; border-bottom: 1px solid #3e3e42;">';
    html += '<strong style="color: #4EC9B0; font-size: 14px;">🦁 Safari Monitor Status</strong>';
    html += '</div>';
    
    // Monitoring status
    html += '<div style="margin: 10px 0;">';
    html += '<strong>Monitoring:</strong> ';
    if (status?.isMonitoring) {
        html += '<span style="color: #4EC9B0;">✅ ACTIVE</span>';
    } else {
        html += '<span style="color: #F48771;">❌ STOPPED</span>';
    }
    html += '</div>';
    
    // Request counts
    html += '<div style="margin: 10px 0;">';
    html += '<strong>Requests on page:</strong> ' + rows.length + '<br>';
    html += '<strong>Known requests:</strong> ' + knownIds.length;
    html += '</div>';
    
    // Last update
    html += '<div style="margin: 10px 0; font-size: 10px; color: #888;">';
    html += 'Last update: ' + new Date().toLocaleTimeString();
    html += '</div>';
    
    // Show current requests
    if (rows.length > 0) {
        html += '<div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid #3e3e42;">';
        html += '<strong>Current Requests:</strong>';
        html += '<div style="margin-top: 5px; max-height: 200px; overflow-y: auto;">';
        
        rows.forEach((row, index) => {
            const id = window.safariMonitor ? extractRequestId(row) : 'unknown';
            const isKnown = knownIds.includes(id);
            const color = isKnown ? '#4EC9B0' : '#F48771';
            
            html += `<div style="margin: 3px 0; padding: 3px; background: #252526; border-radius: 3px;">`;
            html += `<span style="color: ${color};">${isKnown ? '✅' : '🆕'}</span> `;
            html += `<span style="font-size: 10px;">${id}</span>`;
            html += `</div>`;
        });
        
        html += '</div></div>';
    }
    
    // Buttons
    html += '<div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid #3e3e42;">';
    html += '<button onclick="window.safariMonitor.testIdExtraction()" style="margin: 2px; padding: 5px 10px; background: #007ACC; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 11px;">Test IDs</button>';
    html += '<button onclick="window.safariMonitor.showAllRequests()" style="margin: 2px; padding: 5px 10px; background: #007ACC; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 11px;">Show All</button>';
    html += '<button onclick="window.safariMonitor.clearKnownRequests(); updateStatusPanel();" style="margin: 2px; padding: 5px 10px; background: #F48771; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 11px;">Clear Known</button>';
    html += '<button onclick="document.getElementById(\'safari-monitor-status\').remove()" style="margin: 2px; padding: 5px 10px; background: #666; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 11px;">Close</button>';
    html += '</div>';
    
    statusPanel.innerHTML = html;
}

// Auto-update every 5 seconds
function startStatusUpdates() {
    if (statusUpdateInterval) {
        clearInterval(statusUpdateInterval);
    }
    statusUpdateInterval = setInterval(updateStatusPanel, 5000);
}

function stopStatusUpdates() {
    if (statusUpdateInterval) {
        clearInterval(statusUpdateInterval);
        statusUpdateInterval = null;
    }
}

// Initialize
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        createStatusPanel();
        startStatusUpdates();
    });
} else {
    createStatusPanel();
    startStatusUpdates();
}

// Export for manual control
window.safariMonitorPanel = {
    show: createStatusPanel,
    hide: () => {
        if (statusPanel) statusPanel.remove();
        stopStatusUpdates();
    },
    update: updateStatusPanel
};

console.log('Safari Monitor Status Panel loaded! Run window.safariMonitorPanel.show() to display it.');
