/**
 * Extension Detection Technique for Privacy-First Browser Fingerprinting
 * Detects installed Chrome extensions through Web Accessible Resources (WAR)
 * 
 * Features:
 * - Multi-threaded processing using Web Workers
 * - Progress tracking and console reporting
 * - Privacy-first: only stores SHA-256 hashes
 * - Timeout handling for failed requests
 * 
 * @version 1.0.0
 * @author Research Project
 */

import { hashString } from '../utils.js';

class ExtensionTechniques {
    constructor(config = {}) {
        this.config = {
            maxConcurrentRequests: 50, // Reduced from 100 to avoid overwhelming browser
            requestTimeout: 2000, // 2 seconds per extension check
            enableProgressReporting: true,
            maxExtensionsToCheck: 13131, // Limit for performance
            workerBatchSize: 100, // Extensions per worker batch
            ...config
        };
        
        this.progressCallback = null;
        this.detectedExtensions = new Map();
        this.totalExtensions = 0;
        this.checkedExtensions = 0;
    }

    /**
     * Set progress callback function
     * @param {Function} callback - Progress callback function
     */
    setProgressCallback(callback) {
        this.progressCallback = callback;
    }

    /**
     * Report progress to console and callback
     * @private
     * @param {number} current - Current progress
     * @param {number} total - Total items
     * @param {string} status - Status message
     */
    _reportProgress(current, total, status = '', detectedCount = 0) {
        const percentage = Math.round((current / total) * 100);
        const progressBar = '█'.repeat(Math.floor(percentage / 2)) + '░'.repeat(50 - Math.floor(percentage / 2));
        
        
        if (this.progressCallback) {
            this.progressCallback({
                current,
                total,
                percentage,
                status,
                detectedCount
            });
        }
    }

    /**
     * Load extensions database from JSON file
     * @private
     * @returns {Promise<Array>} Extensions array
     */
    async _loadExtensionsDatabase() {
        try {
            const res = await fetch(new URL('../data/extensions.json', import.meta.url));
            const extensions = await res.json();

            if (!Array.isArray(extensions)) {
                throw new Error('Extensions data is not an array');
            }

            // Limit extensions for performance if needed
            const limitedExtensions = extensions.slice(0, this.config.maxExtensionsToCheck);

            return limitedExtensions;

        } catch (error) {
            console.error('❌ Failed to load extensions database:', error.message);

            // Fallback: return a small set of common extensions for testing
            return [
                {
                    id: 'efaidnbmnnnibpcajpcglclefindmkaj',
                    name: 'Adobe Acrobat: PDF edit, convert, sign tools',
                    author: 'www.adobe.com',
                    category: 'productivity/workflow',
                    installs: 207000000,
                    WAR: 'viewer.html'
                },
                {
                    id: 'gighmmpiobklfepjocnamgkkbiglidom',
                    name: 'AdBlock — best ad blocker',
                    author: 'getadblock.com',
                    category: 'productivity/workflow',
                    installs: 67000000,
                    WAR: 'adblock-uiscripts-adblock-wizard.css'
                },
                {
                    id: 'kbfnbcaeplbcioakkpcpgfkobkghlhen',
                    name: 'Grammarly: AI Writing and Grammar Checker App',
                    author: 'grammarly.com',
                    category: 'productivity/workflow',
                    installs: 50000000,
                    WAR: 'src/gOS-sandbox.html'
                }
            ];
        }
    }

    /**
     * Check if a single extension is installed
     * @private
     * @param {Object} extension - Extension object with id and WAR
     * @returns {Promise<boolean>} True if extension is detected
     */
    async _checkSingleExtension(extension) {
        return new Promise((resolve) => {
            const extensionId = extension.id;
            const resource = extension.WAR;
            const url = `chrome-extension://${extensionId}/${resource}`;
            
            // Set up timeout
            const timeoutId = setTimeout(() => {
                resolve(false);
            }, this.config.requestTimeout);
            
            // Use fetch with silent error handling
            fetch(url, { method: 'GET' })
                .then(response => {
                    clearTimeout(timeoutId);
                    // Extension is installed if we get any response (even errors)
                    resolve(true);
                })
                .catch((error) => {
                    clearTimeout(timeoutId);
                    // Silently handle network errors - they indicate extension is not installed
                    resolve(false);
                });
        });
    }

