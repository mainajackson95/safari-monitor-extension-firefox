// Test if auto-refresh is working
// Paste this in Console (F12) after starting monitoring

// Check if refresh interval is set
if (typeof refreshIntervalId !== 'undefined' && refreshIntervalId !== null) {
    console.log('✅ Refresh interval is SET');
    console.log('Refresh ID:', refreshIntervalId);
    console.log('Refresh every:', CONFIG.pageRefreshInterval / 1000, 'seconds');
    
    // Calculate time until next refresh
    console.log('Page will refresh in less than', CONFIG.pageRefreshInterval / 1000, 'seconds');
} else {
    console.log('❌ Refresh interval is NOT set');
    console.log('refreshIntervalId:', refreshIntervalId);
}

// Check CONFIG
console.log('CONFIG.pageRefreshInterval:', CONFIG.pageRefreshInterval);
console.log('CONFIG.checkInterval:', CONFIG.checkInterval);

// Check if monitoring is active
console.log('isMonitoring:', isMonitoring);
