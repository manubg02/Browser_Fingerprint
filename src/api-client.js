/**
 * API Client for Privacy-First Fingerprinting System
 * Handles all HTTP communication with the Express.js backend
 * 
 * Features:
 * - Smart server detection for network access
 * - Retry logic for failed requests
 * - Error handling and logging
 * - Request timeout management
 * - CORS-compatible requests
 * 
 * @version 5.0.1 - Fixed remote access support
 * @author Research Project
 */
class ApiClient {
    constructor(config = {}) {
        // Allow manual override first
        if (config.baseURL) {
            this.baseURL = config.baseURL;
        } else {
            // Auto-detect based on current access
            this.baseURL = this.detectServerURL();
        }
        
        this.timeout = config.timeout || 10000; // 10 seconds
        this.maxRetries = 1;
        this.retryDelay = config.retryDelay || 1000; // 1 second
    }

    /**
     * Update the base URL for API calls
     * @param {string} newBaseURL - The new base URL to use
     */
    updateBaseURL(newBaseURL) {
        console.log(`🔄 Updating API base URL from ${this.baseURL} to ${newBaseURL}`);
        this.baseURL = newBaseURL;
    }

    /**
     * Automatically detect the correct server URL
     * @private
     * @returns {string} The server base URL
     */
    detectServerURL() {
        // If we're in a browser environment
        if (typeof window !== 'undefined') {
            const hostname = window.location.hostname;
            const protocol = window.location.protocol;
            const isHTTPS = protocol === 'https:';
            
            console.log('🔍 Detecting server URL from:', {
                hostname,
                protocol,
                isHTTPS
            });
            
            // CRITICAL FIX: Never use 'localhost' when accessing from a remote machine
            // If we're accessing from an IP address or domain, use that same address for the backend
            
            // Check if we're accessing locally
            const isLocalAccess = hostname === 'localhost' || hostname === '127.0.0.1';
            
            if (isLocalAccess) {
                // Local access - use localhost
                console.log(`📍 Detected local access`);
                // For local access, prefer HTTP to avoid certificate issues
                return 'http://localhost:3000';
            } else {
                // Remote access - use the same hostname as the frontend
                console.log(`📍 Detected remote access from: ${hostname}`);
                
                // For remote access with HTTPS frontend, try HTTPS backend first
                // but have HTTP as fallback since mixed content might be blocked
                if (isHTTPS) {
                    // Will try HTTPS first, then fall back to HTTP in findWorkingServer
                    console.log(`📍 Remote HTTPS access - will try HTTPS backend at port 3443`);
                    return `https://${hostname}:3443`;
                } else {
                    // HTTP access - use HTTP backend
                    console.log(`📍 Remote HTTP access - using HTTP backend at port 3000`);
                    return `http://${hostname}:3000`;
                }
            }
        }
        
        // Default fallback
        console.log('📍 Using default localhost (non-browser environment)');
        return 'http://localhost:3000';
    }

