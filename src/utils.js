/**
 * Utility functions for privacy-first hashing and data processing
 * All data is processed through SHA-256 deterministic hashing (or fallback)
 * No raw user data is ever transmitted or stored
 * 
 * @version 5.0.0
 * @author Research Project
 */

/**
 * Check if we're in a secure context with crypto.subtle available
 * @returns {boolean} True if crypto.subtle is available
 */
function isSecureContext() {
    return typeof crypto !== 'undefined' && crypto.subtle !== undefined;
}

/**
 * Fallback hash function for insecure contexts
 * Uses a deterministic hash algorithm when crypto.subtle is not available
 * @param {string} str - String to hash
 * @returns {string} Hex hash string (64 chars to match SHA-256 format)
 */
function fallbackHash(str) {
    let hash1 = 0x811c9dc5;
    let hash2 = 0x1f83d9ab;
    
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash1 = Math.imul(hash1 ^ char, 0x01000193);
        hash2 = Math.imul(hash2 ^ char, 0x1000013b);
    }
    
    hash1 = Math.imul(hash1 ^ (hash1 >>> 16), 0x85ebca6b);
    hash1 = Math.imul(hash1 ^ (hash1 >>> 13), 0xc2b2ae35);
    hash1 = (hash1 ^ (hash1 >>> 16)) >>> 0;
    
    hash2 = Math.imul(hash2 ^ (hash2 >>> 15), 0x735a2d97);
    hash2 = Math.imul(hash2 ^ (hash2 >>> 12), 0xcaf649a9);
    hash2 = (hash2 ^ (hash2 >>> 15)) >>> 0;
    
    const combined = hash1.toString(16).padStart(8, '0') + hash2.toString(16).padStart(8, '0');
    
    let extended = combined;
    for (let i = 0; i < 3; i++) {
        const mixer = (hash1 + hash2 * (i + 1)).toString(16);
        extended += combined.split('').reverse().join('') + mixer;
    }
    
    return extended.substring(0, 64).padEnd(64, '0');
}

/**
 * Generate SHA-256 hash from string data (with fallback)
 * @param {string} data - String data to hash
 * @returns {Promise<string>} SHA-256 hex hash or fallback hash
 */
export async function hashString(data) {
    if (typeof data !== 'string') {
        data = String(data);
    }
    
    if (isSecureContext()) {
        try {
            const encoder = new TextEncoder();
            const dataBuffer = encoder.encode(data);
            const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
            const hashArray = Array.from(new Uint8Array(hashBuffer));
            return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        } catch (error) {
            console.warn('crypto.subtle failed, using fallback hash:', error.message);
            return fallbackHash(data);
        }
    } else {
        console.warn('Insecure context detected (HTTP or non-localhost). Using fallback hash algorithm.');
        return fallbackHash(data);
    }
}

/**
 * Generate SHA-256 hash from object data (deterministic, data-only)
 * @param {Object} data - Object data to hash
 * @returns {Promise<string>} SHA-256 hex hash or fallback hash
 */
export async function hashData(data) {
    const coreData = extractCoreDataForHashing(data);
    const jsonString = JSON.stringify(coreData, Object.keys(coreData).sort());
    return await hashString(jsonString);
}

/**
 * Extract only core technique data for hashing
 * @private
 * @param {Object} data - Full technique data object
 * @returns {Object} Core data for hashing
 */
function extractCoreDataForHashing(data) {
    if (!data || typeof data !== 'object') {
        return data;
    }
    
    const coreData = {};
    const excludeFields = [
        'timestamp', 'available', 'executionTime',
        'totalTechniques', 'techniquesExecuted', 'techniquesSuccessful',
        'errors', 'hashesGenerated', 'anomalies', 'analysis'
    ];
    
    for (const [key, value] of Object.entries(data)) {
        if (!excludeFields.includes(key)) {
            if (typeof value === 'object' && value !== null) {
                coreData[key] = extractCoreDataForHashing(value);
            } else {
                coreData[key] = value;
            }
        }
    }
    
    return coreData;
}

/**
 * Generate overall fingerprint hash from combined technique data
 * @param {Object} fingerprintData - Combined fingerprint data
 * @returns {Promise<string>} Overall fingerprint hash
 */
export async function generateFingerprint(fingerprintData) {
    const fingerprintString = JSON.stringify(fingerprintData, Object.keys(fingerprintData).sort());
    return await hashString(fingerprintString);
}

/**
 * Validate hash format
 * @param {string} hash - Hash to validate
 * @returns {boolean} True if valid SHA-256 hash (or fallback hash format)
 */
export function isValidHash(hash) {
    return typeof hash === 'string' && /^[a-f0-9]{64}$/.test(hash);
}

/**
 * Get hash algorithm info
 * @returns {Object} Information about the current hashing method
 */
export function getHashInfo() {
    return {
        algorithm: isSecureContext() ? 'SHA-256' : 'FNV-1a-Extended',
        secure: isSecureContext(),
        context: typeof window !== 'undefined' ? window.location.protocol : 'unknown',
        warning: !isSecureContext() ? 'Using fallback hash due to insecure context (HTTP). For production use HTTPS.' : null
    };
}