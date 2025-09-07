/**
 * Re-identification Algorithm with Private Mode Detection
 * Privacy-First Fingerprinting System
 * 
 * Implements weighted similarity matching and Chrome private browsing detection
 * Thresholds: >95% same user, 85-95% same user with changes, <85% new user
 * 
 * @version 1.0.0
 * @author Manuel Bona - TFG 2025
 */

const { calculateWeightedSimilarity, TECHNIQUE_WEIGHTS } = require('./weights');
const { KNOWN_HASHES } = require('./weights');

/**
 * Re-identify user based on fingerprint similarity
 * @param {Object} incomingFingerprint - New fingerprint data
 * @param {Object} allUsers - All existing users with their fingerprints
 * @returns {Object} Re-identification result
 */
async function reidentifyUser(incomingFingerprint, allUsers) {
    const startTime = Date.now();

    // 0) No users → new user
    if (!allUsers || allUsers.length === 0) {
        return {
            action: 'create_new_user',
            confidence: 100,
            reason: 'No existing users in database',
            similarity: null,
            bestMatch: null,
            privateMode: detectPrivateMode(incomingFingerprint),
            processingTime: Date.now() - startTime
        };
    }

    const incomingTotalHash = incomingFingerprint.fingerprint;
    const incomingHashStructure = convertTechniquesToHashes(incomingFingerprint.techniques);

    // Categories we consider (matches your weights config)
    const categories = Object.keys(TECHNIQUE_WEIGHTS); // ['basic','hardware','rendering','audio','network','plugins','extensions','performance']

    let bestMatch = null;
    let highestSimilarity = 0;
    const similarities = [];

    for (const user of allUsers) {
        // 1) TOTAL HASH → exact user
        if (user.fingerprint_hash && user.fingerprint_hash === incomingTotalHash) {
            return {
                action: 'identical_user_no_changes',
                confidence: 'high',
                reason: 'Exact total fingerprint hash match',
                similarity: 100,
                bestMatch: { user, similarity: { percentage: 100 } },
                allSimilarities: [{ userId: user.id, uuid: user.uuid, similarity: { percentage: 100 } }],
                privateMode: { isPrivateMode: false, reason: 'Total hash match → no privacy mode' },
                processingTime: Date.now() - startTime
            };
        }

        // 2) Compute weighted breakdown once (sub-technique level)
        const breakdown = calculateWeightedSimilarity(
            user.fingerprint,             // DB hashes (flat)
            incomingHashStructure,        // incoming (flat)
            user,                         // for extensions.json lookup
            incomingFingerprint.techniques
        );

        // 3) Hierarchical aggregation:
        //    - If technique hash matches: give full category credit (skip sub-techniques)
        //    - If it doesn't: take the matched points from the breakdown for that category
        let totalPossible = 0;
        let totalMatched = 0;

        for (const category of categories) {
            const catResult = breakdown.categoryBreakdown[category];
            if (!catResult) continue;

            const dbTechniqueHash = user[`${category}_hash`];
            const incTechniqueHash = incomingFingerprint.techniques?.[category]?.hash;

            const catPossible = catResult.possible;   // total weight in this category
            let catMatched;

            if (dbTechniqueHash && incTechniqueHash && dbTechniqueHash === incTechniqueHash) {
                // Technique-level match → full credit (no need to drill down)
                // Use max to preserve any bonus the breakdown may have already included
                catMatched = Math.max(catResult.matched, catPossible);
            } else {
                // Technique differs → sum only the matching sub-techniques (from breakdown)
                catMatched = catResult.matched || 0;
            }

            totalPossible += catPossible;
            totalMatched  += catMatched;
        }

        const similarityPercentage = totalPossible > 0 ? (totalMatched / totalPossible) * 100 : 0;

        similarities.push({
            userId: user.id,
            uuid: user.uuid,
            similarity: { percentage: similarityPercentage }
        });

        if (similarityPercentage > highestSimilarity) {
            highestSimilarity = similarityPercentage;
            bestMatch = { user, similarity: { percentage: similarityPercentage } };

            if (similarityPercentage > 95) {
                console.log(`🎯 Early exit: Found definitive match at ${similarityPercentage.toFixed(2)}%`);
                break;
            }
        }
    }

    // 4) Decision thresholds
    let action, confidence, reason;
    if (highestSimilarity === 100) {
        action = 'identical_user_no_changes';
        confidence = 'high';
        reason = 'Perfect 100% similarity';
    } else if (highestSimilarity > 95) {
        action = 'update_existing_user';
        confidence = 'high';
        reason = `Very high similarity (${highestSimilarity.toFixed(2)}%)`;
    } else if (highestSimilarity >= 85) {
        action = 'update_existing_user';
        confidence = 'medium';
        reason = `High similarity (${highestSimilarity.toFixed(2)}%) - Same user with changes`;
    } else {
        action = 'create_new_user';
        confidence = 'high';
        reason = `Low similarity (${highestSimilarity.toFixed(2)}%) - New user`;
    }

    // 5) Private mode detection ONLY for 85–94%
    let privateMode = { isPrivateMode: false, platform: 'unknown', confidence: 'low', indicators: [], method: 'skipped' };
    if ((action === 'update_existing_user' || action === 'identical_user_no_changes') && highestSimilarity >= 85) {
        if (highestSimilarity >= 95) {
            privateMode = {
                isPrivateMode: false,
                platform: 'unknown',
                confidence: 'high',
                indicators: [`High similarity (${highestSimilarity.toFixed(2)}%) contradicts private mode`],
                method: 'similarity_based_exclusion'
            };
        } else {
            privateMode = detectPrivateMode(incomingFingerprint, bestMatch?.user);
            if (privateMode.isPrivateMode) {
                action = 'private_mode_no_data_saved';
                reason = `${highestSimilarity.toFixed(2)}% similarity - Private mode detected, no data saved`;
                console.log(`🔒 Action changed to: ${action}`);
            }
        }
    }

    return {
        action,
        confidence,
        reason,
        similarity: highestSimilarity,
        bestMatch,
        allSimilarities: similarities.sort((a, b) => b.similarity.percentage - a.similarity.percentage),
        privateMode,
        processingTime: Date.now() - startTime
    };
}


