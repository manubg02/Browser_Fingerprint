const express = require('express');
const router = express.Router();
const fs = require('fs').promises;
const path = require('path');
const { authenticateToken } = require('./auth');
const { getSpainTime, toSpainTime } = require('../utils/timezone');

let clients = [];

const sendToClients = (data) => {
    const message = `data: ${JSON.stringify(data)}\n\n`;
    clients.forEach(client => client.write(message));
};

/**
 * Get comprehensive stats from database and extensions
 */
const getStats = async (database) => {
    try {
        // Get database stats
        const dbStats = await database.getStats();
        
        // Get extension stats
        const extensionStats = await getExtensionStats();
        
        // Get recent users
        const recentUsers = await database.operations.getAllQuery(`
            SELECT * FROM users 
            ORDER BY last_seen DESC 
            LIMIT 20
        `);
        
        // Add extension counts to users
        if (recentUsers && recentUsers.length > 0) {
            const userUuids = recentUsers.map(user => user.uuid);
            const extensionMap = await getExtensionDataForUsers(userUuids);
            
            recentUsers.forEach(user => {
                user.extension_count = extensionMap[user.uuid] || 0;
            });
        }
        
        // Get recent fingerprints
        const recentFingerprints = await database.operations.getAllQuery(`
            SELECT 
                f.id,
                u.uuid as user_uuid,
                f.created_at,
                f.total_techniques
            FROM fingerprints f
            LEFT JOIN users u ON f.user_id = u.id
            ORDER BY f.created_at DESC
            LIMIT 50
        `);

        return {
            userCount: dbStats.totalUsers,
            fingerprintCount: dbStats.totalFingerprints,
            lastActivity: dbStats.lastActivity ? new Date(dbStats.lastActivity).toLocaleString() : null,
            extensionStats: extensionStats,
            recentUsers: recentUsers || [],
            recentFingerprints: recentFingerprints || [],
            databaseStats: { status: 'healthy' }
        };
    } catch (error) {
        console.error('❌ Failed to get stats:', error);
        throw error;
    }
};

/**
 * Get extension statistics from JSON file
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
 * Get extension data for individual users
 */
async function getExtensionDataForUsers(userUuids) {
    try {
        const filePath = path.join(__dirname, '..', 'data', 'extensions.json');
        const content = await fs.readFile(filePath, 'utf8');
        const database = JSON.parse(content);

        // Create a map of UUID -> extension count
        const extensionMap = {};
        userUuids.forEach(uuid => {
            extensionMap[uuid] = database[uuid]?.detectedCount || 0;
        });

        return extensionMap;
    } catch (error) {
        console.error('❌ Error getting extension data for users:', error);
        // Return empty map with 0 counts
        const extensionMap = {};
        userUuids.forEach(uuid => {
            extensionMap[uuid] = 0;
        });
        return extensionMap;
    }
}

/**
 * Delete user extension data from JSON file
 */
async function deleteUserExtensionData(userUuid) {
    try {
        const filePath = path.join(__dirname, '..', 'data', 'extensions.json');
        const content = await fs.readFile(filePath, 'utf8');
        const database = JSON.parse(content);

        if (database[userUuid]) {
            delete database[userUuid];
            await fs.writeFile(filePath, JSON.stringify(database, null, 2));
            return true;
        }
        return false;
    } catch (error) {
        console.error('❌ Failed to delete extension data:', error);
        return false;
    }
}

/**
 * GET /admin/data
 * Get admin dashboard data (requires authentication)
 */
router.get('/data', authenticateToken, async (req, res) => {
    try {
        const stats = await getStats(req.db);
        res.json({
            success: true,
            data: stats,
            timestamp: getSpainTime()
        });
    } catch (error) {
        console.error('❌ Failed to fetch admin data:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch data' 
        });
    }
});

/**
 * GET /admin/live
 * Server-sent events for live updates (requires authentication via token in URL)
 */
