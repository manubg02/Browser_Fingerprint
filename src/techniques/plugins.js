/**
 * Plugin Detection Techniques - Chrome Optimized (Streamlined Version)
 * 
 * Implements essential browser plugin detection techniques for Google Chrome:
 * 1. NPAPI Plugin Detection (legacy support, limited in modern Chrome)
 * 2. MIME Type Analysis (supported media types and handlers)
 * 3. Feature Detection (plugin-specific APIs and capabilities)
 * 4. Media Plugin Support (Flash, Java, Silverlight, etc.)
 * 
 * @author Manuel Bona
 * @module PluginTechniques
 * @version 1.0.0
 */
class PluginTechniques {
    constructor() {
        this.name = 'PluginTechniques';
        this.version = '1.0.0';
        this.targetBrowser = 'Chrome';
    }

    /**
     * Comprehensive plugin detection using multiple methods
     * @returns {Object} Complete plugin detection analysis
     */
    getPluginFingerprint() {
        try {
            const result = {
                available: true,
                timestamp: Date.now()
            };

            // Core plugin detection
            result.navigatorPlugins = this._detectNavigatorPlugins();
            result.mimeTypes = this._detectMimeTypes();
            result.activeXSupport = this._detectActiveXSupport();
            result.featureDetection = this._detectPluginFeatures();
            
            // Analysis and classification
            result.analysis = this._analyzePluginEnvironment(result);

            return result;
        } catch (error) {
            return this._createErrorResult(error.message);
        }
    }

    /**
     * Detect media codec support and plugin-based media handlers
     * @returns {Object} Media plugin support analysis  
     */
    getMediaPluginSupport() {
        try {
            const result = {
                available: true,
                timestamp: Date.now()
            };

            // Video codec detection
            result.videoCodecs = this._detectVideoCodecs();
            
            // Audio codec detection
            result.audioCodecs = this._detectExtendedAudioCodecs();
            
            // Plugin-specific media support
            result.flashSupport = this._detectFlashSupport();
            result.silverlightSupport = this._detectSilverlightSupport();
            result.quickTimeSupport = this._detectQuickTimeSupport();
            result.javaSupport = this._detectJavaSupport();
            
            // Modern media API support
            result.mediaSourceExtensions = this._detectMediaSourceExtensions();
            result.encryptedMediaExtensions = this._detectEncryptedMediaExtensions();
            result.webRTCMediaSupport = this._detectWebRTCMediaSupport();
            
            // Analysis
            result.analysis = this._analyzeMediaSupport(result);

            return result;
        } catch (error) {
            return this._createErrorResult(error.message);
        }
    }

    // ==========================================
    // CORE DETECTION METHODS
    // ==========================================

    /**
     * Detect plugins through navigator.plugins
     * @private
     */
    _detectNavigatorPlugins() {
        const plugins = {
            count: 0,
            list: [],
            totalMimeTypes: 0,
            signatures: []
        };

        if (!navigator.plugins) {
            return { ...plugins, available: false, reason: 'navigator.plugins not available' };
        }

        try {
            plugins.count = navigator.plugins.length;
            plugins.available = true;

            for (let i = 0; i < navigator.plugins.length; i++) {
                const plugin = navigator.plugins[i];
                const pluginInfo = {
                    name: plugin.name,
                    description: plugin.description,
                    filename: plugin.filename,
                    mimeTypeCount: plugin.length,
                    mimeTypes: []
                };

                // Extract MIME types for this plugin
                for (let j = 0; j < plugin.length; j++) {
                    const mimeType = plugin[j];
                    pluginInfo.mimeTypes.push({
                        type: mimeType.type,
                        description: mimeType.description,
                        suffixes: mimeType.suffixes
                    });
                }

                plugins.list.push(pluginInfo);
                plugins.totalMimeTypes += pluginInfo.mimeTypeCount;
                
                // Create plugin signature
                plugins.signatures.push(this._createPluginSignature(pluginInfo));
            }
        } catch (error) {
            plugins.error = error.message;
        }

        return plugins;
    }

