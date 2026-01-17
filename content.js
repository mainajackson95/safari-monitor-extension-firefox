/**
 * Safari Bookings Request Monitor - Content Script (Firefox Edition)
 * Monitors the requests table for new entries
 */

console.log('Safari Bookings Monitor: Content script loaded (Firefox Edition) - VERSION 1.1.0 WITH FIXES');

// Configuration
const CONFIG = {
    tableBodySelector: '.requests-table-body',
    rowSelector: 'tr.list',
    checkInterval: 30000, // 30 seconds
    pageRefreshInterval: 30000, // 30 seconds - auto refresh page
    targetUrl: 'https://operators.safaribookings.com/requests?pt=today&st=still-open'
};

// State management
let knownRequestIds = new Set();
let isMonitoring = false;
let checkIntervalId = null;
let refreshIntervalId = null;
let isFetchingDetails = false; // Flag to prevent refresh during data fetch
let observer = null;

/**
 * Initialize the monitor
 */
function init() {
    console.log('Safari Monitor: Initializing...');
    
    // Load configuration and known requests
    chrome.storage.sync.get(['extensionConfig'], (configResult) => {
        // Update CONFIG with user settings
        if (configResult.extensionConfig && configResult.extensionConfig.monitoring) {
            const settings = configResult.extensionConfig.monitoring;
            CONFIG.checkInterval = settings.checkInterval || 30000;
            CONFIG.pageRefreshInterval = settings.pageRefreshInterval || 30000;
        }
        
        // Load known request IDs
        chrome.storage.local.get(['knownRequestIds', 'monitorEnabled'], (result) => {
            const isFirstRun = !result.knownRequestIds;
            
            if (result.knownRequestIds) {
                knownRequestIds = new Set(result.knownRequestIds);
                console.log('Safari Monitor: Loaded', knownRequestIds.size, 'known requests');
            }
            
            isMonitoring = result.monitorEnabled !== false; // Default to true
            
            if (isMonitoring) {
                startMonitoring(isFirstRun);
            }
        });
    });
    
    // Listen for messages from popup/background
    chrome.runtime.onMessage.addListener(handleMessage);
}

/**
 * Handle messages from popup or background script
 */
function handleMessage(request, sender, sendResponse) {
    console.log('Safari Monitor: Received message:', request.action);
    
    switch (request.action) {
        case 'startMonitoring':
            startMonitoring();
            sendResponse({ success: true });
            break;
            
        case 'stopMonitoring':
            stopMonitoring();
            sendResponse({ success: true });
            break;
            
        case 'getStatus':
            sendResponse({
                isMonitoring: isMonitoring,
                knownRequestsCount: knownRequestIds.size,
                currentUrl: window.location.href
            });
            break;
            
        case 'clearKnownRequests':
            knownRequestIds.clear();
            saveKnownRequestIds();
            sendResponse({ success: true });
            break;
            
        default:
            sendResponse({ error: 'Unknown action' });
    }
    
    return true; // Keep message channel open for async response
}

/**
 * Start monitoring for new requests
 */
