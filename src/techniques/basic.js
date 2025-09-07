/**
 * Basic Fingerprinting Techniques - Chrome Optimized (Simplified)
 * 
 * Implements foundational fingerprinting techniques:
 * 1. User-Agent Analysis (browser/OS detection)
 * 2. Platform Detection (navigator.platform)
 * 3. Language Analysis (navigator.language + languages array)
 * 4. Timezone Detection (Intl.DateTimeFormat timezone)
 * 
 * @author Manuel Bona
 * @module BasicTechniques
 * @version 3.0.0 - Simplified to only used methods
 */
class BasicTechniques {
    constructor() {
        this.name = 'BasicTechniques';
        this.version = '3.0.0';
        this.targetBrowser = 'Chrome';
    }

    /**
     * Extracts User-Agent information
     * Used in: WebFingerprinter.executeBasicTechniques(), demo.collectRawTechniqueData()
     * @returns {Object} User-Agent data
     */
    getUserAgent() {
        try {
            const userAgent = navigator.userAgent;
            
            if (!userAgent || userAgent.trim() === '') {
                return this._createErrorResult('User Agent not available');
            }

            return {
                raw: userAgent,
                available: true,
                analysis: this._analyzeUserAgent(userAgent),
                timestamp: Date.now()
            };
        } catch (error) {
            return this._createErrorResult(error.message);
        }
    }

    /**
     * Platform Detection
     * Used in: WebFingerprinter.executeBasicTechniques(), demo.collectRawTechniqueData()
     * @returns {Object} Platform data
     */
    getPlatform() {
        try {
            const platform = navigator.platform;
            
            if (!platform) {
                return this._createErrorResult('Platform not available');
            }

            return {
                raw: platform,
                available: true,
                deprecated: true,
                analysis: this._analyzePlatform(platform),
                timestamp: Date.now()
            };
        } catch (error) {
            return this._createErrorResult(error.message);
        }
    }

    /**
     * Language Analysis
     * Used in: WebFingerprinter.executeBasicTechniques(), demo.collectRawTechniqueData()
     * @returns {Object} Language data
     */
    getLanguages() {
        try {
            const primaryLanguage = navigator.language;
            const languageList = navigator.languages || [];

            if (!primaryLanguage) {
                return this._createErrorResult('Language information not available');
            }

            return {
                primary: primaryLanguage,
                languages: [...languageList],
                count: languageList.length,
                available: true,
                analysis: this._analyzeLanguages(primaryLanguage, languageList),
                timestamp: Date.now()
            };
        } catch (error) {
            return this._createErrorResult(error.message);
        }
    }

    /**
     * Timezone Detection
     * Used in: WebFingerprinter.executeBasicTechniques(), demo.collectRawTechniqueData()
     * @returns {Object} Timezone data
     */
    getTimezone() {
        try {
            const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
            const offset = new Date().getTimezoneOffset();

            if (!timezone) {
                return this._createErrorResult('Timezone information not available');
            }

            return {
                timezone: timezone,
                offset: offset,
                offsetHours: -offset / 60,
                available: true,
                analysis: this._analyzeTimezone(timezone, offset),
                timestamp: Date.now()
            };
        } catch (error) {
            return this._createErrorResult(error.message);
        }
    }

    /**
     * Platform analysis - Used by demo for architecture display
     * @private
     */
    _analyzePlatform(platform) {
        const platformPatterns = {
            'Win32': { 
                os: 'Windows', 
                architecture: 'x86/x64'
            },
            'MacIntel': { 
                os: 'macOS', 
                architecture: 'Intel'
            },
            'Linux x86_64': { 
                os: 'Linux', 
                architecture: 'x64'
            },
            'Linux i686': { 
                os: 'Linux', 
                architecture: 'x86'
            },
            'iPhone': { 
                os: 'iOS', 
                architecture: 'ARM'
            },
            'iPad': { 
                os: 'iOS', 
                architecture: 'ARM'
            }
        };

        return platformPatterns[platform] || {
            os: 'Unknown',
            architecture: 'Unknown'
        };
    }

    /**
     * Language analysis - Used by demo for pattern display
     * @private
     */
    _analyzeLanguages(primary, languages) {
        return {
            primaryLanguage: primary,
            languageCount: languages.length,
            pattern: this._classifyLanguagePattern(languages)
        };
    }

    /**
     * Classify language pattern - Used by _analyzeLanguages
     * @private
     */
    _classifyLanguagePattern(languages) {
        if (languages.length === 0) return 'none';
        if (languages.length === 1) return 'monolingual';
        if (languages.length === 2) return 'bilingual';
        if (languages.length >= 5) return 'polyglot';
        return 'multilingual';
    }

    /**
     * Timezone analysis - Used by demo for DST display
     * @private
     */
    _analyzeTimezone(timezone, offset) {
        return {
            isDST: this._estimateDaylightSaving(offset)
        };
    }

