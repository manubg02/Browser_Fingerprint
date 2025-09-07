/**
 * Database Operations for Privacy-First Fingerprinting System
 * Handles all CRUD operations and business logic
 * 
 * @version 5.2.0 - Updated for Plugin Techniques
 * @author Research Project
 */
const crypto = require('crypto');
const { reidentifyUser, extractFingerprintFromDbRow, convertTechniquesToHashes } = require('../reidentification');
const { getSpainTime } = require('../utils/timezone');

class DatabaseOperations {
    constructor(db) {
        this.db = db;
    }

    /**
     * Submit complete fingerprint data with re-identification algorithm
     * @param {Object} fingerprintData - Complete fingerprint from client
     * @param {Object} metadata - Request metadata
     * @returns {Promise<Object>} Operation result with re-identification info
     */
    async submitFingerprint(fingerprintData, metadata = {}) {
        const startTime = Date.now();
        
        try {
            // Begin transaction for data consistency
            await this.runQuery('BEGIN TRANSACTION');
            
            // Get all existing users with their latest fingerprints for re-identification
            const existingUsers = await this.getAllUsersWithFingerprints();
            
            // Run re-identification algorithm
            const reidentificationResult = await reidentifyUser(fingerprintData, existingUsers);
            
            console.log(`🔍 Re-identification result: ${reidentificationResult.action} (${reidentificationResult.similarity?.toFixed(2)}% similarity)`);
            
            // Check if this is private mode - handled by the action type now
            if (reidentificationResult.action === 'private_mode_no_data_saved') {
                console.log(`🔒 Private mode detected for existing user (${reidentificationResult.similarity.toFixed(2)}% similarity) - NO DATA WILL BE SAVED`);
                
                // For private mode: Just return the existing user UUID, save nothing
                const existingUser = reidentificationResult.bestMatch.user;
                
                // Commit empty transaction and return immediately
                await this.runQuery('COMMIT');
                
                const executionTime = Date.now() - startTime;
                
                return {
                    success: true,
                    user_uuid: existingUser.uuid,
                    fingerprint_id: null, // No fingerprint saved
                    is_new_user: false,
                    execution_time: executionTime,
                    reidentification: reidentificationResult,
                    private_mode_no_data_saved: true
                };
            }
            
            let user;
            let isNewUser = false;
            
            if (reidentificationResult.action === 'create_new_user') {
                // Create completely new user
                user = await this.createNewUser(fingerprintData);
                isNewUser = true;
                console.log(`🆕 Created new user: ${user.uuid}`);
            } else if (reidentificationResult.action === 'identical_user_no_changes') {
                // Perfect match (100% similarity) - minimal updates
                const existingUser = reidentificationResult.bestMatch.user;
                
                // Verify the user still exists in database using UUID (more reliable)
                const dbUser = await this.getQuery('SELECT * FROM users WHERE uuid = ?', [existingUser.uuid]);
                if (!dbUser) {
                    // User was deleted, recreate with same UUID
                    console.log(`⚠️ User ${existingUser.uuid} no longer exists, recreating with same UUID (perfect match)`);
                    user = await this.recreateUserWithSameUUID(existingUser.uuid, fingerprintData);
                    isNewUser = false; // Not truly new, just recreated
                } else {
                    // Just update last_seen and visit_count for perfect matches
                    await this.runQuery(
                        `UPDATE users 
                         SET last_seen = ?,
                             visit_count = visit_count + 1
                         WHERE uuid = ?`,
                        [getSpainTime(), existingUser.uuid]
                    );
                    
                    user = {
                        id: dbUser.id, // Use the fresh ID from database
                        uuid: dbUser.uuid,
                        existing: true
                    };
                    console.log(`🎯 Perfect match - minimal update for user: ${user.uuid}`);
                }
            } else {
                // Update existing user (same user or same user with changes)
                const existingUser = reidentificationResult.bestMatch.user;
                
                // Verify the user still exists in database using UUID (more reliable)
                const dbUser = await this.getQuery('SELECT * FROM users WHERE uuid = ?', [existingUser.uuid]);
                if (!dbUser) {
                    // User was deleted, recreate with same UUID for high similarity
                    if (reidentificationResult.similarity >= 95) {
                        console.log(`⚠️ User ${existingUser.uuid} no longer exists, recreating with same UUID (${reidentificationResult.similarity.toFixed(2)}% match)`);
                        user = await this.recreateUserWithSameUUID(existingUser.uuid, fingerprintData);
                        isNewUser = false; // Not truly new, just recreated
                    } else {
                        console.log(`⚠️ User ${existingUser.uuid} no longer exists, creating new user`);
                        user = await this.createNewUser(fingerprintData);
                        isNewUser = true;
                    }
                } else {
                    // Normal case: update existing user
                    await this.updateExistingUser(dbUser.id, fingerprintData, reidentificationResult);
                    
                    user = {
                        id: dbUser.id, // Use fresh ID from database
                        uuid: dbUser.uuid,
                        existing: true
                    };
                    console.log(`📝 Updated existing user: ${user.uuid}`);
                }
            }
            
            // Store fingerprint data
            const fingerprintId = await this.storeFingerprintData(user.id, fingerprintData);
            
            
            
            // Commit transaction
            await this.runQuery('COMMIT');
            
            const executionTime = Date.now() - startTime;
            
            return {
                success: true,
                user_uuid: user.uuid,
                fingerprint_id: fingerprintId,
                is_new_user: isNewUser,
                execution_time: executionTime,
                reidentification: reidentificationResult,
                private_mode_no_data_saved: false
            };
            
        } catch (error) {
            // Rollback on error
            await this.runQuery('ROLLBACK');
            console.error('❌ Error submitting fingerprint:', error);
            throw error;
        }
    }