    /**
     * Detect MIME types available in the browser
     * @private
     */
    _detectMimeTypes() {
        const mimeTypes = {
            count: 0,
            list: [],
            categories: {}
        };

        if (!navigator.mimeTypes) {
            return { ...mimeTypes, available: false, reason: 'navigator.mimeTypes not available' };
        }

        try {
            mimeTypes.count = navigator.mimeTypes.length;
            mimeTypes.available = true;

            for (let i = 0; i < navigator.mimeTypes.length; i++) {
                const mimeType = navigator.mimeTypes[i];
                const mimeInfo = {
                    type: mimeType.type,
                    description: mimeType.description,
                    suffixes: mimeType.suffixes,
                    enabledPlugin: mimeType.enabledPlugin ? {
                        name: mimeType.enabledPlugin.name,
                        description: mimeType.enabledPlugin.description
                    } : null
                };

                mimeTypes.list.push(mimeInfo);

                // Categorize MIME types
                const category = this._categorizeMimeType(mimeType.type);
                if (!mimeTypes.categories[category]) {
                    mimeTypes.categories[category] = [];
                }
                mimeTypes.categories[category].push(mimeType.type);
            }
        } catch (error) {
            mimeTypes.error = error.message;
        }

        return mimeTypes;
    }

    /**
     * Detect ActiveX support (mainly for IE compatibility detection)
     * @private
     */
    _detectActiveXSupport() {
        const activeX = {
            supported: false,
            testedControls: {},
            workingControls: []
        };

        // Test common ActiveX controls
        const commonControls = [
            'ShockwaveFlash.ShockwaveFlash',
            'AcroPDF.PDF',
            'QuickTime.QuickTime'
        ];

        commonControls.forEach(control => {
            try {
                const obj = new ActiveXObject(control);
                activeX.testedControls[control] = true;
                activeX.workingControls.push(control);
                activeX.supported = true;
            } catch (error) {
                activeX.testedControls[control] = false;
            }
        });

        return activeX;
    }

    /**
     * Detect plugin-specific features and APIs
     * @private
     */
    _detectPluginFeatures() {
        const features = {};

        // Flash detection
        features.flash = this._detectFlashAPI();
        
        // Java detection
        features.java = this._detectJavaAPI();
        
        // Silverlight detection
        features.silverlight = this._detectSilverlightAPI();
        
        // PDF viewer detection
        features.pdfViewer = this._detectPDFViewer();

        return features;
    }

    // ==========================================
    // MEDIA CODEC DETECTION METHODS
    // ==========================================

    /**
     * Detect video codec support
     * @private
     */
    _detectVideoCodecs() {
        const video = document.createElement('video');
        const codecs = {};

        const testCodecs = [
            { name: 'h264', mime: 'video/mp4; codecs="avc1.42E01E"' },
            { name: 'h265', mime: 'video/mp4; codecs="hev1.1.6.L93.B0"' },
            { name: 'vp8', mime: 'video/webm; codecs="vp8"' },
            { name: 'vp9', mime: 'video/webm; codecs="vp9"' },
            { name: 'av1', mime: 'video/mp4; codecs="av01.0.08M.08"' }
        ];

        testCodecs.forEach(codec => {
            const support = video.canPlayType(codec.mime);
            codecs[codec.name] = {
                mime: codec.mime,
                support: support,
                canPlay: support !== '',
                probably: support === 'probably'
            };
        });

        return codecs;
    }

    /**
     * Detect extended audio codec support
     * @private
     */
    _detectExtendedAudioCodecs() {
        const audio = document.createElement('audio');
        const codecs = {};

        const testCodecs = [
            { name: 'mp3', mime: 'audio/mpeg' },
            { name: 'aac', mime: 'audio/aac' },
            { name: 'ogg', mime: 'audio/ogg' },
            { name: 'wav', mime: 'audio/wav' },
            { name: 'flac', mime: 'audio/flac' },
            { name: 'opus', mime: 'audio/ogg; codecs="opus"' }
        ];

        testCodecs.forEach(codec => {
            const support = audio.canPlayType(codec.mime);
            codecs[codec.name] = {
                mime: codec.mime,
                support: support,
                canPlay: support !== ''
            };
        });

        return codecs;
    }

