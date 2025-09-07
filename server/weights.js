/**
 * Fingerprinting Technique Weights Configuration
 * Privacy-First Fingerprinting System - Re-identification Algorithm
 * 
 * Total Points: 114 base points (+ OS/Platform bonuses)
 * Thresholds: >95% same user, 85-95% same user with changes, <85% new user
 * 
 * @version 1.0.0
 * @author Manuel Bona - TFG 2025
 */

// Platform/OS specific hash constants for private mode detection
const KNOWN_HASHES = {
    // Operating Systems
    OS: {
        LINUX_GENERIC: '21a99285e7c82302bf9d35376c0d5be0fee32b7e56f3299cf161df41758d1f01',
        WINDOWS_11: '4fe5be3ad9f9aff22d9ddfa0eae69b3c1fafcc2493ff12ea042ca52ace385965'
    },
    // Platforms  
    PLATFORM: {
        LINUX_X86_64: '707933c6f71419b6bb42097d3a2be5426b4979e71674719f730d7d70d9b4d325',
        WIN32: '72589e877150c83b3a7bbc72e38aecde0618cc554898f0c084477fda92240061',
        IPHONE: '38fdf519314e3151d7e7f6ef456f327b78ddb84bc457bdb0d49bce0b1fc3c959'
    }
};

// Complete fingerprinting technique weights (114 points total)
const TECHNIQUE_WEIGHTS = {
    // Basic Techniques (12 base points + bonuses)
    basic: {
        userAgent: 2.0,           // User Agent hash
        browser: 2.0,             // Browser hash  
        os: 2.0,                  // OS hash (+2 Linux, +1 Windows)
        browserVersion: 1.0,      // Browser version hash
        platform: 1.0,            // Platform hash (+1 Linux x86_64, +1 Win32, +1 iPhone)
        languages: 1.0,           // Languages hash
        primaryLanguage: 1.0,     // Primary language hash
        languageCount: 0.5,       // Language count hash
        timezone: 1.0,            // Timezone hash
        timezoneOffset: 0.5       // Timezone offset hash
    },

    // Hardware Techniques (19 points)
    hardware: {
        screenInfo: 3.0,          // Screen info hash
        screenResolution: 2.0,    // Screen resolution hash
        colorDepth: 1.0,          // Color depth hash
        pixelRatio: 1.0,          // Pixel ratio hash
        hardwareInfo: 2.0,        // Hardware info hash
        cpuCores: 1.0,            // CPU cores hash
        deviceMemory: 1.0,        // Device memory hash
        touchSupport: 1.0,        // Touch support hash
        maxTouchPoints: 0.5,      // Max touch points hash
        deviceFormFactor: 1.0,    // Device form factor hash
        browserState: 1.0,        // Browser state hash
        cookiesEnabled: 0.5,      // Cookies enabled hash
        privacyLevel: 1.0         // Privacy level hash
    },

    // Rendering Techniques (26 points)
    rendering: {
        canvasFingerprint: 4.0,        // High canvas fingerprint
        canvasHash: 2.0,               // Canvas hash
        canvasDataLength: 0.5,         // Canvas data length hash
        webglFingerprint: 4.0,         // High WebGL fingerprint
        gpuRenderer: 2.0,              // GPU renderer hash
        webglVendor: 1.0,              // WebGL vendor hash
        webglExtensions: 1.0,          // WebGL extensions hash
        fontDetection: 3.0,            // Font detection hash
        installedFonts: 2.0,           // Installed fonts hash
        fontCount: 1.0,                // Font count hash
        fontOSHints: 1.0,              // Font OS hints hash
        cssMediaFingerprint: 2.0,      // CSS media fingerprint hash
        cssMediaQueries: 1.0,          // CSS media queries hash
        cssMediaDeviceProfile: 0.5,    // CSS media device profile hash
        cssMediaColorPreferences: 0.5, // CSS media color preferences hash
        cssMediaAccessibility: 0.5     // CSS media accessibility hash
    },

    // Audio Techniques (13.5 points)
    audio: {
        audioContext: 3.0,             // Audio context hash
        audioSampleRate: 1.0,          // Audio sample rate hash
        audioChannelConfig: 1.0,       // Audio channel config hash
        audioContextState: 0.5,        // Audio context state hash
        audioProcessing: 2.0,          // Audio processing hash
        audioSampleRateSupport: 0.5,   // Audio sample rate support hash
        audioBufferSupport: 0.5,       // Audio buffer support hash
        audioModernFeatures: 0.5,      // Audio modern features hash
        audioCodecs: 2.0,              // Audio codecs hash
        htmlAudioCodecs: 1.0,          // HTML audio codecs hash
        modernAudioCodecs: 1.0,        // Modern audio codecs hash
        mediaSourceAudio: 0.5          // Media source audio hash
    },

    // Network Techniques (11 points)
    network: {
        webrtc: 3.0,                   // WebRTC hash
        webrtcCandidates: 1.0,         // WebRTC candidates hash
        webrtcNetwork: 1.0,            // WebRTC network hash
        webrtcMediaDevices: 1.0,       // WebRTC media devices hash
        connection: 1.0,               // Connection hash
        connectionType: 1.0,           // Connection type hash
        connectionQuality: 0.5,        // Connection quality hash
        serviceWorker: 1.0,            // Service worker hash
        serviceWorkerCapabilities: 0.5, // Service worker capabilities hash
        serviceWorkerUsage: 0.5,       // Service worker usage hash
        serviceWorkerRegistration: 0.5  // Service worker registration hash
    },

    // Plugin Techniques (12 points)
    plugins: {
        pluginDetection: 3.0,          // Plugin detection hash
        navigatorPlugins: 1.0,         // Navigator plugins hash
        mimeTypes: 1.0,                // MIME types hash
        pluginFeatures: 1.0,           // Plugin features hash
        mediaPluginSupport: 3.0,       // Media plugin support hash
        videoCodecs: 1.0,              // Video codecs hash
        audioCodecs: 1.0,              // Audio codecs hash  
        legacyPlugins: 0.5,            // Legacy plugins hash
        modernMediaApis: 0.5           // Modern media APIs hash
    },

    // Extensions Techniques (10 points + special matching logic)
    extensions: {
        detectedExtensionsMap: 10.0   // Perfect extension map match
    },

    // Performance Techniques (7.5 points)
    performance: {
        webAssemblyFingerprint: 2.0,         // WebAssembly fingerprint hash
        wasmMemoryOperations: 0.5,           // WASM memory operations hash
        wasmFeatureSupport: 0.5,             // WASM feature support hash
        wasmEngineFingerprint: 0.5,          // WASM engine fingerprint hash
        intersectionObserverFingerprint: 2.0, // Intersection Observer fingerprint hash
        intersectionBehaviorSignature: 1.0,  // Intersection behavior signature hash
        intersectionEngineBehavior: 1.0      // Intersection engine behavior hash
    }
};

