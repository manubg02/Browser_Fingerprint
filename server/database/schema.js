/**
 * Database Schema Manager for Privacy-First Fingerprinting System
 * Handles table creation, indexes, and schema migrations
 * 
 * @version 5.7.0
 * @author Research Project
 */

class SchemaManager {
    constructor(db) {
        this.db = db;
    }

    /**
     * Initialize all database tables and indexes
     * @returns {Promise<void>}
     */
    async initialize() {
        try {
            // Enable foreign keys and WAL mode
            await this.runQuery('PRAGMA foreign_keys = ON');
            await this.runQuery('PRAGMA journal_mode = WAL');
            
            // Create tables in order (respecting foreign keys)
            await this.createUsersTable();
            await this.createFingerprintsTable();
            
            // Create indexes for performance
            await this.createIndexes();
            
            console.log('✅ Database schema initialized successfully');
        } catch (error) {
            console.error('❌ Schema initialization failed:', error);
            throw error;
        }
    }

    /**
     * Create users table
     * @private
     */
    async createUsersTable() {
        const query = `
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                uuid TEXT UNIQUE NOT NULL,
                fingerprint_hash TEXT NOT NULL,
                first_seen DATETIME DEFAULT CURRENT_TIMESTAMP,
                last_seen DATETIME DEFAULT CURRENT_TIMESTAMP,
                visit_count INTEGER DEFAULT 1,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `;
        await this.runQuery(query);
        console.log('✅ Users table created');
    }

    /**
     * Create fingerprints table with all technique hashes
     * @private
     */
    async createFingerprintsTable() {
        const query = `
            CREATE TABLE IF NOT EXISTS fingerprints (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                fingerprint_hash TEXT NOT NULL,
                
                -- Basic techniques (11 hashes)
                basic_hash TEXT,
                user_agent_hash TEXT,
                user_agent_browser_hash TEXT,
                user_agent_os_hash TEXT,
                user_agent_version_hash TEXT,
                platform_hash TEXT,
                languages_hash TEXT,
                languages_primary_hash TEXT,
                languages_count_hash TEXT,
                timezone_hash TEXT,
                timezone_offset_hash TEXT,
                
                -- Hardware techniques (14 hashes)
                hardware_hash TEXT,
                screen_info_hash TEXT,
                screen_resolution_hash TEXT,
                screen_color_depth_hash TEXT,
                screen_pixel_ratio_hash TEXT,
                hardware_info_hash TEXT,
                hardware_cpu_hash TEXT,
                hardware_memory_hash TEXT,
                touch_support_hash TEXT,
                touch_max_points_hash TEXT,
                touch_form_factor_hash TEXT,
                browser_state_hash TEXT,
                browser_cookies_hash TEXT,
                browser_privacy_hash TEXT,
                
                -- Rendering techniques (17 hashes) - UPDATED: Added CSS Media Queries
                rendering_hash TEXT,
                canvas_hash TEXT,
                canvas_data_hash TEXT,
                canvas_length_hash TEXT,
                webgl_hash TEXT,
                webgl_gpu_hash TEXT,
                webgl_vendor_hash TEXT,
                webgl_extensions_hash TEXT,
                font_detection_hash TEXT,
                installed_fonts_hash TEXT,
                font_count_hash TEXT,
                font_os_hints_hash TEXT,
                css_media_hash TEXT,
                css_media_queries_hash TEXT,
                css_media_device_profile_hash TEXT,
                css_media_color_preferences_hash TEXT,
                css_media_accessibility_hash TEXT,
                
                -- Audio techniques (13 hashes)
                audio_hash TEXT,
                audio_context_hash TEXT,
                audio_sample_rate_hash TEXT,
                audio_channel_config_hash TEXT,
                audio_context_state_hash TEXT,
                audio_processing_hash TEXT,
                audio_sample_rate_support_hash TEXT,
                audio_buffer_support_hash TEXT,
                audio_modern_features_hash TEXT,
                audio_codecs_hash TEXT,
                audio_html_codecs_hash TEXT,
                audio_modern_codecs_hash TEXT,
                audio_media_source_hash TEXT,
                
                -- Network techniques (12 hashes) - UPDATED: Added Service Worker
                network_hash TEXT,
                webrtc_hash TEXT,
                webrtc_candidates_hash TEXT,
                webrtc_network_hash TEXT,
                webrtc_media_devices_hash TEXT,
                connection_hash TEXT,
                connection_type_hash TEXT,
                connection_quality_hash TEXT,
                service_worker_hash TEXT,
                service_worker_capabilities_hash TEXT,
                service_worker_usage_patterns_hash TEXT,
                service_worker_registration_behavior_hash TEXT,
                
                -- Plugin techniques (10 hashes) - NEW
                plugins_hash TEXT,
                plugin_detection_hash TEXT,
                navigator_plugins_hash TEXT,
                mime_types_hash TEXT,
                plugin_features_hash TEXT,
                media_plugin_support_hash TEXT,
                plugin_video_codecs_hash TEXT,
                plugin_audio_codecs_hash TEXT,
                legacy_plugins_hash TEXT,
                modern_media_apis_hash TEXT,
                
                -- Performance techniques (12 hashes) - UPDATED: Added Intersection Observer
                performance_hash TEXT,
                wasm_fingerprint_hash TEXT,
                wasm_performance_signature_hash TEXT,
                wasm_basic_arithmetic_hash TEXT,
                wasm_memory_operations_hash TEXT,
                wasm_feature_support_hash TEXT,
                wasm_engine_fingerprint_hash TEXT,
                intersection_observer_hash TEXT,
                intersection_behavior_signature_hash TEXT,
                intersection_basic_timing_hash TEXT,
                intersection_threshold_behavior_hash TEXT,
                intersection_engine_behavior_hash TEXT,
                intersection_performance_stress_hash TEXT,
                
                -- Metadata (5 fields)
                execution_time INTEGER,
                total_techniques INTEGER,
                version TEXT,
                privacy_mode BOOLEAN DEFAULT 1,
                
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            )
        `;
        await this.runQuery(query);
        console.log('✅ Fingerprints table created (100 technique columns)');
    }



