/**
 * Network and Connectivity Fingerprinting Techniques
 * Implements WebRTC, Connection API, and Service Worker fingerprinting
 * 
 * Privacy Note: All network data is hashed before transmission
 * No raw IP addresses or network identifiers are exposed
 * 
 * @version 5.1.0 - Added Service Worker Fingerprinting
 * @author Research Project
 */

/**
 * WebRTC Fingerprinting Technique
 * Detects network configuration through WebRTC APIs
 */
class WebRTCTechnique {
    constructor() {
        this.name = 'WebRTC';
        this.version = '1.0.0';
    }

    /**
     * Get WebRTC fingerprint data
     * @returns {Object} WebRTC fingerprint data
     */
    async getWebRTCFingerprint() {
        try {
            const available = this.isWebRTCAvailable();
            
            if (!available) {
                return {
                    available: false,
                    error: 'WebRTC not available',
                };
            }

            // Collect WebRTC data
            const candidates = await this.collectICECandidates();
            const mediaDevices = await this.getMediaDeviceInfo();

            // Extract useful information
            const localIPs = this.extractLocalIPs(candidates);
            const candidateTypes = this.extractCandidateTypes(candidates);
            const protocols = this.extractProtocols(candidates);

            // Analysis
            const analysis = {
                connectionType: this.analyzeConnectionType(candidates),
                networkTopology: this.analyzeNetworkTopology(localIPs),
                natType: this.detectNATType(candidateTypes)
            };

            return {
                available: true,
                candidateCount: candidates.length,
                localIPCount: localIPs.length,
                candidateTypes: candidateTypes,
                protocols: protocols,
                mediaDevices: {
                    audioInput: mediaDevices.audioInput,
                    audioOutput: mediaDevices.audioOutput,
                    videoInput: mediaDevices.videoInput
                },
                analysis,
                timestamp: Date.now()
            };
        } catch (error) {
            console.error('WebRTC fingerprinting error:', error);
            return {
                available: false,
                error: error.message,
            };
        }
    }

    /**
     * Check if WebRTC is available
     * @returns {boolean} True if WebRTC is available
     */
    isWebRTCAvailable() {
        return !!(
            window.RTCPeerConnection ||
            window.webkitRTCPeerConnection ||
            window.mozRTCPeerConnection
        );
    }

    /**
     * Collect ICE candidates
     * @returns {Promise<Array>} Array of ICE candidates
     */
    async collectICECandidates() {
        return new Promise((resolve) => {
            const candidates = [];
            const pc = new (window.RTCPeerConnection || 
                          window.webkitRTCPeerConnection || 
                          window.mozRTCPeerConnection)({
                iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
            });

            // Set timeout for collection
            const timeout = setTimeout(() => {
                pc.close();
                resolve(candidates);
            }, 2000);

            pc.onicecandidate = (event) => {
                if (event.candidate) {
                    candidates.push({
                        candidate: event.candidate.candidate,
                        type: event.candidate.type,
                        protocol: event.candidate.protocol,
                        address: event.candidate.address,
                        port: event.candidate.port,
                        priority: event.candidate.priority
                    });
                } else {
                    // No more candidates
                    clearTimeout(timeout);
                    pc.close();
                    resolve(candidates);
                }
            };

            // Create offer to trigger ICE gathering
            pc.createDataChannel('');
            pc.createOffer().then(offer => {
                return pc.setLocalDescription(offer);
            }).catch(error => {
                console.error('Error creating offer:', error);
                clearTimeout(timeout);
                pc.close();
                resolve(candidates);
            });
        });
    }

