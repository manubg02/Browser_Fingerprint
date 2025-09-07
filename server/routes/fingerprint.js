/**
 * API Route Handlers for Privacy-First Fingerprinting System
 * Academic Research Project - TFG (Final Degree Project)
 * 
 * @version 5.7.0
 * @author Research Project
 */
const express = require('express');
const rateLimit = require('express-rate-limit');
const crypto = require('crypto');
const fs = require('fs').promises;
const path = require('path');
const { getSpainTime } = require('../utils/timezone');
const router = express.Router();

/**
 * Rate limiting configurations
 */
const submitRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Max 100 submissions per 15 minutes per IP
    message: { error: 'Too many requests. Please try again later.' }
});

const generalRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 200, // Max 200 requests per 15 minutes per IP
    message: { error: 'Too many requests. Please try again later.' }
});

/**
 * POST /api/fingerprint/submit
 * Submit complete fingerprint data to the system
 */
router.post('/submit', submitRateLimit, async (req, res) => {
    const startTime = Date.now();
    
    try {
        // Basic validation
        if (!req.body?.fingerprint || !req.body?.techniques || !req.body?.metadata) {
            return res.status(400).json({
                success: false,
                error: 'Invalid fingerprint data'
            });
        }

        const fingerprintData = req.body;
        
        // Extract request metadata
        const requestMetadata = {
            ip: getClientIP(req),
            userAgent: req.get('User-Agent') || '',
            sessionId: generateSessionId(),
            timestamp: Date.now()
        };

        // Submit to database
        const result = await req.db.submitFingerprint(fingerprintData, requestMetadata);
        
        // Save extension data if available and not in private mode
        if (fingerprintData.techniques?.extensions && !result.private_mode_no_data_saved) {
            await saveExtensionData(result.user_uuid, fingerprintData.techniques.extensions);
        }

        const executionTime = Date.now() - startTime;

        // Log successful submission with re-identification info
        // Private mode can only happen for existing users, never for new users
        const isPrivateMode = !result.is_new_user && (result.reidentification?.privateMode?.isPrivateMode || false);
        
        // Data is saved unless: private mode detected OR perfect match (100% similarity)
        const dataSaved = !result.private_mode_no_data_saved && result.reidentification?.action !== 'identical_user_no_changes';
        
        console.log(`✅ Fingerprint submitted successfully:`, {
            userUuid: result.user_uuid,
            isNewUser: result.is_new_user,
            reidentification: {
                action: result.reidentification?.action,
                similarity: result.reidentification?.similarity?.toFixed(2)
            },
            privateMode: isPrivateMode,
            dataSaved: dataSaved,
            executionTime: `${executionTime}ms`
        });

        // Determine response message
        let responseMessage = 'Fingerprint submitted successfully';
        if (result.private_mode_no_data_saved) {
            responseMessage = 'User identified in private mode - no data saved';
        } else if (result.reidentification?.action === 'identical_user_no_changes') {
            responseMessage = 'Perfect match detected';
        } else if (result.reidentification?.action === 'update_existing_user') {
            responseMessage = 'User re-identified and updated successfully';
        } else if (result.reidentification?.action === 'create_new_user') {
            responseMessage = 'New user created successfully';
        }

        // Broadcast update to admin panel if available
        if (typeof require !== 'undefined') {
            try {
                const { broadcastUpdate } = require('./admin');
                await broadcastUpdate(req.db);
            } catch (error) {
                // Admin module not available, continue silently
            }
        }

        // Return response
        res.status(201).json({
            success: true,
            message: responseMessage,
            data: {
                user_uuid: result.user_uuid,
                fingerprint_id: result.fingerprint_id,
                is_new_user: result.is_new_user,
                processing_time: executionTime,
                techniques_processed: result.private_mode_no_data_saved ? null : fingerprintData.metadata?.totalTechniques,
                extensions_detected: result.private_mode_no_data_saved ? null : fingerprintData.techniques?.extensions?.detectedCount || 0,
                privacy_preserved: true,
                data_saved: !result.private_mode_no_data_saved,
                // Re-identification results
                reidentification: {
                    action: result.reidentification?.action,
                    similarity_percentage: result.reidentification?.similarity,
                    reason: result.reidentification?.reason,
                    processing_time: result.reidentification?.processingTime
                },
                // Private mode detection
                private_mode: {
                    detected: result.reidentification?.privateMode?.isPrivateMode || false,
                    platform: result.reidentification?.privateMode?.platform || 'unknown',
                    indicators: result.reidentification?.privateMode?.indicators || [],
                    no_data_saved: result.private_mode_no_data_saved || false
                }
            },
            timestamp: getSpainTime()
        });

    } catch (error) {
        console.error('Error submitting fingerprint:', error.message);

        res.status(500).json({
            success: false,
            error: 'Internal server error',
            processing_time: Date.now() - startTime,
            timestamp: getSpainTime()
        });
    }
});

/**
 * GET /api/fingerprint/stats
 * Get system statistics
 */
router.get('/stats', generalRateLimit, async (req, res) => {
    try {
        const stats = await req.db.getStats();
        const extensionStats = await getExtensionStats();
        
        res.json({
            success: true,
            data: {
                ...stats,
                extensions: extensionStats,
            },
            timestamp: getSpainTime()
        });

    } catch (error) {
        console.error('Error getting statistics:', error.message);
        
        res.status(500).json({
            success: false,
            error: 'Failed to retrieve statistics',
            timestamp: getSpainTime()
        });
    }
});