/**
 * Detect Chrome private/incognito mode based on platform-specific patterns
 * ONLY called for existing users with similarity >= 85%
 * @param {Object} fingerprintData - Complete fingerprint data
 * @param {Object} existingUser - Existing user object for comparison (optional)
 * @returns {Object} Private mode detection result
 */
function detectPrivateMode(fingerprintData, existingUser = null) {
    const result = {
        isPrivateMode: false,
        platform: 'unknown',
        confidence: 'low',
        indicators: [],
        method: 'existing_user_pattern_analysis',
        context: 'similarity_>=_85%_required'
    };
    
    // This function should ONLY be called for existing users with high similarity
    console.log(`🔍 Private mode detection for existing user: ${existingUser?.uuid || 'unknown'}`);
    
    // Extract relevant hashes from fingerprint
    const techniques = fingerprintData.techniques || {};
    
    // Identify platform
    const platformHash = techniques.basic?.platform?.hash;
    const osHash = techniques.basic?.userAgent?.os?.hash;
    
    let detectedPlatform = 'unknown';
    if (platformHash === KNOWN_HASHES.PLATFORM.LINUX_X86_64) {
        detectedPlatform = 'linux';
    } else if (platformHash === KNOWN_HASHES.PLATFORM.WIN32) {
        detectedPlatform = 'windows';
    } else if (platformHash === KNOWN_HASHES.PLATFORM.IPHONE) {
        detectedPlatform = 'iphone';
    }
    
    result.platform = detectedPlatform;
    
    // Get extension data
    const extensionData = techniques.extensions || {};
    const extensionsMap = extensionData.detectedExtensionsMap || {};
    const extensionsFound = Object.keys(extensionsMap).length;
    const extensionsCount = extensionData.detectedCount || 0;
    
    // Platform-specific private mode detection
    switch (detectedPlatform) {
        case 'iphone':
            // iPhone: fingerprint doesn't change except extension list is empty
            if (extensionsFound === 0 && extensionsCount === 0) {
                result.indicators.push('Empty extension list (iPhone pattern)');
                result.isPrivateMode = true;
                result.confidence = 'medium';
            }
            break;
            
        case 'linux':
            // Linux: Extension list empty + languages hash different
            if (extensionsFound === 0 && extensionsCount === 0) {
                result.indicators.push('Empty extension list (Linux pattern)');
                
                // Check if languages hash is different from typical patterns
                const languagesHash = techniques.basic?.languages?.hash;
                const languagesCountHash = techniques.basic?.languages?.count?.hash;
                
                if (languagesHash || languagesCountHash) {
                    result.indicators.push('Languages hash variation detected');
                    result.isPrivateMode = true;
                    result.confidence = 'high';
                } else {
                    result.isPrivateMode = true;
                    result.confidence = 'medium';
                }
            }
            break;
            
        case 'windows':
            // Windows: behaviorSignature changes + extension list empty
            if (extensionsFound === 0 && extensionsCount === 0) {
                result.indicators.push('Empty extension list (Windows pattern)');
                
                // Check for behavior signature changes
                const behaviorSignature = techniques.performance?.intersectionObserverFingerprint?.behaviorSignature?.hash;
                
                if (behaviorSignature) {
                    result.indicators.push('Intersection Observer behavior signature change');
                    result.isPrivateMode = true;
                    result.confidence = 'high';
                } else {
                    result.isPrivateMode = true;
                    result.confidence = 'medium';
                }
            }
            break;
            
        default:
            // Generic detection: empty extensions + other indicators
            if (extensionsFound === 0 && extensionsCount === 0) {
                result.indicators.push('Empty extension list (generic pattern)');
                result.isPrivateMode = true;
                result.confidence = 'low';
            }
    }
    
    // Additional generic indicators
    const additionalIndicators = checkAdditionalPrivateModeIndicators(techniques);
    result.indicators.push(...additionalIndicators);
    
    // Adjust confidence based on number of indicators
    if (result.indicators.length >= 3) {
        result.confidence = 'high';
    } else if (result.indicators.length >= 2) {
        result.confidence = 'medium';
    }
    
    return result;
}