function startMonitoring(isFirstRun = false) {
    if (isMonitoring && checkIntervalId && refreshIntervalId) {
        console.log('Safari Monitor: Already monitoring with all intervals active');
        return;
    }
    
    // If monitoring flag is true but intervals not set, clear flag and restart
    if (isMonitoring && (!checkIntervalId || !refreshIntervalId)) {
        console.log('Safari Monitor: Monitoring flag set but intervals missing - restarting...');
        isMonitoring = false;
    }
    
    console.log('Safari Monitor: Starting...');
    isMonitoring = true;
    
    // Save state
    chrome.storage.local.set({ monitorEnabled: true });
    
    // Initial scan - if first run, mark all as known WITHOUT notifying
    if (isFirstRun) {
        console.log('Safari Monitor: First run - marking all current requests as known (no notifications)');
        scanForNewRequests(true); // true = silent mode
    } else {
        // Normal scan - will notify about new requests
        scanForNewRequests();
    }
    
    // Set up periodic checking (BEFORE page refresh, so it runs at least once)
    checkIntervalId = setInterval(() => {
        console.log('Safari Monitor: Periodic scan...');
        scanForNewRequests();
    }, CONFIG.checkInterval);
    
    // Set up page auto-refresh
    console.log(`Safari Monitor: Page will auto-refresh every ${CONFIG.pageRefreshInterval / 1000} seconds`);
    refreshIntervalId = setInterval(() => {
        if (isFetchingDetails) {
            console.log('Safari Monitor: ⏸️ Auto-refresh postponed - fetching details in progress...');
            return; // Skip this refresh cycle
        }
        console.log('Safari Monitor: Auto-refreshing page NOW...');
        window.location.reload();
    }, CONFIG.pageRefreshInterval);
    
    // Set up DOM observer for real-time updates (in case Safari does update dynamically)
    setupDOMObserver();
    
    // Notify background
    if (isExtensionContextValid()) {
        try {
            chrome.runtime.sendMessage({
                action: 'monitoringStarted'
            }, () => {
                if (chrome.runtime.lastError) {
                    console.warn('Safari Monitor: Could not notify background script');
                }
            });
        } catch (error) {
            console.warn('Safari Monitor: Extension context invalid');
        }
    }
    
    console.log('Safari Monitor: Started successfully (page will refresh every 30 seconds)');
}

/**
 * Stop monitoring
 */
function stopMonitoring() {
    if (!isMonitoring) {
        console.log('Safari Monitor: Already stopped');
        return;
    }
    
    console.log('Safari Monitor: Stopping...');
    isMonitoring = false;
    
    // Clear intervals
    if (checkIntervalId) {
        clearInterval(checkIntervalId);
        checkIntervalId = null;
    }
    
    if (refreshIntervalId) {
        clearInterval(refreshIntervalId);
        refreshIntervalId = null;
    }
    
    // Disconnect observer
    if (observer) {
        observer.disconnect();
        observer = null;
    }
    
    // Save state
    chrome.storage.local.set({ monitorEnabled: false });
    
    // Notify background
    if (isExtensionContextValid()) {
        try {
            chrome.runtime.sendMessage({
                action: 'monitoringStopped'
            }, () => {
                if (chrome.runtime.lastError) {
                    console.warn('Safari Monitor: Could not notify background script');
                }
            });
        } catch (error) {
            console.warn('Safari Monitor: Extension context invalid');
        }
    }
    
    console.log('Safari Monitor: Stopped successfully');
}

/**
 * Set up MutationObserver to watch for DOM changes
 */
function setupDOMObserver() {
    const tableBody = document.querySelector(CONFIG.tableBodySelector);
    
    if (!tableBody) {
        console.warn('Safari Monitor: Table body not found, will retry...');
        return;
    }
    
    // Disconnect existing observer
    if (observer) {
        observer.disconnect();
    }
    
    // Create new observer
    observer = new MutationObserver((mutations) => {
        let hasNewRows = false;
        
        mutations.forEach((mutation) => {
            if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
                mutation.addedNodes.forEach((node) => {
                    if (node.nodeType === 1 && node.matches(CONFIG.rowSelector)) {
                        hasNewRows = true;
                    }
                });
            }
        });
        
        if (hasNewRows) {
            console.log('Safari Monitor: DOM changed, scanning for new requests...');
            scanForNewRequests();
        }
    });
    
    // Start observing
    observer.observe(tableBody, {
        childList: true,
        subtree: true
    });
    
    console.log('Safari Monitor: DOM observer set up');
}

/**
 * Scan the table for new requests
 * @param {boolean} silentMode - If true, mark as known but don't notify
 */