    /**
     * Create new user
     * @private
     */
    async createNewUser(fingerprintData) {
        const uuid = this.generateUUID();
        const currentTime = getSpainTime();
        
        const result = await this.runQuery(
            `INSERT INTO users (uuid, fingerprint_hash, first_seen, last_seen, created_at)
             VALUES (?, ?, ?, ?, ?)`,
            [uuid, fingerprintData.fingerprint, currentTime, currentTime, currentTime]
        );
        
        return {
            id: result.lastID,
            uuid: uuid,
            existing: false
        };
    }

    /**
     * Recreate user with existing UUID (for perfect matches)
     * @private
     */
    async recreateUserWithSameUUID(existingUuid, fingerprintData) {
        const currentTime = getSpainTime();
        
        const result = await this.runQuery(
            `INSERT INTO users (uuid, fingerprint_hash, first_seen, last_seen, created_at)
             VALUES (?, ?, ?, ?, ?)`,
            [existingUuid, fingerprintData.fingerprint, currentTime, currentTime, currentTime]
        );
        
        return {
            id: result.lastID,
            uuid: existingUuid,
            existing: true // Treat as existing since it's the same UUID
        };
    }

    /**
     * Update existing user with re-identification information
     * @private
     */
    async updateExistingUser(userId, fingerprintData, reidentificationResult = null) {
        const currentTime = getSpainTime();
        
        await this.runQuery(
            `UPDATE users 
             SET last_seen = ?,
                 visit_count = visit_count + 1,
                 fingerprint_hash = ?,
                 updated_at = ?
             WHERE id = ?`,
            [currentTime, fingerprintData.fingerprint, currentTime, userId]
        );
    }

    /**
     * Store fingerprint data with proper column mapping
     * @private
     */
    async storeFingerprintData(userId, fingerprintData) {
        const techniques = fingerprintData.techniques;
        const metadata = fingerprintData.metadata;
        
        // Build column-value mapping
        const columns = this.getFingerprintColumns();
        const values = this.extractFingerprintValues(userId, fingerprintData, techniques, metadata);
        
        // Validate column count - 75 columns + created_at = 76 columns for insertion (77 total - id)
        if (columns.length !== values.length) {
            throw new Error(`Column/value mismatch: ${values.length} values for ${columns.length} columns`);
        }
        
        // Build query with placeholders - add created_at column and value
        const allColumns = [...columns, 'created_at'];
        const allValues = [...values, getSpainTime()];
        const placeholders = new Array(allColumns.length).fill('?').join(', ');
        const query = `
            INSERT INTO fingerprints (${allColumns.join(', ')})
            VALUES (${placeholders})
        `;
        
        const result = await this.runQuery(query, allValues);
        console.log(`✅ Fingerprint stored with ID: ${result.lastID} (${columns.length} columns)`);
        
        return result.lastID;
    }

