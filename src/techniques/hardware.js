/**
 * Hardware Fingerprinting Techniques - Chrome Optimized (Simplified)
 * 
 * Implements hardware-based fingerprinting techniques:
 * 1. Screen Information (resolution, color depth, pixel ratio)
 * 2. Hardware Capabilities (CPU cores, device memory)
 * 3. Touch Support (touch points, device interaction)
 * 4. Browser State (cookies, privacy settings)
 * 5. Keyboard Layout Detection
 * 
 * @author Manuel Bona
 * @module HardwareTechniques
 * @version 2.0.0 - Simplified to only used methods
 */
class HardwareTechniques {
    constructor() {
        this.name = 'HardwareTechniques';
        this.version = '2.0.0';
        this.targetBrowser = 'Chrome';
    }

    /**
     * Extracts screen information
     * Used in: WebFingerprinter.executeHardwareTechniques(), demo.displayTechniqueData()
     * @returns {Object} Screen data
     */
    getScreenInfo() {
        try {
            const screen = window.screen;
            
            if (!screen) {
                return this._createErrorResult('Screen API not available');
            }

            return {
                available: true,
                width: screen.width || 0,
                height: screen.height || 0,
                availWidth: screen.availWidth || 0,
                availHeight: screen.availHeight || 0,
                availTop: screen.availTop || 0,
                availLeft: screen.availLeft || 0,
                colorDepth: screen.colorDepth || 0,
                pixelRatio: window.devicePixelRatio || 1,
                timestamp: Date.now()
            };
        } catch (error) {
            return this._createErrorResult(error.message);
        }
    }

    /**
     * Extracts hardware capability information
     * Used in: WebFingerprinter.executeHardwareTechniques(), demo.displayTechniqueData()
     * @returns {Object} Hardware data
     */
    getHardwareInfo() {
        try {
            const result = {
                available: true,
                hardwareConcurrency: navigator.hardwareConcurrency || 0,
                deviceMemory: navigator.deviceMemory || null,
                timestamp: Date.now()
            };

            // Add reason if deviceMemory is not available (used by demo)
            if (!result.deviceMemory) {
                result.deviceMemoryReason = this._getDeviceMemoryUnavailableReason();
            }

            // Add analysis for demo display
            result.analysis = {
                performanceTier: this._getPerformanceTier(result.hardwareConcurrency, result.deviceMemory)
            };

            return result;
        } catch (error) {
            return this._createErrorResult(error.message);
        }
    }

    /**
     * Analyzes touch capabilities
     * Used in: WebFingerprinter.executeHardwareTechniques(), demo.displayTechniqueData()
     * @returns {Object} Touch data
     */
    getTouchSupport() {
        try {
            const maxTouchPoints = navigator.maxTouchPoints || 0;
            
            return {
                available: true,
                maxTouchPoints: maxTouchPoints,
                analysis: {
                    primaryInput: this._getPrimaryInput(maxTouchPoints),
                    formFactor: this._getFormFactor(maxTouchPoints)
                },
                timestamp: Date.now()
            };
        } catch (error) {
            return this._createErrorResult(error.message);
        }
    }

    /**
     * Analyzes browser state and privacy settings
     * Used in: WebFingerprinter.executeHardwareTechniques(), demo.displayTechniqueData()
     * @returns {Object} Browser state data
     */
    getBrowserState() {
        try {
            const result = {
                available: true,
                cookieEnabled: navigator.cookieEnabled || false,
                doNotTrack: navigator.doNotTrack || null,
                timestamp: Date.now()
            };

            // Add privacy level analysis for demo
            result.analysis = {
                privacyLevel: this._getPrivacyLevel(result.cookieEnabled, result.doNotTrack)
            };

            return result;
        } catch (error) {
            return this._createErrorResult(error.message);
        }
    }

    /**
     * Detects keyboard layout
     * Used in: WebFingerprinter.executeHardwareTechniques(), demo.displayTechniqueData()
     * @returns {Object} Keyboard layout data
     */
    getKeyboardLayout() {
        try {
            const detectedLayout = this._detectKeyboardLayout();
            const confidence = this._calculateLayoutConfidence(detectedLayout);

            return {
                available: true,
                detectedLayout: detectedLayout,
                confidence: confidence,
                analysis: {
                    region: this._getLayoutRegion(detectedLayout)
                },
                timestamp: Date.now()
            };
        } catch (error) {
            return this._createErrorResult(error.message);
        }
    }

    // ===========================================
    // PRIVATE HELPER METHODS (Only keeping used ones)
    // ===========================================