/**
 * Calculate weighted similarity score between two fingerprints
 * @param {Object} fingerprint1 - First fingerprint data (from database)
 * @param {Object} fingerprint2 - Second fingerprint data (incoming hash structure)
 * @param {Object} user1 - First user object with uuid (for extension lookup)
 * @param {Object} incomingTechniques - Original incoming techniques structure (for extension comparison)
 * @returns {Object} Similarity analysis with score and breakdown
 */
function calculateWeightedSimilarity(fingerprint1, fingerprint2, user1 = null, incomingTechniques = null) {
    let totalPossibleScore = 0;
    let matchedScore = 0;
    let totalBonusPoints = 0;
    const categoryBreakdown = {};
    
    // Process each technique category
    for (const [category, techniques] of Object.entries(TECHNIQUE_WEIGHTS)) {
        let categoryPossible = 0;
        let categoryMatched = 0;
        const techniqueMatches = {};
        
        for (const [technique, weight] of Object.entries(techniques)) {
            const field1 = getHashFieldName(category, technique);
            const field2 = getHashFieldName(category, technique);
            
            const hash1 = fingerprint1[field1];
            const hash2 = fingerprint2[field2];
            
            let points = 0;
            
            // Special handling for extensions
            if (category === 'extensions' && technique === 'detectedExtensionsMap') {
                const userUuid1 = user1 ? user1.uuid : null;
                // For incoming data, use the original techniques structure
                const incomingFingerprintForExtensions = incomingTechniques ? { techniques: incomingTechniques } : fingerprint2;
                points = calculateExtensionSimilarity(fingerprint1, incomingFingerprintForExtensions, userUuid1, null);
            } else {
                // Standard hash comparison
                if (hash1 && hash2 && hash1 === hash2) {
                    points = weight;
                    
                    // Apply OS/Platform bonuses
                    const bonus = calculateOSPlatformBonus(category, technique, hash1);
                    points += bonus;
                    totalBonusPoints += bonus;
                }
            }
            
            techniqueMatches[technique] = {
                matched: points > 0,
                weight: weight,
                points: points
            };
            
            categoryPossible += weight;
            categoryMatched += points;
        }
        
        categoryBreakdown[category] = {
            possible: categoryPossible,
            matched: categoryMatched,
            percentage: categoryPossible > 0 ? (categoryMatched / categoryPossible) * 100 : 0,
            techniques: techniqueMatches
        };
        
        totalPossibleScore += categoryPossible;
        matchedScore += categoryMatched;
    }
    
    // Add potential bonus points to total possible score
    totalPossibleScore += totalBonusPoints;
    
    const similarityPercentage = totalPossibleScore > 0 ? (matchedScore / totalPossibleScore) * 100 : 0;

    
    return {
        totalScore: matchedScore,
        totalPossible: totalPossibleScore,
        percentage: similarityPercentage,
        categoryBreakdown: categoryBreakdown,
        userStatus: determineUserStatus(similarityPercentage),
        isNewUser: similarityPercentage < 85
    };
}