    /**
     * Get fingerprint column names in order (85 columns total)
     * @private
     */
    getFingerprintColumns() {
        return [
            // Core (2)
            'user_id', 'fingerprint_hash',
            
            // Basic (11)
            'basic_hash', 'user_agent_hash', 'user_agent_browser_hash', 
            'user_agent_os_hash', 'user_agent_version_hash',
            'platform_hash', 'languages_hash', 'languages_primary_hash', 
            'languages_count_hash', 'timezone_hash', 'timezone_offset_hash',
            
            // Hardware (14)
            'hardware_hash', 'screen_info_hash', 'screen_resolution_hash',
            'screen_color_depth_hash', 'screen_pixel_ratio_hash',
            'hardware_info_hash', 'hardware_cpu_hash', 'hardware_memory_hash',
            'touch_support_hash', 'touch_max_points_hash', 'touch_form_factor_hash',
            'browser_state_hash', 'browser_cookies_hash', 'browser_privacy_hash',
            
            // Rendering (17) - UPDATED: Added CSS Media Queries
            'rendering_hash', 'canvas_hash', 'canvas_data_hash', 'canvas_length_hash',
            'webgl_hash', 'webgl_gpu_hash', 'webgl_vendor_hash', 'webgl_extensions_hash',
            'font_detection_hash', 'installed_fonts_hash', 'font_count_hash', 'font_os_hints_hash',
            'css_media_hash', 'css_media_queries_hash', 'css_media_device_profile_hash', 
            'css_media_color_preferences_hash', 'css_media_accessibility_hash',
            
            // Audio (13)
            'audio_hash', 'audio_context_hash', 'audio_sample_rate_hash',
            'audio_channel_config_hash', 'audio_context_state_hash',
            'audio_processing_hash', 'audio_sample_rate_support_hash',
            'audio_buffer_support_hash', 'audio_modern_features_hash',
            'audio_codecs_hash', 'audio_html_codecs_hash', 
            'audio_modern_codecs_hash', 'audio_media_source_hash',
            
            // Network (12) - UPDATED: Added Service Worker
            'network_hash', 'webrtc_hash', 'webrtc_candidates_hash',
            'webrtc_network_hash', 'webrtc_media_devices_hash',
            'connection_hash', 'connection_type_hash', 
            'connection_quality_hash', 'service_worker_hash',
            'service_worker_capabilities_hash', 'service_worker_usage_patterns_hash',
            'service_worker_registration_behavior_hash',
            
            // Plugins (10) - NEW
            'plugins_hash', 'plugin_detection_hash', 'navigator_plugins_hash',
            'mime_types_hash', 'plugin_features_hash', 'media_plugin_support_hash',
            'plugin_video_codecs_hash', 'plugin_audio_codecs_hash', 'legacy_plugins_hash',
            'modern_media_apis_hash',
            
            // Performance (13) - NEWEST: Added Intersection Observer
            'performance_hash', 'wasm_fingerprint_hash', 'wasm_performance_signature_hash',
            'wasm_basic_arithmetic_hash', 'wasm_memory_operations_hash', 
            'wasm_feature_support_hash', 'wasm_engine_fingerprint_hash',
            'intersection_observer_hash', 'intersection_behavior_signature_hash',
            'intersection_basic_timing_hash', 'intersection_threshold_behavior_hash',
            'intersection_engine_behavior_hash', 'intersection_performance_stress_hash',
            
            // Metadata (4)
            'execution_time', 'total_techniques', 'version', 'privacy_mode'
        ];
    }