    /**
     * Create all performance indexes
     * @private
     */
    async createIndexes() {
        const indexes = [
            // User indexes
            'CREATE INDEX IF NOT EXISTS idx_users_uuid ON users(uuid)',
            'CREATE INDEX IF NOT EXISTS idx_users_fingerprint_hash ON users(fingerprint_hash)',
            'CREATE INDEX IF NOT EXISTS idx_users_last_seen ON users(last_seen)',
            
            // Fingerprint indexes
            'CREATE INDEX IF NOT EXISTS idx_fingerprints_user_id ON fingerprints(user_id)',
            'CREATE INDEX IF NOT EXISTS idx_fingerprints_hash ON fingerprints(fingerprint_hash)',
            'CREATE INDEX IF NOT EXISTS idx_fingerprints_created_at ON fingerprints(created_at)',
            
            
            
            // Audio-specific indexes for similarity matching
            'CREATE INDEX IF NOT EXISTS idx_audio_context_hash ON fingerprints(audio_context_hash)',
            'CREATE INDEX IF NOT EXISTS idx_audio_processing_hash ON fingerprints(audio_processing_hash)',
            'CREATE INDEX IF NOT EXISTS idx_audio_codecs_hash ON fingerprints(audio_codecs_hash)',
            'CREATE INDEX IF NOT EXISTS idx_audio_hash ON fingerprints(audio_hash)',
            
            // Network-specific indexes (Updated: Added Service Worker)
            'CREATE INDEX IF NOT EXISTS idx_network_hash ON fingerprints(network_hash)',
            'CREATE INDEX IF NOT EXISTS idx_webrtc_hash ON fingerprints(webrtc_hash)',
            'CREATE INDEX IF NOT EXISTS idx_connection_hash ON fingerprints(connection_hash)',
            'CREATE INDEX IF NOT EXISTS idx_service_worker_hash ON fingerprints(service_worker_hash)',
            
            // Plugin-specific indexes - NEW
            'CREATE INDEX IF NOT EXISTS idx_plugins_hash ON fingerprints(plugins_hash)',
            'CREATE INDEX IF NOT EXISTS idx_plugin_detection_hash ON fingerprints(plugin_detection_hash)',
            'CREATE INDEX IF NOT EXISTS idx_media_plugin_support_hash ON fingerprints(media_plugin_support_hash)',
            
            // Font-specific indexes - NEW
            'CREATE INDEX IF NOT EXISTS idx_font_detection_hash ON fingerprints(font_detection_hash)',
            'CREATE INDEX IF NOT EXISTS idx_installed_fonts_hash ON fingerprints(installed_fonts_hash)',
            'CREATE INDEX IF NOT EXISTS idx_font_count_hash ON fingerprints(font_count_hash)',
            
            // CSS Media-specific indexes - NEWEST
            'CREATE INDEX IF NOT EXISTS idx_css_media_hash ON fingerprints(css_media_hash)',
            'CREATE INDEX IF NOT EXISTS idx_css_media_queries_hash ON fingerprints(css_media_queries_hash)',
            'CREATE INDEX IF NOT EXISTS idx_css_media_device_profile_hash ON fingerprints(css_media_device_profile_hash)',
            'CREATE INDEX IF NOT EXISTS idx_css_media_accessibility_hash ON fingerprints(css_media_accessibility_hash)',
            
            // Performance-specific indexes - LATEST (Updated: Added Intersection Observer)
            'CREATE INDEX IF NOT EXISTS idx_performance_hash ON fingerprints(performance_hash)',
            'CREATE INDEX IF NOT EXISTS idx_wasm_fingerprint_hash ON fingerprints(wasm_fingerprint_hash)',
            'CREATE INDEX IF NOT EXISTS idx_wasm_performance_signature_hash ON fingerprints(wasm_performance_signature_hash)',
            'CREATE INDEX IF NOT EXISTS idx_wasm_feature_support_hash ON fingerprints(wasm_feature_support_hash)',
            'CREATE INDEX IF NOT EXISTS idx_intersection_observer_hash ON fingerprints(intersection_observer_hash)',
            'CREATE INDEX IF NOT EXISTS idx_intersection_behavior_signature_hash ON fingerprints(intersection_behavior_signature_hash)',
            'CREATE INDEX IF NOT EXISTS idx_intersection_engine_behavior_hash ON fingerprints(intersection_engine_behavior_hash)',
            
            // Composite indexes for common queries
            'CREATE INDEX IF NOT EXISTS idx_fingerprints_user_created ON fingerprints(user_id, created_at)',
        ];

        for (const indexQuery of indexes) {
            await this.runQuery(indexQuery);
        }
        
        console.log(`✅ Created ${indexes.length} database indexes`);
    }