/**
 * Check for additional private mode indicators
 * @param {Object} techniques - Fingerprint techniques
 * @returns {Array} Additional indicators found
 */
function checkAdditionalPrivateModeIndicators(techniques) {
    const indicators = [];
    
    // Check for disabled/restricted features
    if (techniques.plugins) {
        const pluginCount = techniques.plugins.pluginDetection?.navigatorPlugins?.count || 0;
        if (pluginCount === 0) {
            indicators.push('All plugins disabled');
        }
    }
    
    // Check for restricted browser state
    if (techniques.hardware?.browserState) {
        const cookiesEnabled = techniques.hardware.browserState.cookiesEnabled;
        if (cookiesEnabled === false) {
            indicators.push('Cookies disabled');
        }
        
        const privacyLevel = techniques.hardware.browserState.privacyLevel;
        if (privacyLevel === 'high' || privacyLevel === 'strict') {
            indicators.push('High privacy level detected');
        }
    }
    
    // Check for service worker restrictions
    if (techniques.network?.serviceWorker) {
        const capabilities = techniques.network.serviceWorker.capabilities || {};
        if (Object.keys(capabilities).length === 0) {
            indicators.push('Service Worker capabilities restricted');
        }
    }
    
    // Check for audio context restrictions
    if (techniques.audio?.audioContext) {
        const state = techniques.audio.audioContext.contextState;
        if (state === 'suspended' || state === 'interrupted') {
            indicators.push('Audio context restricted');
        }
    }
    
    return indicators;
}

/**
 * Extract fingerprint data from database row for comparison
 * @param {Object} dbRow - Database row with hash columns
 * @returns {Object} Structured fingerprint data
 */