    /**
     * Extract fingerprint values in column order (87 values total)
     * @private
     */
    extractFingerprintValues(userId, fingerprintData, techniques, metadata) {
        return [
            // Core (2)
            userId,
            fingerprintData.fingerprint,
            
            // Basic (11)
            techniques.basic?.hash,
            techniques.basic?.userAgent?.hash,
            techniques.basic?.userAgent?.browser?.hash,
            techniques.basic?.userAgent?.os?.hash,
            techniques.basic?.userAgent?.version?.hash,
            techniques.basic?.platform?.hash,
            techniques.basic?.languages?.hash,
            techniques.basic?.languages?.primary?.hash,
            techniques.basic?.languages?.count?.hash,
            techniques.basic?.timezone?.hash,
            techniques.basic?.timezone?.offset?.hash,
            
            // Hardware (14)
            techniques.hardware?.hash,
            techniques.hardware?.screenInfo?.hash,
            techniques.hardware?.screenInfo?.resolution?.hash,
            techniques.hardware?.screenInfo?.colorDepth?.hash,
            techniques.hardware?.screenInfo?.pixelRatio?.hash,
            techniques.hardware?.hardwareInfo?.hash,
            techniques.hardware?.hardwareInfo?.cpu?.hash,
            techniques.hardware?.hardwareInfo?.memory?.hash,
            techniques.hardware?.touchSupport?.hash,
            techniques.hardware?.touchSupport?.maxPoints?.hash,
            techniques.hardware?.touchSupport?.formFactor?.hash,
            techniques.hardware?.browserState?.hash,
            techniques.hardware?.browserState?.cookies?.hash,
            techniques.hardware?.browserState?.privacy?.hash,
            
            // Rendering (17) - UPDATED: Added CSS Media Queries
            techniques.rendering?.hash,
            techniques.rendering?.canvasFingerprint?.hash,
            techniques.rendering?.canvasFingerprint?.canvasHash?.hash,
            techniques.rendering?.canvasFingerprint?.dataLength?.hash,
            techniques.rendering?.webglFingerprint?.hash,
            techniques.rendering?.webglFingerprint?.gpu?.hash,
            techniques.rendering?.webglFingerprint?.vendor?.hash,
            techniques.rendering?.webglFingerprint?.extensions?.hash,
            techniques.rendering?.fontDetection?.hash,
            techniques.rendering?.fontDetection?.installedFonts?.hash,
            techniques.rendering?.fontDetection?.fontCount?.hash,
            techniques.rendering?.fontDetection?.osHints?.hash,
            techniques.rendering?.cssMediaFingerprint?.hash,
            techniques.rendering?.cssMediaFingerprint?.matchedQueries?.hash,
            techniques.rendering?.cssMediaFingerprint?.deviceProfile?.hash,
            techniques.rendering?.cssMediaFingerprint?.colorPreferences?.hash,
            techniques.rendering?.cssMediaFingerprint?.accessibility?.hash,
            
            // Audio (13)
            techniques.audio?.hash,
            techniques.audio?.audioContext?.hash,
            techniques.audio?.audioContext?.sampleRate?.hash,
            techniques.audio?.audioContext?.channelConfig?.hash,
            techniques.audio?.audioContext?.contextState?.hash,
            techniques.audio?.audioProcessing?.hash,
            techniques.audio?.audioProcessing?.sampleRateSupport?.hash,
            techniques.audio?.audioProcessing?.bufferSupport?.hash,
            techniques.audio?.audioProcessing?.modernFeatures?.hash,
            techniques.audio?.audioCodecs?.hash,
            techniques.audio?.audioCodecs?.htmlCodecs?.hash,
            techniques.audio?.audioCodecs?.modernCodecs?.hash,
            techniques.audio?.audioCodecs?.mediaSourceSupport?.hash,
            
            // Network (12) - UPDATED: Added Service Worker
            techniques.network?.hash,
            techniques.network?.webrtc?.hash,
            techniques.network?.webrtc?.candidates?.hash,
            techniques.network?.webrtc?.network?.hash,
            techniques.network?.webrtc?.mediaDevices?.hash,
            techniques.network?.connection?.hash,
            techniques.network?.connection?.networkType?.hash,
            techniques.network?.connection?.quality?.hash,
            techniques.network?.serviceWorker?.hash,
            techniques.network?.serviceWorker?.capabilities?.hash,
            techniques.network?.serviceWorker?.usagePatterns?.hash,
            techniques.network?.serviceWorker?.registrationBehavior?.hash,
            
            // Plugins (10) - NEW
            techniques.plugins?.hash,
            techniques.plugins?.pluginDetection?.hash,
            techniques.plugins?.pluginDetection?.navigatorPlugins?.hash,
            techniques.plugins?.pluginDetection?.mimeTypes?.hash,
            techniques.plugins?.pluginDetection?.pluginFeatures?.hash,
            techniques.plugins?.mediaPluginSupport?.hash,
            techniques.plugins?.mediaPluginSupport?.videoCodecs?.hash,
            techniques.plugins?.mediaPluginSupport?.audioCodecs?.hash,
            techniques.plugins?.mediaPluginSupport?.legacyPlugins?.hash,
            techniques.plugins?.mediaPluginSupport?.modernApis?.hash,
            
            // Performance (13) - NEWEST: Added Intersection Observer
            techniques.performance?.hash,
            techniques.performance?.webAssemblyFingerprint?.hash,
            techniques.performance?.webAssemblyFingerprint?.performanceSignature?.hash,
            techniques.performance?.webAssemblyFingerprint?.basicArithmetic?.hash,
            techniques.performance?.webAssemblyFingerprint?.memoryOperations?.hash,
            techniques.performance?.webAssemblyFingerprint?.featureSupport?.hash,
            techniques.performance?.webAssemblyFingerprint?.engineFingerprint?.hash,
            techniques.performance?.intersectionObserverFingerprint?.hash,
            techniques.performance?.intersectionObserverFingerprint?.behaviorSignature?.hash,
            techniques.performance?.intersectionObserverFingerprint?.basicTiming?.hash,
            techniques.performance?.intersectionObserverFingerprint?.thresholdBehavior?.hash,
            techniques.performance?.intersectionObserverFingerprint?.engineBehavior?.hash,
            techniques.performance?.intersectionObserverFingerprint?.performanceStress?.hash,
            
            // Metadata (4)
            metadata.executionTime,
            metadata.totalTechniques,
            metadata.version,
            metadata.privacyMode ? 1 : 0
        ];
    }