    /**
     * Check if schema needs migration
     * @returns {Promise<boolean>}
     */
    async needsMigration() {
        try {
            // Check if Intersection Observer columns exist (v5.6.0 migration)
            const result = await this.runQuery(
                `SELECT sql FROM sqlite_master WHERE type='table' AND name='fingerprints'`
            );
            
            if (!result || !result.sql) return false;
            
            // Check for Service Worker columns (latest addition)
            return !result.sql.includes('service_worker_hash');
        } catch (error) {
            return false;
        }
    }

    /**
     * Run schema migrations if needed
     * @returns {Promise<void>}
     */
    async migrate() {
        if (await this.needsMigration()) {
            console.log('🔄 Running schema migrations...');
            await this.migrateToV52();
            await this.migrateToV53();
            await this.migrateToV54();
            await this.migrateToV55();
            await this.migrateToV56();
            await this.migrateToV57();
        }
    }

    /**
     * Migrate to v5.2.0 (add plugin columns)
     * @private
     */
    async migrateToV52() {
        // First ensure network columns exist (v5.1.0)
        const networkColumns = [
            'ALTER TABLE fingerprints ADD COLUMN network_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN webrtc_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN webrtc_candidates_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN webrtc_network_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN webrtc_media_devices_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN connection_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN connection_type_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN connection_quality_hash TEXT'
        ];

        for (const alterQuery of networkColumns) {
            try {
                await this.runQuery(alterQuery);
            } catch (error) {
                // Column might already exist
                if (!error.message.includes('duplicate column')) {
                    throw error;
                }
            }
        }
        
        // Add plugin columns (v5.2.0)
        const pluginColumns = [
            'ALTER TABLE fingerprints ADD COLUMN plugins_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN plugin_detection_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN navigator_plugins_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN mime_types_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN plugin_features_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN media_plugin_support_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN plugin_video_codecs_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN plugin_audio_codecs_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN legacy_plugins_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN modern_media_apis_hash TEXT'
        ];

        for (const alterQuery of pluginColumns) {
            try {
                await this.runQuery(alterQuery);
            } catch (error) {
                // Column might already exist
                if (!error.message.includes('duplicate column')) {
                    throw error;
                }
            }
        }
        
        // Add missing main technique hash columns (v5.3.1)
        const mainTechniqueHashColumns = [
            'ALTER TABLE fingerprints ADD COLUMN basic_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN hardware_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN rendering_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN audio_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN network_hash TEXT',
        ];

        for (const alterQuery of mainTechniqueHashColumns) {
            try {
                await this.runQuery(alterQuery);
            } catch (error) {
                // Column might already exist
                if (!error.message.includes('duplicate column')) {
                    throw error;
                }
            }
        }
        
        // Create new indexes for network and plugin columns
        const newIndexes = [
            'CREATE INDEX IF NOT EXISTS idx_network_hash ON fingerprints(network_hash)',
            'CREATE INDEX IF NOT EXISTS idx_webrtc_hash ON fingerprints(webrtc_hash)',
            'CREATE INDEX IF NOT EXISTS idx_connection_hash ON fingerprints(connection_hash)',
            'CREATE INDEX IF NOT EXISTS idx_plugins_hash ON fingerprints(plugins_hash)',
            'CREATE INDEX IF NOT EXISTS idx_plugin_detection_hash ON fingerprints(plugin_detection_hash)',
            'CREATE INDEX IF NOT EXISTS idx_media_plugin_support_hash ON fingerprints(media_plugin_support_hash)'
        ];

        for (const indexQuery of newIndexes) {
            await this.runQuery(indexQuery);
        }
        
        console.log('✅ Migration to v5.2.0 completed (added network and plugin techniques)');
    }