    /**
     * Try to find a working server URL
     * @returns {Promise<string|null>} Working server URL or null
     */
    async findWorkingServer() {
        const isHTTPS = window.location.protocol === 'https:';
        const hostname = window.location.hostname;
        const isLocalAccess = hostname === 'localhost' || hostname === '127.0.0.1';
        
        // Build list of URLs to try based on context
        let urlsToTry = [];
        
        if (isLocalAccess) {
            // For local access, try localhost variations
            urlsToTry = [
                'http://localhost:3000',
                'http://127.0.0.1:3000',
                'https://localhost:3443',
                'https://127.0.0.1:3443'
            ];
        } else {
            // For remote access, NEVER try localhost - only use the actual hostname
            if (isHTTPS) {
                // HTTPS frontend - try HTTPS backend first, but include HTTP as fallback
                urlsToTry = [
                    `https://${hostname}:3443`,  // HTTPS backend
                    // Note: HTTP might be blocked by mixed content policy
                    // but we include it as last resort
                ];
                
                // Try to detect if we can use HTTP (not recommended but sometimes necessary)
                if (!this.isMixedContentBlocked()) {
                    urlsToTry.push(`http://${hostname}:3000`);
                }
            } else {
                // HTTP frontend - can use either
                urlsToTry = [
                    `http://${hostname}:3000`,   // HTTP backend
                    `https://${hostname}:3443`   // HTTPS backend as fallback
                ];
            }
        }
        
        // Remove duplicates
        urlsToTry = [...new Set(urlsToTry)];
        
        console.log('🔍 Attempting to find working server from:', urlsToTry);
        console.log(`📋 Access type: ${isLocalAccess ? 'LOCAL' : 'REMOTE'}, Protocol: ${window.location.protocol}`);
        
        for (const url of urlsToTry) {
            try {
                // Add timeout to fetch
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 3000);
                
                const response = await fetch(`${url}/health`, {
                    method: 'GET',
                    mode: 'cors',
                    signal: controller.signal,
                    // Don't send credentials for health check to avoid CORS issues
                    credentials: 'omit'
                });
                
                clearTimeout(timeoutId);
                
                if (response.ok) {
                    console.log(`✅ Found working server at: ${url}`);
                    
                    // Warn about potential issues
                    if (isHTTPS && url.startsWith('http:') && !isLocalAccess) {
                        console.warn('⚠️ Using HTTP backend with HTTPS frontend - this may not work due to mixed content blocking!');
                        console.warn('💡 Solution: Either access the demo via HTTP or set up HTTPS certificates for the backend');
                    }
                    
                    return url;
                }
            } catch (error) {
                if (error.name === 'AbortError') {
                    console.log(`⏱️ Server timeout at: ${url}`);
                } else if (error.message.includes('Mixed Content')) {
                    console.log(`🚫 Mixed content blocked for: ${url}`);
                } else if (error.message.includes('SSL') || error.message.includes('certificate')) {
                    console.log(`🔒 Certificate issue at: ${url} - ${error.message}`);
                } else {
                    console.log(`❌ Server not responding at: ${url} (${error.message})`);
                }
            }
        }
        
        // Provide helpful error message based on the situation
        if (!isLocalAccess && isHTTPS) {
            console.error('❌ No working server found for remote HTTPS access');
            console.error('💡 Solutions:');
            console.error('   1. Access the demo via HTTP instead: http://' + hostname + ':3001');
            console.error('   2. Set up SSL certificates for the backend server (port 3443)');
            console.error('   3. Accept the self-signed certificate by visiting: https://' + hostname + ':3443/health');
        } else {
            console.error('❌ No working server found. Ensure backend is running on port 3000 (HTTP) or 3443 (HTTPS)');
        }
        