    /**
     * Get user by fingerprint hash
     */
    async getUserByFingerprintHash(fingerprintHash) {
        return await this.getQuery(
            'SELECT * FROM users WHERE fingerprint_hash = ?',
            [fingerprintHash]
        );
    }

    /**
     * Get user by UUID with statistics
     */
    async getUserByUUID(uuid) {
        return await this.getQuery(
            `SELECT u.*, 
                    COUNT(DISTINCT f.id) as total_fingerprints
             FROM users u
             LEFT JOIN fingerprints f ON u.id = f.user_id
             WHERE u.uuid = ?
             GROUP BY u.id`,
            [uuid]
        );
    }

    /**
     * Delete user (GDPR compliance)
     */
    async deleteUser(uuid) {
        const user = await this.getUserByUUID(uuid);
        if (!user) return false;
        
        const result = await this.runQuery(
            'DELETE FROM users WHERE uuid = ?',
            [uuid]
        );
        
        if (result.changes > 0) {
            console.log(`🗑️ Deleted user: ${uuid}`);
            return true;
        }
        
        return false;
    }

    /**
     * Get system statistics
     */
    async getStats() {
        const stats = {};
        
        // Basic counts
        stats.totalUsers = await this.getScalarQuery('SELECT COUNT(*) FROM users');
        stats.totalFingerprints = await this.getScalarQuery('SELECT COUNT(*) FROM fingerprints');
        
        
        // Recent activity
        stats.recentActivity = {
            last24h: await this.getScalarQuery(
                `SELECT COUNT(*) FROM users 
                 WHERE created_at > datetime('now', '-24 hours')`
            ),
            last7d: await this.getScalarQuery(
                `SELECT COUNT(*) FROM users 
                 WHERE created_at > datetime('now', '-7 days')`
            ),
            last30d: await this.getScalarQuery(
                `SELECT COUNT(*) FROM users 
                 WHERE created_at > datetime('now', '-30 days')`
            )
        };
        
        // Database size
        stats.databaseSize = await this.getScalarQuery(
            `SELECT page_count * page_size as size FROM pragma_page_count(), pragma_page_size()`
        );
        
        stats.lastUpdated = getSpainTime();
        
        return stats;
    }