    /**
     * Migrate to v5.3.0 (add font detection columns)
     * @private
     */
    async migrateToV53() {
        // Add font detection columns (v5.3.0)
        const fontColumns = [
            'ALTER TABLE fingerprints ADD COLUMN font_detection_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN installed_fonts_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN font_count_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN font_os_hints_hash TEXT'
        ];

        for (const alterQuery of fontColumns) {
            try {
                await this.runQuery(alterQuery);
            } catch (error) {
                // Column might already exist
                if (!error.message.includes('duplicate column')) {
                    throw error;
                }
            }
        }
        
        // Create new indexes for font columns
        const fontIndexes = [
            'CREATE INDEX IF NOT EXISTS idx_font_detection_hash ON fingerprints(font_detection_hash)',
            'CREATE INDEX IF NOT EXISTS idx_installed_fonts_hash ON fingerprints(installed_fonts_hash)',
            'CREATE INDEX IF NOT EXISTS idx_font_count_hash ON fingerprints(font_count_hash)'
        ];

        for (const indexQuery of fontIndexes) {
            await this.runQuery(indexQuery);
        }
        
        console.log('✅ Migration to v5.3.0 completed (added font detection techniques)');
    }

    /**
     * Migrate to v5.4.0 (add CSS Media Queries columns)
     * @private
     */
    async migrateToV54() {
        // Add CSS Media Queries columns (v5.4.0)
        const cssMediaColumns = [
            'ALTER TABLE fingerprints ADD COLUMN css_media_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN css_media_queries_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN css_media_device_profile_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN css_media_color_preferences_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN css_media_accessibility_hash TEXT'
        ];

        for (const alterQuery of cssMediaColumns) {
            try {
                await this.runQuery(alterQuery);
            } catch (error) {
                // Column might already exist
                if (!error.message.includes('duplicate column')) {
                    throw error;
                }
            }
        }
        
        // Create new indexes for CSS Media columns
        const cssMediaIndexes = [
            'CREATE INDEX IF NOT EXISTS idx_css_media_hash ON fingerprints(css_media_hash)',
            'CREATE INDEX IF NOT EXISTS idx_css_media_queries_hash ON fingerprints(css_media_queries_hash)',
            'CREATE INDEX IF NOT EXISTS idx_css_media_device_profile_hash ON fingerprints(css_media_device_profile_hash)',
            'CREATE INDEX IF NOT EXISTS idx_css_media_accessibility_hash ON fingerprints(css_media_accessibility_hash)'
        ];

        for (const indexQuery of cssMediaIndexes) {
            await this.runQuery(indexQuery);
        }
        
        console.log('✅ Migration to v5.4.0 completed (added CSS Media Queries technique)');
    }

    /**
     * Migrate to v5.5.0 (add Performance/WebAssembly columns)
     * @private
     */
    async migrateToV55() {
        // Add Performance/WebAssembly columns (v5.5.0)
        const performanceColumns = [
            'ALTER TABLE fingerprints ADD COLUMN performance_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN wasm_fingerprint_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN wasm_performance_signature_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN wasm_basic_arithmetic_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN wasm_memory_operations_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN wasm_feature_support_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN wasm_engine_fingerprint_hash TEXT'
        ];

        for (const alterQuery of performanceColumns) {
            try {
                await this.runQuery(alterQuery);
            } catch (error) {
                // Column might already exist
                if (!error.message.includes('duplicate column')) {
                    throw error;
                }
            }
        }
        
        // Create new indexes for Performance columns
        const performanceIndexes = [
            'CREATE INDEX IF NOT EXISTS idx_performance_hash ON fingerprints(performance_hash)',
            'CREATE INDEX IF NOT EXISTS idx_wasm_fingerprint_hash ON fingerprints(wasm_fingerprint_hash)',
            'CREATE INDEX IF NOT EXISTS idx_wasm_performance_signature_hash ON fingerprints(wasm_performance_signature_hash)',
            'CREATE INDEX IF NOT EXISTS idx_wasm_feature_support_hash ON fingerprints(wasm_feature_support_hash)'
        ];

        for (const indexQuery of performanceIndexes) {
            await this.runQuery(indexQuery);
        }
        
        console.log('✅ Migration to v5.5.0 completed (added Performance/WebAssembly techniques)');
    }