    // ==========================================
    // SPECIFIC PLUGIN DETECTION METHODS
    // ==========================================

    /**
     * Detect Flash support
     * @private
     */
    _detectFlashSupport() {
        const flash = {
            supported: false,
            version: null,
            method: null
        };

        try {
            // Method 1: navigator.plugins
            if (navigator.plugins && navigator.plugins['Shockwave Flash']) {
                flash.supported = true;
                flash.method = 'navigator.plugins';
                flash.version = navigator.plugins['Shockwave Flash'].description;
            }

            // Method 2: ActiveX (IE)
            if (!flash.supported) {
                try {
                    const obj = new ActiveXObject('ShockwaveFlash.ShockwaveFlash');
                    flash.supported = true;
                    flash.method = 'ActiveX';
                } catch (error) {
                    // Flash not available via ActiveX
                }
            }

            // Method 3: MIME type
            if (!flash.supported && navigator.mimeTypes) {
                const mimeType = navigator.mimeTypes['application/x-shockwave-flash'];
                if (mimeType && mimeType.enabledPlugin) {
                    flash.supported = true;
                    flash.method = 'mimeTypes';
                }
            }
        } catch (error) {
            flash.error = error.message;
        }

        return flash;
    }

    /**
     * Detect Flash API availability
     * @private
     */
    _detectFlashAPI() {
        return {
            objectElement: typeof document.createElement('object').type !== 'undefined',
            embedElement: typeof document.createElement('embed').type !== 'undefined'
        };
    }

    /**
     * Detect Java support
     * @private
     */
    _detectJavaSupport() {
        const java = {
            supported: false,
            version: null,
            method: null
        };

        try {
            // Method 1: navigator.plugins
            if (navigator.plugins) {
                for (let i = 0; i < navigator.plugins.length; i++) {
                    const plugin = navigator.plugins[i];
                    if (plugin.name.toLowerCase().includes('java')) {
                        java.supported = true;
                        java.method = 'navigator.plugins';
                        java.version = plugin.description;
                        break;
                    }
                }
            }

            // Method 2: MIME type
            if (!java.supported && navigator.mimeTypes) {
                const mimeType = navigator.mimeTypes['application/x-java-applet'];
                if (mimeType && mimeType.enabledPlugin) {
                    java.supported = true;
                    java.method = 'mimeTypes';
                }
            }
        } catch (error) {
            java.error = error.message;
        }

        return java;
    }

    /**
     * Detect Java API availability
     * @private
     */
    _detectJavaAPI() {
        return {
            appletElement: typeof document.createElement('applet').code !== 'undefined',
            javaEnabled: navigator.javaEnabled ? navigator.javaEnabled() : false
        };
    }

    /**
     * Detect Silverlight support
     * @private
     */
    _detectSilverlightSupport() {
        const silverlight = {
            supported: false,
            version: null,
            method: null
        };

        try {
            // Method 1: ActiveX
            try {
                const obj = new ActiveXObject('AgControl.AgControl');
                silverlight.supported = true;
                silverlight.method = 'ActiveX';
            } catch (error) {
                // Silverlight not available via ActiveX
            }

            // Method 2: navigator.plugins
            if (!silverlight.supported && navigator.plugins) {
                for (let i = 0; i < navigator.plugins.length; i++) {
                    const plugin = navigator.plugins[i];
                    if (plugin.name.toLowerCase().includes('silverlight')) {
                        silverlight.supported = true;
                        silverlight.method = 'navigator.plugins';
                        silverlight.version = plugin.description;
                        break;
                    }
                }
            }
        } catch (error) {
            silverlight.error = error.message;
        }

        return silverlight;
    }

    /**
     * Detect Silverlight API availability
     * @private
     */
    _detectSilverlightAPI() {
        return {
            objectElement: typeof document.createElement('object').data !== 'undefined'
        };
    }