/**
 * Calculate extension similarity with special matching logic
 * @param {Object} fp1 - First fingerprint (database format)
 * @param {Object} fp2 - Second fingerprint (incoming format)  
 * @param {string} userUuid1 - First user UUID (for database lookup)
 * @param {string} userUuid2 - Second user UUID (usually null for incoming)
 * @returns {number} Extension similarity points
 */
function calculateExtensionSimilarity(fp1, fp2, userUuid1 = null, userUuid2 = null) {
    // Get extension maps from the fingerprint techniques
    const extensions1 = getExtensionMapFromFingerprint(fp1, userUuid1);
    const extensions2 = getExtensionMapFromFingerprint(fp2, userUuid2);
    
    // If both are null/empty, give full points (both have no extensions)
    if ((!extensions1 || Object.keys(extensions1).length === 0) && 
        (!extensions2 || Object.keys(extensions2).length === 0)) {
        return TECHNIQUE_WEIGHTS.extensions.detectedExtensionsMap; // Full 10 points for both having no extensions
    }
    
    if (!extensions1 || !extensions2) {
        return 0;
    }
    
    const keys1 = Object.keys(extensions1);
    const keys2 = Object.keys(extensions2);
    
    // If both are empty, give full points 
    if (keys1.length === 0 && keys2.length === 0) {
        return TECHNIQUE_WEIGHTS.extensions.detectedExtensionsMap; // Full 10 points
    }
    
    // Count exact extensionId:lastModified matches
    let exactMatches = 0;
    const totalExtensions = Math.max(keys1.length, keys2.length);
    
    for (const extensionId of keys1) {
        if (extensions2[extensionId] === extensions1[extensionId]) {
            exactMatches++;
        }
    }
    
    // Perfect match: all extensions match exactly
    if (exactMatches === keys1.length && keys1.length === keys2.length) {
        return TECHNIQUE_WEIGHTS.extensions.detectedExtensionsMap; // Full 10 points
    }
    
    // Partial match: calculate proportional score
    if (totalExtensions > 0) {
        const matchRatio = exactMatches / totalExtensions;
        return TECHNIQUE_WEIGHTS.extensions.detectedExtensionsMap * matchRatio;
    }
    
    return 0;
}

/**
 * Extract extension map from fingerprint data
 * @param {Object} fingerprint - Fingerprint data (from database or incoming)
 * @param {string} userUuid - User UUID for database lookups
 * @returns {Object} Extension map or null
 */