function scanForNewRequests(silentMode = false) {
    if (!isMonitoring) return;
    
    // Check if extension context is still valid before processing
    if (!isExtensionContextValid()) {
        console.warn('Safari Monitor: Extension context invalidated during scan');
        stopMonitoring();
        return;
    }
    
    const tableBody = document.querySelector(CONFIG.tableBodySelector);
    
    if (!tableBody) {
        console.warn('Safari Monitor: Table body not found');
        return;
    }
    
    const rows = tableBody.querySelectorAll(CONFIG.rowSelector);
    const currentCount = rows.length;
    const newRequests = [];
    
    // Log current count
    console.log(`Safari Monitor: Found ${currentCount} total requests in table`);
    
    // Track IDs for this scan
    const currentIds = new Set();
    
    rows.forEach((row, index) => {
        const requestId = extractRequestId(row);
        
        if (!requestId) {
            console.warn(`Safari Monitor: Row ${index + 1} has no ID - skipping`);
            return;
        }
        
        // Check for duplicate IDs in current scan
        if (currentIds.has(requestId)) {
            console.warn(`Safari Monitor: Duplicate ID detected in same scan: ${requestId}`);
        }
        currentIds.add(requestId);
        
        if (!knownRequestIds.has(requestId)) {
            // New request found!
            console.log(`Safari Monitor: NEW REQUEST detected - ID: ${requestId}`);
            const requestData = extractRequestData(row);
            newRequests.push(requestData);
            // NOTE: Do NOT add to knownRequestIds here - only after successful detail fetch
        } else {
            console.log(`Safari Monitor: Known request (skipping) - ID: ${requestId}`);
        }
    });
    
    if (newRequests.length > 0) {
        if (silentMode) {
            console.log('Safari Monitor: Silent mode - marked', newRequests.length, 'request(s) as known (no notification)');
            // In silent mode, mark all as known immediately (first run)
            newRequests.forEach(request => {
                knownRequestIds.add(request.id);
            });
            saveKnownRequestIds();
        } else {
            console.log('Safari Monitor: Found', newRequests.length, 'NEW request(s) - will fetch details and mark as known only after success');
            handleNewRequests(newRequests);
            // NOTE: saveKnownRequestIds() is called in handleNewRequests() after successful fetch
        }
    } else {
        console.log('Safari Monitor: No new requests');
    }
}

/**
 * Extract request ID from a row
 */
function extractRequestId(row) {
    // Try multiple methods to get unique identifier
    // Priority: Ref. no. > data-id > link ID > hash
    
    // Method 0: Extract Reference Number (BEST - most reliable)
    // Look for pattern: (Ref. no. 1029212) or "Ref. no. 1029212" or similar
    const rowText = row.textContent;
    const refMatch = rowText.match(/Ref\.?\s*no\.?\s*(\d+)/i);
    if (refMatch) {
        const refNo = refMatch[1];
        console.log('Safari Monitor: Using reference number method:', refNo);
        return 'ref-' + refNo;
    }
    
    // Method 1: data-id attribute
    if (row.dataset.id) {
        console.log('Safari Monitor: Using data-id method:', row.dataset.id);
        return 'data-' + row.dataset.id;
    }
    
    // Method 2a: ID from any link in the row
    const link = row.querySelector('a[href*="/requests/"]');
    if (link) {
        const match = link.href.match(/\/requests\/(\d+)/);
        if (match) {
            console.log('Safari Monitor: Using link ID method:', match[1]);
            return 'link-' + match[1];
        }
    }
    
    // Method 2b: Try to find any href with a number
    const anyLink = row.querySelector('a[href]');
    if (anyLink) {
        const match = anyLink.href.match(/\/(\d+)/);
        if (match) {
            console.log('Safari Monitor: Using generic link ID method:', match[1]);
            return 'linkgen-' + match[1];
        }
    }
    
    // Method 3: Generate from STABLE row content (fallback)
    // Only use stable fields that won't change: customer name, destination, dates
    const cells = row.querySelectorAll('td');
    if (cells.length >= 3) {
        // Use only the first 3 cells (usually stable: name, destination, date)
        // Remove any time components, whitespace, and normalize
        const stableTexts = Array.from(cells).slice(0, 3).map(cell => {
            let text = cell.textContent.trim();
            // Remove time components like "2 hours ago" or timestamps
            text = text.replace(/\d+\s*(hour|min|second|day)s?\s*ago/gi, '');
            text = text.replace(/\d{1,2}:\d{2}(:\d{2})?/g, ''); // Remove times
            text = text.trim();
            return text;
        }).filter(t => t.length > 0);
        
        if (stableTexts.length > 0) {
            const text = stableTexts.join('|');
            const id = hashCode(text).toString();
            console.log('Safari Monitor: Using hash method:', id, 'from text:', text.substring(0, 50) + '...');
            return 'hash-' + id;
        }
    }
    
    console.warn('Safari Monitor: Could not extract ID from row');
    return null;
}