    /**
     * Find similar fingerprints (for re-identification research)
     * UPDATED: Now includes network techniques in similarity calculation
     */
    async findSimilarFingerprints(fingerprintHash, threshold = 0.8) {
        // Get the reference fingerprint
        const reference = await this.getQuery(
            'SELECT * FROM fingerprints WHERE fingerprint_hash = ? LIMIT 1',
            [fingerprintHash]
        );
        
        if (!reference) return [];
        
        // Find fingerprints with matching components - UPDATED FOR 5 CATEGORIES
        const similarityQuery = `
            SELECT f.*, u.uuid,
                   (
                     CASE WHEN f.basic_hash = ? THEN 1 ELSE 0 END +
                     CASE WHEN f.hardware_hash = ? THEN 1 ELSE 0 END +
                     CASE WHEN f.rendering_hash = ? THEN 1 ELSE 0 END +
                     CASE WHEN f.audio_hash = ? THEN 1 ELSE 0 END +
                     CASE WHEN f.network_hash = ? THEN 1 ELSE 0 END
                   ) / 5.0 as similarity_score
            FROM fingerprints f
            JOIN users u ON f.user_id = u.id
            WHERE f.id != ?
            HAVING similarity_score >= ?
            ORDER BY similarity_score DESC
            LIMIT 10
        `;
        
        return await this.getAllQuery(similarityQuery, [
            reference.basic_hash,
            reference.hardware_hash,
            reference.rendering_hash,
            reference.audio_hash,
            reference.network_hash,  // NEW
            reference.id,
            threshold
        ]);
    }

    /**
     * Get fingerprint history for a user
     */
    async getUserFingerprintHistory(uuid, limit = 10) {
        return await this.getAllQuery(
            `SELECT f.*, 
                    datetime(f.created_at) as created_at_formatted
             FROM fingerprints f
             JOIN users u ON f.user_id = u.id
             WHERE u.uuid = ?
             ORDER BY f.created_at DESC
             LIMIT ?`,
            [uuid, limit]
        );
    }


    /**
     * Get technique distribution statistics
     * UPDATED: Now includes network technique distribution
     */
    async getTechniqueDistribution() {
        const distribution = {};
        
        // Basic techniques distribution
        distribution.basic = await this.getQuery(
            `SELECT COUNT(DISTINCT user_agent_hash) as unique_user_agents,
                    COUNT(DISTINCT platform_hash) as unique_platforms,
                    COUNT(DISTINCT languages_hash) as unique_languages,
                    COUNT(DISTINCT timezone_hash) as unique_timezones
             FROM fingerprints 
             WHERE basic_hash IS NOT NULL`
        );
        
        // Hardware distribution
        distribution.hardware = await this.getQuery(
            `SELECT COUNT(DISTINCT screen_info_hash) as unique_screens,
                    COUNT(DISTINCT hardware_info_hash) as unique_hardware,
                    COUNT(DISTINCT touch_support_hash) as unique_touch,
                    COUNT(DISTINCT browser_state_hash) as unique_browser_states
             FROM fingerprints 
             WHERE hardware_hash IS NOT NULL`
        );
        
        // Rendering distribution
        distribution.rendering = await this.getQuery(
            `SELECT COUNT(DISTINCT canvas_hash) as unique_canvas,
                    COUNT(DISTINCT webgl_hash) as unique_webgl
             FROM fingerprints 
             WHERE rendering_hash IS NOT NULL`
        );
        
        // Audio distribution
        distribution.audio = await this.getQuery(
            `SELECT COUNT(DISTINCT audio_context_hash) as unique_audio_contexts,
                    COUNT(DISTINCT audio_codecs_hash) as unique_codec_configs,
                    COUNT(DISTINCT audio_processing_hash) as unique_processing
             FROM fingerprints 
             WHERE audio_hash IS NOT NULL`
        );
        
        // Network distribution - NEW
        distribution.network = await this.getQuery(
            `SELECT COUNT(DISTINCT webrtc_hash) as unique_webrtc_configs,
                    COUNT(DISTINCT connection_hash) as unique_connection_types,
                    COUNT(DISTINCT webrtc_candidates_hash) as unique_candidate_patterns,
                    COUNT(DISTINCT connection_type_hash) as unique_network_types
             FROM fingerprints 
             WHERE network_hash IS NOT NULL`
        );
        
        // Overall distribution summary
        distribution.summary = await this.getQuery(
            `SELECT COUNT(*) as total_fingerprints,
                    COUNT(DISTINCT basic_hash) as unique_basic,
                    COUNT(DISTINCT hardware_hash) as unique_hardware,
                    COUNT(DISTINCT rendering_hash) as unique_rendering,
                    COUNT(DISTINCT audio_hash) as unique_audio,
                    COUNT(DISTINCT network_hash) as unique_network,
                    AVG(total_techniques) as avg_techniques_per_fingerprint
             FROM fingerprints`
        );
        
        return distribution;
    }