    /**
     * Get media device information
     * @returns {Promise<Object>} Media device info
     */
    async getMediaDeviceInfo() {
        try {
            if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
                return {
                    available: false,
                    deviceCount: 0,
                    audioInput: 0,
                    audioOutput: 0,
                    videoInput: 0
                };
            }

            const devices = await navigator.mediaDevices.enumerateDevices();
            
            return {
                available: true,
                deviceCount: devices.length,
                audioInput: devices.filter(d => d.kind === 'audioinput').length,
                audioOutput: devices.filter(d => d.kind === 'audiooutput').length,
                videoInput: devices.filter(d => d.kind === 'videoinput').length
            };
        } catch (error) {
            return {
                available: false,
                deviceCount: 0,
                audioInput: 0,
                audioOutput: 0,
                videoInput: 0
            };
        }
    }

    /**
     * Extract local IPs from candidates (hashed for privacy)
     * @param {Array} candidates - ICE candidates
     * @returns {Array} Array of hashed local IPs
     */
    extractLocalIPs(candidates) {
        const ips = new Set();
        const ipRegex = /([0-9]{1,3}\.){3}[0-9]{1,3}/;

        candidates.forEach(candidate => {
            const match = candidate.candidate.match(ipRegex);
            if (match && !match[0].startsWith('0.')) {
                // Hash the IP for privacy
                ips.add(this.hashIP(match[0]));
            }
        });

        return Array.from(ips);
    }

    /**
     * Hash IP address for privacy
     * @param {string} ip - IP address
     * @returns {string} First 8 chars of hashed IP
     */
    hashIP(ip) {
        // Simple hash for privacy - in production would use proper hashing
        let hash = 0;
        for (let i = 0; i < ip.length; i++) {
            const char = ip.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return Math.abs(hash).toString(16).substring(0, 8);
    }

    /**
     * Extract candidate types
     * @param {Array} candidates - ICE candidates
     * @returns {Array} Array of unique candidate types
     */
    extractCandidateTypes(candidates) {
        const types = new Set();
        candidates.forEach(candidate => {
            if (candidate.type) {
                types.add(candidate.type);
            }
        });
        return Array.from(types);
    }

    /**
     * Extract protocols
     * @param {Array} candidates - ICE candidates
     * @returns {Array} Array of unique protocols
     */
    extractProtocols(candidates) {
        const protocols = new Set();
        candidates.forEach(candidate => {
            if (candidate.protocol) {
                protocols.add(candidate.protocol);
            }
        });
        return Array.from(protocols);
    }

    /**
     * Analyze connection type
     * @param {Array} candidates - ICE candidates
     * @returns {string} Connection type analysis
     */
    analyzeConnectionType(candidates) {
        const types = this.extractCandidateTypes(candidates);
        
        if (types.includes('relay')) {
            return 'Relayed (possibly behind strict firewall)';
        } else if (types.includes('srflx')) {
            return 'Server reflexive (behind NAT)';
        } else if (types.includes('host')) {
            return 'Direct connection';
        }
        return 'Unknown';
    }

    /**
     * Analyze network topology
     * @param {Array} ips - Local IPs (hashed)
     * @returns {string} Network topology analysis
     */
    analyzeNetworkTopology(ips) {
        if (ips.length === 0) {
            return 'No local IPs detected';
        } else if (ips.length === 1) {
            return 'Single network interface';
        } else {
            return 'Multiple network interfaces';
        }
    }

    /**
     * Detect NAT type
     * @param {Array} types - Candidate types
     * @returns {string} NAT type
     */
    detectNATType(types) {
        if (types.includes('relay')) {
            return 'Symmetric NAT';
        } else if (types.includes('srflx') && types.includes('host')) {
            return 'Full Cone NAT';
        } else if (types.includes('srflx')) {
            return 'Restricted NAT';
        }
        return 'Unknown';
    }
}

/**
 * Connection API Fingerprinting Technique
 * Detects network connection properties
 */
class ConnectionTechnique {
    constructor() {
        this.name = 'Connection';
        this.version = '1.0.0';
    }