/**
 * Extract company name from the page header
 */
function extractCompanyName() {
    try {
        // Look for the company name in the header .info div
        const infoDiv = document.querySelector('div.info');
        if (infoDiv) {
            const nameElement = infoDiv.querySelector('ul.links li.name');
            if (nameElement) {
                const companyName = nameElement.textContent.trim();
                console.log('Safari Monitor: Extracted company name:', companyName);
                return companyName;
            }
        }
        
        console.warn('Safari Monitor: Could not find company name in header');
        return null;
    } catch (error) {
        console.error('Safari Monitor: Error extracting company name:', error);
        return null;
    }
}

/**
 * Extract request data from a row
 */
function extractRequestData(row) {
    const cells = row.querySelectorAll('td');
    const rowText = row.textContent;
    
    const data = {
        id: extractRequestId(row),
        timestamp: new Date().toISOString(),
        cells: []
    };
    
    // Extract company name from page header (for email routing)
    const companyName = extractCompanyName();
    if (companyName) {
        data.companyName = companyName;
    }
    
    // Extract reference number from the span.refnr element
    const refElement = row.querySelector('.refnr');
    if (refElement) {
        const refMatch = refElement.textContent.match(/Ref\.?\s*no\.?\s*(\d+)/i);
        if (refMatch) {
            data.referenceNumber = refMatch[1];
        }
    } else {
        // Fallback: try to find in row text
        const refMatch = rowText.match(/Ref\.?\s*no\.?\s*(\d+)/i);
        if (refMatch) {
            data.referenceNumber = refMatch[1];
        }
    }
    
    // Extract date from the first cell with div structure
    const firstCell = cells[0];
    if (firstCell) {
        const dateDiv = firstCell.querySelector('div');
        if (dateDiv) {
            // Get the visible date text (not the hidden span)
            const dateText = Array.from(dateDiv.childNodes)
                .filter(node => node.nodeType === Node.TEXT_NODE)
                .map(node => node.textContent.trim())
                .join(' ')
                .trim();
            if (dateText) {
                data.date = dateText;
            }
        }
        if (!data.date) {
            data.date = firstCell.textContent.trim();
        }
    }
    
    // Extract customer name and email from td.request-title-col
    const titleCell = row.querySelector('td.request-title-col');
    if (titleCell) {
        // Find the anchor tag with customer info
        const customerLink = titleCell.querySelector('a[data-enquiry-id]');
        if (customerLink) {
            // Extract customer name from <strong> tag
            const strongTag = customerLink.querySelector('strong');
            if (strongTag) {
                data.customerName = strongTag.textContent.trim();
            }
            
            // Extract email from the link text (format: "Name - email@domain.com")
            const linkText = customerLink.textContent;
            const emailMatch = linkText.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/);
            if (emailMatch) {
                data.customerEmail = emailMatch[1];
            }
            
            // Get the enquiry ID and hash for fetching details
            const enquiryId = customerLink.getAttribute('data-enquiry-id');
            const hash = customerLink.getAttribute('data-hash');
            
            if (enquiryId) {
                data.enquiryId = enquiryId;
                data.link = `https://operators.safaribookings.com/requests/${enquiryId}`;
                
                // Store hash for fetching detailed information
                if (hash) {
                    data.hash = hash;
                    data.detailsUrl = `https://operators.safaribookings.com/requests/showenquiry?e=${enquiryId}&h=${hash}`;
                }
            }
        }
        
        // Fallback: try to extract from cell text if link parsing failed
        if (!data.customerName || !data.customerEmail) {
            const cellText = titleCell.textContent.trim();
            
            if (!data.customerName) {
                // Extract name (before the dash or email)
                const nameMatch = cellText.match(/^([^-]+?)(?:\s*-\s*[a-zA-Z0-9._-]+@|$)/);
                if (nameMatch) {
                    data.customerName = nameMatch[1].trim();
                }
            }
            
            if (!data.customerEmail) {
                // Extract email
                const emailMatch = cellText.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/);
                if (emailMatch) {
                    data.customerEmail = emailMatch[1];
                }
            }
        }
    }
    
    // Extract country flag info if available
    const flagImg = row.querySelector('img.flag');
    if (flagImg) {
        data.country = flagImg.getAttribute('title') || flagImg.getAttribute('alt');
    }
    
    // Store all cells for debugging
    cells.forEach((cell, index) => {
        data.cells.push({
            index: index,
            text: cell.textContent.trim(),
            html: cell.innerHTML
        });
    });
    
    return data;
}