    /**
     * Get performance tier based on hardware
     * @private
     */
    _getPerformanceTier(cores, memory) {
        if (cores >= 8 && memory >= 8) return 'high-end';
        if (cores >= 4 && memory >= 4) return 'mid-range';
        return 'entry-level';
    }

    /**
     * Determine primary input method
     * @private
     */
    _getPrimaryInput(touchPoints) {
        if (touchPoints > 0) return 'touch';
        return 'mouse';
    }

    /**
     * Determine device form factor
     * @private
     */
    _getFormFactor(touchPoints) {
        const userAgent = navigator.userAgent;
        const screenWidth = window.screen.width;
        const screenHeight = window.screen.height;
        const minDimension = Math.min(screenWidth, screenHeight);

        // Phone detection
        if (/iPhone/.test(userAgent) || 
            (/Android/.test(userAgent) && /Mobile/.test(userAgent)) ||
            minDimension <= 480) {
            return 'phone';
        }

        // Tablet detection
        if (/iPad/.test(userAgent) ||
            (/Android/.test(userAgent) && !/Mobile/.test(userAgent)) ||
            (touchPoints > 0 && minDimension > 480 && minDimension <= 1024)) {
            return 'tablet';
        }

        // Desktop
        return 'desktop';
    }

    /**
     * Get privacy level based on settings
     * @private
     */
    _getPrivacyLevel(cookieEnabled, doNotTrack) {
        if (!cookieEnabled && doNotTrack === '1') return 'high';
        if (doNotTrack === '1') return 'medium';
        return 'low';
    }

    /**
     * Detect keyboard layout
     * @private
     */
    _detectKeyboardLayout() {
        const languages = navigator.languages || [navigator.language];
        const primaryLanguage = languages[0]?.toLowerCase() || '';
        const timezone = this._getCurrentTimezone();

        // Spanish detection
        if (primaryLanguage.includes('es') || 
            timezone.includes('Madrid') || 
            timezone.includes('Europe/Madrid')) {
            return 'QWERTY_ES';
        }

        // French detection
        if (primaryLanguage.startsWith('fr') || 
            timezone.includes('Paris')) {
            return 'AZERTY';
        }

        // German detection
        if (primaryLanguage.startsWith('de') || 
            timezone.includes('Berlin')) {
            return 'QWERTZ';
        }

        // Default to QWERTY
        return 'QWERTY';
    }

    /**
     * Calculate layout detection confidence
     * @private
     */
    _calculateLayoutConfidence(layout) {
        const languages = navigator.languages || [navigator.language];
        const primaryLanguage = languages[0]?.toLowerCase() || '';
        const timezone = this._getCurrentTimezone();
        
        let confidence = 0.6; // Base confidence

        // Language match
        if ((layout === 'QWERTY_ES' && primaryLanguage.includes('es')) ||
            (layout === 'AZERTY' && primaryLanguage.startsWith('fr')) ||
            (layout === 'QWERTZ' && primaryLanguage.startsWith('de')) ||
            (layout === 'QWERTY' && primaryLanguage.startsWith('en'))) {
            confidence += 0.2;
        }

        // Timezone match
        if ((layout === 'QWERTY_ES' && timezone.includes('Madrid')) ||
            (layout === 'AZERTY' && timezone.includes('Paris')) ||
            (layout === 'QWERTZ' && timezone.includes('Berlin'))) {
            confidence += 0.15;
        }

        return Math.min(confidence, 0.95);
    }

    /**
     * Get layout region for display
     * @private
     */
    _getLayoutRegion(layout) {
        const regions = {
            'QWERTY': 'English-speaking',
            'QWERTY_ES': 'Spanish-speaking',
            'AZERTY': 'French-speaking',
            'QWERTZ': 'German-speaking'
        };
        return regions[layout] || 'Unknown';
    }

    /**
     * Get current timezone
     * @private
     */
    _getCurrentTimezone() {
        try {
            return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
        } catch (error) {
            return '';
        }
    }

    /**
     * Determine why Device Memory API is unavailable
     * @private
     */
    _getDeviceMemoryUnavailableReason() {
        if (!('deviceMemory' in navigator)) {
            return 'unsupported_browser';
        }
        
        if (!window.isSecureContext) {
            return 'insecure_context';
        }
        
        if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
            return 'network_ip_context';
        }
        
        return 'privacy_settings';
    }

    /**
     * Create error result
     * @private
     */
    _createErrorResult(errorMessage) {
        return {
            available: false,
            error: errorMessage,
            timestamp: Date.now()
        };
    }
}

export default HardwareTechniques;