    /**
     * Estimate DST - Used by _analyzeTimezone
     * @private
     */
    _estimateDaylightSaving(currentOffset) {
        try {
            const january = new Date(2024, 0, 1).getTimezoneOffset();
            const july = new Date(2024, 6, 1).getTimezoneOffset();
            return currentOffset !== Math.max(january, july);
        } catch {
            return false;
        }
    }

    /**
     * Error result helper
     * @private
     */
    _createErrorResult(errorMessage) {
        return {
            raw: '',
            available: false,
            error: errorMessage,
            timestamp: Date.now()
        };
    }

    /**
     * User-Agent analysis - Used by getUserAgent
     * @private
     */
    _analyzeUserAgent(userAgent) {
        return {
            browser: this._extractBrowserInfo(userAgent),
            os: this._extractOSInfo(userAgent)
        };
    }

    /**
     * Extract browser info - Used by _analyzeUserAgent
     * Only extracts name and version which are actually used
     * @private
     */
    _extractBrowserInfo(userAgent) {
        // Chrome on iOS (CriOS)
        if (userAgent.includes('CriOS/')) {
            const match = userAgent.match(/CriOS\/([0-9.]+)/);
            return {
                name: 'Chrome iOS',
                version: match ? match[1] : 'Unknown'
            };
        }

        // Firefox on iOS (FxiOS)
        if (userAgent.includes('FxiOS/')) {
            const match = userAgent.match(/FxiOS\/([0-9.]+)/);
            return {
                name: 'Firefox iOS',
                version: match ? match[1] : 'Unknown'
            };
        }

        // Chrome/Chromium on desktop
        const chromeMatch = userAgent.match(/Chrome\/([0-9.]+)/);
        if (chromeMatch) {
            const isChromium = userAgent.includes('Chromium/') && !userAgent.includes('Chrome/');
            return {
                name: isChromium ? 'Chromium' : 'Chrome',
                version: chromeMatch[1]
            };
        }

        // Firefox on desktop
        if (userAgent.includes('Firefox/')) {
            const match = userAgent.match(/Firefox\/([0-9.]+)/);
            return {
                name: 'Firefox',
                version: match ? match[1] : 'Unknown'
            };
        }

        // Edge
        if (userAgent.includes('Edg/')) {
            const match = userAgent.match(/Edg\/([0-9.]+)/);
            return {
                name: 'Edge',
                version: match ? match[1] : 'Unknown'
            };
        }

        // Safari (including mobile Safari on iOS)
        if (userAgent.includes('Safari/') && !userAgent.includes('Chrome/')) {
            const match = userAgent.match(/Version\/([0-9.]+)/);
            return {
                name: 'Safari',
                version: match ? match[1] : 'Unknown'
            };
        }

        return { 
            name: 'Unknown', 
            version: 'Unknown'
        };
    }

    /**
     * Extract OS info - Used by _analyzeUserAgent
     * Only extracts name and version which are actually used
     * @private
     */
    _extractOSInfo(userAgent) {
        // Windows
        if (userAgent.includes('Windows NT')) {
            let version = 'Unknown';
            if (userAgent.includes('Windows NT 10.0')) {
                version = userAgent.includes('Win64') || userAgent.includes('x64') ? '11' : '10';
            } else if (userAgent.includes('Windows NT 6.3')) {
                version = '8.1';
            } else if (userAgent.includes('Windows NT 6.2')) {
                version = '8';
            } else if (userAgent.includes('Windows NT 6.1')) {
                version = '7';
            }
            return {
                name: 'Windows',
                version: version
            };
        }

        // iOS
        if (userAgent.includes('iPhone') || userAgent.includes('iPad')) {
            const match = userAgent.match(/OS ([0-9_]+)/);
            return {
                name: 'iOS',
                version: match ? match[1].replace(/_/g, '.') : 'Unknown'
            };
        }

        // macOS
        if (userAgent.includes('Mac OS X')) {
            const match = userAgent.match(/Mac OS X ([0-9_]+)/);
            return {
                name: 'macOS',
                version: match ? match[1].replace(/_/g, '.') : 'Unknown'
            };
        }

        // Android
        if (userAgent.includes('Android')) {
            const match = userAgent.match(/Android ([0-9.]+)/);
            return {
                name: 'Android',
                version: match ? match[1] : 'Unknown'
            };
        }

        // Linux
        if (userAgent.includes('Linux')) {
            return {
                name: 'Linux',
                version: 'Generic'
            };
        }

        // Chrome OS
        if (userAgent.includes('CrOS')) {
            return {
                name: 'Chrome OS',
                version: 'Unknown'
            };
        }

        return { 
            name: 'Unknown', 
            version: 'Unknown'
        };
    }
}

// Browser export
export default BasicTechniques;