/**
 * Delay helper function for request throttling
 */
function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Fetch detailed quote request information with retry logic
 */
async function fetchQuoteDetails(detailsUrl, retryCount = 5, retryDelay = 3000) {
    let lastError = null;
    
    for (let attempt = 1; attempt <= retryCount; attempt++) {
        try {
            console.log(`Safari Monitor: Fetching quote details from: ${detailsUrl} (Attempt ${attempt}/${retryCount})`);
            
            // Add a small delay between retries to avoid rate limiting
            if (attempt > 1) {
                const backoffDelay = retryDelay * attempt;
                console.log(`Safari Monitor: Waiting ${backoffDelay}ms before retry...`);
                await delay(backoffDelay);
            }
            
            const response = await fetch(detailsUrl, {
                method: 'GET',
                credentials: 'include', // Include cookies for authentication
                headers: {
                    'X-Requested-With': 'XMLHttpRequest',
                    'Cache-Control': 'no-cache'
                }
            });
            
            if (!response.ok) {
                console.error(`Safari Monitor: Failed to fetch quote details (HTTP ${response.status})`);
                lastError = new Error(`HTTP ${response.status}`);
                
                // If it's a 404 or 403, don't retry
                if (response.status === 404 || response.status === 403) {
                    console.error('Safari Monitor: Permanent error, not retrying');
                    return null;
                }
                
                // Otherwise, retry
                continue;
            }
            
            const html = await response.text();
            
            // Validate that we actually got HTML content
            if (!html || html.length < 100) {
                console.warn('Safari Monitor: Received empty or invalid HTML response');
                lastError = new Error('Empty or invalid HTML');
                continue;
            }
            
            console.log('Safari Monitor: Quote details HTML received, length:', html.length);
            
            // Parse the HTML to extract details
            const parser = new DOMParser();
            const doc = parser.parseFromString(html, 'text/html');
            
            // Validate that parsing was successful
            if (!doc || !doc.body) {
                console.error('Safari Monitor: Failed to parse HTML document');
                lastError = new Error('HTML parsing failed');
                continue;
            }
            
            const details = {};
            
            // Extract Tour
            const tourLink = doc.querySelector('a[href*="safaribookings.com/tours/"]');
            if (tourLink) {
                details.tour = tourLink.textContent.trim();
                details.tourUrl = tourLink.getAttribute('href');
                console.log('Safari Monitor: Extracted tour:', details.tour);
            } else {
                console.warn('Safari Monitor: Tour link not found');
            }
            
            // Extract Travelers - extract just the traveler count/description
            const travelersCell = Array.from(doc.querySelectorAll('td')).find(td => 
                td.textContent.includes('Travelers:') || td.textContent.includes('Travellers:')
            );
            if (travelersCell) {
                // Extract text after "Travelers:" but before any other labels like "Travel Date:"
                let travelersText = travelersCell.textContent
                    .replace(/Travelers?:/, '')
                    .split('Travel Date:')[0]  // Stop at "Travel Date:" if present
                    .split('Phone')[0]         // Stop at "Phone" if present
                    .trim();
                // Clean up whitespace
                details.travelers = travelersText.replace(/\s+/g, ' ').trim();
                console.log('Safari Monitor: Extracted travelers:', details.travelers);
            } else {
                console.warn('Safari Monitor: Travelers not found in HTML');
            }
            
            // Extract Travel Date - look for cell containing "Start on"
            const travelDateCell = Array.from(doc.querySelectorAll('td')).find(td => 
                td.textContent.includes('Start on')
            );
            if (travelDateCell) {
                const dateText = travelDateCell.textContent.trim();
                console.log('Safari Monitor: Found travel date cell, text:', dateText.substring(0, 100));
                // Extract the date part (e.g., "Start on Jun 9, 2026")
                const dateMatch = dateText.match(/Start on ([A-Za-z]+ \d+, \d{4})/);
                if (dateMatch) {
                    const rawDate = dateMatch[1]; // "Jun 9, 2026"
                    // Convert to DD-MM-YYYY format
                    const date = new Date(rawDate);
                    if (!isNaN(date.getTime())) {
                        const day = String(date.getDate()).padStart(2, '0');
                        const month = String(date.getMonth() + 1).padStart(2, '0');
                        const year = date.getFullYear();
                        details.travelDate = `${day}-${month}-${year}`;
                        details.travelDateRaw = rawDate;
                    } else {
                        details.travelDate = rawDate;
                    }
                    console.log('Safari Monitor: Extracted travel date:', details.travelDate);
                } else {
                    console.warn('Safari Monitor: Travel date text found but pattern did not match:', dateText);
                }
                
                // Check if date is flexible
                if (dateText.includes('flexible')) {
                    details.dateFlexible = true;
                    console.log('Safari Monitor: Date is flexible');
                }
            } else {
                console.warn('Safari Monitor: Travel date cell not found in HTML');
            }
            
            // Extract Phone Number - look for phone number pattern after "Phone No."
            const phoneCells = Array.from(doc.querySelectorAll('td'));
            let phoneNumber = null;
            
            for (const cell of phoneCells) {
                const text = cell.textContent;
                if (text.includes('Phone No.') || text.includes('Phone:')) {
                    // Extract phone number pattern: starts with + followed by digits
                    const phoneMatch = text.match(/\+\d{10,15}/);
                    if (phoneMatch) {
                        phoneNumber = phoneMatch[0];
                        break;
                    }
                }
            }
            
            if (phoneNumber) {
                details.phoneNumber = phoneNumber;
                console.log('Safari Monitor: Extracted phone:', details.phoneNumber);
            } else {
                console.warn('Safari Monitor: Phone number not found');
            }
            
            // Extract Client's Request
            const clientRequestCell = doc.querySelector('td.no-link[bgcolor="#fceec9"]');
            if (clientRequestCell) {
                details.clientRequest = clientRequestCell.textContent.trim();
                console.log('Safari Monitor: Extracted client request, length:', details.clientRequest.length, 'chars');
            } else {
                console.warn('Safari Monitor: Client request not found');
            }
            
            // Extract Estimated Value
            const valueSection = doc.getElementById('value-and-cost');
            if (valueSection) {
                const valueText = valueSection.textContent;
                
                // Extract USD value
                const usdMatch = valueText.match(/\$\s*([\d,]+)/);
                if (usdMatch) {
                    details.estimatedValueUSD = usdMatch[1].replace(',', '');
                    console.log('Safari Monitor: Extracted USD value:', details.estimatedValueUSD);
                }
                
                // Extract EUR value
                const eurMatch = valueText.match(/€\s*([\d.,]+)/);
                if (eurMatch) {
                    details.estimatedValueEUR = eurMatch[1].replace('.', '').replace(',', '.');
                    console.log('Safari Monitor: Extracted EUR value:', details.estimatedValueEUR);
                }
            } else {
                console.warn('Safari Monitor: Value section not found');
            }
            
            // Log what was extracted
            console.log(`Safari Monitor: ✅ Successfully extracted quote details on attempt ${attempt}`);
            console.log('Safari Monitor: Extracted data summary:', {
                tour: details.tour ? '✅' : '❌',
                travelers: details.travelers ? '✅' : '❌',
                travelDate: details.travelDate ? '✅' : '❌',
                phoneNumber: details.phoneNumber ? '✅' : '❌',
                clientRequest: details.clientRequest ? '✅' : '❌',
                estimatedValue: (details.estimatedValueUSD || details.estimatedValueEUR) ? '✅' : '❌'
            });
            return details;
            
        } catch (error) {
            console.error(`Safari Monitor: Error fetching quote details (Attempt ${attempt}/${retryCount}):`, error);
            lastError = error;
            
            // If it's a network error, we should retry
            if (attempt < retryCount) {
                console.log('Safari Monitor: Will retry...');
                continue;
            }
        }
    }
    
    // All retries failed
    console.error('Safari Monitor: ❌ All retry attempts failed for:', detailsUrl);
    console.error('Safari Monitor: Last error:', lastError);
    return null;
}