    /**
     * Detect QuickTime support
     * @private
     */
    _detectQuickTimeSupport() {
        const quicktime = {
            supported: false,
            version: null,
            method: null
        };

        try {
            // Method 1: navigator.plugins
            if (navigator.plugins && navigator.plugins['QuickTime Plug-in']) {
                quicktime.supported = true;
                quicktime.method = 'navigator.plugins';
                quicktime.version = navigator.plugins['QuickTime Plug-in'].description;
            }

            // Method 2: MIME type
            if (!quicktime.supported && navigator.mimeTypes) {
                const mimeType = navigator.mimeTypes['video/quicktime'];
                if (mimeType && mimeType.enabledPlugin) {
                    quicktime.supported = true;
                    quicktime.method = 'mimeTypes';
                }
            }
        } catch (error) {
            quicktime.error = error.message;
        }

        return quicktime;
    }

    /**
     * Detect PDF viewer capabilities
     * @private
     */
    _detectPDFViewer() {
        const pdf = {
            supported: false,
            method: null,
            viewers: []
        };

        try {
            // Check for PDF MIME type support
            if (navigator.mimeTypes && navigator.mimeTypes['application/pdf']) {
                pdf.supported = true;
                pdf.method = 'mimeTypes';
                const plugin = navigator.mimeTypes['application/pdf'].enabledPlugin;
                if (plugin) {
                    pdf.viewers.push(plugin.name);
                }
            }

            // Check for specific PDF plugins
            const pdfPlugins = ['Adobe Acrobat', 'Chrome PDF Viewer', 'PDF.js'];
            if (navigator.plugins) {
                for (let i = 0; i < navigator.plugins.length; i++) {
                    const plugin = navigator.plugins[i];
                    pdfPlugins.forEach(pdfPlugin => {
                        if (plugin.name.includes(pdfPlugin)) {
                            pdf.supported = true;
                            pdf.viewers.push(plugin.name);
                        }
                    });
                }
            }
        } catch (error) {
            pdf.error = error.message;
        }

        return pdf;
    }

    /**
     * Detect MediaSource Extensions support
     * @private
     */
    _detectMediaSourceExtensions() {
        const mse = {
            supported: typeof MediaSource !== 'undefined'
        };

        if (mse.supported) {
            const testCodecs = [
                'video/mp4; codecs="avc1.42E01E"',
                'video/webm; codecs="vp8"',
                'video/webm; codecs="vp9"'
            ];

            mse.codecs = {};
            testCodecs.forEach(codec => {
                mse.codecs[codec] = MediaSource.isTypeSupported(codec);
            });
        }

        return mse;
    }

    /**
     * Detect Encrypted Media Extensions support
     * @private
     */
    _detectEncryptedMediaExtensions() {
        return {
            supported: typeof navigator.requestMediaKeySystemAccess !== 'undefined'
        };
    }

    /**
     * Detect WebRTC media support
     * @private
     */
    _detectWebRTCMediaSupport() {
        return {
            supported: typeof RTCPeerConnection !== 'undefined',
            mediaDevices: typeof navigator.mediaDevices !== 'undefined',
            getUserMedia: typeof navigator.getUserMedia !== 'undefined' ||
                          typeof navigator.webkitGetUserMedia !== 'undefined' ||
                          typeof navigator.mozGetUserMedia !== 'undefined'
        };
    }

    // ==========================================
    // ANALYSIS METHODS
    // ==========================================

    /**
     * Analyze plugin environment
     * @private
     */
    _analyzePluginEnvironment(pluginData) {
        return {
            pluginRichness: this._classifyPluginRichness(pluginData),
            securityLevel: this._assessSecurityLevel(pluginData),
            browserType: this._classifyBrowserByPlugins(pluginData)
        };
    }

    /**
     * Analyze media support
     * @private
     */
    _analyzeMediaSupport(mediaData) {
        return {
            codecRichness: this._classifyCodecRichness(mediaData),
            modernSupport: this._assessModernMediaSupport(mediaData)
        };
    }

    // ==========================================
    // CLASSIFICATION HELPER METHODS
    // ==========================================