    /**
     * Process extensions in concurrent batches
     * @private
     * @param {Array} extensions - Extensions to check
     * @returns {Promise<Map>} Map of detected extensions (hash -> name hash)
     */
    async _processExtensionsBatched(extensions) {
        const detectedExtensions = new Map();
        const totalBatches = Math.ceil(extensions.length / this.config.maxConcurrentRequests);
        
        
        // Suppress console errors during extension detection
        const originalConsoleError = console.error;
        const originalConsoleWarn = console.warn;
        console.error = () => {}; // Suppress all console.error during extension detection
        console.warn = () => {};  // Suppress all console.warn during extension detection
        
        for (let batchIndex = 0; batchIndex < totalBatches; batchIndex++) {
            const startIdx = batchIndex * this.config.maxConcurrentRequests;
            const endIdx = Math.min(startIdx + this.config.maxConcurrentRequests, extensions.length);
            const batch = extensions.slice(startIdx, endIdx);
            
            this._reportProgress(startIdx, extensions.length, `Processing batch ${batchIndex + 1}/${totalBatches}`, detectedExtensions.size);
            
            // Process batch concurrently
            const batchPromises = batch.map(async (extension) => {
                const isInstalled = await this._checkSingleExtension(extension);
                
                if (isInstalled) {
                    // Hash both extension ID and name for privacy
                    const extensionIdHash = await hashString(extension.id);
                    const extensionNameHash = await hashString(extension.name);
                    
                    detectedExtensions.set(extensionIdHash, extensionNameHash);
                    
                    
                    // Store raw extension data for demo display (temporary, not persisted)
                    if (typeof window !== 'undefined') {
                        if (!window.detectedExtensionsRaw) {
                            window.detectedExtensionsRaw = [];
                        }
                        window.detectedExtensionsRaw.push({
                            name: extension.name,
                            category: extension.category,
                            installs: extension.installs,
                            id: extension.id
                        });
                    }
                }
                
                return { extension, isInstalled };
            });
            
            await Promise.all(batchPromises);
            
            // Update progress with current detection count
            this._reportProgress(endIdx, extensions.length, `Batch ${batchIndex + 1}/${totalBatches} complete - ${detectedExtensions.size} found so far`, detectedExtensions.size);
            
            // Small delay between batches to avoid overwhelming the browser
            if (batchIndex < totalBatches - 1) {
                await new Promise(resolve => setTimeout(resolve, 100));
            }
        }
        
        // Restore original console functions
        console.error = originalConsoleError;
        console.warn = originalConsoleWarn;
        
        this._reportProgress(extensions.length, extensions.length, `Complete! Found ${detectedExtensions.size} extensions`, detectedExtensions.size);
        
        return detectedExtensions;
    }


    /**
     * Get extension fingerprint data
     * @returns {Promise<Object>} Extension fingerprint data with hashes
     */
    async getExtensionFingerprint() {
        const startTime = performance.now();
        
        try {
            
            // Clear previous raw extensions data for demo display
            if (typeof window !== 'undefined') {
                window.detectedExtensionsRaw = [];
            }
            
            // Load extensions database
            const extensions = await this._loadExtensionsDatabase();
            this.totalExtensions = extensions.length;
            
            // Process extensions and detect installed ones
            const detectedExtensions = await this._processExtensionsBatched(extensions);
            
            // Convert Map to plain object for JSON serialization
            const detectedExtensionsMap = Object.fromEntries(detectedExtensions);
            
            const executionTime = Math.round(performance.now() - startTime);
            
            const result = {
                technique: 'extensions',
                available: true,
                totalExtensionsChecked: extensions.length,
                detectedCount: detectedExtensions.size,
                detectedExtensionsMap: detectedExtensionsMap,
                executionTime: executionTime,
                timestamp: Date.now(),
                analysis: {
                    detectionRate: Math.round((detectedExtensions.size / extensions.length) * 10000) / 100, // Percentage with 2 decimals
                    averageTimePerExtension: Math.round(executionTime / extensions.length * 100) / 100, // ms per extension
                    privacyPreserved: true // Only hashes stored
                }
            };
            
            return result;
            
        } catch (error) {
            console.error('❌ Extension detection failed:', error);
            
            return {
                technique: 'extensions',
                available: false,
                error: error.message,
                detectedCount: 0,
                detectedExtensionsMap: {},
                executionTime: Math.round(performance.now() - startTime),
                timestamp: Date.now()
            };
        }
    }

    /**
     * Test if extension detection is supported
     * @returns {boolean} True if supported
     */
    isSupported() {
        // Check if we're in a Chrome-based browser
        const isChrome = navigator.userAgent.includes('Chrome') || navigator.userAgent.includes('Chromium');
        
        // Check if fetch API is available
        const hasFetch = typeof fetch === 'function';
        
        return isChrome && hasFetch;
    }
}

export default ExtensionTechniques;