    /**
     * Get database health information
     */
    async getHealth() {
        try {
            // Test basic query
            const userCount = await this.getScalarQuery('SELECT COUNT(*) FROM users');
            
            // Check recent activity
            const recentFingerprints = await this.getScalarQuery(
                `SELECT COUNT(*) FROM fingerprints 
                 WHERE created_at > datetime('now', '-1 hour')`
            );
            
            // Database size
            const dbSize = await this.getScalarQuery(
                'SELECT page_count * page_size as size FROM pragma_page_count(), pragma_page_size()'
            );
            
            return {
                status: 'healthy',
                users: userCount,
                recent_activity: recentFingerprints,
                database_size_bytes: dbSize,
                database_size_mb: Math.round(dbSize / (1024 * 1024) * 100) / 100,
                techniques_supported: 15,  // Updated from 13 to 15
                categories_supported: 5,   // Updated from 4 to 5
                last_check: getSpainTime()
            };
        } catch (error) {
            return {
                status: 'unhealthy',
                error: error.message,
                last_check: getSpainTime()
            };
        }
    }


    /**
     * Get all users with their latest fingerprints for re-identification
     * @returns {Promise<Array>} Array of users with fingerprint data
     */
    async getAllUsersWithFingerprints() {
        const query = `
            SELECT u.id, u.uuid, u.fingerprint_hash, u.visit_count,
                   u.first_seen, u.last_seen, u.created_at,
                   f.* 
            FROM users u
            INNER JOIN (
                SELECT user_id, MAX(created_at) as max_created
                FROM fingerprints 
                GROUP BY user_id
            ) latest ON u.id = latest.user_id
            INNER JOIN fingerprints f ON u.id = f.user_id 
                AND f.created_at = latest.max_created
            ORDER BY u.last_seen DESC
        `;
        
        const rows = await this.getAllQuery(query);
        
        // Convert database rows to the format expected by re-identification
        return rows.map(row => ({
            id: row.id,
            uuid: row.uuid,
            fingerprint_hash: row.fingerprint_hash,
            visit_count: row.visit_count,
            first_seen: row.first_seen,
            last_seen: row.last_seen,
            created_at: row.created_at,
            fingerprint: extractFingerprintFromDbRow(row)
        }));
    }

    // ==========================================
    // UTILITIES
    // ==========================================

    /**
     * Generate UUID v4
     * @private
     */
    generateUUID() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0;
            const v = c == 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    /**
     * Run query helper
     * @private
     */
    runQuery(query, params = []) {
        return new Promise((resolve, reject) => {
            this.db.run(query, params, function(err) {
                if (err) reject(err);
                else resolve({ lastID: this.lastID, changes: this.changes });
            });
        });
    }

    /**
     * Get single row
     * @private
     */
    getQuery(query, params = []) {
        return new Promise((resolve, reject) => {
            this.db.get(query, params, (err, row) => {
                if (err) reject(err);
                else resolve(row || null);
            });
        });
    }

    /**
     * Get multle rows
     * @private
     */
    getAllQuery(query, params = []) {
        return new Promise((resolve, reject) => {
            this.db.all(query, params, (err, rows) => {
                if (err) reject(err);
                else resolve(rows || []);
            });
        });
    }

    /**
     * Get scalar value
     * @private
     */
    async getScalarQuery(query, params = []) {
        const row = await this.getQuery(query, params);
        return row ? Object.values(row)[0] : null;
    }
}

module.exports = DatabaseOperations;