function extractFingerprintFromDbRow(dbRow) {
    // This function converts database hash columns back to the fingerprint structure
    // needed for similarity comparison
    return {
        // Basic technique hashes
        user_agent_hash: dbRow.user_agent_hash,
        user_agent_browser_hash: dbRow.user_agent_browser_hash,
        user_agent_os_hash: dbRow.user_agent_os_hash,
        user_agent_version_hash: dbRow.user_agent_version_hash,
        platform_hash: dbRow.platform_hash,
        languages_hash: dbRow.languages_hash,
        languages_primary_hash: dbRow.languages_primary_hash,
        languages_count_hash: dbRow.languages_count_hash,
        timezone_hash: dbRow.timezone_hash,
        timezone_offset_hash: dbRow.timezone_offset_hash,
        
        // Hardware technique hashes
        screen_info_hash: dbRow.screen_info_hash,
        screen_resolution_hash: dbRow.screen_resolution_hash,
        screen_color_depth_hash: dbRow.screen_color_depth_hash,
        screen_pixel_ratio_hash: dbRow.screen_pixel_ratio_hash,
        hardware_info_hash: dbRow.hardware_info_hash,
        hardware_cpu_hash: dbRow.hardware_cpu_hash,
        hardware_memory_hash: dbRow.hardware_memory_hash,
        touch_support_hash: dbRow.touch_support_hash,
        touch_max_points_hash: dbRow.touch_max_points_hash,
        touch_form_factor_hash: dbRow.touch_form_factor_hash,
        browser_state_hash: dbRow.browser_state_hash,
        browser_cookies_hash: dbRow.browser_cookies_hash,
        browser_privacy_hash: dbRow.browser_privacy_hash,
        
        // Rendering technique hashes
        canvas_hash: dbRow.canvas_hash,
        canvas_data_hash: dbRow.canvas_data_hash,
        canvas_length_hash: dbRow.canvas_length_hash,
        webgl_hash: dbRow.webgl_hash,
        webgl_gpu_hash: dbRow.webgl_gpu_hash,
        webgl_vendor_hash: dbRow.webgl_vendor_hash,
        webgl_extensions_hash: dbRow.webgl_extensions_hash,
        font_detection_hash: dbRow.font_detection_hash,
        installed_fonts_hash: dbRow.installed_fonts_hash,
        font_count_hash: dbRow.font_count_hash,
        font_os_hints_hash: dbRow.font_os_hints_hash,
        css_media_hash: dbRow.css_media_hash,
        css_media_queries_hash: dbRow.css_media_queries_hash,
        css_media_device_profile_hash: dbRow.css_media_device_profile_hash,
        css_media_color_preferences_hash: dbRow.css_media_color_preferences_hash,
        css_media_accessibility_hash: dbRow.css_media_accessibility_hash,
        
        // Audio technique hashes
        audio_context_hash: dbRow.audio_context_hash,
        audio_sample_rate_hash: dbRow.audio_sample_rate_hash,
        audio_channel_config_hash: dbRow.audio_channel_config_hash,
        audio_context_state_hash: dbRow.audio_context_state_hash,
        audio_processing_hash: dbRow.audio_processing_hash,
        audio_sample_rate_support_hash: dbRow.audio_sample_rate_support_hash,
        audio_buffer_support_hash: dbRow.audio_buffer_support_hash,
        audio_modern_features_hash: dbRow.audio_modern_features_hash,
        audio_codecs_hash: dbRow.audio_codecs_hash,
        audio_html_codecs_hash: dbRow.audio_html_codecs_hash,
        audio_modern_codecs_hash: dbRow.audio_modern_codecs_hash,
        audio_media_source_hash: dbRow.audio_media_source_hash,
        
        // Network technique hashes
        webrtc_hash: dbRow.webrtc_hash,
        webrtc_candidates_hash: dbRow.webrtc_candidates_hash,
        webrtc_network_hash: dbRow.webrtc_network_hash,
        webrtc_media_devices_hash: dbRow.webrtc_media_devices_hash,
        connection_hash: dbRow.connection_hash,
        connection_type_hash: dbRow.connection_type_hash,
        connection_quality_hash: dbRow.connection_quality_hash,
        service_worker_hash: dbRow.service_worker_hash,
        service_worker_capabilities_hash: dbRow.service_worker_capabilities_hash,
        service_worker_usage_patterns_hash: dbRow.service_worker_usage_patterns_hash,
        service_worker_registration_behavior_hash: dbRow.service_worker_registration_behavior_hash,
        
        // Plugin technique hashes
        plugin_detection_hash: dbRow.plugin_detection_hash,
        navigator_plugins_hash: dbRow.navigator_plugins_hash,
        mime_types_hash: dbRow.mime_types_hash,
        plugin_features_hash: dbRow.plugin_features_hash,
        media_plugin_support_hash: dbRow.media_plugin_support_hash,
        plugin_video_codecs_hash: dbRow.plugin_video_codecs_hash,
        plugin_audio_codecs_hash: dbRow.plugin_audio_codecs_hash,
        legacy_plugins_hash: dbRow.legacy_plugins_hash,
        modern_media_apis_hash: dbRow.modern_media_apis_hash,
        
        // Performance technique hashes
        wasm_fingerprint_hash: dbRow.wasm_fingerprint_hash,
        wasm_memory_operations_hash: dbRow.wasm_memory_operations_hash,
        wasm_feature_support_hash: dbRow.wasm_feature_support_hash,
        wasm_engine_fingerprint_hash: dbRow.wasm_engine_fingerprint_hash,
        intersection_observer_hash: dbRow.intersection_observer_hash,
        intersection_behavior_signature_hash: dbRow.intersection_behavior_signature_hash,
        intersection_engine_behavior_hash: dbRow.intersection_engine_behavior_hash
    };
}