/**
 * Check if extension context is valid
 */
function isExtensionContextValid() {
    try {
        // Try to access chrome.runtime.id
        return chrome.runtime && chrome.runtime.id !== undefined;
    } catch (error) {
        return false;
    }
}

/**
 * Handle new requests found with sequential processing and rate limiting
 */
async function handleNewRequests(requests) {
    // Set flag to prevent page refresh during fetch
    isFetchingDetails = true;
    console.log('Safari Monitor: 🔒 Auto-refresh LOCKED during detail fetch');
    
    // Check if extension context is still valid
    if (!isExtensionContextValid()) {
        console.warn('Safari Monitor: Extension context invalidated, stopping monitoring...');
        isFetchingDetails = false; // Unlock before returning
        stopMonitoring();
        console.log('Safari Monitor: Please reload the page to restart monitoring');
        return;
    }
    
    // Fetch detailed information for each request
    console.log('Safari Monitor: Fetching detailed information for', requests.length, 'request(s)...');
    
    // Process requests sequentially with delay to avoid overwhelming the server
    const enrichedRequests = [];
    const REQUEST_DELAY = 500; // 500ms delay between requests
    
    for (let i = 0; i < requests.length; i++) {
        const request = requests[i];
        
        console.log(`Safari Monitor: Processing request ${i + 1}/${requests.length}`);
        
        // If we have a details URL, fetch the detailed information
        if (request.detailsUrl) {
            console.log('Safari Monitor: ✅ Has detailsUrl for request:', request.referenceNumber);
            console.log('Safari Monitor: Fetching details for request:', request.referenceNumber);
            
            const details = await fetchQuoteDetails(request.detailsUrl);
            
            if (details) {
                // Validate that we got essential data
                const hasEssentialData = details.tour && details.travelers && details.travelDate;
                
                if (hasEssentialData) {
                    // Successfully fetched complete details - NOW mark as known
                    console.log('Safari Monitor: ✅ Successfully fetched complete details for:', request.referenceNumber);
                    knownRequestIds.add(request.id);
                    
                    // Merge the detailed information with the basic request data
                    enrichedRequests.push({
                        ...request,
                        ...details
                    });
                } else {
                    console.warn('Safari Monitor: ⚠️ Incomplete details for request:', request.referenceNumber);
                    console.warn('Safari Monitor: Missing:', {
                        tour: !details.tour,
                        travelers: !details.travelers,
                        travelDate: !details.travelDate
                    });
                    console.warn('Safari Monitor: Will retry on next scan (not marked as known)');
                    // Do NOT add to enrichedRequests - will retry on next scan
                }
            } else {
                console.warn('Safari Monitor: ❌ Could not fetch details for request:', request.referenceNumber);
                console.warn('Safari Monitor: Will retry on next scan (not marked as known)');
                // Do NOT add to enrichedRequests - will retry on next scan
            }
        } else {
            console.warn('Safari Monitor: ❌ No detailsUrl for request:', request.referenceNumber, '- skipping detailed fetch');
            console.warn('Safari Monitor: Request data:', {
                enquiryId: request.enquiryId,
                hash: request.hash,
                hasLink: !!request.link
            });
            // If no detailsUrl, mark as known to avoid infinite retries
            // But log it as potentially incomplete
            console.warn('Safari Monitor: ⚠️ Marking as known despite missing detailsUrl to prevent infinite retries');
            knownRequestIds.add(request.id);
            enrichedRequests.push(request);
        }
        
        // Add delay between requests (except for the last one)
        if (i < requests.length - 1) {
            console.log(`Safari Monitor: Waiting ${REQUEST_DELAY}ms before next request...`);
            await delay(REQUEST_DELAY);
        }
    }
    
    console.log('Safari Monitor: Enriched', enrichedRequests.length, 'requests with detailed information');
    
    // Only send notification if we have successfully enriched requests
    if (enrichedRequests.length > 0) {
        // Send to background script for notification
        try {
            chrome.runtime.sendMessage({
                action: 'newRequestsFound',
                requests: enrichedRequests,
                count: enrichedRequests.length
            }, (response) => {
                // Check for errors
                if (chrome.runtime.lastError) {
                    console.warn('Safari Monitor: Could not send to background (extension may have been reloaded)');
                    // Extension was reloaded - stop monitoring and inform user
                    stopMonitoring();
                    console.log('Safari Monitor: Extension was reloaded. Please reload this page to restart monitoring.');
                }
            });
        } catch (error) {
            console.warn('Safari Monitor: Extension context invalidated:', error.message);
            stopMonitoring();
            console.log('Safari Monitor: Please reload the page to restart monitoring');
        }
        
        // Save known request IDs after successful processing
        saveKnownRequestIds();
    } else {
        console.log('Safari Monitor: No complete requests to send - will retry incomplete ones on next scan');
    }
    
    // Log details
    enrichedRequests.forEach((request, index) => {
        console.log(`Safari Monitor: New Request ${index + 1}:`, request);
    });
    
    // Unlock auto-refresh
    isFetchingDetails = false;
    console.log('Safari Monitor: 🔓 Auto-refresh UNLOCKED - detail fetch complete');
}