router.get('/live', async (req, res) => {
    // Simple token verification for SSE (token in query parameter)
    const token = req.query.token;
    if (!token) {
        return res.status(401).json({ error: 'Token required for live updates' });
    }

    // Verify token for SSE connection
    try {
        const jwt = require('jsonwebtoken');
        const JWT_SECRET = process.env.JWT_SECRET || 'tfg-admin-secret-key-for-development-only-change-in-production';
        
        jwt.verify(token, JWT_SECRET, { ignoreExpiration: false });
    } catch (error) {
        console.error('❌ SSE Token verification failed:', error.message);
        return res.status(403).json({ error: 'Invalid token for live updates' });
    }

    res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*'
    });

    clients.push(res);

    try {
        const stats = await getStats(req.db);
        res.write(`data: ${JSON.stringify(stats)}\n\n`);
    } catch (error) {
        res.write(`data: ${JSON.stringify({ error: 'Failed to get stats' })}\n\n`);
    }

    req.on('close', () => {
        clients = clients.filter(client => client !== res);
    });
});

/**
 * DELETE /admin/user/:uuid
 * Delete specific user and all associated data (requires authentication)
 */
router.delete('/user/:uuid', authenticateToken, async (req, res) => {
    try {
        const { uuid } = req.params;

        // Validate UUID format
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        if (!uuidRegex.test(uuid)) {
            return res.status(400).json({ 
                success: false,
                error: 'Invalid UUID format' 
            });
        }

        // Check if user exists
        const user = await req.db.getUserByUUID(uuid);
        if (!user) {
            return res.status(404).json({
                success: false,
                error: 'User not found'
            });
        }

        // Delete user from database (this will cascade delete fingerprints)
        const deleted = await req.db.deleteUser(uuid);
        
        // Delete extension data
        const extensionDeleted = await deleteUserExtensionData(uuid);
        
        
        // Broadcast update to connected clients
        const stats = await getStats(req.db);
        sendToClients(stats);
        
        res.json({ 
            success: true,
            message: `User ${uuid} deleted successfully`,
            data: {
                uuid: uuid,
                deletedFromDatabase: deleted,
                deletedFromExtensions: extensionDeleted
            }
        });

    } catch (error) {
        console.error('❌ Failed to delete user:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to delete user' 
        });
    }
});

/**
 * DELETE /admin/fingerprint/:id
 * Delete specific fingerprint (requires authentication)
 */
router.delete('/fingerprint/:id', authenticateToken, async (req, res) => {
    try {
        const fingerprintId = parseInt(req.params.id);
        
        if (isNaN(fingerprintId)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid fingerprint ID'
            });
        }

        // Delete fingerprint from database (runQuery is correct for DELETE)
        const result = await req.db.operations.runQuery('DELETE FROM fingerprints WHERE id = ?', [fingerprintId]);
        const deleted = result.changes > 0;
        
        if (!deleted) {
            return res.status(404).json({
                success: false,
                error: 'Fingerprint not found'
            });
        }

        
        // Broadcast update
        const stats = await getStats(req.db);
        sendToClients(stats);
        
        res.json({ 
            success: true,
            message: `Fingerprint ${fingerprintId} deleted successfully`
        });

    } catch (error) {
        console.error('❌ Failed to delete fingerprint:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to delete fingerprint' 
        });
    }
});

/**
 * DELETE /admin/clear-all
 * Clear all data (requires authentication)
 */
router.delete('/clear-all', authenticateToken, async (req, res) => {
    try {
        // Clear database using existing methods
        await req.db.operations.runQuery('BEGIN TRANSACTION');
        await req.db.operations.runQuery('DELETE FROM fingerprints');
        await req.db.operations.runQuery('DELETE FROM users');
        await req.db.operations.runQuery('COMMIT');
        
        // Clear extensions data
        const filePath = path.join(__dirname, '..', 'data', 'extensions.json');
        await fs.writeFile(filePath, JSON.stringify({}, null, 2));
        
        // Broadcast update
        const stats = await getStats(req.db);
        sendToClients(stats);
        
        res.json({ 
            success: true,
            message: 'All data cleared successfully'
        });

    } catch (error) {
        console.error('❌ Failed to clear data:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to clear data' 
        });
    }
});

/**
 * Middleware to attach database to request
 */
function attachDatabase(db) {
    return (req, res, next) => {
        req.db = db;
        next();
    };
}

/**
 * Broadcast update to all connected clients
 */
const broadcastUpdate = async (database) => {
    if (clients.length > 0) {
        try {
            const stats = await getStats(database);
            sendToClients(stats);
        } catch (error) {
            console.error('❌ Failed to broadcast update:', error);
        }
    }
};

module.exports = { router, broadcastUpdate, attachDatabase };