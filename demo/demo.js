/**
 * Demo Logic for Privacy-First Fingerprinting System
 * Academic Research Project - TFG Manuel Bona 2025
 * 
 * Features:
 * - Interactive fingerprinting demo
 * - Real-time technique data display
 * - JSON visualization
 * - Database monitoring
 * - Server communication
 * - Audio and Network techniques support
 * 
 * @version 5.7.0 - Added Service Worker Fingerprinting
 * @author Research Project
 */
import WebFingerprinter from '../src/WebFingerprinter.js';
import ApiClient from '../src/api-client.js';

class FingerprintingDemo {
    constructor() {
        // Initialize core components
        this.fingerprinter = new WebFingerprinter({
            privacyMode: true,
            deterministicHashing: true,
            hashAlgorithm: 'SHA-256',
            includeRawData: false
        });
        
        this.apiClient = new ApiClient({
            baseURL: 'http://localhost:3000',
            timeout: 10000,
            maxRetries: 3,
            retryDelay: 1000
        });

        // State management
        this.currentFingerprint = null;
        this.lastTechniqueData = null;
        
        this.init();
    }

    async init() {
        // Wait for DOM to be ready
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.setupUI());
        } else {
            this.setupUI();
        }

        // Test server connection on startup
        await this.testServerConnection();
    }

    setupUI() {
        // Setup button event listeners
        this.setupEventListeners();
        
        // Initialize status
        this.updateStatus('Ready to generate fingerprint (24 techniques)', 'info');
    }

    setupEventListeners() {
        // Main action buttons
        const generateBtn = document.getElementById('generate-fingerprint');
        const clearBtn = document.getElementById('clear-results');

        // JSON controls
        const copyJsonBtn = document.getElementById('copy-json');
        const expandJsonBtn = document.getElementById('expand-json');

        if (generateBtn) {
            generateBtn.addEventListener('click', () => this.generateAndSubmitFingerprint());
        }




        if (clearBtn) {
            clearBtn.addEventListener('click', () => this.clearResults());
        }

        if (copyJsonBtn) {
            copyJsonBtn.addEventListener('click', () => this.copyJsonToClipboard());
        }

        if (expandJsonBtn) {
            expandJsonBtn.addEventListener('click', () => this.toggleJsonExpansion());
        }

        // Certificate acceptance button
        const acceptCertsBtn = document.getElementById('accept-certs-btn');
        if (acceptCertsBtn) {
            acceptCertsBtn.addEventListener('click', () => this.handleAcceptCertificates());
        }
    }

    async testServerConnection() {
        const isHTTPS = window.location.protocol === 'https:';
        const hostname = window.location.hostname;
        
        // Test different server configurations
        const testUrls = [];
        
        if (isHTTPS) {
            // For HTTPS frontend, test HTTPS backend first
            testUrls.push(`https://${hostname}:3443/health`);
            testUrls.push(`http://${hostname}:3000/health`);
        } else {
            // For HTTP frontend, test HTTP backend
            testUrls.push(`http://${hostname}:3000/health`);
        }

        this.updateServerStatus('🔄 Testing server connection...', 'connecting');
        
        for (const url of testUrls) {
            try {
                console.log(`🔍 Testing server at: ${url}`);
                const response = await fetch(url, { 
                    method: 'GET',
                    timeout: 5000,
                    headers: {
                        'Accept': 'application/json'
                    }
                });
                
                if (response.ok) {
                    console.log(`✅ Server responding at: ${url}`);
                    
                    // Update API client to use this working URL
                    const baseURL = url.replace('/health', '');
                    this.apiClient.updateBaseURL(baseURL);
                    
                    this.updateServerStatus('✅ Server ready', 'connected');
                    this.hideCertificateButton();
                    return true;
                }
            } catch (error) {
                console.log(`❌ Server failed at ${url}:`, error.message);
                
                // Check if this is specifically a certificate error
                if (error.message.includes('certificate') || 
                    error.message.includes('SSL') ||
                    error.message.includes('TLS') ||
                    url.startsWith('https')) {
                    
                    this.updateServerStatus('🔒 HTTPS certificate needs acceptance', 'cert-needed');
                    this.showCertificateButton();
                    return false;
                }
            }
        }

        // No server found
        if (isHTTPS) {
            this.updateServerStatus('❌ HTTPS server unavailable - certificate needed', 'cert-needed');
            this.showCertificateButton();
        } else {
            this.updateServerStatus('❌ Server unavailable', 'disconnected');
            this.hideCertificateButton();
        }
        
        return false;
    }

    async generateAndSubmitFingerprint() {
        try {
            this.updateStatus('🔄 Generating fingerprint (24 techniques)...', 'loading');
            this.showLoadingState(true);
            
            // Clear any cached data from previous runs
            this.cachedExtensionData = null;
            if (this.fingerprinter) {
                this.fingerprinter.cachedExtensionData = null;
            }
            
            // Also clear the raw extensions data for the demo
            if (typeof window !== 'undefined') {
                window.detectedExtensionsRaw = [];
            }
            
            // Generate fingerprint and get raw data
            const rawTechniqueData = await this.collectRawTechniqueData();
            this.lastTechniqueData = rawTechniqueData;
            
            // Display raw technique data
            this.displayTechniqueData(rawTechniqueData);
            this.showSection('techniques-display');
            
            // Generate complete fingerprint
            const fingerprintData = await this.fingerprinter.generateFingerprint();
            this.currentFingerprint = fingerprintData;
            
            // Display JSON
            this.displayJsonData(fingerprintData);
            this.showSection('json-display');
            
            // Submit to server
            this.updateStatus('📡 Submitting to server...', 'loading');
            const serverResponse = await this.apiClient.submitFingerprint(fingerprintData);
            
            // Display server response
            this.displayServerResponse(serverResponse);
            this.showSection('server-response');
            
            this.updateStatus('✅ Fingerprint generated and submitted successfully!', 'success');
            
        } catch (error) {
            // Check if this is a mixed content or connection issue
            if (error.message.includes('Failed to fetch') || error.message.includes('attempts failed')) {
                const isHTTPS = window.location.protocol === 'https:';
                const hostname = window.location.hostname;
                const isRemote = hostname !== 'localhost' && hostname !== '127.0.0.1';
                
                if (isHTTPS && isRemote) {
                    this.updateStatus(`❌ HTTPS/HTTP mismatch. Try: http://${hostname}:3001`, 'error');
                } else {
                    this.updateStatus(`❌ Server not running. Start with: npm run dev:all`, 'error');
                }
            } else {
                this.updateStatus(`❌ Error: ${error.message}`, 'error');
            }
        } finally {
            this.showLoadingState(false);
        }
    }

    async collectRawTechniqueData() {
        const rawData = {};

        // Basic techniques
        rawData.basic = {
            userAgent: this.fingerprinter.basicTechniques.getUserAgent(),
            platform: this.fingerprinter.basicTechniques.getPlatform(),
            languages: this.fingerprinter.basicTechniques.getLanguages(),
            timezone: this.fingerprinter.basicTechniques.getTimezone()
        };

        // Hardware techniques
        rawData.hardware = {
            screenInfo: this.fingerprinter.hardwareTechniques.getScreenInfo(),
            hardwareInfo: this.fingerprinter.hardwareTechniques.getHardwareInfo(),
            touchSupport: this.fingerprinter.hardwareTechniques.getTouchSupport(),
            browserState: this.fingerprinter.hardwareTechniques.getBrowserState(),
            keyboardLayout: this.fingerprinter.hardwareTechniques.getKeyboardLayout()
        };

        // Rendering techniques
        rawData.rendering = {
            canvasFingerprint: this.fingerprinter.renderingTechniques.getCanvasFingerprint(),
            webglFingerprint: this.fingerprinter.renderingTechniques.getWebGLFingerprint(),
            fontDetection: this.fingerprinter.renderingTechniques.getFontDetection(),
            cssMediaFingerprint: this.fingerprinter.renderingTechniques.getCSSMediaFingerprint()
        };

        // Audio techniques
        rawData.audio = {
            audioContext: await this.fingerprinter.audioTechniques.getAudioContextFingerprint(),
            audioProcessing: this.fingerprinter.audioTechniques.getAudioProcessingCapabilities(),
            audioCodecs: await this.fingerprinter.audioTechniques.getAudioCodecSupport()
        };


        // Network techniques
        rawData.network = {
            webrtc: await this.fingerprinter.networkTechniques.getWebRTCFingerprint(),
            connection: this.fingerprinter.networkTechniques.getConnectionInfo(),
            serviceWorker: await this.fingerprinter.networkTechniques.getServiceWorkerFingerprint()
        };

        // Plugin techniques (NEW)
        rawData.plugins = {
            pluginDetection: this.fingerprinter.pluginTechniques.getPluginFingerprint(),
            mediaPluginSupport: this.fingerprinter.pluginTechniques.getMediaPluginSupport()
        };

        // Extensions techniques - Cache result to avoid running twice within the same session
        if (!this.cachedExtensionData) {
            this.cachedExtensionData = await this.fingerprinter.extensionTechniques.getExtensionFingerprint();
        }
        rawData.extensions = {
            extensionDetection: this.cachedExtensionData
        };

        // Performance techniques
        rawData.performance = {
            webAssemblyPerformance: await this.fingerprinter.performanceTechniques.getWebAssemblyFingerprint(),
            intersectionObserverPerformance: await this.fingerprinter.performanceTechniques.getIntersectionObserverFingerprint()
        };

        return rawData;
    }

    displayTechniqueData(rawData) {
        
        // User Agent
        const userAgent = rawData.basic.userAgent;
        if (userAgent.available) {
            document.getElementById('ua-browser').textContent = 
                userAgent.analysis?.browser?.name || 'Unknown';
            document.getElementById('ua-version').textContent = 
                userAgent.analysis?.browser?.version || 'Unknown';
            document.getElementById('ua-os').textContent = 
                `${userAgent.analysis?.os?.name || 'Unknown'} ${userAgent.analysis?.os?.version || ''}`.trim();
        }

        // Platform
        const platform = rawData.basic.platform;
        if (platform.available) {
            document.getElementById('platform-value').textContent = platform.raw || 'Unknown';
            document.getElementById('platform-arch').textContent = 
                platform.analysis?.architecture || 'Unknown';
        }

        // Languages
        const languages = rawData.basic.languages;
        if (languages.available) {
            document.getElementById('lang-primary').textContent = languages.primary || 'Unknown';
            document.getElementById('lang-count').textContent = languages.count || 0;
            document.getElementById('lang-pattern').textContent = 
                languages.analysis?.pattern || 'Unknown';
        }

        // Timezone
        const timezone = rawData.basic.timezone;
        if (timezone.available) {
            document.getElementById('tz-name').textContent = timezone.timezone || 'Unknown';
            document.getElementById('tz-offset').textContent = 
                `UTC${timezone.offsetHours > 0 ? '+' : ''}${timezone.offsetHours || 0}`;
            document.getElementById('tz-dst').textContent = 
                timezone.analysis?.isDST ? 'Yes' : 'No';
        }

        // Screen Info
        const screen = rawData.hardware.screenInfo;
        if (screen.available) {
            document.getElementById('screen-resolution').textContent = 
                `${screen.width}×${screen.height}`;
            document.getElementById('screen-available').textContent = 
                `${screen.availWidth}×${screen.availHeight}`;
            document.getElementById('screen-position').textContent = 
                `top:${screen.availTop}, left:${screen.availLeft}`;
            document.getElementById('screen-color').textContent = 
                `${screen.colorDepth} bits`;
            document.getElementById('screen-pixel').textContent = 
                `${screen.pixelRatio}x`;
        }

        // Hardware Info
        const hardware = rawData.hardware.hardwareInfo;
        if (hardware.available) {
            document.getElementById('hw-cpu').textContent = 
                hardware.hardwareConcurrency || 'Unknown';
            // Device Memory with better explanation
            if (hardware.deviceMemory) {
                document.getElementById('hw-memory').textContent = `${hardware.deviceMemory} GB`;
            } else {
                let reason = 'Unknown';
                if (hardware.deviceMemoryReason) {
                    switch (hardware.deviceMemoryReason) {
                        case 'unsupported_browser':
                            reason = 'Not supported by this browser';
                            break;
                        case 'insecure_context':
                            reason = 'Requires HTTPS';
                            break;
                        case 'network_ip_context':
                            reason = 'Use localhost instead of IP address';
                            break;
                        case 'privacy_settings':
                            reason = 'Disabled by privacy settings';
                            break;
                        case 'disabled_or_unsupported':
                            reason = 'Disabled or not supported';
                            break;
                        default:
                            reason = 'Unknown';
                    }
                }
                document.getElementById('hw-memory').textContent = reason;
            }
            document.getElementById('hw-tier').textContent = 
                hardware.analysis?.performanceTier || 'Unknown';
        }

        // Touch Support
        const touch = rawData.hardware.touchSupport;
        if (touch.available) {
            document.getElementById('touch-points').textContent = 
                touch.maxTouchPoints || 0;
            document.getElementById('touch-input').textContent = 
                touch.analysis?.primaryInput || 'Unknown';
            document.getElementById('touch-factor').textContent = 
                touch.analysis?.formFactor || 'Unknown';
        }

        // Browser State
        const browser = rawData.hardware.browserState;
        if (browser.available) {
            document.getElementById('browser-cookies').textContent = 
                browser.cookieEnabled ? 'Enabled' : 'Disabled';
            document.getElementById('browser-dnt').textContent = 
                browser.doNotTrack === '1' ? 'Yes' : 'No';
            document.getElementById('browser-privacy').textContent = 
                browser.analysis?.privacyLevel || 'Unknown';
        }

        // Keyboard Layout
        const keyboard = rawData.hardware.keyboardLayout;
        if (keyboard.available) {
            document.getElementById('keyboard-layout').textContent = 
                keyboard.detectedLayout || 'Unknown';
            document.getElementById('keyboard-region').textContent = 
                keyboard.analysis?.region || 'Unknown';
        }

        // Canvas Fingerprint
        const canvas = rawData.rendering.canvasFingerprint;
        if (canvas.available) {
            document.getElementById('canvas-length').textContent = 
                `${canvas.dataLength || 0} chars`;
            document.getElementById('canvas-hash').textContent = 
                (canvas.canvasHash || '').substring(0, 16) + '...';
            
            // Show canvas preview
            this.displayCanvasPreview(canvas);
        }

        // WebGL Fingerprint
        const webgl = rawData.rendering.webglFingerprint;
        if (webgl.available) {
            document.getElementById('webgl-renderer').textContent = 
                (webgl.renderer || 'Unknown').substring(0, 30) + 
                (webgl.renderer && webgl.renderer.length > 30 ? '...' : '');
            document.getElementById('webgl-vendor').textContent = 
                webgl.vendor || 'Unknown';
            document.getElementById('webgl-extensions').textContent = 
                `${(webgl.extensions || []).length} extensions`;
        }

        // Font Detection
        const fonts = rawData.rendering.fontDetection;
        if (fonts.available) {
            document.getElementById('font-count').textContent = 
                fonts.fontCount || 0;
            document.getElementById('font-list').textContent = 
                fonts.installedFonts?.slice(0, 5).join(', ') + 
                (fonts.installedFonts?.length > 5 ? ` and ${fonts.installedFonts.length - 5} others` : '');
            document.getElementById('font-os-hints').textContent = 
                fonts.analysis?.osHints?.join(', ') || 'Unknown';
        }

        // CSS Media Queries
        const cssMedia = rawData.rendering.cssMediaFingerprint;
        if (cssMedia.available) {
            document.getElementById('css-media-count').textContent = 
                `${cssMedia.matchedCount || 0}/${cssMedia.totalQueries || 0}`;
            document.getElementById('css-media-device').textContent = 
                cssMedia.deviceProfile?.deviceType || 'Unknown';
                
            // Color scheme display
            const colorPrefs = cssMedia.categoryAnalysis?.colorPreferences;
            let colorScheme = 'Unknown';
            if (colorPrefs?.darkMode) colorScheme = 'Dark';
            else if (colorPrefs?.lightMode) colorScheme = 'Light';
            else if (colorPrefs?.hasColorPreference) colorScheme = 'System';
            document.getElementById('css-media-colors').textContent = colorScheme;
            
            // Accessibility features
            const accessibility = cssMedia.categoryAnalysis?.accessibility;
            const accessibilityFeatures = [];
            if (accessibility?.reducedMotion) accessibilityFeatures.push('Reduced Motion');
            if (accessibility?.highContrast) accessibilityFeatures.push('High Contrast');
            if (accessibility?.forcedColors) accessibilityFeatures.push('Forced Colors');
            if (accessibility?.reducedTransparency) accessibilityFeatures.push('Reduced Transparency');
            
            document.getElementById('css-media-accessibility').textContent = 
                accessibilityFeatures.length > 0 ? accessibilityFeatures.join(', ') : 'None';
                
        }

        // Audio Techniques
        this.displayAudioTechniques(rawData.audio);

        // Network Techniques
        this.displayNetworkTechniques(rawData.network);

        // Plugin Techniques (NEW)
        this.displayPluginTechniques(rawData.plugins);

        // Extensions Techniques (NEW)
        this.displayExtensionsTechniques(rawData.extensions);

        // Performance Techniques (NEW)
        this.displayPerformanceTechniques(rawData.performance);
    }

    displayAudioTechniques(audioData) {

        // Audio Context
        const audioContext = audioData.audioContext;
        if (audioContext.available) {
            document.getElementById('audio-sample-rate').textContent = 
                `${audioContext.sampleRate || 'Unknown'} Hz`;
            document.getElementById('audio-channels').textContent = 
                audioContext.maxChannelCount || 'Unknown';
            document.getElementById('audio-state').textContent = 
                audioContext.state || 'Unknown';
            document.getElementById('audio-fingerprint').textContent = 
                (audioContext.audioFingerprint?.frequencyData || '').substring(0, 16) + '...';
        } else {
            document.getElementById('audio-sample-rate').textContent = 'Not available';
            document.getElementById('audio-channels').textContent = 'Not available';
            document.getElementById('audio-state').textContent = 'Not available';
            document.getElementById('audio-fingerprint').textContent = 'Not available';
        }

        // Audio Processing
        const audioProcessing = audioData.audioProcessing;
        if (audioProcessing.available) {
            document.getElementById('audio-sample-rates').textContent = 
                `${audioProcessing.sampleRates?.count || 0} rates`;
            document.getElementById('audio-buffers').textContent = 
                `${audioProcessing.bufferSizes?.count || 0} sizes`;
            document.getElementById('audio-worklet').textContent = 
                audioProcessing.audioWorkletSupported ? 'Supported' : 'Not supported';
            document.getElementById('audio-offline').textContent = 
                audioProcessing.offlineCapabilities?.supported ? 'Supported' : 'Not supported';
        } else {
            document.getElementById('audio-sample-rates').textContent = 'Not available';
            document.getElementById('audio-buffers').textContent = 'Not available';
            document.getElementById('audio-worklet').textContent = 'Not available';
            document.getElementById('audio-offline').textContent = 'Not available';
        }

        // Audio Codecs
        const audioCodecs = audioData.audioCodecs;
        if (audioCodecs.available) {
            const supportedCodecs = Object.values(audioCodecs.htmlAudioCodecs || {})
                .filter(codec => codec.canPlay).length;
            const modernCodecs = ['opus', 'flac', 'webm-opus', 'webm-vorbis']
                .filter(codec => audioCodecs.htmlAudioCodecs?.[codec]?.canPlay);
            
            document.getElementById('audio-codecs-count').textContent = 
                `${supportedCodecs} codecs`;
            document.getElementById('audio-modern-codecs').textContent = 
                modernCodecs.length > 0 ? modernCodecs.join(', ') : 'None';
            document.getElementById('audio-media-source').textContent = 
                audioCodecs.mediaSourceCodecs?.supported ? 'Supported' : 'Not supported';
            document.getElementById('audio-support-level').textContent = 
                audioCodecs.analysis?.supportLevel || 'Unknown';
        } else {
            document.getElementById('audio-codecs-count').textContent = 'Not available';
            document.getElementById('audio-modern-codecs').textContent = 'Not available';
            document.getElementById('audio-media-source').textContent = 'Not available';
            document.getElementById('audio-support-level').textContent = 'Not available';
        }
    }

    displayNetworkTechniques(networkData) {

        // WebRTC
        const webrtc = networkData.webrtc;
        if (webrtc.available) {
            document.getElementById('webrtc-candidates').textContent = 
                `${webrtc.candidateCount || 0} candidates`;
            document.getElementById('webrtc-ips').textContent = 
                `${webrtc.localIPCount || 0} IPs (hashed)`;
            document.getElementById('webrtc-connection').textContent = 
                webrtc.analysis?.connectionType || 'Unknown';
            document.getElementById('webrtc-topology').textContent = 
                webrtc.analysis?.networkTopology || 'Unknown';
            document.getElementById('webrtc-media').textContent = 
                `${webrtc.mediaDevices?.audioInput || 0}A/${webrtc.mediaDevices?.videoInput || 0}V`;
            document.getElementById('webrtc-nat').textContent = 
                webrtc.analysis?.natType || 'Unknown';
        } else {
            document.getElementById('webrtc-candidates').textContent = 'Not available';
            document.getElementById('webrtc-ips').textContent = 'Not available';
            document.getElementById('webrtc-connection').textContent = 'Not available';
            document.getElementById('webrtc-topology').textContent = 'Not available';
            document.getElementById('webrtc-media').textContent = 'Not available';
            document.getElementById('webrtc-nat').textContent = 'Not available';
        }

        // Connection Info
        const connection = networkData.connection;
        if (connection.available || connection.fallback) {
            // Display connection data (either from API or fallback)
            const typeText = connection.type || 'Unknown';
            const effectiveText = connection.effectiveType || 'Unknown';
            const downlinkText = connection.downlink ? `${connection.downlink} Mbps` : 'Unknown';
            const rttText = connection.rtt ? `${connection.rtt} ms` : 'Unknown';
            const qualityText = connection.analysis?.connectionQuality || 'Unknown';
            const saveDataText = connection.saveData ? 'Enabled' : 'Disabled';
            
            // Add fallback indicator if using fallback data
            const fallbackSuffix = connection.fallback ? ' (estimated)' : '';
            
            document.getElementById('connection-type').textContent = typeText + fallbackSuffix;
            document.getElementById('connection-effective').textContent = effectiveText + fallbackSuffix;
            document.getElementById('connection-downlink').textContent = downlinkText;
            document.getElementById('connection-rtt').textContent = rttText;
            document.getElementById('connection-quality').textContent = qualityText;
            document.getElementById('connection-savedata').textContent = saveDataText;
        } else {
            document.getElementById('connection-type').textContent = 'Not available';
            document.getElementById('connection-effective').textContent = 'Not available';
            document.getElementById('connection-downlink').textContent = 'Not available';
            document.getElementById('connection-rtt').textContent = 'Not available';
            document.getElementById('connection-quality').textContent = 'Not available';
            document.getElementById('connection-savedata').textContent = 'Not available';
        }

        // Service Worker (NEW)
        const serviceWorker = networkData.serviceWorker;
        if (serviceWorker && serviceWorker.available) {
            // PWA Usage Level
            const pwaMaster = serviceWorker.analysis?.pwa_usage_level || 'none';
            let pwaText = pwaMaster.charAt(0).toUpperCase() + pwaMaster.slice(1);
            if (serviceWorker.usage_patterns?.existing_registrations > 0) {
                pwaText += ` (${serviceWorker.usage_patterns.existing_registrations} apps)`;
            }
            document.getElementById('sw-pwa-usage').textContent = pwaText;

            // Browser Capabilities
            const capabilities = serviceWorker.capabilities || {};
            const capabilityLevel = serviceWorker.analysis?.capability_level || 'basic';
            let capText = capabilityLevel.charAt(0).toUpperCase() + capabilityLevel.slice(1);
            const supportedFeatures = Object.values(capabilities).filter(Boolean).length;
            capText += ` (${supportedFeatures}/6 features)`;
            document.getElementById('sw-capabilities').textContent = capText;

            // Enterprise Restrictions
            const isEnterprise = serviceWorker.analysis?.enterprise_restrictions || false;
            const restrictionText = isEnterprise ? 'Enterprise Restricted' : 'Unrestricted';
            document.getElementById('sw-restrictions').textContent = restrictionText;

            // Skip registration display to avoid TypeError
            document.getElementById('sw-registration').style.display = 'none';


        } else {
            // Service Worker not available
            document.getElementById('sw-pwa-usage').textContent = 'Not supported';
            document.getElementById('sw-capabilities').textContent = 'Not supported';
            document.getElementById('sw-restrictions').textContent = 'Not supported';
            document.getElementById('sw-registration').textContent = 'Not supported';
        }
    }

    displayPluginTechniques(pluginData) {

        // Plugin Detection
        const pluginDetection = pluginData.pluginDetection;
        if (pluginDetection.available) {
            document.getElementById('plugin-navigator-count').textContent = 
                `${pluginDetection.navigatorPlugins?.count || 0} plugins`;
            document.getElementById('plugin-mime-count').textContent = 
                `${pluginDetection.mimeTypes?.count || 0} types`;
            document.getElementById('plugin-activex').textContent = 
                pluginDetection.activeXSupport?.supported ? 'Supported' : 'Not supported';
            
            const features = pluginDetection.featureDetection || {};
            const supportedFeatures = [
                features.flash?.supported && 'Flash',
                features.java?.supported && 'Java',
                features.silverlight?.supported && 'Silverlight',
                features.pdfViewer?.supported && 'PDF'
            ].filter(Boolean);
            
            document.getElementById('plugin-features').textContent = 
                supportedFeatures.length > 0 ? supportedFeatures.join(', ') : 'None detected';
            document.getElementById('plugin-flash').textContent = 
                features.flash?.supported ? 'Yes' : 'No';
            document.getElementById('plugin-java').textContent = 
                features.java?.supported ? 'Yes' : 'No';
        } else {
            document.getElementById('plugin-navigator-count').textContent = 'Not available';
            document.getElementById('plugin-mime-count').textContent = 'Not available';
            document.getElementById('plugin-activex').textContent = 'Not available';
            document.getElementById('plugin-features').textContent = 'Not available';
            document.getElementById('plugin-flash').textContent = 'Not available';
            document.getElementById('plugin-java').textContent = 'Not available';
        }

        // Media Plugin Support
        const mediaPlugin = pluginData.mediaPluginSupport;
        if (mediaPlugin.available) {
            const supportedVideoCodecs = Object.keys(mediaPlugin.videoCodecs || {})
                .filter(codec => mediaPlugin.videoCodecs[codec].canPlay);
            const supportedAudioCodecs = Object.keys(mediaPlugin.audioCodecs || {})
                .filter(codec => mediaPlugin.audioCodecs[codec].canPlay);
            
            const legacyPlugins = [
                mediaPlugin.flashSupport?.supported && 'Flash',
                mediaPlugin.silverlightSupport?.supported && 'Silverlight', 
                mediaPlugin.javaSupport?.supported && 'Java',
                mediaPlugin.quickTimeSupport?.supported && 'QuickTime'
            ].filter(Boolean);
            
            document.getElementById('plugin-video-codecs').textContent = 
                supportedVideoCodecs.length > 0 ? `${supportedVideoCodecs.length} codecs` : 'None';
            document.getElementById('plugin-audio-codecs').textContent = 
                supportedAudioCodecs.length > 0 ? `${supportedAudioCodecs.length} codecs` : 'None';
            document.getElementById('plugin-legacy').textContent = 
                legacyPlugins.length > 0 ? legacyPlugins.join(', ') : 'None';
            document.getElementById('plugin-modern-apis').textContent = 
                `MSE: ${mediaPlugin.mediaSourceExtensions?.supported ? 'Yes' : 'No'}, EME: ${mediaPlugin.encryptedMediaExtensions?.supported ? 'Yes' : 'No'}`;
            document.getElementById('plugin-mse').textContent = 
                mediaPlugin.mediaSourceExtensions?.supported ? 'Supported' : 'Not supported';
            document.getElementById('plugin-eme').textContent = 
                mediaPlugin.encryptedMediaExtensions?.supported ? 'Supported' : 'Not supported';
        } else {
            document.getElementById('plugin-video-codecs').textContent = 'Not available';
            document.getElementById('plugin-audio-codecs').textContent = 'Not available';
            document.getElementById('plugin-legacy').textContent = 'Not available';
            document.getElementById('plugin-modern-apis').textContent = 'Not available';
            document.getElementById('plugin-mse').textContent = 'Not available';
            document.getElementById('plugin-eme').textContent = 'Not available';
        }
    }

    displayExtensionsTechniques(extensionsData) {

        // Extension Detection
        const extensionDetection = extensionsData.extensionDetection;
        if (extensionDetection && extensionDetection.available) {
            document.getElementById('extensions-checked').textContent = 
                `${extensionDetection.totalExtensionsChecked || 0} extensions`;
            document.getElementById('extensions-found').textContent = 
                `${extensionDetection.detectedCount || 0} found`;
            document.getElementById('extensions-rate').textContent = 
                `${extensionDetection.analysis?.detectionRate || 0}%`;
            document.getElementById('extensions-time').textContent = 
                `${extensionDetection.executionTime || 0} ms`;
            document.getElementById('extensions-privacy').textContent = 
                extensionDetection.analysis?.privacyPreserved ? 'Yes (SHA-256)' : 'No';

            // Display raw extensions list
            const extensionsList = document.getElementById('extensions-raw-list');
            if (extensionDetection.detectedCount > 0) {
                // Get the raw extension data from the fingerprinter
                // Since only hashes are stored, we need to get raw names from the detection process
                let extensionsHtml = '<div class="extensions-raw-data">';
                
                // Check if we have access to raw extension names
                if (window.detectedExtensionsRaw && window.detectedExtensionsRaw.length > 0) {
                    extensionsHtml += '<div class="extensions-items">';
                    window.detectedExtensionsRaw.forEach((ext, index) => {
                        extensionsHtml += `
                            <div class="extension-item">
                                <div class="extension-name">${ext.name || 'Unknown Extension'}</div>
                                <div class="extension-meta">
                                    <span class="extension-category">${ext.category || 'unknown'}</span>
                                    ${ext.installs ? `<span class="extension-installs">${ext.installs.toLocaleString()} installs</span>` : ''}
                                </div>
                            </div>
                        `;
                    });
                    extensionsHtml += '</div>';
                } else {
                    // Fallback: show that extensions were detected but only hashes are stored
                    extensionsHtml += `
                        <div class="privacy-notice">
                            <div class="privacy-icon">🔒</div>
                            <div class="privacy-text">
                                <strong>${extensionDetection.detectedCount} extensions detected</strong><br>
                                Raw extension names are not stored for privacy.<br>
                                Only SHA-256 hashes are maintained in the database.
                            </div>
                        </div>
                    `;
                }
                
                extensionsHtml += '</div>';
                extensionsList.innerHTML = extensionsHtml;
            } else {
                extensionsList.innerHTML = '<div class="no-data">No extensions detected</div>';
            }
        } else {
            // Extension detection not available or failed
            document.getElementById('extensions-checked').textContent = 'Not available';
            document.getElementById('extensions-found').textContent = 'Not available';
            document.getElementById('extensions-rate').textContent = 'Not available';
            document.getElementById('extensions-time').textContent = 'Not available';
            document.getElementById('extensions-privacy').textContent = 'Not available';
            
            const extensionsList = document.getElementById('extensions-raw-list');
            extensionsList.innerHTML = `<div class="no-data">Extension detection not available${extensionDetection?.error ? ': ' + extensionDetection.error : ''}</div>`;
        }
    }

    displayPerformanceTechniques(performanceData) {

        // WebAssembly Performance
        const wasmPerformance = performanceData.webAssemblyPerformance;;
        if (wasmPerformance && wasmPerformance.available) {
            // Performance Class
            document.getElementById('wasm-performance-class').textContent = 
                wasmPerformance.performanceClass || 'Unknown';
                
            // Compile Speed (from performance signature)
            const signature = wasmPerformance.performanceSignature;
            document.getElementById('wasm-compile-speed').textContent = 
                signature?.compileSpeed || 'Unknown';
                
            // Execution Speed (from performance signature)
            document.getElementById('wasm-execution-speed').textContent = 
                signature?.executionSpeed || 'Unknown';
                
            // Features Supported
            const features = wasmPerformance.featureSupport;
            if (features && features.success) {
                document.getElementById('wasm-features').textContent = 
                    `${features.supportedCount}/${features.totalCount} (${features.supportPercentage}%)`;
            } else {
                document.getElementById('wasm-features').textContent = 'Not available';
            }
            
            // Engine Detection
            const engine = wasmPerformance.engineFingerprint;
            let engineText = engine && engine.likely ? engine.likely.toUpperCase() : 'Unknown';

            document.getElementById('wasm-engine').textContent = engineText;
            
                
        } else {
            // WebAssembly not available or failed
            document.getElementById('wasm-performance-class').textContent = 'Not available';
            document.getElementById('wasm-compile-speed').textContent = 'Not available';
            document.getElementById('wasm-execution-speed').textContent = 'Not available';
            document.getElementById('wasm-features').textContent = 'Not available';
            document.getElementById('wasm-engine').textContent = 'Not available';
        }

        // Intersection Observer Performance
        const intersectionPerformance = performanceData.intersectionObserverPerformance;;
        if (intersectionPerformance && intersectionPerformance.available) {
            // Engine Detection
            const engine = intersectionPerformance.engineBehavior;
            let engineText = 'Unknown';
            if (engine && engine.likely !== 'unknown') {
                engineText = engine.likely === 'blink' ? 'Blink (Chrome/Edge)' :
                            engine.likely === 'gecko' ? 'Gecko (Firefox)' :
                            engine.likely === 'webkit' ? 'WebKit (Safari)' :
                            engine.likely;
            }
            document.getElementById('intersection-engine').textContent = engineText;
            
            // Timing Precision
            const basicTiming = intersectionPerformance.basicTiming;
            if (basicTiming && basicTiming.success) {
                const precision = basicTiming.timing_precision || 0;
                let timingClass = 'Unknown';
                if (precision < 1) timingClass = 'High Precision';
                else if (precision < 5) timingClass = 'Medium Precision';
                else timingClass = 'Low Precision';
                document.getElementById('intersection-timing').textContent = 
                    `${timingClass} (${precision.toFixed(2)}ms)`;
            } else {
                document.getElementById('intersection-timing').textContent = 'Not available';
            }
            
            // Performance Characteristics
            const perfStress = intersectionPerformance.performanceStress;
            if (perfStress && perfStress.success) {
                const avgTime = perfStress.average_callback_time || 0;
                let perfClass = 'Unknown';
                if (avgTime < 0.5) perfClass = 'Fast';
                else if (avgTime < 2.0) perfClass = 'Medium';
                else perfClass = 'Slow';
                document.getElementById('intersection-performance').textContent = 
                    `${perfClass} (${avgTime.toFixed(2)}ms avg)`;
            } else {
                document.getElementById('intersection-performance').textContent = 'Not available';
            }
            
            // Threshold Behavior
            const thresholdBehavior = intersectionPerformance.thresholdBehavior;
            if (thresholdBehavior && thresholdBehavior.success) {
                const ratioCount = thresholdBehavior.unique_ratios?.length || 0;
                document.getElementById('intersection-thresholds').textContent = 
                    `${ratioCount} unique ratios detected`;
            } else {
                document.getElementById('intersection-thresholds').textContent = 'Not available';
            }
            
                
        } else {
            // Intersection Observer not available or failed
            document.getElementById('intersection-engine').textContent = 'Not available';
            document.getElementById('intersection-timing').textContent = 'Not available';
            document.getElementById('intersection-performance').textContent = 'Not available';
            document.getElementById('intersection-thresholds').textContent = 'Not available';
        }
    }

    displayCanvasPreview(canvasData) {
        const previewCanvas = document.getElementById('canvas-preview');
        if (!previewCanvas) return;

        try {
            const ctx = previewCanvas.getContext('2d');
            
            // Replicate the same drawing as in the fingerprinting technique
            previewCanvas.width = 280;
            previewCanvas.height = 60;

            // Set canvas background
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, previewCanvas.width, previewCanvas.height);

            // Text rendering
            ctx.textBaseline = 'top';
            ctx.font = '14px Arial, sans-serif';
            ctx.fillStyle = '#f60';
            ctx.fillText('TFG Canvas Test 🎯', 4, 4);

            ctx.font = '16px Times, serif';
            ctx.fillStyle = '#069';
            ctx.fillText('Manuel Bona 2025', 4, 22);

            ctx.font = 'bold 12px Courier, monospace';
            ctx.fillStyle = '#333';
            ctx.fillText('Chrome Fingerprint', 4, 40);

            // Gradient rectangle
            const gradient1 = ctx.createLinearGradient(180, 10, 240, 30);
            gradient1.addColorStop(0, 'rgba(255,0,0,0.8)');
            gradient1.addColorStop(0.5, 'rgba(0,255,0,0.6)');
            gradient1.addColorStop(1, 'rgba(0,0,255,0.4)');
            
            ctx.fillStyle = gradient1;
            ctx.fillRect(180, 10, 60, 20);

            // Circle with gradient
            const gradient2 = ctx.createRadialGradient(210, 45, 0, 210, 45, 15);
            gradient2.addColorStop(0, '#ff6b6b');
            gradient2.addColorStop(1, '#4ecdc4');
            
            ctx.fillStyle = gradient2;
            ctx.beginPath();
            ctx.arc(210, 45, 12, 0, Math.PI * 2);
            ctx.fill();

        } catch (error) {
            // Canvas preview error - fail silently
        }
    }

    displayJsonData(fingerprintData) {
        const jsonContent = document.getElementById('json-content');
        if (!jsonContent) return;

        try {
            const formattedJson = JSON.stringify(fingerprintData, null, 2);
            jsonContent.textContent = formattedJson;
            
            // Add syntax highlighting
            this.applySyntaxHighlighting(jsonContent);
            
        } catch (error) {
            jsonContent.textContent = 'Error displaying JSON data';
        }
    }

    applySyntaxHighlighting(element) {
        // Simple syntax highlighting for JSON
        let html = element.textContent;
        
        // Highlight strings
        html = html.replace(/"([^"]+)":/g, '<span style="color: #22c55e;">"$1"</span>:');
        html = html.replace(/: "([^"]*)"/g, ': <span style="color: #60a5fa;">"$1"</span>');
        
        // Highlight numbers
        html = html.replace(/: (\d+\.?\d*),?$/gm, ': <span style="color: #f59e0b;">$1</span>');
        
        // Highlight booleans
        html = html.replace(/: (true|false)/g, ': <span style="color: #8b5cf6;">$1</span>');
        
        // Highlight null
        html = html.replace(/: null/g, ': <span style="color: #ef4444;">null</span>');
        
        element.innerHTML = html;
    }

    displayServerResponse(serverResponse) {
        const serverContent = document.getElementById('server-response-content');
        if (!serverContent) return;

        try {
            const responseHtml = `
                <div class="server-response-summary">
                    <h3>${serverResponse.success ? '✅ Success' : '❌ Error'}</h3>
                    <p>${serverResponse.message || 'No message'}</p>
                </div>
                
                <div class="server-response-details">
                    <h4>Response Details:</h4>
                    <div class="response-grid">
                        <div class="response-item">
                            <span class="label">User UUID:</span>
                            <span class="value">${serverResponse.data?.user_uuid || 'N/A'}</span>
                        </div>
                        <div class="response-item">
                            <span class="label">New User:</span>
                            <span class="value">${serverResponse.data?.is_new_user ? 'Yes' : 'No'}</span>
                        </div>
                        <div class="response-item">
                            <span class="label">Processing Time:</span>
                            <span class="value">${serverResponse.data?.processing_time || 0}ms</span>
                        </div>
                    </div>
                </div>
                
                <details class="raw-response">
                    <summary>Raw Server Response</summary>
                    <pre>${JSON.stringify(serverResponse, null, 2)}</pre>
                </details>
            `;
            
            serverContent.innerHTML = responseHtml;
            
        } catch (error) {
            serverContent.innerHTML = '<p class="error">Error displaying server response</p>';
        }
    }


    /**
     * Copy JSON to clipboard with fallback for insecure contexts
     */
    copyJsonToClipboard() {
        try {
            if (!this.currentFingerprint) {
                this.updateStatus('❌ No fingerprint data to copy', 'error');
                return;
            }

            const jsonString = JSON.stringify(this.currentFingerprint, null, 2);
            
            // Check if we're in a secure context with clipboard API
            if (navigator.clipboard && navigator.clipboard.writeText) {
                // Modern way - works in secure contexts
                navigator.clipboard.writeText(jsonString).then(() => {
                    this.updateStatus('✅ JSON copied to clipboard!', 'success');
                    
                    // Visual feedback
                    const copyBtn = document.getElementById('copy-json');
                    if (copyBtn) {
                        const originalText = copyBtn.textContent;
                        copyBtn.textContent = '✅ Copied!';
                        setTimeout(() => {
                            copyBtn.textContent = originalText;
                        }, 2000);
                    }
                }).catch(error => {
                    // Try fallback
                    this.fallbackCopyToClipboard(jsonString);
                });
            } else {
                // Fallback for insecure contexts (HTTP)
                this.fallbackCopyToClipboard(jsonString);
            }
        } catch (error) {
            this.updateStatus('❌ Error copying JSON', 'error');
        }
    }

    fallbackCopyToClipboard(text) {
        try {
            // Try execCommand first
            const textArea = document.createElement('textarea');
            textArea.value = text;
            textArea.style.position = 'fixed';
            textArea.style.left = '-999999px';
            textArea.style.top = '-999999px';
            document.body.appendChild(textArea);
            textArea.focus();
            textArea.select();
            
            let successful = false;
            try {
                successful = document.execCommand('copy');
                if (successful) {
                    this.updateStatus('✅ JSON copied to clipboard (fallback)!', 'success');
                    
                    // Visual feedback
                    const copyBtn = document.getElementById('copy-json');
                    if (copyBtn) {
                        const originalText = copyBtn.textContent;
                        copyBtn.textContent = '✅ Copied!';
                        setTimeout(() => {
                            copyBtn.textContent = originalText;
                        }, 2000);
                    }
                }
            } catch (err) {
                // execCommand failed
            }
            
            document.body.removeChild(textArea);
            
            // If execCommand also failed, show manual copy dialog
            if (!successful) {
                this.showManualCopyDialog(text);
            }
            
        } catch (error) {
            this.showManualCopyDialog(text);
        }
    }

    showManualCopyDialog(jsonString) {
        try {
            // Remove existing dialog if present
            const existingDialog = document.getElementById('manual-copy-dialog');
            if (existingDialog) {
                document.body.removeChild(existingDialog);
            }

            // Create dialog container
            const dialog = document.createElement('div');
            dialog.id = 'manual-copy-dialog';
            dialog.style.cssText = `
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: white;
                border: 2px solid #007bff;
                border-radius: 8px;
                padding: 20px;
                z-index: 10000;
                max-width: 90%;
                max-height: 80%;
                display: flex;
                flex-direction: column;
                box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            `;
            
            // Create content
            dialog.innerHTML = `
                <h3 style="margin: 0 0 10px 0; color: #333;">📋 Manual Copy Required</h3>
                <p style="margin: 0 0 10px 0; color: #666; font-size: 14px;">
                    Clipboard API not available (HTTP context). Please manually copy the JSON below:
                </p>
                <textarea id="manual-copy-textarea" readonly style="
                    width: 600px;
                    height: 400px;
                    max-width: 100%;
                    font-family: 'Courier New', monospace;
                    font-size: 12px;
                    padding: 10px;
                    border: 1px solid #ddd;
                    border-radius: 4px;
                    resize: both;
                    background-color: #f9f9f9;
                ">${jsonString}</textarea>
                <div style="margin-top: 10px; display: flex; gap: 10px; justify-content: center;">
                    <button id="select-all-btn" style="
                        padding: 8px 16px;
                        background-color: #28a745;
                        color: white;
                        border: none;
                        border-radius: 4px;
                        cursor: pointer;
                        font-size: 14px;
                    ">Select All</button>
                    <button id="close-dialog-btn" style="
                        padding: 8px 16px;
                        background-color: #dc3545;
                        color: white;
                        border: none;
                        border-radius: 4px;
                        cursor: pointer;
                        font-size: 14px;
                    ">Close</button>
                </div>
            `;
            
            document.body.appendChild(dialog);
            
            // Add event listeners
            const textArea = document.getElementById('manual-copy-textarea');
            const selectBtn = document.getElementById('select-all-btn');
            const closeBtn = document.getElementById('close-dialog-btn');
            
            selectBtn.addEventListener('click', () => {
                textArea.focus();
                textArea.select();
            });
            
            closeBtn.addEventListener('click', () => {
                document.body.removeChild(dialog);
            });
            
            // Auto-select text
            textArea.focus();
            textArea.select();
            
            // Close on ESC key
            const handleEsc = (e) => {
                if (e.key === 'Escape') {
                    document.body.removeChild(dialog);
                    document.removeEventListener('keydown', handleEsc);
                }
            };
            document.addEventListener('keydown', handleEsc);
            
            this.updateStatus('📋 Please manually copy the JSON from the dialog', 'info');
            
        } catch (error) {
            this.updateStatus('❌ Error showing copy dialog', 'error');
        }
    }

    toggleJsonExpansion() {
        const jsonContent = document.getElementById('json-content');
        const expandBtn = document.getElementById('expand-json');
        
        if (!jsonContent || !expandBtn) return;

        try {
            const isExpanded = jsonContent.style.maxHeight === 'none';
            
            if (isExpanded) {
                jsonContent.style.maxHeight = '600px';
                expandBtn.textContent = '🔍 Expand All';
            } else {
                jsonContent.style.maxHeight = 'none';
                expandBtn.textContent = '📦 Collapse';
            }
        } catch (error) {
            // Toggle error - fail silently
        }
    }

    clearResults() {
        try {
            // Hide all sections
            const sections = ['techniques-display', 'json-display', 'results', 'server-response'];
            sections.forEach(sectionId => {
                const section = document.getElementById(sectionId);
                if (section) {
                    section.style.display = 'none';
                }
            });

            // Clear data
            this.currentFingerprint = null;
            this.lastTechniqueData = null;
            this.cachedExtensionData = null;
            
            // Clear cached extension data from fingerprinter
            if (this.fingerprinter) {
                this.fingerprinter.cachedExtensionData = null;
            }

            // Reset status
            this.updateStatus('Ready to generate fingerprint (24 techniques)', 'info');

        } catch (error) {
            // Clear error - fail silently
        }
    }

    showSection(sectionId) {
        const section = document.getElementById(sectionId);
        if (section) {
            section.style.display = 'block';
            section.classList.add('fade-in');
            
            // Scroll to section
            section.scrollIntoView({ 
                behavior: 'smooth', 
                block: 'start' 
            });
        }
    }

    showLoadingState(isLoading) {
        const buttons = document.querySelectorAll('.btn');
        buttons.forEach(button => {
            if (isLoading) {
                button.disabled = true;
                button.classList.add('loading');
            } else {
                button.disabled = false;
                button.classList.remove('loading');
            }
        });
    }

    updateStatus(message, type = 'info') {
        const statusElement = document.getElementById('status');
        if (!statusElement) return;

        statusElement.textContent = message;
        statusElement.className = `status ${type}`;
        
        // Auto-clear success messages after 5 seconds
        if (type === 'success') {
            setTimeout(() => {
                if (statusElement.textContent === message) {
                    statusElement.textContent = 'Ready (24 techniques)';
                    statusElement.className = 'status info';
                }
            }, 5000);
        }
    }

    updateServerStatus(message, status) {
        const serverStatusElement = document.getElementById('server-status');
        if (!serverStatusElement) return;

        serverStatusElement.textContent = message;
        serverStatusElement.className = `server-status ${status}`;
        
        // Show certificate button if there might be certificate issues
        this.updateCertificateButton(status);
    }

    showCertificateButton() {
        const acceptCertsBtn = document.getElementById('accept-certs-btn');
        if (acceptCertsBtn) {
            acceptCertsBtn.style.display = 'inline-flex';
        }
    }

    hideCertificateButton() {
        const acceptCertsBtn = document.getElementById('accept-certs-btn');
        if (acceptCertsBtn) {
            acceptCertsBtn.style.display = 'none';
        }
    }

    updateCertificateButton(connectionStatus) {
        const acceptCertsBtn = document.getElementById('accept-certs-btn');
        if (!acceptCertsBtn) return;

        // Show certificate button if connection failed and we're on HTTPS or accessing remotely
        const isHTTPS = window.location.protocol === 'https:';
        const hostname = window.location.hostname;
        const isRemoteAccess = hostname !== 'localhost' && hostname !== '127.0.0.1';
        
        if ((connectionStatus === 'disconnected' || connectionStatus === 'cert-needed') && (isHTTPS || isRemoteAccess)) {
            acceptCertsBtn.style.display = 'inline-flex';
        } else {
            acceptCertsBtn.style.display = 'none';
        }
    }

    handleAcceptCertificates() {
        const hostname = window.location.hostname;
        const httpsUrl = `https://${hostname}:3443/health`;
        
        window.open(httpsUrl, '_blank', 'noopener,noreferrer');
        this.updateStatus('🔒 Certificate page opened in new tab. Click "Advanced" → "Proceed to..." to accept the certificate, then close that tab and try again.', 'info');
        
        // Automatically retest connection after a few seconds
        setTimeout(() => {
            this.updateStatus('🔄 Retesting server connection...', 'info');
            this.testServerConnection();
        }, 5000);
    }
}

// Create demo instance
const demo = new FingerprintingDemo();