    /**
     * Migrate to v5.6.0 (add Intersection Observer columns)
     * @private
     */
    async migrateToV56() {
        // Add Intersection Observer columns (v5.6.0)
        const intersectionObserverColumns = [
            'ALTER TABLE fingerprints ADD COLUMN intersection_observer_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN intersection_behavior_signature_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN intersection_basic_timing_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN intersection_threshold_behavior_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN intersection_engine_behavior_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN intersection_performance_stress_hash TEXT'
        ];

        for (const alterQuery of intersectionObserverColumns) {
            try {
                await this.runQuery(alterQuery);
            } catch (error) {
                // Column might already exist
                if (!error.message.includes('duplicate column')) {
                    throw error;
                }
            }
        }
        
        // Create new indexes for Intersection Observer columns
        const intersectionObserverIndexes = [
            'CREATE INDEX IF NOT EXISTS idx_intersection_observer_hash ON fingerprints(intersection_observer_hash)',
            'CREATE INDEX IF NOT EXISTS idx_intersection_behavior_signature_hash ON fingerprints(intersection_behavior_signature_hash)',
            'CREATE INDEX IF NOT EXISTS idx_intersection_engine_behavior_hash ON fingerprints(intersection_engine_behavior_hash)'
        ];

        for (const indexQuery of intersectionObserverIndexes) {
            await this.runQuery(indexQuery);
        }
        
        console.log('✅ Migration to v5.6.0 completed (added Intersection Observer technique)');
    }

    /**
     * Migrate to v5.7.0 (add Service Worker columns)
     * @private
     */
    async migrateToV57() {
        // Add Service Worker columns (v5.7.0)
        const serviceWorkerColumns = [
            'ALTER TABLE fingerprints ADD COLUMN service_worker_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN service_worker_capabilities_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN service_worker_usage_patterns_hash TEXT',
            'ALTER TABLE fingerprints ADD COLUMN service_worker_registration_behavior_hash TEXT'
        ];

        for (const alterQuery of serviceWorkerColumns) {
            try {
                await this.runQuery(alterQuery);
            } catch (error) {
                // Column might already exist
                if (!error.message.includes('duplicate column')) {
                    throw error;
                }
            }
        }
        
        // Create new indexes for Service Worker columns
        const serviceWorkerIndexes = [
            'CREATE INDEX IF NOT EXISTS idx_service_worker_hash ON fingerprints(service_worker_hash)'
        ];

        for (const indexQuery of serviceWorkerIndexes) {
            await this.runQuery(indexQuery);
        }
        
        console.log('✅ Migration to v5.7.0 completed (added Service Worker technique)');
    }

    /**
     * Helper to run queries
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
     * Get schema information
     * @returns {Promise<Object>}
     */
    async getSchemaInfo() {
        const tables = await this.getAllQuery(
            `SELECT name, sql FROM sqlite_master WHERE type='table' ORDER BY name`
        );
        
        return {
            tables: tables.map(t => ({
                name: t.name,
                columns: this.extractColumns(t.sql)
            })),
        };
    }

    /**
     * Extract column names from CREATE TABLE statement
     * @private
     */
    extractColumns(sql) {
        if (!sql) return [];
        const match = sql.match(/\(([\s\S]+)\)/);
        if (!match) return [];
        
        return match[1]
            .split(',')
            .map(line => line.trim())
            .filter(line => !line.startsWith('FOREIGN KEY'))
            .map(line => line.split(' ')[0])
            .filter(Boolean);
    }

    /**
     * Count total columns across all tables
     * @private
     */
    countTotalColumns(tables) {
        return tables.reduce((total, table) => {
            return total + this.extractColumns(table.sql).length;
        }, 0);
    }

    /**
     * Helper to get all rows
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
}

module.exports = SchemaManager;