function getExtensionMapFromFingerprint(fingerprint, userUuid = null) {
    // For incoming fingerprint data (has techniques structure)
    if (fingerprint.techniques && fingerprint.techniques.extensions) {
        return fingerprint.techniques.extensions.detectedExtensionsMap || {};
    }
    
    // For database fingerprint data, read from extensions.json file
    if (userUuid) {
        try {
            const fs = require('fs');
            const path = require('path');
            const extensionsPath = path.join(__dirname, 'data', 'extensions.json');
            
            if (fs.existsSync(extensionsPath)) {
                const extensionsData = JSON.parse(fs.readFileSync(extensionsPath, 'utf8'));
                const userExtensions = extensionsData[userUuid];
                
                if (userExtensions && userExtensions.detectedExtensionsMap) {
                    return userExtensions.detectedExtensionsMap;
                }
            }
        } catch (error) {
            console.warn('Failed to read extensions data:', error.message);
        }
    }
    
    return {};
}

/**
 * Calculate OS/Platform bonus points
 * @param {string} category - Technique category
 * @param {string} technique - Technique name
 * @param {string} hash - Hash value
 * @returns {number} Bonus points
 */
function calculateOSPlatformBonus(category, technique, hash) {
    let bonus = 0;
    
    if (category === 'basic') {
        if (technique === 'os') {
            if (hash === KNOWN_HASHES.OS.LINUX_GENERIC) bonus += 2;
            else if (hash === KNOWN_HASHES.OS.WINDOWS_11) bonus += 1;
        } else if (technique === 'platform') {
            if (hash === KNOWN_HASHES.PLATFORM.LINUX_X86_64) bonus += 1;
            else if (hash === KNOWN_HASHES.PLATFORM.WIN32) bonus += 1;
            else if (hash === KNOWN_HASHES.PLATFORM.IPHONE) bonus += 1;
        }
    }
    
    return bonus;
}

/**
 * Map technique to database field name
 * @param {string} category - Technique category
 * @param {string} technique - Technique name
 * @returns {string} Database field name
 */