        return null;
    }

    /**
     * Check if mixed content is likely to be blocked
     * @private
     * @returns {boolean} True if mixed content will be blocked
     */
    isMixedContentBlocked() {
        // If we're on HTTPS, mixed content (HTTP requests) will likely be blocked
        // unless the user has explicitly allowed it (rare)
        return window.location.protocol === 'https:';
    }

    /**
     * Submit complete fingerprint data to server
     * @param {Object} fingerprintData - Complete fingerprint object from WebFingerprinter
     * @returns {Promise<Object>} Server response
     */
    async submitFingerprint(fingerprintData) {
        const endpoint = '/api/fingerprint/submit';
        
        try {
            const response = await this._makeRequest('POST', endpoint, fingerprintData);
            return response;
            
        } catch (error) {
            console.error('❌ Failed to submit fingerprint:', error);
            console.error('Server URL was:', this.baseURL);
            
            // Try to find a working server
            const workingURL = await this.findWorkingServer();
            if (workingURL && workingURL !== this.baseURL) {
                console.log(`🔄 Retrying with discovered server: ${workingURL}`);
                this.baseURL = workingURL;
                return this.submitFingerprint(fingerprintData);
            }
            
            throw error;
        }
    }

    /**
     * Get system statistics from server
     * @returns {Promise<Object>} System statistics
     */
    async getStats() {
        const endpoint = '/api/fingerprint/stats';
        
        try {
            return await this._makeRequest('GET', endpoint);
        } catch (error) {
            console.error('Failed to get statistics:', error);
            throw error;
        }
    }

    /**
     * Get specific user information by UUID
     * @param {string} uuid - User UUID
     * @returns {Promise<Object>} User information
     */
    async getUserInfo(uuid) {
        const endpoint = `/api/fingerprint/user/${uuid}`;
        
        try {
            return await this._makeRequest('GET', endpoint);
        } catch (error) {
            console.error('Failed to get user info:', error);
            throw error;
        }
    }

    /**
     * Delete user data (GDPR compliance)
     * @param {string} uuid - User UUID to delete
     * @returns {Promise<Object>} Deletion confirmation
     */
    async deleteUser(uuid) {
        const endpoint = `/api/fingerprint/user/${uuid}`;
        
        try {
            return await this._makeRequest('DELETE', endpoint);
        } catch (error) {
            console.error('Failed to delete user:', error);
            throw error;
        }
    }

    /**
     * Check server health status
     * @returns {Promise<Object>} Health status
     */
    async healthCheck() {
        const endpoint = '/health';
        
        try {
            return await this._makeRequest('GET', endpoint);
        } catch (error) {
            console.error('Health check failed:', error);
            throw error;
        }
    }

    /**
     * Test server connection with auto-discovery
     * @returns {Promise<boolean>} True if server is reachable
     */
    async testConnection() {
        try {
            await this.healthCheck();
            console.log(`✅ Server connection successful: ${this.baseURL}`);
            return true;
        } catch (error) {
            console.error(`❌ Server connection failed at ${this.baseURL}:`, error.message);
            
            // Try to find a working server
            const workingURL = await this.findWorkingServer();
            if (workingURL) {
                this.baseURL = workingURL;
                console.log(`✅ Found working server at: ${workingURL}`);
                return true;
            }
            
            return false;
        }
    }

    /**
     * Update the server URL dynamically
     * @param {string} newURL - New server URL
     */
    updateServerURL(newURL) {
        this.baseURL = newURL;
        console.log(`🔄 API Client server URL updated to: ${this.baseURL}`);
    }

    /**
     * Make HTTP request with retry logic
     * @private
     * @param {string} method - HTTP method
     * @param {string} endpoint - API endpoint
     * @param {Object} data - Request data (for POST/PUT)
     * @returns {Promise<Object>} Response data
     */
    async _makeRequest(method, endpoint, data = null) {
        const url = `${this.baseURL}${endpoint}`;
        let lastError;
        
        for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
            try {
                const response = await this._fetchWithTimeout(url, {
                    method: method,
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                    },
                    mode: 'cors',
                    credentials: 'include',
                    body: data ? JSON.stringify(data) : null,
                });
                
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }
                
                const responseData = await response.json();
                return responseData;
                
            } catch (error) {
                lastError = error;
                
                console.warn(`Request attempt ${attempt}/${this.maxRetries} failed:`, {
                    method,
                    endpoint,
                    url,
                    error: error.message
                });
                
                // Don't retry on client errors (4xx)
                if (error.message.includes('HTTP 4')) {
                    throw error;
                }
                
                // Wait before retrying (except on last attempt)
                if (attempt < this.maxRetries) {
                    await this._delay(this.retryDelay * attempt);
                }
            }
        }
        
        throw new Error(`All ${this.maxRetries} attempts failed. Last error: ${lastError.message}`);
    }

    /**
     * Fetch with timeout support
     * @private
     * @param {string} url - Request URL
     * @param {Object} options - Fetch options
     * @returns {Promise<Response>} Fetch response
     */
    async _fetchWithTimeout(url, options) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);
        
        try {
            const response = await fetch(url, {
                ...options,
                signal: controller.signal
            });
            clearTimeout(timeoutId);
            return response;
        } catch (error) {
            clearTimeout(timeoutId);
            if (error.name === 'AbortError') {
                throw new Error('Request timeout');
            }
            throw error;
        }
    }

    /**
     * Delay execution for specified milliseconds
     * @private
     * @param {number} ms - Milliseconds to delay
     * @returns {Promise<void>}
     */
    _delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Get configuration information
     * @returns {Object} Current configuration
     */
    getConfig() {
        return {
            baseURL: this.baseURL,
            timeout: this.timeout,
            maxRetries: this.maxRetries,
            retryDelay: this.retryDelay,
            detectedHost: typeof window !== 'undefined' ? window.location.hostname : 'unknown',
            currentURL: typeof window !== 'undefined' ? window.location.href : 'unknown',
            isRemoteAccess: typeof window !== 'undefined' && 
                           window.location.hostname !== 'localhost' && 
                           window.location.hostname !== '127.0.0.1'
        };
    }

    /**
     * Update client configuration
     * @param {Object} newConfig - New configuration options
     */
    updateConfig(newConfig) {
        if (newConfig.baseURL) this.baseURL = newConfig.baseURL;
        if (newConfig.timeout) this.timeout = newConfig.timeout;
        if (newConfig.maxRetries) this.maxRetries = newConfig.maxRetries;
        if (newConfig.retryDelay) this.retryDelay = newConfig.retryDelay;
        
    }
}

// Export for ES6 modules
export default ApiClient;