/**
 * GET /api/fingerprint/user/:uuid
 * Get specific user information by UUID
 */
router.get('/user/:uuid', generalRateLimit, async (req, res) => {
    try {
        const { uuid } = req.params;
        
        if (!isValidUUID(uuid)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid UUID format'
            });
        }

        const user = await req.db.getUserByUUID(uuid);
        
        if (!user) {
            return res.status(404).json({
                success: false,
                error: 'User not found'
            });
        }

        // Get fingerprint history and extension data
        const history = await req.db.getUserFingerprintHistory(uuid, 5);
        const extensionData = await getExtensionData(uuid);

        res.json({
            success: true,
            data: {
                uuid: user.uuid,
                first_seen: user.first_seen,
                last_seen: user.last_seen,
                visit_count: user.visit_count,
                extension_info: extensionData ? {
                    detected_count: extensionData.detectedCount,
                    last_detected: extensionData.timestamp
                } : null,
                fingerprint_history: history.map(fp => ({
                    id: fp.id,
                    techniques: fp.total_techniques,
                    created_at: fp.created_at_formatted
                }))
            },
            timestamp: getSpainTime()
        });

    } catch (error) {
        console.error('Error getting user info:', error.message);
        
        res.status(500).json({
            success: false,
            error: 'Failed to retrieve user information',
            timestamp: getSpainTime()
        });
    }
});


/**
 * GET /health
 * System health check endpoint
 */
router.get('/health', async (req, res) => {
    try {
        const dbHealth = await req.db.getHealth();
        const healthy = dbHealth.status === 'healthy';

        res.status(healthy ? 200 : 503).json({
            status: healthy ? 'healthy' : 'unhealthy',
            database: dbHealth,
            server: {
                uptime: Math.floor(process.uptime()),
                version: '5.7.0'
            },
            techniques: {
                total: 24,
                categories: 8
            },
            timestamp: getSpainTime()
        });

    } catch (error) {
        console.error('Health check failed:', error.message);
        
        res.status(503).json({
            status: 'unhealthy',
            error: 'Health check failed',
            timestamp: getSpainTime()
        });
    }
});

// ==========================================
// EXTENSION DATA FUNCTIONS
// ==========================================

/**
 * Save extension data to JSON file
 */
async function saveExtensionData(userId, extensionData) {
    try {
        const dataDir = path.join(__dirname, '..', 'data');
        const filePath = path.join(dataDir, 'extensions.json');
        
        // Ensure directory exists
        await fs.mkdir(dataDir, { recursive: true });

        // Load existing data
        let database = {};
        try {
            const content = await fs.readFile(filePath, 'utf8');
            database = JSON.parse(content);
        } catch (error) {
            // File doesn't exist, start fresh
        }

        // Add user data
        database[userId] = {
            user_id: userId,
            timestamp: getSpainTime(),
            detectedCount: extensionData.detectedCount || 0,
            detectedExtensionsMap: extensionData.detectedExtensionsMap || {}
        };

        // Save
        await fs.writeFile(filePath, JSON.stringify(database, null, 2));
        return true;
        
    } catch (error) {
        console.error('Failed to save extension data:', error.message);
        return false;
    }
}

/**
 * Get extension data for a user
 */
async function getExtensionData(userId) {
    try {
        const filePath = path.join(__dirname, '..', 'data', 'extensions.json');
        const content = await fs.readFile(filePath, 'utf8');
        const database = JSON.parse(content);
        
        return database[userId] || null;
        
    } catch (error) {
        return null;
    }
}

/**
 * Get extension statistics
 */
async function getExtensionStats() {
    try {
        const filePath = path.join(__dirname, '..', 'data', 'extensions.json');
        const content = await fs.readFile(filePath, 'utf8');
        const database = JSON.parse(content);

        const users = Object.keys(database);
        const totalExtensions = users.reduce((sum, userId) => {
            return sum + (database[userId].detectedCount || 0);
        }, 0);

        return {
            total_users: users.length,
            total_extensions: totalExtensions,
            average_extensions: users.length > 0 ? Math.round((totalExtensions / users.length) * 100) / 100 : 0
        };

    } catch (error) {
        return {
            total_users: 0,
            total_extensions: 0,
            average_extensions: 0
        };
    }
}

/**
 * Delete extension data for a user
 */
async function deleteExtensionData(userId) {
    try {
        const filePath = path.join(__dirname, '..', 'data', 'extensions.json');
        const content = await fs.readFile(filePath, 'utf8');
        const database = JSON.parse(content);

        if (database[userId]) {
            delete database[userId];
            await fs.writeFile(filePath, JSON.stringify(database, null, 2));
        }

        return true;
        
    } catch (error) {
        console.error('Failed to delete extension data:', error.message);
        return false;
    }
}

// ==========================================
// HELPER FUNCTIONS
// ==========================================

/**
 * Get client IP address
 */
function getClientIP(req) {
    return req.ip || 
           req.connection?.remoteAddress || 
           req.socket?.remoteAddress ||
           'unknown';
}


/**
 * Generate session ID
 */
function generateSessionId() {
    return crypto.randomBytes(16).toString('hex');
}

/**
 * Validate UUID format
 */
function isValidUUID(uuid) {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
}

/**
 * Middleware to add database to request object
 */
function attachDatabase(db) {
    return (req, res, next) => {
        req.db = db;
        next();
    };
}

// Export router and helper functions
module.exports = {
    router,
    attachDatabase
};