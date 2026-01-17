/**
 * Configuration for Safari Monitor Extension
 */

const EXTENSION_CONFIG = {
    // Telegram Bot Configuration
    telegram: {
        enabled: false, // Set to true after configuring
        botToken: '', // Your Telegram bot token
        chatId: '', // Your Telegram chat ID
        apiUrl: 'https://api.telegram.org/bot'
    },
    
    // Notification Settings
    notifications: {
        sound: true,
        desktop: true,
        telegram: true // Send to Telegram if enabled
    },
    
    // Monitoring Settings
    monitoring: {
        checkInterval: 30000, // 30 seconds
        realTimeObserver: true
    },
    
    // Sound Settings
    sound: {
        enabled: true,
        volume: 0.8, // 0.0 to 1.0
        frequency: 800, // Hz
        duration: 500 // milliseconds
    }
};

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = EXTENSION_CONFIG;
}