    /**
     * Get connection information
     * @returns {Object} Connection fingerprint data
     */
    getConnectionInfo() {
        try {
            const connection = this.getNetworkConnection();
            
            if (!connection) {
                // Provide fallback information when API is not available
                const fallbackData = this.getFallbackConnectionInfo();
                return {
                    available: false,
                    error: 'Network Information API not available',
                    fallback: true,
                    effectiveType: fallbackData.effectiveType,
                    type: fallbackData.type,
                    downlink: fallbackData.downlink,
                    rtt: fallbackData.rtt,
                    saveData: fallbackData.saveData,
                    online: navigator.onLine,
                    analysis: {
                        connectionQuality: fallbackData.quality
                    },
                    timestamp: Date.now()
                };
            }

            // Collect connection data
            const connectionData = {
                effectiveType: connection.effectiveType || 'unknown',
                type: connection.type || (navigator.onLine && connection.effectiveType ? 'wifi' : 'unknown'),
                downlink: connection.downlink || null,
                downlinkMax: connection.downlinkMax || null,
                rtt: connection.rtt || null,
                saveData: connection.saveData || false
            };

            // Analysis
            const analysis = {
                connectionQuality: this.analyzeConnectionQuality(connectionData)
            };

            return {
                available: true,
                effectiveType: connectionData.effectiveType,
                type: connectionData.type,
                downlink: connectionData.downlink,
                downlinkMax: connectionData.downlinkMax,
                rtt: connectionData.rtt,
                saveData: connectionData.saveData,
                online: navigator.onLine,
                analysis,
                timestamp: Date.now()
            };
        } catch (error) {
            console.error('Connection fingerprinting error:', error);
            return {
                available: false,
                error: error.message,
            };
        }
    }

    /**
     * Get network connection object
     * @returns {Object|null} Connection object
     */
    getNetworkConnection() {
        return navigator.connection || 
               navigator.mozConnection || 
               navigator.webkitConnection || 
               null;
    }

    /**
     * Provide fallback connection information when Network Information API is not available
     * @returns {Object} Fallback connection data
     */
    getFallbackConnectionInfo() {
        const userAgent = navigator.userAgent;
        const online = navigator.onLine;
        const isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent);
        
        const fallback = {
            effectiveType: 'unknown',
            type: 'unknown',
            downlink: null,
            rtt: null,
            saveData: false,
            quality: 'Unknown',
        };
        
        if (!online) {
            fallback.effectiveType = 'offline';
            fallback.quality = 'Offline';
            return fallback;
        }
        
        if (isMobile) {
            fallback.type = 'cellular';
            fallback.effectiveType = '4g';
            fallback.quality = 'Assumed Mobile';
        } else {
            fallback.type = 'ethernet';
            fallback.effectiveType = '4g';
            fallback.quality = 'Assumed Desktop';
        }
        
        return fallback;
    }

    /**
     * Analyze connection quality
     * @param {Object} data - Connection data
     * @returns {string} Connection quality assessment
     */
    analyzeConnectionQuality(data) {
        const effectiveType = data.effectiveType;
        
        switch(effectiveType) {
            case '4g':
                return 'Excellent';
            case '3g':
                return 'Good';
            case '2g':
                return 'Fair';
            case 'slow-2g':
                return 'Poor';
            default:
                return 'Unknown';
        }
    }
}

/**
 * Main Network Techniques Module
 * Combines WebRTC and Connection fingerprinting
 */
class NetworkTechniques {
    constructor() {
        this.name = 'NetworkTechniques';
        this.version = '1.1.0';
        this.webrtc = new WebRTCTechnique();
        this.connection = new ConnectionTechnique();
    }

    /**
     * Get WebRTC fingerprint
     * @returns {Promise<Object>} WebRTC fingerprint data
     */
    async getWebRTCFingerprint() {
        return await this.webrtc.getWebRTCFingerprint();
    }

    /**
     * Get connection information
     * @returns {Object} Connection fingerprint data
     */
    getConnectionInfo() {
        return this.connection.getConnectionInfo();
    }

