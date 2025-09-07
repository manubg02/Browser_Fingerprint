/**
 * Express Server for Privacy-First Fingerprinting System
 * Academic Research Project - TFG (Final Degree Project)
 * 
 * Features:
 * - RESTful API with Express.js
 * - SQLite database integration
 * - CORS support for frontend
 * - Security middleware (Helmet)
 * - Rate limiting and request logging
 * - Comprehensive error handling
 * - Graceful shutdown handling
 * - Extension detection data management
 * 
 * @version 5.7.0 - Added Service Worker Fingerprinting
 * @author Research Project
 */
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const https = require('https');
const fs = require('fs');
const Database = require('./database/index');
const { router: fingerprintRoutes, attachDatabase } = require('./routes/fingerprint');
const { router: adminRoutes, broadcastUpdate, attachDatabase: attachAdminDatabase } = require('./routes/admin');
const { router: authRoutes, initializeAdminFile } = require('./routes/auth');
const { getSpainTime } = require('./utils/timezone');

// Environment configuration
const PORT = process.env.PORT || 3000;
const HTTPS_PORT = process.env.HTTPS_PORT || 3443;
const NODE_ENV = process.env.NODE_ENV || 'development';
const DB_PATH = process.env.DB_PATH || './data/fingerprints.db';
const USE_HTTPS = process.env.USE_HTTPS === 'true' || NODE_ENV === 'development';

class FingerprintServer {
    constructor() {
        this.app = express();
        this.server = null;
        this.httpsServer = null;
        this.database = null;
        this.isShuttingDown = false;
    }

    /**
     * Initialize and start the server
     */
    async start() {
        try {

            // Initialize database
            await this.initializeDatabase();
            
            // Initialize data directory (NEW)
            await this.initializeDataDirectory();
            
            // Initialize admin authentication (NEW)
            await this.initializeAdmin();

            // Setup middleware
            this.setupMiddleware();

            // Setup routes
            this.setupRoutes();

            // Setup error handling
            this.setupErrorHandling();

            // Start server
            await this.startServer();

            // Setup graceful shutdown
            this.setupGracefulShutdown();
            
        } catch (error) {
            console.error('❌ Failed to start server:', error);
            process.exit(1);
        }
    }

    /**
     * Initialize database connection
     * @private
     */
    async initializeDatabase() {
        try {
            console.log('🗄️ Initializing database...');
            
            this.database = new Database(DB_PATH);
            await this.database.initialize();
            
            console.log('✅ Database initialized successfully');
        } catch (error) {
            console.error('❌ Database initialization failed:', error);
            throw error;
        }
    }

    /**
     * Initialize admin authentication system
     * @private
     */
    async initializeAdmin() {
        try {
            console.log('🔐 Initializing admin authentication...');
            await initializeAdminFile();
            console.log('✅ Admin authentication initialized successfully');
        } catch (error) {
            console.error('❌ Admin authentication initialization failed:', error);
            throw error;
        }
    }

    /**
     * Initialize data directory and files
     * @private
     */
    async initializeDataDirectory() {
        try {
            console.log('📁 Setting up data directory...');
            
            const dataDir = path.join(__dirname, 'data');
            const extensionsFilePath = path.join(dataDir, 'extensions.json');
            
            // Create data directory if it doesn't exist
            try {
                await fs.promises.access(dataDir);
                console.log('✅ Data directory exists');
            } catch (error) {
                await fs.promises.mkdir(dataDir, { recursive: true });
                console.log('✅ Data directory created');
            }
            
            // Initialize extensions.json if it doesn't exist
            try {
                await fs.promises.access(extensionsFilePath);
                console.log('✅ Extensions database exists');
                
                // Validate existing file structure
                const content = await fs.promises.readFile(extensionsFilePath, 'utf8');
                const extensionsData = JSON.parse(content);
                
                if (typeof extensionsData !== 'object') {
                    throw new Error('Invalid extensions database format');
                }
                
                console.log(`📊 Extensions database loaded: ${Object.keys(extensionsData).length} users`);
                
            } catch (error) {
                // File doesn't exist or is invalid, create new one
                await fs.promises.writeFile(extensionsFilePath, JSON.stringify({}, null, 2));
                console.log('✅ Extensions database initialized');
            }
            
            console.log('✅ Data directory setup complete');
            
        } catch (error) {
            console.error('❌ Data directory initialization failed:', error);
            throw error;
        }
    }