/**
 * Save known request IDs to storage
 */
function saveKnownRequestIds() {
    chrome.storage.local.set({
        knownRequestIds: Array.from(knownRequestIds)
    });
}

/**
 * Simple hash function for generating IDs
 */
function hashCode(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash);
}

/**
 * Check if we're on the correct page
 */
function isCorrectPage() {
    return window.location.href.includes('/requests');
}

/**
 * Page visibility change handler
 */
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && isMonitoring) {
        console.log('Safari Monitor: Page visible, scanning...');
        scanForNewRequests();
    }
});

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// Export for debugging
window.safariMonitor = {
    startMonitoring,
    stopMonitoring,
    scanForNewRequests,
    getKnownRequestsCount: () => knownRequestIds.size,
    clearKnownRequests: () => {
        knownRequestIds.clear();
        saveKnownRequestIds();
    },
    // Debug functions
    getStatus: () => {
        return {
            isMonitoring: isMonitoring,
            checkIntervalId: checkIntervalId,
            refreshIntervalId: refreshIntervalId,
            knownRequests: knownRequestIds.size,
            checkInterval: CONFIG.checkInterval,
            refreshInterval: CONFIG.pageRefreshInterval
        };
    },
    forceSetupRefresh: () => {
        // Clear existing
        if (refreshIntervalId) {
            clearInterval(refreshIntervalId);
        }
        
        // Set up refresh
        refreshIntervalId = setInterval(() => {
            console.log('🔄 Force refresh: Reloading page...');
            window.location.reload();
        }, CONFIG.pageRefreshInterval);
        
        console.log(`✅ Refresh interval forcefully set to ${CONFIG.pageRefreshInterval / 1000} seconds`);
        console.log('Refresh ID:', refreshIntervalId);
        return refreshIntervalId;
    },
    // Diagnostic functions
    showAllRequests: () => {
        const tableBody = document.querySelector(CONFIG.tableBodySelector);
        if (!tableBody) {
            console.log('❌ Table not found');
            return;
        }
        
        const rows = tableBody.querySelectorAll(CONFIG.rowSelector);
        console.log(`\n=== Current Requests (${rows.length} total) ===`);
        
        rows.forEach((row, index) => {
            const requestId = extractRequestId(row);
            const isKnown = knownRequestIds.has(requestId);
            console.log(`${index + 1}. ID: ${requestId} | Known: ${isKnown ? '✅ YES' : '❌ NO'}`);
        });
        
        console.log(`\n=== Known Request IDs (${knownRequestIds.size}) ===`);
        console.log(Array.from(knownRequestIds));
    },
    getKnownIds: () => Array.from(knownRequestIds),
    testIdExtraction: () => {
        const tableBody = document.querySelector(CONFIG.tableBodySelector);
        if (!tableBody) {
            console.log('❌ Table not found');
            return;
        }
        
        const rows = tableBody.querySelectorAll(CONFIG.rowSelector);
        console.log(`\n=== Testing ID Extraction on ${rows.length} rows ===`);
        
        rows.forEach((row, index) => {
            console.log(`\nRow ${index + 1}:`);
            extractRequestId(row); // This will log the method used
        });
    }
};