/**
 * Convert incoming fingerprint techniques to hash structure for comparison
 * @param {Object} techniques - Incoming fingerprint techniques
 * @returns {Object} Hash structure matching database format
 */
function convertTechniquesToHashes(techniques) {
    const hashStructure = {};
    
    // Helper function to safely get nested hash
    const getHash = (obj, path) => {
        return path.split('.').reduce((current, key) => {
            return current && current[key] ? current[key] : null;
        }, obj);
    };
    
    // Map all technique hashes to database field names
    if (techniques.basic) {
        hashStructure.user_agent_hash = getHash(techniques, 'basic.userAgent.hash');
        hashStructure.user_agent_browser_hash = getHash(techniques, 'basic.userAgent.browser.hash');
        hashStructure.user_agent_os_hash = getHash(techniques, 'basic.userAgent.os.hash');
        hashStructure.user_agent_version_hash = getHash(techniques, 'basic.userAgent.version.hash');
        hashStructure.platform_hash = getHash(techniques, 'basic.platform.hash');
        hashStructure.languages_hash = getHash(techniques, 'basic.languages.hash');
        hashStructure.languages_primary_hash = getHash(techniques, 'basic.languages.primary.hash');
        hashStructure.languages_count_hash = getHash(techniques, 'basic.languages.count.hash');
        hashStructure.timezone_hash = getHash(techniques, 'basic.timezone.hash');
        hashStructure.timezone_offset_hash = getHash(techniques, 'basic.timezone.offset.hash');
    }
    
    if (techniques.hardware) {
        hashStructure.screen_info_hash = getHash(techniques, 'hardware.screenInfo.hash');
        hashStructure.screen_resolution_hash = getHash(techniques, 'hardware.screenInfo.resolution.hash');
        hashStructure.screen_color_depth_hash = getHash(techniques, 'hardware.screenInfo.colorDepth.hash');
        hashStructure.screen_pixel_ratio_hash = getHash(techniques, 'hardware.screenInfo.pixelRatio.hash');
        hashStructure.hardware_info_hash = getHash(techniques, 'hardware.hardwareInfo.hash');
        hashStructure.hardware_cpu_hash = getHash(techniques, 'hardware.hardwareInfo.cpu.hash');
        hashStructure.hardware_memory_hash = getHash(techniques, 'hardware.hardwareInfo.memory.hash');
        hashStructure.touch_support_hash = getHash(techniques, 'hardware.touchSupport.hash');
        hashStructure.touch_max_points_hash = getHash(techniques, 'hardware.touchSupport.maxPoints.hash');
        hashStructure.touch_form_factor_hash = getHash(techniques, 'hardware.touchSupport.formFactor.hash');
        hashStructure.browser_state_hash = getHash(techniques, 'hardware.browserState.hash');
        hashStructure.browser_cookies_hash = getHash(techniques, 'hardware.browserState.cookies.hash');
        hashStructure.browser_privacy_hash = getHash(techniques, 'hardware.browserState.privacy.hash');
    }
    
    if (techniques.rendering) {
        hashStructure.canvas_hash = getHash(techniques, 'rendering.canvasFingerprint.hash');
        hashStructure.canvas_data_hash = getHash(techniques, 'rendering.canvasFingerprint.canvasHash.hash');
        hashStructure.canvas_length_hash = getHash(techniques, 'rendering.canvasFingerprint.dataLength.hash');
        hashStructure.webgl_hash = getHash(techniques, 'rendering.webglFingerprint.hash');
        hashStructure.webgl_gpu_hash = getHash(techniques, 'rendering.webglFingerprint.gpu.hash');
        hashStructure.webgl_vendor_hash = getHash(techniques, 'rendering.webglFingerprint.vendor.hash');
        hashStructure.webgl_extensions_hash = getHash(techniques, 'rendering.webglFingerprint.extensions.hash');
        hashStructure.font_detection_hash = getHash(techniques, 'rendering.fontDetection.hash');
        hashStructure.installed_fonts_hash = getHash(techniques, 'rendering.fontDetection.installedFonts.hash');
        hashStructure.font_count_hash = getHash(techniques, 'rendering.fontDetection.fontCount.hash');
        hashStructure.font_os_hints_hash = getHash(techniques, 'rendering.fontDetection.osHints.hash');
        hashStructure.css_media_hash = getHash(techniques, 'rendering.cssMediaFingerprint.hash');
        hashStructure.css_media_queries_hash = getHash(techniques, 'rendering.cssMediaFingerprint.matchedQueries.hash');
        hashStructure.css_media_device_profile_hash = getHash(techniques, 'rendering.cssMediaFingerprint.deviceProfile.hash');
        hashStructure.css_media_color_preferences_hash = getHash(techniques, 'rendering.cssMediaFingerprint.colorPreferences.hash');
        hashStructure.css_media_accessibility_hash = getHash(techniques, 'rendering.cssMediaFingerprint.accessibility.hash');
    }
    
    if (techniques.audio) {
        hashStructure.audio_context_hash = getHash(techniques, 'audio.audioContext.hash');
        hashStructure.audio_sample_rate_hash = getHash(techniques, 'audio.audioContext.sampleRate.hash');
        hashStructure.audio_channel_config_hash = getHash(techniques, 'audio.audioContext.channelConfig.hash');
        hashStructure.audio_context_state_hash = getHash(techniques, 'audio.audioContext.contextState.hash');
        hashStructure.audio_processing_hash = getHash(techniques, 'audio.audioProcessing.hash');
        hashStructure.audio_sample_rate_support_hash = getHash(techniques, 'audio.audioProcessing.sampleRateSupport.hash');
        hashStructure.audio_buffer_support_hash = getHash(techniques, 'audio.audioProcessing.bufferSupport.hash');
        hashStructure.audio_modern_features_hash = getHash(techniques, 'audio.audioProcessing.modernFeatures.hash');
        hashStructure.audio_codecs_hash = getHash(techniques, 'audio.audioCodecs.hash');
        hashStructure.audio_html_codecs_hash = getHash(techniques, 'audio.audioCodecs.htmlCodecs.hash');
        hashStructure.audio_modern_codecs_hash = getHash(techniques, 'audio.audioCodecs.modernCodecs.hash');
        hashStructure.audio_media_source_hash = getHash(techniques, 'audio.audioCodecs.mediaSourceSupport.hash');
    }
    
    if (techniques.network) {
        hashStructure.webrtc_hash = getHash(techniques, 'network.webrtc.hash');
        hashStructure.webrtc_candidates_hash = getHash(techniques, 'network.webrtc.candidates.hash');
        hashStructure.webrtc_network_hash = getHash(techniques, 'network.webrtc.network.hash');
        hashStructure.webrtc_media_devices_hash = getHash(techniques, 'network.webrtc.mediaDevices.hash');
        hashStructure.connection_hash = getHash(techniques, 'network.connection.hash');
        hashStructure.connection_type_hash = getHash(techniques, 'network.connection.networkType.hash');
        hashStructure.connection_quality_hash = getHash(techniques, 'network.connection.quality.hash');
        hashStructure.service_worker_hash = getHash(techniques, 'network.serviceWorker.hash');
        hashStructure.service_worker_capabilities_hash = getHash(techniques, 'network.serviceWorker.capabilities.hash');
        hashStructure.service_worker_usage_patterns_hash = getHash(techniques, 'network.serviceWorker.usagePatterns.hash');
        hashStructure.service_worker_registration_behavior_hash = getHash(techniques, 'network.serviceWorker.registrationBehavior.hash');
    }
    
    if (techniques.plugins) {
        hashStructure.plugin_detection_hash = getHash(techniques, 'plugins.pluginDetection.hash');
        hashStructure.navigator_plugins_hash = getHash(techniques, 'plugins.pluginDetection.navigatorPlugins.hash');
        hashStructure.mime_types_hash = getHash(techniques, 'plugins.pluginDetection.mimeTypes.hash');
        hashStructure.plugin_features_hash = getHash(techniques, 'plugins.pluginDetection.pluginFeatures.hash');
        hashStructure.media_plugin_support_hash = getHash(techniques, 'plugins.mediaPluginSupport.hash');
        hashStructure.plugin_video_codecs_hash = getHash(techniques, 'plugins.mediaPluginSupport.videoCodecs.hash');
        hashStructure.plugin_audio_codecs_hash = getHash(techniques, 'plugins.mediaPluginSupport.audioCodecs.hash');
        hashStructure.legacy_plugins_hash = getHash(techniques, 'plugins.mediaPluginSupport.legacyPlugins.hash');
        hashStructure.modern_media_apis_hash = getHash(techniques, 'plugins.mediaPluginSupport.modernApis.hash');
    }
    
    if (techniques.performance) {
        hashStructure.wasm_fingerprint_hash = getHash(techniques, 'performance.webAssemblyFingerprint.hash');
        hashStructure.wasm_memory_operations_hash = getHash(techniques, 'performance.webAssemblyFingerprint.memoryOperations.hash');
        hashStructure.wasm_feature_support_hash = getHash(techniques, 'performance.webAssemblyFingerprint.featureSupport.hash');
        hashStructure.wasm_engine_fingerprint_hash = getHash(techniques, 'performance.webAssemblyFingerprint.engineFingerprint.hash');
        hashStructure.intersection_observer_hash = getHash(techniques, 'performance.intersectionObserverFingerprint.hash');
        hashStructure.intersection_behavior_signature_hash = getHash(techniques, 'performance.intersectionObserverFingerprint.behaviorSignature.hash');
        hashStructure.intersection_engine_behavior_hash = getHash(techniques, 'performance.intersectionObserverFingerprint.engineBehavior.hash');
    }
    
    return hashStructure;
}

/**
 * Get extension data from incoming fingerprint for comparison
 * @param {Object} techniques - Incoming fingerprint techniques
 * @returns {Object} Extension data with map and counts
 */
function getExtensionDataFromTechniques(techniques) {
    if (!techniques.extensions) {
        return {
            detectedExtensionsMap: {},
            detectedCount: 0,
            totalChecked: 0
        };
    }
    
    return {
        detectedExtensionsMap: techniques.extensions.detectedExtensionsMap || {},
        detectedCount: techniques.extensions.detectedCount || 0,
        totalChecked: techniques.extensions.totalChecked || 0
    };
}

module.exports = {
    reidentifyUser,
    detectPrivateMode,
    extractFingerprintFromDbRow,
    convertTechniquesToHashes,
    getExtensionDataFromTechniques,
    checkAdditionalPrivateModeIndicators
};