    /**
     * Setup Express middleware
     * @private
     */
    setupMiddleware() {
        console.log('🔧 Setting up middleware...');

        // Trust proxy (for accurate IP addresses behind load balancers)
        this.app.set('trust proxy', 1);

        // Security middleware
        this.app.use(helmet({
            contentSecurityPolicy: {
                directives: {
                    defaultSrc: ["'self'"],
                    styleSrc: ["'self'", "'unsafe-inline'"],
                    scriptSrc: ["'self'", "'unsafe-inline'"],
                    scriptSrcAttr: ["'unsafe-inline'"],
                    imgSrc: ["'self'", "data:", "https:"],
                    connectSrc: ["'self'"],
                    fontSrc: ["'self'"],
                    objectSrc: ["'none'"],
                    mediaSrc: ["'self'"],
                    frameSrc: ["'none'"],
                }
            },
            crossOriginEmbedderPolicy: false
        }));

        // CORS configuration
        this.app.use(cors({
            origin: function (origin, callback) {
                // Allow requests with no origin (mobile apps, curl, Postman, etc.)
                if (!origin) return callback(null, true);
                
                // In development, allow any localhost or local network access
                if (NODE_ENV === 'development') {
                    // Allow localhost on any port
                    const localhostRegex = /^https?:\/\/localhost(:\d+)?$/;
                    if (localhostRegex.test(origin)) {
                        return callback(null, true);
                    }
                    
                    // Allow 127.0.0.1 on any port
                    const loopbackRegex = /^https?:\/\/127\.0\.0\.1(:\d+)?$/;
                    if (loopbackRegex.test(origin)) {
                        return callback(null, true);
                    }
                    
                    // Allow local network IPs (192.168.x.x, 10.x.x.x, 172.16-31.x.x)
                    const localNetworkRegex = /^https?:\/\/(192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(:\d+)?$/;
                    if (localNetworkRegex.test(origin)) {
                        console.log(`✅ Allowing local network origin: ${origin}`);
                        return callback(null, true);
                    }
                }
                
                // Explicit whitelist for production or specific origins
                const allowedOrigins = [
                    'http://localhost:3001',
                    'http://127.0.0.1:3001',
                    'https://localhost:3001',
                    'https://127.0.0.1:3001',
                    // Add your production domains here when deploying
                ];
                
                if (allowedOrigins.includes(origin)) {
                    callback(null, true);
                } else {
                    console.warn(`⚠️ CORS rejected request from origin: ${origin}`);
                    callback(new Error('Not allowed by CORS'));
                }
            },
            credentials: true,
            methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
            allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
            exposedHeaders: ['X-Total-Count'],
            maxAge: 86400 // Cache preflight requests for 24 hours
        }));

        // Body parsing middleware
        this.app.use(express.json({ 
            limit: '10mb',
            strict: true,
            type: 'application/json'
        }));
        
        this.app.use(express.urlencoded({ 
            extended: true, 
            limit: '10mb' 
        }));

        // Request logging middleware
        this.app.use((req, res, next) => {
            const timestamp = getSpainTime();
            const ip = req.ip || 'unknown';
            const userAgent = req.get('User-Agent') || 'unknown';
            
            console.log(`📝 ${timestamp} ${req.method} ${req.path} - IP: ${ip} - UA: ${userAgent.substring(0, 50)}${userAgent.length > 50 ? '...' : ''}`);
            
            // Add request start time for performance tracking
            req.startTime = Date.now();
            
            next();
        });

        // Attach database to requests
        this.app.use(attachDatabase(this.database));
        this.app.use(attachAdminDatabase(this.database));

        console.log('✅ Middleware setup complete');
    }

    /**
     * Setup API routes
     * @private
     */
    setupRoutes() {
        console.log('🛣️ Setting up routes...');

        // API routes
        this.app.use('/api/fingerprint', fingerprintRoutes);
        this.app.use('/api/auth', authRoutes);
        this.app.use('/admin/api', adminRoutes);

        // Serve admin panel static files
        this.app.use('/admin', express.static(path.join(__dirname, '..', 'admin')));

        // Health check endpoint (also available directly)
        this.app.get('/health', async (req, res) => {
            try {
                const health = await this.getSystemHealth();
                const statusCode = health.status === 'healthy' ? 200 : 503;
                res.status(statusCode).json(health);
            } catch (error) {
                res.status(503).json({
                    status: 'unhealthy',
                    error: 'Health check failed',
                    message: error.message,
                    timestamp: getSpainTime()
                });
            }
        });

        // API documentation endpoint
        this.app.get('/api', (req, res) => {
            res.json({
                name: 'Privacy-First Fingerprinting API',
                description: 'Academic Research Project - TFG (Final Degree Project)',
                endpoints: {
                    // Fingerprint API
                    'POST /api/fingerprint/submit': 'Submit fingerprint data',
                    'GET /api/fingerprint/stats': 'Retrieve system statistics',
                    'GET /api/fingerprint/user/:uuid': 'Get user information by UUID',
                    'GET /api/fingerprint/health': 'System health check',
              
                    // Authentication API
                    'POST /api/auth/check-setup': 'Check if admin setup is needed',
                    'POST /api/auth/register': 'One-time admin registration',
                    'POST /api/auth/login': 'Admin authentication',
                    'POST /api/auth/verify': 'Token verification',
                    'POST /api/auth/logout': 'Admin logout',
              
                    // Admin API
                    'GET /admin/api/data': 'Administrative statistics',
                    'GET /admin/api/live': 'Server-Sent Events stream',
                    'DELETE /admin/api/user/:uuid': 'Delete user and associated data',
                    'DELETE /admin/api/fingerprint/:id': 'Delete specific fingerprint',
                    'DELETE /admin/api/clear-all': 'Clear all system data',
              
                    // General
                    'GET /': 'Root endpoint - server info',
                    'GET /health': 'System health check (duplicate)',
                    'GET /api': 'This documentation',
                    'GET /status': 'Detailed server status',
                    'GET /admin/*': 'Static admin panel files'
                  },
                techniques: {
                    total: 24,
                    categories: ['basic', 'hardware', 'rendering', 'audio', 'network', 'plugins', 'extensions', 'performance']
                },
                timestamp: getSpainTime()
            });
        });

        // Root endpoint
        this.app.get('/', (req, res) => {
            res.json({
                message: 'Privacy-First Fingerprinting API Server',
                status: 'running',
                features: [
                    'Browser Fingerprinting (24 techniques)',
                    'Extension Detection',
                    'Privacy-First Data Storage',
                    'GDPR Compliance',
                    'Real-time Monitoring'
                ],
                documentation: '/api',
                health: '/health',
                timestamp: getSpainTime()
            });
        });

        // Server status endpoint
        this.app.get('/status', async (req, res) => {
            try {
                const status = {
                    server: 'running',
                    uptime: this.formatUptime(process.uptime()),
                    database: await this.database.getHealth(),
                    timestamp: getSpainTime()
                };

                res.json(status);
            } catch (error) {
                res.status(500).json({
                    error: 'Status check failed',
                    message: error.message,
                    timestamp: getSpainTime()
                });
            }
        });

        // 404 handler for API routes
        this.app.use('/api/*', (req, res) => {
            res.status(404).json({
                error: 'API endpoint not found',
                message: `The endpoint ${req.method} ${req.originalUrl} does not exist`,
                documentation: '/api',
                available_endpoints: [
                    'POST /api/fingerprint/submit',
                    'GET /api/fingerprint/stats',
                    'GET /api/fingerprint/user/:uuid',
                    'GET /api/fingerprint/health'
                ],
                timestamp: getSpainTime()
            });
        });

        console.log('✅ Routes setup complete');
    }

    /**
     * Setup error handling middleware
     * @private
     */
    setupErrorHandling() {
        console.log('🛡️ Setting up error handling...');

        // Performance logging middleware
        this.app.use((req, res, next) => {
            const originalSend = res.send;
            
            res.send = function(data) {
                const responseTime = Date.now() - req.startTime;
                console.log(`⚡ ${req.method} ${req.path} - ${res.statusCode} - ${responseTime}ms`);
                
                // Log slow requests
                if (responseTime > 1000) {
                    console.warn(`🐌 Slow request: ${req.method} ${req.path} took ${responseTime}ms`);
                }
                
                // Log extension-related requests
                if (req.path.includes('/extensions')) {
                    console.log(`🧩 Extension endpoint accessed: ${req.method} ${req.path}`);
                }
                
                originalSend.call(this, data);
            };
            
            next();
        });

        // Global error handler
        this.app.use((error, req, res, next) => {
            const timestamp = getSpainTime();
            const requestId = Math.random().toString(36).substring(2, 15);
            
            console.error(`❌ Error [${requestId}] ${timestamp}:`, {
                message: error.message,
                stack: error.stack,
                method: req.method,
                path: req.path,
                ip: req.ip,
                userAgent: req.get('User-Agent')
            });

            // Don't expose internal error details in production
            const isDevelopment = NODE_ENV === 'development';
            
            res.status(error.status || 500).json({
                error: 'Internal server error',
                message: isDevelopment ? error.message : 'An error occurred while processing your request',
                requestId: requestId,
                timestamp: timestamp,
                ...(isDevelopment && { stack: error.stack })
            });
        });

        // Catch unhandled promises
        process.on('unhandledRejection', (reason, promise) => {
            console.error('❌ Unhandled Promise Rejection:', reason);
            // Don't exit the process, just log the error
        });

        // Catch uncaught exceptions
        process.on('uncaughtException', (error) => {
            console.error('❌ Uncaught Exception:', error);
            
            // Attempt graceful shutdown
            this.shutdown().then(() => {
                process.exit(1);
            });
        });

        console.log('✅ Error handling setup complete');
    }

    /**
     * Start the Express server (HTTP and HTTPS)
     * @private
     */
    async startServer() {
        return new Promise((resolve, reject) => {
            // Start HTTP server
            this.server = this.app.listen(PORT, (error) => {
                if (error) {
                    reject(error);
                } else {
                    console.log(`🌐 HTTP server running at http://localhost:${PORT}`);
                    
                    // Try to start HTTPS server if certificates exist
                    if (USE_HTTPS) {
                        this.startHTTPSServer()
                            .then(() => resolve())
                            .catch((httpsError) => {
                                console.warn(`⚠️ HTTPS server failed to start: ${httpsError.message}`);
                                console.log('📝 Continuing with HTTP only');
                                resolve(); // Continue with HTTP only
                            });
                    } else {
                        resolve();
                    }
                }
            });

            this.server.on('error', (error) => {
                if (error.code === 'EADDRINUSE') {
                    console.error(`❌ Port ${PORT} is already in use`);
                } else {
                    console.error('❌ Server error:', error);
                }
                reject(error);
            });
        });
    }

    /**
     * Start HTTPS server with self-signed certificates
     * @private
     */
    async startHTTPSServer() {
        return new Promise((resolve, reject) => {
            const keyPath = path.join(__dirname, '..', 'certs', 'key.pem');
            const certPath = path.join(__dirname, '..', 'certs', 'cert.pem');

            // Check if certificates exist
            console.log(`🔍 Looking for SSL certificates:`);
            console.log(`   Key: ${keyPath} - ${fs.existsSync(keyPath) ? '✅ Found' : '❌ Missing'}`);
            console.log(`   Cert: ${certPath} - ${fs.existsSync(certPath) ? '✅ Found' : '❌ Missing'}`);
            
            if (!fs.existsSync(keyPath) || !fs.existsSync(certPath)) {
                reject(new Error('SSL certificates not found'));
                return;
            }

            try {
                const httpsOptions = {
                    key: fs.readFileSync(keyPath),
                    cert: fs.readFileSync(certPath)
                };

                this.httpsServer = https.createServer(httpsOptions, this.app);
                
                this.httpsServer.listen(HTTPS_PORT, (error) => {
                    if (error) {
                        reject(error);
                    } else {
                        console.log(`🔒 HTTPS server running at https://localhost:${HTTPS_PORT}`);
                        
                        // Try to get local network IP for mobile testing
                        try {
                            const os = require('os');
                            const networkInterfaces = os.networkInterfaces();
                            
                            for (const interfaceName in networkInterfaces) {
                                const interfaces = networkInterfaces[interfaceName];
                                for (const iface of interfaces) {
                                    if (iface.family === 'IPv4' && !iface.internal) {
                                        console.log(`🔒 HTTPS server available at https://${iface.address}:${HTTPS_PORT} (network)`);
                                        break;
                                    }
                                }
                            }
                        } catch (error) {
                            // Network IP detection failed, continue
                        }
                        
                        resolve();
                    }
                });

                this.httpsServer.on('error', (error) => {
                    if (error.code === 'EADDRINUSE') {
                        reject(new Error(`HTTPS port ${HTTPS_PORT} is already in use`));
                    } else {
                        reject(error);
                    }
                });

            } catch (error) {
                reject(error);
            }
        });
    }

    /**
     * Setup graceful shutdown handling
     * @private
     */
    setupGracefulShutdown() {
        const signals = ['SIGTERM', 'SIGINT', 'SIGUSR2'];
        
        signals.forEach(signal => {
            process.on(signal, async () => {
                console.log(`\n🛑 Received ${signal}, starting graceful shutdown...`);
                await this.shutdown();
                process.exit(0);
            });
        });
    }

    /**
     * Graceful shutdown procedure
     */
    async shutdown() {
        if (this.isShuttingDown) {
            return;
        }

        this.isShuttingDown = true;
        console.log('🔄 Shutting down server...');

        try {
            // Close HTTP server
            if (this.server) {
                await new Promise((resolve) => {
                    this.server.close(resolve);
                });
                console.log('✅ HTTP server closed');
            }

            // Close HTTPS server
            if (this.httpsServer) {
                await new Promise((resolve) => {
                    this.httpsServer.close(resolve);
                });
                console.log('✅ HTTPS server closed');
            }

            // Close database connection
            if (this.database) {
                await this.database.close();
                console.log('✅ Database connection closed');
            }

            console.log('✅ Graceful shutdown completed');

        } catch (error) {
            console.error('❌ Error during shutdown:', error);
        }
    }

    /**
     * Get comprehensive system health information
     * @private
     */
    async getSystemHealth() {
        try {
            const dbHealth = await this.database.getHealth();
            
            const uptime = process.uptime();

            // Check extensions database health
            let extensionHealth = { status: 'healthy', records: 0 };
            try {
                const extensionsFilePath = path.join(__dirname, 'data', 'extensions.json');
                const content = await fs.promises.readFile(extensionsFilePath, 'utf8');
                const extensionsData = JSON.parse(content);
                extensionHealth.records = Object.keys(extensionsData).length;
            } catch (error) {
                extensionHealth = { status: 'warning', error: 'Extensions database not accessible' };
            }

            return {
                status: dbHealth.status === 'healthy' ? 'healthy' : 'unhealthy',
                timestamp: getSpainTime(),
                database: dbHealth,
                extensions: extensionHealth,
                server: {
                    status: 'healthy',
                    uptime: {
                        seconds: uptime,
                        formatted: this.formatUptime(uptime)
                    }
                }
            };

        } catch (error) {
            return {
                status: 'unhealthy',
                error: error.message,
                timestamp: getSpainTime()
            };
        }
    }

    /**
     * Format uptime in human-readable format
     * @private
     * @param {number} seconds - Uptime in seconds
     * @returns {string} Formatted uptime
     */
    formatUptime(seconds) {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = Math.floor(seconds % 60);
        
        return `${hours}h ${minutes}m ${secs}s`;
    }
}

// Create and start server instance
const server = new FingerprintServer();

// Handle startup
if (require.main === module) {
    server.start().catch(error => {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    });
}

// Export for testing
module.exports = FingerprintServer;