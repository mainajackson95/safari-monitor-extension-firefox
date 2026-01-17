/**
 * Browser API Polyfill
 * Provides cross-browser compatibility between Chrome and Firefox
 * 
 * This creates a unified 'browser' API that works in both browsers:
 * - Firefox natively supports 'browser' API with Promises
 * - Chrome uses 'chrome' API with callbacks, which we wrap
 */

(function() {
    'use strict';
    
    // If browser API already exists (Firefox), we're done
    if (typeof browser !== 'undefined' && browser.runtime) {
        console.log('Browser API detected (Firefox)');
        return;
    }
    
    // If chrome API doesn't exist, something is wrong
    if (typeof chrome === 'undefined') {
        console.error('Neither browser nor chrome API found!');
        return;
    }
    
    console.log('Chrome API detected - creating browser polyfill');
    
    /**
     * Wrap a Chrome API method to return a Promise instead of using callbacks
     */
    function wrapChromeAPI(target, prop) {
        if (typeof target[prop] === 'function') {
            return function(...args) {
                return new Promise((resolve, reject) => {
                    target[prop](...args, (...results) => {
                        if (chrome.runtime.lastError) {
                            reject(chrome.runtime.lastError);
                        } else {
                            resolve(results.length <= 1 ? results[0] : results);
                        }
                    });
                });
            };
        }
        return target[prop];
    }
    
    /**
     * Create a proxy for a Chrome API namespace
     */
    function createProxy(chromeNamespace) {
        if (!chromeNamespace) return chromeNamespace;
        
        return new Proxy(chromeNamespace, {
            get(target, prop) {
                if (prop === 'then' || prop === 'catch') {
                    // Don't wrap promise methods
                    return undefined;
                }
                
                const value = target[prop];
                
                // If it's an object (sub-namespace), create a proxy for it too
                if (typeof value === 'object' && value !== null) {
                    return createProxy(value);
                }
                
                // If it's a function, wrap it to return a Promise
                if (typeof value === 'function') {
                    return wrapChromeAPI(target, prop);
                }
                
                return value;
            }
        });
    }
    
    // Create the browser API by proxying chrome
    window.browser = {
        runtime: createProxy(chrome.runtime),
        storage: createProxy(chrome.storage),
        tabs: createProxy(chrome.tabs),
        notifications: createProxy(chrome.notifications),
        action: createProxy(chrome.action || chrome.browserAction), // Chrome used browserAction in MV2
        alarms: createProxy(chrome.alarms)
    };
    
    console.log('Browser polyfill created successfully');
})();