function getHashFieldName(category, technique) {
    // Map technique names to database column names
    const fieldMap = {
        // Basic techniques
        'basic.userAgent': 'user_agent_hash',
        'basic.browser': 'user_agent_browser_hash',
        'basic.os': 'user_agent_os_hash',
        'basic.browserVersion': 'user_agent_version_hash',
        'basic.platform': 'platform_hash',
        'basic.languages': 'languages_hash',
        'basic.primaryLanguage': 'languages_primary_hash',
        'basic.languageCount': 'languages_count_hash',
        'basic.timezone': 'timezone_hash',
        'basic.timezoneOffset': 'timezone_offset_hash',
        
        // Hardware techniques
        'hardware.screenInfo': 'screen_info_hash',
        'hardware.screenResolution': 'screen_resolution_hash',
        'hardware.colorDepth': 'screen_color_depth_hash',
        'hardware.pixelRatio': 'screen_pixel_ratio_hash',
        'hardware.hardwareInfo': 'hardware_info_hash',
        'hardware.cpuCores': 'hardware_cpu_hash',
        'hardware.deviceMemory': 'hardware_memory_hash',
        'hardware.touchSupport': 'touch_support_hash',
        'hardware.maxTouchPoints': 'touch_max_points_hash',
        'hardware.deviceFormFactor': 'touch_form_factor_hash',
        'hardware.browserState': 'browser_state_hash',
        'hardware.cookiesEnabled': 'browser_cookies_hash',
        'hardware.privacyLevel': 'browser_privacy_hash',
        
        // Rendering techniques
        'rendering.canvasFingerprint': 'canvas_hash',
        'rendering.canvasHash': 'canvas_data_hash',
        'rendering.canvasDataLength': 'canvas_length_hash',
        'rendering.webglFingerprint': 'webgl_hash',
        'rendering.gpuRenderer': 'webgl_gpu_hash',
        'rendering.webglVendor': 'webgl_vendor_hash',
        'rendering.webglExtensions': 'webgl_extensions_hash',
        'rendering.fontDetection': 'font_detection_hash',
        'rendering.installedFonts': 'installed_fonts_hash',
        'rendering.fontCount': 'font_count_hash',
        'rendering.fontOSHints': 'font_os_hints_hash',
        'rendering.cssMediaFingerprint': 'css_media_hash',
        'rendering.cssMediaQueries': 'css_media_queries_hash',
        'rendering.cssMediaDeviceProfile': 'css_media_device_profile_hash',
        'rendering.cssMediaColorPreferences': 'css_media_color_preferences_hash',
        'rendering.cssMediaAccessibility': 'css_media_accessibility_hash',
        
        // Audio techniques
        'audio.audioContext': 'audio_context_hash',
        'audio.audioSampleRate': 'audio_sample_rate_hash',
        'audio.audioChannelConfig': 'audio_channel_config_hash',
        'audio.audioContextState': 'audio_context_state_hash',
        'audio.audioProcessing': 'audio_processing_hash',
        'audio.audioSampleRateSupport': 'audio_sample_rate_support_hash',
        'audio.audioBufferSupport': 'audio_buffer_support_hash',
        'audio.audioModernFeatures': 'audio_modern_features_hash',
        'audio.audioCodecs': 'audio_codecs_hash',
        'audio.htmlAudioCodecs': 'audio_html_codecs_hash',
        'audio.modernAudioCodecs': 'audio_modern_codecs_hash',
        'audio.mediaSourceAudio': 'audio_media_source_hash',
        
        // Network techniques
        'network.webrtc': 'webrtc_hash',
        'network.webrtcCandidates': 'webrtc_candidates_hash',
        'network.webrtcNetwork': 'webrtc_network_hash',
        'network.webrtcMediaDevices': 'webrtc_media_devices_hash',
        'network.connection': 'connection_hash',
        'network.connectionType': 'connection_type_hash',
        'network.connectionQuality': 'connection_quality_hash',
        'network.serviceWorker': 'service_worker_hash',
        'network.serviceWorkerCapabilities': 'service_worker_capabilities_hash',
        'network.serviceWorkerUsage': 'service_worker_usage_patterns_hash',
        'network.serviceWorkerRegistration': 'service_worker_registration_behavior_hash',
        
        // Plugin techniques
        'plugins.pluginDetection': 'plugin_detection_hash',
        'plugins.navigatorPlugins': 'navigator_plugins_hash',
        'plugins.mimeTypes': 'mime_types_hash',
        'plugins.pluginFeatures': 'plugin_features_hash',
        'plugins.mediaPluginSupport': 'media_plugin_support_hash',
        'plugins.videoCodecs': 'plugin_video_codecs_hash',
        'plugins.audioCodecs': 'plugin_audio_codecs_hash',
        'plugins.legacyPlugins': 'legacy_plugins_hash',
        'plugins.modernMediaApis': 'modern_media_apis_hash',
        
        // Performance techniques
        'performance.webAssemblyFingerprint': 'wasm_fingerprint_hash',
        'performance.wasmMemoryOperations': 'wasm_memory_operations_hash',
        'performance.wasmFeatureSupport': 'wasm_feature_support_hash',
        'performance.wasmEngineFingerprint': 'wasm_engine_fingerprint_hash',
        'performance.intersectionObserverFingerprint': 'intersection_observer_hash',
        'performance.intersectionBehaviorSignature': 'intersection_behavior_signature_hash',
        'performance.intersectionEngineBehavior': 'intersection_engine_behavior_hash'
    };
    
    const key = `${category}.${technique}`;
    return fieldMap[key] || `${category}_${technique}_hash`;
}

/**
 * Determine user status based on similarity percentage
 * @param {number} percentage - Similarity percentage
 * @returns {string} User status
 */
function determineUserStatus(percentage) {
    if (percentage > 95) return 'same_user';
    if (percentage >= 85) return 'same_user_with_changes';
    return 'new_user';
}

/**
 * Get total possible score for reference
 * @returns {number} Total possible score
 */
function getTotalPossibleScore() {
    let total = 0;
    for (const techniques of Object.values(TECHNIQUE_WEIGHTS)) {
        for (const weight of Object.values(techniques)) {
            total += weight;
        }
    }
    return total; // Should be 114 base points
}

module.exports = {
    TECHNIQUE_WEIGHTS,
    KNOWN_HASHES,
    calculateWeightedSimilarity,
    calculateExtensionSimilarity,
    calculateOSPlatformBonus,
    getHashFieldName,
    determineUserStatus,
    getTotalPossibleScore
};