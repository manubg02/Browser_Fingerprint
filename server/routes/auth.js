/**
 * Authentication Routes for Admin Panel
 * TFG - Privacy-First Fingerprinting System
 * 
 * Features:
 * - One-time registration (only for first admin)
 * - Secure login with bcrypt password hashing
 * - Session management with JWT tokens
 * - Registration lock after first admin creation
 * 
 * @version 1.0.0
 * @author Manuel Bona - TFG 2025
 */

const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const { getSpainTime } = require('../utils/timezone');
const router = express.Router();

// JWT Secret - use a fixed secret for development (in production use env var)
const JWT_SECRET = process.env.JWT_SECRET || 'tfg-admin-secret-key-for-development-only-change-in-production';
const SALT_ROUNDS = 12;
const ADMIN_FILE = path.join(__dirname, '..', 'data', 'admin.json');

/**
 * Initialize admin data file
 */
async function initializeAdminFile() {
    try {
        // Create data directory if it doesn't exist
        const dataDir = path.dirname(ADMIN_FILE);
        await fs.mkdir(dataDir, { recursive: true });

        // Check if admin file exists
        try {
            await fs.access(ADMIN_FILE);
        } catch (error) {
            // File doesn't exist, create empty admin structure
            const initialData = {
                registrationCompleted: false,
                admin: null,
                createdAt: null
            };
            await fs.writeFile(ADMIN_FILE, JSON.stringify(initialData, null, 2));
            console.log('✅ Admin file initialized');
        }
    } catch (error) {
        console.error('❌ Failed to initialize admin file:', error);
        throw error;
    }
}

/**
 * Read admin data from file
 */
async function readAdminData() {
    try {
        const content = await fs.readFile(ADMIN_FILE, 'utf8');
        return JSON.parse(content);
    } catch (error) {
        console.error('❌ Failed to read admin data:', error);
        throw new Error('Failed to read admin data');
    }
}

/**
 * Write admin data to file
 */
async function writeAdminData(data) {
    try {
        await fs.writeFile(ADMIN_FILE, JSON.stringify(data, null, 2));
    } catch (error) {
        console.error('❌ Failed to write admin data:', error);
        throw new Error('Failed to write admin data');
    }
}

/**
 * Middleware to verify JWT token
 */
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
        return res.status(401).json({ 
            success: false, 
            error: 'Access token required',
            code: 'TOKEN_REQUIRED'
        });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ 
                success: false, 
                error: 'Invalid or expired token',
                code: 'INVALID_TOKEN'
            });
        }
        req.user = user;
        next();
    });
}

/**
 * POST /auth/check-setup
 * Check if initial setup is needed
 */
router.post('/check-setup', async (req, res) => {
    try {
        await initializeAdminFile();
        const adminData = await readAdminData();
        
        res.json({
            success: true,
            data: {
                needsSetup: !adminData.registrationCompleted,
                hasAdmin: adminData.admin !== null
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to check setup status'
        });
    }
});

/**
 * POST /auth/register
 * One-time admin registration
 */
router.post('/register', async (req, res) => {
    try {
        await initializeAdminFile();
        const adminData = await readAdminData();
        
        // Check if registration is already completed
        if (adminData.registrationCompleted) {
            return res.status(403).json({
                success: false,
                error: 'Registration is already completed',
                code: 'REGISTRATION_LOCKED'
            });
        }

        const { username, password } = req.body;

        // Validate input
        if (!username || !password) {
            return res.status(400).json({
                success: false,
                error: 'Username and password are required'
            });
        }

        // Validate password strength
        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                error: 'Password must be at least 8 characters long'
            });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

        // Update admin data
        const newAdminData = {
            registrationCompleted: true,
            admin: {
                username: username.toLowerCase().trim(),
                passwordHash: passwordHash,
                createdAt: getSpainTime(),
                lastLogin: null
            },
            createdAt: getSpainTime()
        };

        await writeAdminData(newAdminData);

        console.log(`✅ Admin registration completed for user: ${username}`);

        res.status(201).json({
            success: true,
            message: 'Admin registration completed successfully',
            data: {
                username: username.toLowerCase().trim(),
                registeredAt: newAdminData.createdAt
            }
        });

    } catch (error) {
        console.error('❌ Registration error:', error);
        res.status(500).json({
            success: false,
            error: 'Registration failed'
        });
    }
});

/**
 * POST /auth/login
 * Admin login
 */
router.post('/login', async (req, res) => {
    try {
        const adminData = await readAdminData();
        
        // Check if registration is completed
        if (!adminData.registrationCompleted || !adminData.admin) {
            return res.status(400).json({
                success: false,
                error: 'Admin registration not completed',
                code: 'REGISTRATION_REQUIRED'
            });
        }

        const { username, password } = req.body;

        // Validate input
        if (!username || !password) {
            return res.status(400).json({
                success: false,
                error: 'Username and password are required'
            });
        }

        // Check username
        if (adminData.admin.username !== username.toLowerCase().trim()) {
            return res.status(401).json({
                success: false,
                error: 'Invalid credentials',
                code: 'INVALID_CREDENTIALS'
            });
        }

        // Verify password
        const passwordMatch = await bcrypt.compare(password, adminData.admin.passwordHash);
        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                error: 'Invalid credentials',
                code: 'INVALID_CREDENTIALS'
            });
        }

        // Update last login
        adminData.admin.lastLogin = getSpainTime();
        await writeAdminData(adminData);

        // Generate JWT token
        const token = jwt.sign(
            { 
                username: adminData.admin.username,
                loginTime: adminData.admin.lastLogin
            },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        console.log(`✅ Admin login successful: ${username}`);

        res.json({
            success: true,
            message: 'Login successful',
            data: {
                username: adminData.admin.username,
                token: token,
                expiresIn: '24h',
                lastLogin: adminData.admin.lastLogin
            }
        });

    } catch (error) {
        console.error('❌ Login error:', error);
        res.status(500).json({
            success: false,
            error: 'Login failed'
        });
    }
});

/**
 * POST /auth/verify
 * Verify JWT token validity
 */
router.post('/verify', authenticateToken, async (req, res) => {
    try {
        const adminData = await readAdminData();
        
        res.json({
            success: true,
            message: 'Token is valid',
            data: {
                username: req.user.username,
                loginTime: req.user.loginTime,
                isAdmin: true
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Token verification failed'
        });
    }
});

/**
 * POST /auth/logout
 * Logout (client-side token removal)
 */
router.post('/logout', authenticateToken, (req, res) => {
    console.log(`📝 Admin logout: ${req.user.username}`);
    
    res.json({
        success: true,
        message: 'Logout successful'
    });
});

// Export router and middleware
module.exports = {
    router,
    authenticateToken,
    initializeAdminFile
};