    /**
     * Get Service Worker fingerprint
     * @returns {Promise<Object>} Service Worker capability and usage data
     */
    async getServiceWorkerFingerprint() {
        try {
            // Check basic Service Worker support
            if (!('serviceWorker' in navigator)) {
                return {
                    available: false,
                    supported: false,
                    error: 'Service Worker not supported',
                    timestamp: Date.now()
                };
            }

            const result = {
                available: true,
                supported: true,
                timestamp: Date.now(),
                capabilities: {},
                usage_patterns: {},
                registration_behavior: {}
            };

            // Test basic capabilities
            result.capabilities = {
                push_manager: 'PushManager' in window,
                notification_api: 'Notification' in window,
                notification_permission: (typeof Notification !== 'undefined' && Notification.permission) || 'unknown',
                cache_api: 'caches' in window && typeof caches.open === 'function',
                background_fetch: 'BackgroundFetchManager' in window,
                web_share: typeof navigator.share === 'function'
            };
            

            // Check for existing registrations
            try {
                const registrations = await navigator.serviceWorker.getRegistrations();
                result.usage_patterns = {
                    existing_registrations: registrations.length,
                    has_active_registrations: registrations.some(reg => reg.active),
                    likely_pwa_user: registrations.length > 0
                };
            } catch (error) {
                result.usage_patterns = {
                    existing_registrations: 0,
                    registration_error: error.name
                };
            }

            // Test registration capabilities with minimal footprint
            try {
                const testServiceWorker = `
                    self.addEventListener('install', () => self.skipWaiting());
                    self.addEventListener('activate', () => self.clients.claim());
                `;
                
                const blob = new Blob([testServiceWorker], { type: 'application/javascript' });
                const swUrl = URL.createObjectURL(blob);
                const startTime = performance.now();
                const registration = await navigator.serviceWorker.register(swUrl, { 
                    scope: '/test-sw-scope-' + Math.random().toString(36).substr(2, 9)
                });
                const registrationTime = performance.now() - startTime;

                result.registration_behavior = {
                    can_register: true,
                    registration_time: Math.round(registrationTime * 100) / 100,
                    supports_scope: true
                };

                // Clean up the test registration immediately
                await registration.unregister();
                URL.revokeObjectURL(swUrl);
            } catch (error) {
                result.registration_behavior = {
                    can_register: false,
                    registration_error: error.name,
                    likely_enterprise_restricted: error.name === 'SecurityError' || error.name === 'NotSupportedError'
                };
            }

            // Generate analysis
            result.analysis = this._analyzeServiceWorkerFingerprint(result);

            return result;
        } catch (error) {
            return {
                available: false,
                supported: false,
                error: error.message,
                timestamp: Date.now()
            };
        }
    }

    /**
     * Analyze Service Worker fingerprint for insights
     * @private
     */
    _analyzeServiceWorkerFingerprint(result) {
        const analysis = {
            pwa_usage_level: 'none',
            enterprise_restrictions: false,
            capability_level: 'basic'
        };

        // Analyze capabilities
        if (result.capabilities) {
            const capabilityCount = Object.values(result.capabilities).filter(Boolean).length;
            
            if (capabilityCount >= 4) analysis.capability_level = 'full';
            else if (capabilityCount >= 2) analysis.capability_level = 'standard';
            else analysis.capability_level = 'basic';
        }

        // Analyze PWA usage
        if (result.usage_patterns) {
            const usage = result.usage_patterns;
            if (usage.existing_registrations > 3) analysis.pwa_usage_level = 'heavy';
            else if (usage.existing_registrations > 1) analysis.pwa_usage_level = 'moderate';  
            else if (usage.existing_registrations === 1) analysis.pwa_usage_level = 'light';
        }

        // Check for enterprise restrictions
        if (result.registration_behavior && result.registration_behavior.likely_enterprise_restricted) {
            analysis.enterprise_restrictions = true;
        }

        return analysis;
    }
}

export default NetworkTechniques;