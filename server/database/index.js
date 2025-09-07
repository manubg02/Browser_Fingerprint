/**
 * Database Manager for Privacy-First Fingerprinting System
 * Main entry point that coordinates schema and operations
 * 
 * @version 5.0.0
 * @author Research Project
 */

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const SchemaManager = require('./schema');
const DatabaseOperations = require('./operations');
const { getSpainTime } = require('../utils/timezone');

class Database {
    constructor(dbPath = './data/fingerprints.db') {
        this.dbPath = dbPath;
        this.db = null;
        this.isInitialized = false;
        
        // Sub-managers
        this.schema = null;
        this.operations = null;
    }

    /**
     * Initialize database and all sub-systems
     * @returns {Promise<void>}
     */
    async initialize() {
        try {
            // Ensure directory exists
            const dbDir = path.dirname(this.dbPath);
            if (!fs.existsSync(dbDir)) {
                fs.mkdirSync(dbDir, { recursive: true });
            }

            // Create connection
            await this.connect();
            
            // Initialize sub-managers
            this.schema = new SchemaManager(this.db);
            this.operations = new DatabaseOperations(this.db);
            
            // Initialize schema
            await this.schema.initialize();
            
            // Run migrations if needed
            await this.schema.migrate();
            
            this.isInitialized = true;
            console.log('✅ Database fully initialized');
            
        } catch (error) {
            console.error('❌ Database initialization failed:', error);
            throw error;
        }
    }

    /**
     * Establish database connection
     * @private
     */
    connect() {
        return new Promise((resolve, reject) => {
            this.db = new sqlite3.Database(this.dbPath, (err) => {
                if (err) {
                    console.error('Failed to connect to SQLite:', err.message);
                    reject(err);
                } else {
                    console.log('✅ Connected to SQLite database');
                    resolve();
                }
            });
        });
    }

    // ==========================================
    // DELEGATED OPERATIONS
    // ==========================================

    /**
     * Submit fingerprint (delegates to operations)
     */
    async submitFingerprint(fingerprintData, metadata = {}) {
        if (!this.isInitialized) {
            throw new Error('Database not initialized');
        }
        return this.operations.submitFingerprint(fingerprintData, metadata);
    }

    /**
     * Get user by UUID (delegates to operations)
     */
    async getUserByUUID(uuid) {
        if (!this.isInitialized) {
            throw new Error('Database not initialized');
        }
        return this.operations.getUserByUUID(uuid);
    }

    /**
     * Get user by fingerprint hash (delegates to operations)
     */
    async getUserByFingerprintHash(fingerprintHash) {
        if (!this.isInitialized) {
            throw new Error('Database not initialized');
        }
        return this.operations.getUserByFingerprintHash(fingerprintHash);
    }

    /**
     * Delete user (delegates to operations)
     */
    async deleteUser(uuid) {
        if (!this.isInitialized) {
            throw new Error('Database not initialized');
        }
        return this.operations.deleteUser(uuid);
    }

    /**
     * Get statistics (delegates to operations)
     */
    async getStats() {
        if (!this.isInitialized) {
            throw new Error('Database not initialized');
        }
        
        const stats = await this.operations.getStats();
        
        // Add database file size
        stats.databaseSize = await this.getDatabaseSize();
        
        // Add schema info
        stats.schema = await this.schema.getSchemaInfo();
        
        return stats;
    }


    /**
     * Find similar fingerprints (delegates to operations)
     */
    async findSimilarFingerprints(fingerprintHash, threshold = 0.8) {
        if (!this.isInitialized) {
            throw new Error('Database not initialized');
        }
        return this.operations.findSimilarFingerprints(fingerprintHash, threshold);
    }

    /**
     * Get user fingerprint history (delegates to operations)
     */
    async getUserFingerprintHistory(uuid, limit = 10) {
        if (!this.isInitialized) {
            throw new Error('Database not initialized');
        }
        return this.operations.getUserFingerprintHistory(uuid, limit);
    }

    // ==========================================
    // DATABASE UTILITIES
    // ==========================================

    /**
     * Get database file size
     * @returns {Promise<number>} Size in bytes
     */
    async getDatabaseSize() {
        try {
            const stats = fs.statSync(this.dbPath);
            return stats.size;
        } catch (error) {
            return 0;
        }
    }

