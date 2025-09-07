/**
 * Rendering Fingerprinting Techniques - Chrome Optimized
 * 
 * Implements rendering-based fingerprinting techniques for Google Chrome:
 * 1. Canvas Fingerprinting (text + shapes rendering único por sistema)
 * 2. WebGL Fingerprinting (GPU vendor, renderer, extensions, capabilities)
 * 3. Font Detection (installed fonts enumeration via canvas text measurement)
 * 4. CSS Media Queries (screen preferences, accessibility settings, device capabilities)
 * 
 * @author Manuel Bona
 * @module RenderingTechniques
 * @version 1.1.0 - Optimized
 */
class RenderingTechniques {
    constructor() {
        this.name = 'RenderingTechniques';
        this.version = '1.1.0';
        this.targetBrowser = 'Chrome';
    }

    /**
     * Extracts Canvas fingerprint through text and shape rendering
     */
    getCanvasFingerprint() {
        try {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                return this._createErrorResult('Canvas 2D context not available');
            }

            const result = {
                available: true,
                timestamp: Date.now()
            };

            // Configure canvas dimensions
            canvas.width = 280;
            canvas.height = 60;

            // Set canvas background
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Draw fingerprinting elements
            this._drawCanvasText(ctx);
            this._drawCanvasShapes(ctx);
            this._drawCanvasEmojis(ctx);

            // Extract canvas data
            const canvasData = canvas.toDataURL();
            result.canvasHash = canvasData.substring(0, 8);
            result.dataURL = canvasData.substring(0, 100) + '...';
            result.dataLength = canvasData.length;
            result.rawCanvasData = canvasData;

            // Basic analysis
            result.analysis = {
                dimensions: `${canvas.width}x${canvas.height}`,
                contextType: '2d',
                renderingEngine: this._detectCanvasRenderingEngine(ctx)
            };

            return result;
        } catch (error) {
            return this._createErrorResult(error.message);
        }
    }

    /**
     * Detects installed fonts via canvas text measurement
     */
    getFontDetection() {
        try {
            const result = {
                available: true,
                timestamp: Date.now()
            };

            // Test fonts list (keeping the same comprehensive list)
            const testFonts = [
                // Windows fonts
                'Arial', 'Arial Black', 'Calibri', 'Cambria', 'Comic Sans MS', 'Consolas',
                'Courier New', 'Georgia', 'Impact', 'Lucida Console', 'Lucida Sans Unicode',
                'Microsoft Sans Serif', 'Palatino Linotype', 'Segoe UI', 'Tahoma', 'Times New Roman',
                'Trebuchet MS', 'Verdana',
                // macOS fonts
                'American Typewriter', 'Andale Mono', 'Arial Rounded MT Bold', 'Avenir',
                'Baskerville', 'Big Caslon', 'Brush Script MT', 'Cochin', 'Copperplate',
                'Didot', 'Futura', 'Gill Sans', 'Helvetica', 'Helvetica Neue', 'Herculanum',
                'Hoefler Text', 'Lucida Grande', 'Marker Felt', 'Menlo', 'Monaco', 'Optima',
                'Papyrus', 'Phosphate', 'Rockwell', 'Savoye LET', 'SignPainter', 'Skia',
                'Snell Roundhand', 'System Font', 'Times', 'Zapfino',
                // Linux fonts
                'Abyssinica SIL', 'AnjaliOldLipi', 'Cantarell', 'DejaVu Sans', 'DejaVu Sans Mono',
                'DejaVu Serif', 'Droid Sans', 'Droid Sans Mono', 'Droid Serif', 'FreeMono',
                'FreeSans', 'FreeSerif', 'Garuda', 'Gentium Basic', 'Gentium Book Basic',
                'Khmer UI', 'Lao UI', 'Liberation Mono', 'Liberation Sans', 'Liberation Serif',
                'Linux Biolinum G', 'Linux Libertine G', 'Loma', 'Malgun Gothic', 'Meera',
                'Noto Sans', 'OpenSymbol', 'Padauk', 'Phetsarath OT', 'Purisa', 'Rachana',
                'Saab', 'Sawasdee', 'Tibetan Machine Uni', 'Tlwg Mono', 'Tlwg Typewriter',
                'TlwgMono', 'TlwgTypewriter', 'Ubuntu', 'Ubuntu Condensed', 'Ubuntu Mono',
                'Umpush', 'UnDotum', 'Waree'
            ];

            const installedFonts = this._detectInstalledFonts(testFonts);
            result.installedFonts = installedFonts;
            result.fontCount = installedFonts.length;
            result.fontList = installedFonts.join(', ');
            result.analysis = this._analyzeFontProfile(installedFonts);

            return result;
        } catch (error) {
            return this._createErrorResult(error.message);
        }
    }

    /**
     * Extracts WebGL fingerprint including GPU info, extensions, and capabilities
     */
    getWebGLFingerprint() {
        try {
            const canvas = document.createElement('canvas');
            const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
            if (!gl) {
                return this._createErrorResult('WebGL not supported');
            }

            const result = {
                available: true,
                timestamp: Date.now()
            };

            // Basic WebGL information
            result.vendor = this._getWebGLParameter(gl, gl.VENDOR);
            result.renderer = this._getWebGLParameter(gl, gl.RENDERER);
            result.version = this._getWebGLParameter(gl, gl.VERSION);
            result.shadingLanguageVersion = this._getWebGLParameter(gl, gl.SHADING_LANGUAGE_VERSION);

            // Unmasked vendor/renderer
            result.unmaskedInfo = this._getUnmaskedWebGLInfo(gl);

            // WebGL extensions
            result.extensions = this._getWebGLExtensions(gl);
            result.extensionCount = result.extensions.length;

            // WebGL capabilities and limits
            result.capabilities = this._getWebGLCapabilities(gl);
            result.parameters = this._getWebGLParameters(gl);

            // Analysis
            result.analysis = this._analyzeWebGLInfo(result);

            return result;
        } catch (error) {
            return this._createErrorResult(error.message);
        }
    }

    /**
     * Extracts CSS Media Queries fingerprint for screen preferences and device capabilities
     */
    getCSSMediaFingerprint() {
        try {
            const result = {
                available: true,
                timestamp: Date.now()
            };

            // Media queries list (keeping the same comprehensive list)
            const mediaQueries = [
                // Color scheme preferences
                { query: '(prefers-color-scheme: dark)', category: 'color' },
                { query: '(prefers-color-scheme: light)', category: 'color' },
                { query: '(prefers-color-scheme: no-preference)', category: 'color' },
                // Motion and animation preferences
                { query: '(prefers-reduced-motion: reduce)', category: 'accessibility' },
                { query: '(prefers-reduced-motion: no-preference)', category: 'accessibility' },
                // Contrast preferences
                { query: '(prefers-contrast: high)', category: 'accessibility' },
                { query: '(prefers-contrast: low)', category: 'accessibility' },
                { query: '(prefers-contrast: no-preference)', category: 'accessibility' },
                // Transparency preferences
                { query: '(prefers-reduced-transparency: reduce)', category: 'accessibility' },
                { query: '(prefers-reduced-transparency: no-preference)', category: 'accessibility' },
                // Display modes
                { query: '(display-mode: standalone)', category: 'display' },
                { query: '(display-mode: fullscreen)', category: 'display' },
                { query: '(display-mode: minimal-ui)', category: 'display' },
                { query: '(display-mode: browser)', category: 'display' },
                // Pointer capabilities
                { query: '(pointer: coarse)', category: 'input' },
                { query: '(pointer: fine)', category: 'input' },
                { query: '(pointer: none)', category: 'input' },
                // Hover capabilities
                { query: '(hover: hover)', category: 'input' },
                { query: '(hover: none)', category: 'input' },
                // Any-pointer and any-hover
                { query: '(any-pointer: coarse)', category: 'input' },
                { query: '(any-pointer: fine)', category: 'input' },
                { query: '(any-hover: hover)', category: 'input' },
                { query: '(any-hover: none)', category: 'input' },
                // Screen characteristics
                { query: '(orientation: portrait)', category: 'screen' },
                { query: '(orientation: landscape)', category: 'screen' },
                // Resolution capabilities
                { query: '(resolution >= 2dppx)', category: 'screen' },
                { query: '(resolution >= 3dppx)', category: 'screen' },
                { query: '(-webkit-min-device-pixel-ratio: 2)', category: 'screen' },
                { query: '(-webkit-min-device-pixel-ratio: 3)', category: 'screen' },
                // Color capabilities
                { query: '(color-gamut: srgb)', category: 'color' },
                { query: '(color-gamut: p3)', category: 'color' },
                { query: '(color-gamut: rec2020)', category: 'color' },
                // Forced colors
                { query: '(forced-colors: active)', category: 'accessibility' },
                { query: '(forced-colors: none)', category: 'accessibility' },
                // Inverted colors
                { query: '(inverted-colors: inverted)', category: 'accessibility' },
                { query: '(inverted-colors: none)', category: 'accessibility' },
                // Update frequency
                { query: '(update: fast)', category: 'performance' },
                { query: '(update: slow)', category: 'performance' },
                { query: '(update: none)', category: 'performance' },
                // Overflow capabilities
                { query: '(overflow-block: scroll)', category: 'capabilities' },
                { query: '(overflow-inline: scroll)', category: 'capabilities' }
            ];

            // Test each media query
            const queryResults = [];
            const matchedQueries = {};
            const categoryMatches = {
                color: [], accessibility: [], display: [], input: [],
                screen: [], performance: [], capabilities: []
            };

            mediaQueries.forEach(({ query, category }) => {
                try {
                    const matches = window.matchMedia(query).matches;
                    queryResults.push({ query, matches, category });
                    if (matches) {
                        matchedQueries[query] = true;
                        categoryMatches[category].push(query);
                    }
                } catch (error) {
                    queryResults.push({ query, matches: false, category, error: error.message });
                }
            });

            result.mediaQueries = queryResults;
            result.matchedQueries = matchedQueries;
            result.totalQueries = mediaQueries.length;
            result.matchedCount = Object.keys(matchedQueries).length;

            result.categoryAnalysis = this._analyzeCSSMediaCategories(categoryMatches);
            result.deviceProfile = this._analyzeCSSMediaDeviceProfile(categoryMatches);

            result.fingerprintData = {
                matchedQueries: Object.keys(matchedQueries).sort(),
                categorySignature: this._generateCategorySignature(categoryMatches),
                deviceSignature: result.deviceProfile.signature
            };

            return result;
        } catch (error) {
            return this._createErrorResult(error.message);
        }
    }

    // ==========================================
    // FONT DETECTION METHODS (Private)
    // ==========================================

    _detectInstalledFonts(testFonts) {
        const installedFonts = [];
        const testText = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return installedFonts;

        const baseFonts = ['monospace', 'sans-serif', 'serif'];
        const baseMeasurements = {};
        ctx.font = '72px ';

        baseFonts.forEach(baseFont => {
            ctx.font = `72px ${baseFont}`;
            baseMeasurements[baseFont] = ctx.measureText(testText).width;
        });

        testFonts.forEach(font => {
            let fontDetected = false;
            baseFonts.forEach(baseFont => {
                ctx.font = `72px "${font}", ${baseFont}`;
                const measurement = ctx.measureText(testText).width;
                if (Math.abs(measurement - baseMeasurements[baseFont]) > 1) {
                    fontDetected = true;
                }
            });
            if (fontDetected) {
                installedFonts.push(font);
            }
        });

        return installedFonts.sort();
    }

    _analyzeFontProfile(installedFonts) {
        const fontStr = installedFonts.join(' ').toLowerCase();
        
        let osHints = [];
        if (fontStr.includes('segoe ui') || fontStr.includes('calibri')) osHints.push('Windows');
        if (fontStr.includes('helvetica neue') || fontStr.includes('avenir')) osHints.push('macOS');
        if (fontStr.includes('ubuntu') || fontStr.includes('liberation')) osHints.push('Linux');

        const packages = [];
        if (fontStr.includes('noto')) packages.push('Google Noto Fonts');
        if (fontStr.includes('liberation')) packages.push('LibreOffice Fonts');
        if (fontStr.includes('ubuntu')) packages.push('Ubuntu Font Family');

        return {
            osHints,
            packages,
            totalFonts: installedFonts.length,
            uniquenessScore: Math.min(installedFonts.length / 50, 1)
        };
    }

    // ==========================================
    // CANVAS DRAWING METHODS (Private)
    // ==========================================

    _drawCanvasText(ctx) {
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

        ctx.font = '11px Verdana, sans-serif';
        ctx.fillStyle = '#999';
        ctx.fillText('∑∏∆∇∞≠≤≥±÷×', 150, 4);
    }

    _drawCanvasShapes(ctx) {
        const gradient1 = ctx.createLinearGradient(180, 10, 240, 30);
        gradient1.addColorStop(0, 'rgba(255,0,0,0.8)');
        gradient1.addColorStop(0.5, 'rgba(0,255,0,0.6)');
        gradient1.addColorStop(1, 'rgba(0,0,255,0.4)');
        ctx.fillStyle = gradient1;
        ctx.fillRect(180, 10, 60, 20);

        const gradient2 = ctx.createRadialGradient(210, 45, 0, 210, 45, 15);
        gradient2.addColorStop(0, '#ff6b6b');
        gradient2.addColorStop(1, '#4ecdc4');
        ctx.fillStyle = gradient2;
        ctx.beginPath();
        ctx.arc(210, 45, 12, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#2c3e50';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(250, 15);
        ctx.lineTo(270, 35);
        ctx.lineTo(250, 35);
        ctx.closePath();
        ctx.stroke();
    }

    _drawCanvasEmojis(ctx) {
        ctx.font = '16px Arial, sans-serif';
        ctx.fillStyle = '#000';
        ['🚀', '💻', '🔒', '🎯', '⚡'].forEach((emoji, index) => {
            ctx.fillText(emoji, 150 + (index * 20), 25);
        });

        ctx.font = '14px Arial, sans-serif';
        ctx.fillText('αβγδε', 150, 45);
    }

    // ==========================================
    // WEBGL INFORMATION EXTRACTION (Private)
    // ==========================================

    _getWebGLParameter(gl, parameter) {
        try {
            return gl.getParameter(parameter) || 'Unknown';
        } catch (error) {
            return 'Error';
        }
    }

    _getUnmaskedWebGLInfo(gl) {
        try {
            const unmaskedInfo = { vendor: 'Not available', renderer: 'Not available' };
            const ext = gl.getExtension('WEBGL_debug_renderer_info');
            if (ext) {
                unmaskedInfo.vendor = gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) || 'Unknown';
                unmaskedInfo.renderer = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || 'Unknown';
            }
            return unmaskedInfo;
        } catch (error) {
            return { vendor: 'Error', renderer: 'Error' };
        }
    }

    _getWebGLExtensions(gl) {
        try {
            const extensions = [];
            const availableExtensions = gl.getSupportedExtensions() || [];
            
            availableExtensions.forEach(extName => {
                try {
                    if (gl.getExtension(extName)) {
                        extensions.push(extName);
                    }
                } catch (error) {
                    // Extension not available
                }
            });
            return extensions.sort();
        } catch (error) {
            return [];
        }
    }

    _getWebGLCapabilities(gl) {
        const capabilities = {};
        const parameters = [
            'MAX_TEXTURE_SIZE', 'MAX_VERTEX_ATTRIBS', 'MAX_VERTEX_UNIFORM_VECTORS',
            'MAX_VARYING_VECTORS', 'MAX_FRAGMENT_UNIFORM_VECTORS', 'MAX_VERTEX_TEXTURE_IMAGE_UNITS',
            'MAX_TEXTURE_IMAGE_UNITS', 'MAX_COMBINED_TEXTURE_IMAGE_UNITS', 'MAX_CUBE_MAP_TEXTURE_SIZE',
            'MAX_RENDERBUFFER_SIZE', 'MAX_VIEWPORT_DIMS'
        ];

        parameters.forEach(param => {
            try {
                capabilities[param.toLowerCase()] = gl.getParameter(gl[param]);
            } catch (error) {
                capabilities[param.toLowerCase()] = null;
            }
        });
        return capabilities;
    }

    _getWebGLParameters(gl) {
        const parameters = {};
        const paramList = [
            'ALIASED_LINE_WIDTH_RANGE', 'ALIASED_POINT_SIZE_RANGE', 'ALPHA_BITS',
            'BLUE_BITS', 'DEPTH_BITS', 'GREEN_BITS', 'RED_BITS', 'STENCIL_BITS', 'SUBPIXEL_BITS'
        ];

        paramList.forEach(param => {
            try {
                parameters[param.toLowerCase()] = gl.getParameter(gl[param]);
            } catch (error) {
                parameters[param.toLowerCase()] = null;
            }
        });
        return parameters;
    }

    // ==========================================
    // ANALYSIS METHODS (Private)
    // ==========================================

    _detectCanvasRenderingEngine(ctx) {
        const testCanvas = document.createElement('canvas');
        const testCtx = testCanvas.getContext('2d');
        testCanvas.width = 10;
        testCanvas.height = 10;

        testCtx.fillStyle = '#ff0000';
        testCtx.fillRect(0, 0, 5, 5);
        try {
            const imageData = testCtx.getImageData(0, 0, 1, 1);
            const pixel = imageData.data;
            return (pixel[0] === 255 && pixel[1] === 0 && pixel[2] === 0) ? 'standard' : 'modified';
        } catch (error) {
            return 'restricted';
        }
    }

    _analyzeWebGLInfo(webglData) {
        return {
            gpuVendor: this._classifyGPUVendor(webglData.vendor, webglData.unmaskedInfo.vendor),
            gpuTier: this._classifyGPUTier(webglData.renderer, webglData.unmaskedInfo.renderer),
            driverType: this._classifyDriverType(webglData.version),
            extensionSupport: this._classifyExtensionSupport(webglData.extensionCount),
            capabilities: this._classifyCapabilities(webglData.capabilities)
        };
    }

    _classifyGPUVendor(vendor, unmaskedVendor) {
        const vendorString = (unmaskedVendor + ' ' + vendor).toLowerCase();
        if (vendorString.includes('nvidia')) return 'NVIDIA';
        if (vendorString.includes('amd') || vendorString.includes('ati')) return 'AMD';
        if (vendorString.includes('intel')) return 'Intel';
        if (vendorString.includes('qualcomm')) return 'Qualcomm';
        if (vendorString.includes('mali')) return 'ARM Mali';
        if (vendorString.includes('apple')) return 'Apple';
        return 'Unknown';
    }

    _classifyGPUTier(renderer, unmaskedRenderer) {
        const rendererString = (unmaskedRenderer + ' ' + renderer).toLowerCase();
        if (rendererString.includes('rtx') || rendererString.includes('titan') || 
            rendererString.includes('quadro')) return 'high-end';
        if (rendererString.includes('gtx') || rendererString.includes('radeon rx')) return 'mid-range';
        if (rendererString.includes('intel') || rendererString.includes('integrated')) return 'integrated';
        return 'unknown';
    }

    _classifyDriverType(version) {
        if (!version) return 'unknown';
        const versionStr = version.toLowerCase();
        if (versionStr.includes('angle')) return 'ANGLE';
        if (versionStr.includes('mesa')) return 'Mesa';
        if (versionStr.includes('nvidia')) return 'NVIDIA';
        if (versionStr.includes('amd')) return 'AMD';
        return 'proprietary';
    }

    _classifyExtensionSupport(extensionCount) {
        if (extensionCount >= 30) return 'excellent';
        if (extensionCount >= 20) return 'good';
        if (extensionCount >= 10) return 'basic';
        if (extensionCount >= 5) return 'limited';
        return 'minimal';
    }

    _classifyCapabilities(capabilities) {
        if (!capabilities.max_texture_size) return 'unknown';
        const textureSize = capabilities.max_texture_size;
        if (textureSize >= 16384) return 'high-end';
        if (textureSize >= 8192) return 'mid-range'; 
        if (textureSize >= 4096) return 'standard';
        return 'basic';
    }

    // ==========================================
    // CSS MEDIA QUERIES METHODS (Private)
    // ==========================================

    _analyzeCSSMediaCategories(categoryMatches) {
        return {
            colorPreferences: {
                darkMode: categoryMatches.color.some(q => q.includes('dark')),
                lightMode: categoryMatches.color.some(q => q.includes('light')),
                colorGamut: categoryMatches.color.filter(q => q.includes('color-gamut')).length,
                hasColorPreference: categoryMatches.color.length > 0
            },
            accessibility: {
                reducedMotion: categoryMatches.accessibility.some(q => q.includes('prefers-reduced-motion: reduce')),
                highContrast: categoryMatches.accessibility.some(q => q.includes('prefers-contrast: high')),
                forcedColors: categoryMatches.accessibility.some(q => q.includes('forced-colors: active')),
                reducedTransparency: categoryMatches.accessibility.some(q => q.includes('prefers-reduced-transparency: reduce')),
                invertedColors: categoryMatches.accessibility.some(q => q.includes('inverted-colors: inverted')),
                accessibilityCount: categoryMatches.accessibility.length
            },
            inputCapabilities: {
                touchDevice: categoryMatches.input.some(q => q.includes('pointer: coarse')),
                mouseDevice: categoryMatches.input.some(q => q.includes('pointer: fine')),
                canHover: categoryMatches.input.some(q => q.includes('hover: hover')),
                multipleInputs: categoryMatches.input.filter(q => q.includes('any-')).length > 0,
                inputMethodCount: categoryMatches.input.length
            },
            display: {
                isPWA: categoryMatches.display.some(q => q.includes('standalone') || q.includes('fullscreen')),
                isFullscreen: categoryMatches.display.some(q => q.includes('fullscreen')),
                displayMode: categoryMatches.display.find(q => q.includes('display-mode')) || 'browser',
                displayCount: categoryMatches.display.length
            },
            screen: {
                isPortrait: categoryMatches.screen.some(q => q.includes('portrait')),
                isLandscape: categoryMatches.screen.some(q => q.includes('landscape')),
                highDPI: categoryMatches.screen.some(q => q.includes('2dppx') || q.includes('device-pixel-ratio: 2')),
                veryHighDPI: categoryMatches.screen.some(q => q.includes('3dppx') || q.includes('device-pixel-ratio: 3')),
                screenFeatureCount: categoryMatches.screen.length
            }
        };
    }

    _analyzeCSSMediaDeviceProfile(categoryMatches) {
        const profile = {
            deviceType: 'unknown',
            operatingSystem: 'unknown',
            accessibility: 'standard',
            inputMethods: [],
            displayCapabilities: [],
            signature: ''
        };

        // Determine device type
        const hasTouch = categoryMatches.input.some(q => q.includes('pointer: coarse'));
        const hasMouse = categoryMatches.input.some(q => q.includes('pointer: fine'));
        const canHover = categoryMatches.input.some(q => q.includes('hover: hover'));

        if (hasTouch && !canHover) {
            profile.deviceType = 'mobile';
        } else if (hasTouch && canHover) {
            profile.deviceType = 'tablet';
        } else if (hasMouse && canHover) {
            profile.deviceType = 'desktop';
        }

        // OS hints
        const forcedColors = categoryMatches.accessibility.some(q => q.includes('forced-colors: active'));
        const darkMode = categoryMatches.color.some(q => q.includes('prefers-color-scheme: dark'));

        if (forcedColors) {
            profile.operatingSystem = 'windows';
        } else if (darkMode && hasTouch) {
            profile.operatingSystem = 'iosandroid';
        }

        // Accessibility level
        const accessibilityFeatures = categoryMatches.accessibility.length;
        if (accessibilityFeatures >= 3) {
            profile.accessibility = 'enhanced';
        } else if (accessibilityFeatures >= 1) {
            profile.accessibility = 'partial';
        }

        // Input methods
        if (hasTouch) profile.inputMethods.push('touch');
        if (hasMouse) profile.inputMethods.push('mouse');
        if (canHover) profile.inputMethods.push('hover');

        // Display capabilities
        const isPWA = categoryMatches.display.some(q => q.includes('standalone'));
        const highDPI = categoryMatches.screen.some(q => q.includes('2dppx'));
        if (isPWA) profile.displayCapabilities.push('pwa');
        if (highDPI) profile.displayCapabilities.push('high-dpi');

        profile.signature = `${profile.deviceType}_${profile.accessibility}_${profile.inputMethods.join('/')}_${profile.displayCapabilities.join('/')}`;
        return profile;
    }

    _generateCategorySignature(categoryMatches) {
        const signatures = {};
        Object.keys(categoryMatches).forEach(category => {
            const matches = categoryMatches[category];
            signatures[category] = {
                count: matches.length,
                hash: matches.sort().join('|')
            };
        });
        return signatures;
    }


    // ==========================================
    // UTILITY METHODS (Private)
    // ==========================================

    _createErrorResult(errorMessage) {
        return {
            available: false,
            error: errorMessage,
            timestamp: Date.now()
        };
    }
}

export default RenderingTechniques;