    /**
     * Classify plugin richness
     * @private
     */
    _classifyPluginRichness(pluginData) {
        const pluginCount = pluginData.navigatorPlugins?.count || 0;
        const mimeCount = pluginData.mimeTypes?.count || 0;
        
        if (pluginCount >= 10 && mimeCount >= 50) return 'very-rich';
        if (pluginCount >= 5 && mimeCount >= 20) return 'rich';
        if (pluginCount >= 2 && mimeCount >= 10) return 'moderate';
        return 'minimal';
    }

    /**
     * Assess security level based on plugins
     * @private
     */
    _assessSecurityLevel(pluginData) {
        let score = 0;
        
        // Fewer plugins = higher security
        const pluginCount = pluginData.navigatorPlugins?.count || 0;
        if (pluginCount === 0) score += 3;
        else if (pluginCount <= 2) score += 2;
        else if (pluginCount <= 5) score += 1;
        
        // No Flash = higher security
        if (!pluginData.featureDetection?.flash?.supported) score += 2;
        
        // No Java = higher security
        if (!pluginData.featureDetection?.java?.supported) score += 2;
        
        if (score >= 6) return 'high';
        if (score >= 4) return 'medium';
        return 'low';
    }

    /**
     * Classify browser by plugin signature
     * @private
     */
    _classifyBrowserByPlugins(pluginData) {
        const plugins = pluginData.navigatorPlugins?.list || [];
        const pluginNames = plugins.map(p => p.name.toLowerCase()).join(' ');
        
        if (pluginNames.includes('chrome pdf viewer')) return 'chrome';
        if (pluginNames.includes('edge pdf')) return 'edge';
        if (pluginNames.includes('firefox')) return 'firefox';
        if (pluginNames.includes('safari')) return 'safari';
        
        return 'unknown';
    }

    /**
     * Classify codec richness
     * @private
     */
    _classifyCodecRichness(mediaData) {
        const videoCodecs = Object.values(mediaData.videoCodecs || {}).filter(c => c.canPlay).length;
        const audioCodecs = Object.values(mediaData.audioCodecs || {}).filter(c => c.canPlay).length;
        
        const total = videoCodecs + audioCodecs;
        
        if (total >= 12) return 'comprehensive';
        if (total >= 8) return 'rich';
        if (total >= 5) return 'standard';
        return 'limited';
    }

    /**
     * Assess modern media support
     * @private
     */
    _assessModernMediaSupport(mediaData) {
        let score = 0;
        
        if (mediaData.videoCodecs?.av1?.canPlay) score += 3;
        if (mediaData.videoCodecs?.vp9?.canPlay) score += 2;
        if (mediaData.audioCodecs?.opus?.canPlay) score += 2;
        if (mediaData.mediaSourceExtensions?.supported) score += 2;
        if (mediaData.encryptedMediaExtensions?.supported) score += 1;
        
        if (score >= 8) return 'cutting-edge';
        if (score >= 5) return 'modern';
        if (score >= 2) return 'standard';
        return 'legacy';
    }

    // ==========================================
    // UTILITY METHODS
    // ==========================================

    /**
     * Create plugin signature from plugin info
     * @private
     */
    _createPluginSignature(pluginInfo) {
        return {
            name: pluginInfo.name,
            filename: pluginInfo.filename,
            mimeTypeCount: pluginInfo.mimeTypeCount,
            mimeTypeSignature: pluginInfo.mimeTypes.map(m => m.type).sort().join(',')
        };
    }

    /**
     * Categorize MIME type
     * @private
     */
    _categorizeMimeType(mimeType) {
        if (mimeType.startsWith('video/')) return 'video';
        if (mimeType.startsWith('audio/')) return 'audio';
        if (mimeType.startsWith('image/')) return 'image';
        if (mimeType.startsWith('application/')) return 'application';
        if (mimeType.startsWith('text/')) return 'text';
        return 'other';
    }

    /**
     * Creates standardized error result object
     * @private
     */
    _createErrorResult(errorMessage) {
        return {
            available: false,
            error: errorMessage,
            timestamp: Date.now()
        };
    }
}

export default PluginTechniques;