    /**
     * Get health status
     * @returns {Promise<Object>}
     */
    async getHealth() {
        try {
            // Test connection
            await new Promise((resolve, reject) => {
                this.db.get('SELECT 1', (err) => {
                    if (err) reject(err);
                    else resolve();
                });
            });

            const stats = await this.getStats();

            return {
                status: 'healthy',
                initialized: this.isInitialized,
                totalUsers: stats.totalUsers,
                totalFingerprints: stats.totalFingerprints,
                databaseSize: stats.databaseSize,
                databaseSizeMB: (stats.databaseSize / (1024 * 1024)).toFixed(2),
                lastChecked: getSpainTime()
            };
        } catch (error) {
            return {
                status: 'unhealthy',
                error: error.message,
                lastChecked: getSpainTime()
            };
        }
    }

    /**
     * Optimize database (VACUUM and ANALYZE)
     * @returns {Promise<void>}
     */
    async optimize() {
        console.log('🔧 Optimizing database...');
        
        return new Promise((resolve, reject) => {
            this.db.serialize(() => {
                this.db.run('VACUUM', (err) => {
                    if (err) {
                        console.error('VACUUM failed:', err);
                        reject(err);
                        return;
                    }
                    
                    this.db.run('ANALYZE', (err) => {
                        if (err) {
                            console.error('ANALYZE failed:', err);
                            reject(err);
                        } else {
                            console.log('✅ Database optimized');
                            resolve();
                        }
                    });
                });
            });
        });
    }

    /**
     * Backup database to file
     * @param {string} backupPath - Path for backup file
     * @returns {Promise<void>}
     */
    async backup(backupPath = null) {
        if (!backupPath) {
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            backupPath = path.join(
                path.dirname(this.dbPath),
                `backup_${timestamp}.db`
            );
        }

        console.log(`💾 Creating backup: ${backupPath}`);

        return new Promise((resolve, reject) => {
            const backup = new sqlite3.Database(backupPath);
            
            this.db.serialize(() => {
                this.db.run(`ATTACH DATABASE '${backupPath}' AS backup_db`);
                
                this.db.run('BEGIN IMMEDIATE TRANSACTION');
                
                this.db.all(
                    "SELECT name FROM sqlite_master WHERE type='table'",
                    (err, tables) => {
                        if (err) {
                            reject(err);
                            return;
                        }

                        const copyPromises = tables.map(table => {
                            return new Promise((res, rej) => {
                                this.db.run(
                                    `CREATE TABLE backup_db.${table.name} AS SELECT * FROM main.${table.name}`,
                                    (err) => {
                                        if (err) rej(err);
                                        else res();
                                    }
                                );
                            });
                        });

                        Promise.all(copyPromises)
                            .then(() => {
                                this.db.run('COMMIT');
                                this.db.run('DETACH DATABASE backup_db');
                                backup.close();
                                console.log('✅ Backup completed');
                                resolve(backupPath);
                            })
                            .catch(reject);
                    }
                );
            });
        });
    }

    /**
     * Close database connection
     * @returns {Promise<void>}
     */
    close() {
        return new Promise((resolve) => {
            if (this.db) {
                this.db.close((err) => {
                    if (err) {
                        console.error('Error closing database:', err.message);
                    } else {
                        console.log('📝 Database connection closed');
                    }
                    this.isInitialized = false;
                    resolve();
                });
            } else {
                resolve();
            }
        });
    }

    /**
     * Get database statistics summary
     * @returns {Promise<Object>}
     */
    async getSummary() {
        const stats = await this.getStats();
        const health = await this.getHealth();
        
        return {
            health: health.status,
            database: {
                path: this.dbPath,
                sizeMB: (stats.databaseSize / (1024 * 1024)).toFixed(2),
                tables: stats.schema?.tables?.length || 0,
                indexes: stats.schema?.indexes || 0,
                totalColumns: stats.schema?.totalColumns || 0
            },
            data: {
                users: stats.totalUsers,
                fingerprints: stats.totalFingerprints,
            },
            activity: {
                last24h: stats.recentActivity?.last24h || 0,
                last7d: stats.recentActivity?.last7d || 0,
                last30d: stats.recentActivity?.last30d || 0
            },
            timestamp: getSpainTime()
        };
    }
}

module.exports = Database;