/**
 * Audio Fingerprinting Techniques - Chrome Optimized
 * 
 * Implements audio-based fingerprinting techniques for Google Chrome:
 * 1. Audio Context Fingerprinting (oscillator + analyzer + dynamics)
 * 2. Audio Processing Capabilities (sample rate, channels, buffer sizes)
 * 3. Audio Codec Detection (supported formats and codecs)
 * 
 * @module AudioTechniques
 * @version 2.0.0
 */

class AudioTechniques {
    constructor() {
        this.name = 'AudioTechniques';
        this.version = '2.0.0';
        this.targetBrowser = 'Chrome';
    }

    /**
     * Extracts comprehensive Audio Context fingerprint
     * @returns {Promise<Object>} Complete audio context analysis
     */
    async getAudioContextFingerprint() {
        try {
            if (!window.AudioContext && !window.webkitAudioContext) {
                return this._createErrorResult('Web Audio API not supported');
            }
    
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    
            // ✅ Ensure the context is running
            if (audioContext.state === 'suspended') {
                await audioContext.resume();
            }
    
            const result = {
                available: true,
                timestamp: Date.now(),
                sampleRate: audioContext.sampleRate,
                state: audioContext.state,
                maxChannelCount: audioContext.destination.maxChannelCount,
                numberOfInputs: audioContext.destination.numberOfInputs,
                numberOfOutputs: audioContext.destination.numberOfOutputs,
                channelCount: audioContext.destination.channelCount,
                channelCountMode: audioContext.destination.channelCountMode,
                channelInterpretation: audioContext.destination.channelInterpretation,
                baseLatency: audioContext.baseLatency || null
            };
    
            // ✅ Give analyser more time to stabilize
            result.audioFingerprint = await this._generateAudioFingerprint(audioContext, 300);
    
            result.analysis = this._analyzeAudioContext(result);
            result.anomalies = this._detectAudioContextAnomalies(result);
    
            audioContext.close();
            return result;
    
        } catch (error) {
            return this._createErrorResult(error.message);
        }
    }
    

    /**
     * Analyzes audio processing capabilities
     * @returns {Object} Audio processing capabilities analysis
     */
    getAudioProcessingCapabilities() {
        try {
            if (!window.AudioContext && !window.webkitAudioContext) {
                return this._createErrorResult('Web Audio API not supported');
            }

            const result = {
                available: true,
                timestamp: Date.now()
            };

            const audioContext = new (window.AudioContext || window.webkitAudioContext)();

            result.sampleRates = this._testSampleRates(audioContext);
            result.bufferSizes = this._testBufferSizes(audioContext);
            result.channelConfigs = this._testChannelConfigurations(audioContext);
            result.audioWorkletSupported = this._testAudioWorkletSupport();
            result.offlineCapabilities = this._testOfflineAudioContext();

            result.analysis = this._analyzeProcessingCapabilities(result);
            result.anomalies = this._detectProcessingAnomalies(result);

            audioContext.close();
            return result;

        } catch (error) {
            return this._createErrorResult(error.message);
        }
    }

    /**
     * Detects supported audio codecs
     * @returns {Promise<Object>} Audio codec support analysis
     */
    async getAudioCodecSupport() {
        try {
            const result = {
                available: true,
                timestamp: Date.now()
            };

            result.htmlAudioCodecs = this._testHTMLAudioCodecs();
            result.mediaSourceCodecs = this._testMediaSourceCodecs();
            result.webrtcCodecs = await this._testWebRTCCodecs();
            result.audioElementCapabilities = this._testAudioElementCapabilities();

            result.analysis = this._analyzeCodecSupport(result);
            result.anomalies = this._detectCodecAnomalies(result);

            return result;

        } catch (error) {
            return this._createErrorResult(error.message);
        }
    }

    /**
     * Test supported sample rates
     * @private
     */
    _testSampleRates(audioContext) {
        const testRates = [8000, 11025, 16000, 22050, 32000, 44100, 48000, 88200, 96000, 176400, 192000];
        const supported = [];
        const unsupported = [];

        for (const rate of testRates) {
            try {
                // Test by creating OfflineAudioContext with specific sample rate
                const testContext = new OfflineAudioContext(1, 1, rate);
                if (testContext.sampleRate === rate) {
                    supported.push(rate);
                } else {
                    unsupported.push(rate);
                }
                testContext.close && testContext.close();
            } catch (error) {
                unsupported.push(rate);
            }
        }

        return {
            supported: supported,
            unsupported: unsupported,
            defaultSampleRate: audioContext.sampleRate,
            count: supported.length
        };
    }

    /**
     * Test supported buffer sizes
     * @private
     */
    _testBufferSizes(audioContext) {
        const testSizes = [256, 512, 1024, 2048, 4096, 8192, 16384];
        const supported = [];
        const unsupported = [];

        for (const size of testSizes) {
            try {
                const processor = audioContext.createScriptProcessor(size, 1, 1);
                if (processor.bufferSize === size) {
                    supported.push(size);
                }
                processor.disconnect();
            } catch (error) {
                unsupported.push(size);
            }
        }

        return {
            supported: supported,
            unsupported: unsupported,
            count: supported.length,
            minSize: Math.min(...supported),
            maxSize: Math.max(...supported)
        };
    }

    /**
     * Test channel configurations
     * @private
     */
    _testChannelConfigurations(audioContext) {
        const testConfigs = [
            { channels: 1, name: 'mono' },
            { channels: 2, name: 'stereo' },
            { channels: 4, name: 'quadraphonic' },
            { channels: 6, name: '5.1 surround' },
            { channels: 8, name: '7.1 surround' }
        ];

        const supported = [];
        const unsupported = [];

        for (const config of testConfigs) {
            try {
                const gain = audioContext.createGain();
                gain.channelCount = config.channels;
                
                if (gain.channelCount === config.channels) {
                    supported.push(config);
                } else {
                    unsupported.push(config);
                }
                
                gain.disconnect();
            } catch (error) {
                unsupported.push(config);
            }
        }

        return {
            supported: supported,
            unsupported: unsupported,
            maxChannels: audioContext.destination.maxChannelCount,
            defaultChannels: audioContext.destination.channelCount
        };
    }

    /**
     * Test AudioWorklet support
     * @private
     */
    _testAudioWorkletSupport() {
        try {
            return {
                supported: 'audioWorklet' in AudioContext.prototype || 'audioWorklet' in webkitAudioContext.prototype,
                available: typeof AudioWorkletNode !== 'undefined',
                moduleSupport: typeof AudioWorkletProcessor !== 'undefined'
            };
        } catch (error) {
            return {
                supported: false,
                available: false,
                moduleSupport: false,
                error: error.message
            };
        }
    }

    /**
     * Test OfflineAudioContext capabilities
     * @private
     */
    _testOfflineAudioContext() {
        try {
            const offlineContext = new OfflineAudioContext(2, 44100, 44100);
            
            return {
                supported: true,
                maxChannelCount: offlineContext.destination.maxChannelCount,
                sampleRate: offlineContext.sampleRate,
                length: offlineContext.length,
                state: offlineContext.state,
                hasStartRendering: typeof offlineContext.startRendering === 'function',
                hasSuspend: typeof offlineContext.suspend === 'function',
                hasResume: typeof offlineContext.resume === 'function'
            };
        } catch (error) {
            return {
                supported: false,
                error: error.message
            };
        }
    }

    /**
     * Test HTML Audio codec support
     * @private
     */
    _testHTMLAudioCodecs() {
        const audio = new Audio();
        const codecs = {
            'mp3': 'audio/mpeg',
            'ogg': 'audio/ogg; codecs="vorbis"',
            'wav': 'audio/wav',
            'aac': 'audio/mp4; codecs="mp4a.40.2"',
            'opus': 'audio/ogg; codecs="opus"',
            'flac': 'audio/flac',
            'webm-vorbis': 'audio/webm; codecs="vorbis"',
            'webm-opus': 'audio/webm; codecs="opus"',
            'm4a': 'audio/mp4; codecs="mp4a.40.2"',
            'weba': 'audio/webm'
        };

        const results = {};
        
        for (const [name, mimeType] of Object.entries(codecs)) {
            try {
                const canPlay = audio.canPlayType(mimeType);
                results[name] = {
                    mimeType: mimeType,
                    canPlay: canPlay === 'probably' || canPlay === 'maybe',
                    support: canPlay,
                };
            } catch (error) {
                results[name] = {
                    mimeType: mimeType,
                    canPlay: false,
                    support: '',
                    error: error.message
                };
            }
        }

        return results;
    }

    /**
     * Test MediaSource codec support
     * @private
     */
    _testMediaSourceCodecs() {
        try {
            if (!window.MediaSource) {
                return { supported: false, reason: 'MediaSource not available' };
            }

            const codecs = [
                'audio/mp4; codecs="mp4a.40.2"',
                'audio/webm; codecs="vorbis"',
                'audio/webm; codecs="opus"',
                'audio/mpeg',
                'audio/ogg; codecs="vorbis"'
            ];

            const supported = {};
            let supportedCount = 0;

            for (const codec of codecs) {
                const isSupported = MediaSource.isTypeSupported(codec);
                supported[codec] = isSupported;
                if (isSupported) supportedCount++;
            }

            return {
                supported: true,
                codecs: supported,
                supportedCount: supportedCount,
                totalTested: codecs.length
            };

        } catch (error) {
            return {
                supported: false,
                error: error.message
            };
        }
    }

    /**
     * Test Audio element capabilities
     * @private
     */
    _testAudioElementCapabilities() {
        try {
            const audio = new Audio();
            
            return {
                crossOrigin: 'crossOrigin' in audio,
                preload: 'preload' in audio,
                autoplay: 'autoplay' in audio,
                controls: 'controls' in audio,
                loop: 'loop' in audio,
                muted: 'muted' in audio,
                volume: 'volume' in audio,
                playbackRate: 'playbackRate' in audio,
                duration: 'duration' in audio,
                currentTime: 'currentTime' in audio,
                paused: 'paused' in audio,
                ended: 'ended' in audio,
                seeking: 'seeking' in audio,
                networkState: 'networkState' in audio,
                readyState: 'readyState' in audio,
                buffered: 'buffered' in audio,
                seekable: 'seekable' in audio,
                played: 'played' in audio,
                defaultMuted: 'defaultMuted' in audio,
                defaultPlaybackRate: 'defaultPlaybackRate' in audio,
                mozHasAudio: 'mozHasAudio' in audio,
                webkitAudioDecodedByteCount: 'webkitAudioDecodedByteCount' in audio,
                captureStream: 'captureStream' in audio,
                setSinkId: 'setSinkId' in audio
            };

        } catch (error) {
            return {
                error: error.message
            };
        }
    }

    /**
     * Analyze processing capabilities
     * @private
     */
    _analyzeProcessingCapabilities(data) {
        const analysis = {
            qualityLevel: 'standard',
            features: [],
            capabilities: {
                highQuality: false,
                multiChannel: false,
                lowLatency: false,
                modernFeatures: false
            }
        };

        // Check quality level based on sample rates
        if (data.sampleRates?.supported?.includes(192000)) {
            analysis.qualityLevel = 'audiophile';
            analysis.capabilities.highQuality = true;
            analysis.features.push('hi-res-audio');
        } else if (data.sampleRates?.supported?.includes(96000)) {
            analysis.qualityLevel = 'high-definition';
            analysis.capabilities.highQuality = true;
            analysis.features.push('hd-audio');
        }

        // Check multi-channel support
        if (data.channelConfigs?.maxChannels > 2) {
            analysis.capabilities.multiChannel = true;
            analysis.features.push('surround-sound');
        }

        // Check buffer sizes for low latency
        if (data.bufferSizes?.minSize <= 256) {
            analysis.capabilities.lowLatency = true;
            analysis.features.push('low-latency');
        }

        // Check modern features
        if (data.audioWorkletSupported?.supported) {
            analysis.capabilities.modernFeatures = true;
            analysis.features.push('audio-worklet');
        }

        if (data.offlineCapabilities?.supported) {
            analysis.features.push('offline-processing');
        }

        return analysis;
    }

    /**
     * Detect processing anomalies
     * @private
     */
    _detectProcessingAnomalies(data) {
        const anomalies = [];

        // Check for unusual sample rate support
        if (data.sampleRates?.supported?.length < 3) {
            anomalies.push({
                type: 'limited_sample_rates',
                description: 'Very limited sample rate support',
                severity: 'medium'
            });
        }

        // Check for missing common features
        if (!data.audioWorkletSupported?.supported) {
            anomalies.push({
                type: 'no_audio_worklet',
                description: 'AudioWorklet not supported',
                severity: 'low'
            });
        }

        // Check for unusual buffer size support
        if (data.bufferSizes?.supported?.length < 3) {
            anomalies.push({
                type: 'limited_buffer_sizes',
                description: 'Limited buffer size options',
                severity: 'low'
            });
        }

        return anomalies;
    }

    /**
     * Analyze codec support
     * @private
     */
    _analyzeCodecSupport(data) {
        const analysis = {
            modernBrowser: false,
            legacySupport: false,
            webSupport: 'partial',
            features: []
        };

        const htmlCodecs = data.htmlAudioCodecs || {};
        
        // Check for modern codec support
        const modernCodecs = ['opus', 'flac', 'webm-opus', 'webm-vorbis'];
        const modernSupported = modernCodecs.filter(codec => htmlCodecs[codec]?.canPlay);
        
        if (modernSupported.length >= 2) {
            analysis.modernBrowser = true;
            analysis.features.push('modern-codecs');
        }

        // Check for legacy support
        const legacyCodecs = ['mp3', 'wav'];
        const legacySupported = legacyCodecs.filter(codec => htmlCodecs[codec]?.canPlay);
        
        if (legacySupported.length >= 1) {
            analysis.legacySupport = true;
            analysis.features.push('legacy-codecs');
        }

        // Determine web support level
        const totalSupported = Object.values(htmlCodecs).filter(codec => codec.canPlay).length;
        if (totalSupported >= 7) {
            analysis.webSupport = 'excellent';
        } else if (totalSupported >= 5) {
            analysis.webSupport = 'good';
        } else if (totalSupported >= 3) {
            analysis.webSupport = 'partial';
        } else {
            analysis.webSupport = 'limited';
        }

        // Check MediaSource support
        if (data.mediaSourceCodecs?.supported) {
            analysis.features.push('media-source-extensions');
        }

        analysis.supportLevel = analysis.webSupport;

        return analysis;
    }

    /**
     * Detect codec anomalies
     * @private
     */
    _detectCodecAnomalies(data) {
        const anomalies = [];

        const htmlCodecs = data.htmlAudioCodecs || {};
        
        // Check for missing basic codecs
        if (!htmlCodecs.mp3?.canPlay) {
            anomalies.push({
                type: 'no_mp3_support',
                description: 'MP3 codec not supported',
                severity: 'high'
            });
        }

        // Check for no modern codec support
        const modernCodecs = ['opus', 'webm-opus', 'webm-vorbis'];
        const hasModernSupport = modernCodecs.some(codec => htmlCodecs[codec]?.canPlay);
        
        if (!hasModernSupport) {
            anomalies.push({
                type: 'no_modern_codecs',
                description: 'No modern audio codec support',
                severity: 'medium'
            });
        }

        // Check MediaSource availability
        if (!data.mediaSourceCodecs?.supported) {
            anomalies.push({
                type: 'no_media_source',
                description: 'MediaSource Extensions not available',
                severity: 'low'
            });
        }

        return anomalies;
    }

    /**
     * Analyze Audio Context characteristics
     * @private
     */
    _analyzeAudioContext(data) {
        const analysis = {
            audioDriver: this._detectAudioDriver(data),
            qualityClass: 'standard',
            characteristics: []
        };

        // Determine quality class
        if (data.sampleRate >= 96000) {
            analysis.qualityClass = 'high-definition';
            analysis.characteristics.push('hi-res-capable');
        } else if (data.sampleRate >= 48000) {
            analysis.qualityClass = 'cd-quality';
            analysis.characteristics.push('cd-quality');
        }

        // Check multi-channel support
        if (data.maxChannelCount > 2) {
            analysis.characteristics.push('multi-channel');
        }

        // Check for low latency
        if (data.baseLatency && data.baseLatency < 0.01) {
            analysis.characteristics.push('low-latency');
        }

        return analysis;
    }

    /**
     * Detect Audio Context anomalies
     * @private
     */
    _detectAudioContextAnomalies(data) {
        const anomalies = [];

        // Check for unusual sample rates
        if (data.sampleRate && ![44100, 48000, 96000, 192000].includes(data.sampleRate)) {
            anomalies.push({
                type: 'unusual_sample_rate',
                description: `Unusual sample rate: ${data.sampleRate}Hz`,
                severity: 'low'
            });
        }

        // Check for suspended context
        if (data.state === 'suspended') {
            anomalies.push({
                type: 'suspended_context',
                description: 'Audio context is suspended',
                severity: 'medium'
            });
        }

        // Check for missing base latency
        if (data.baseLatency === null || data.baseLatency === undefined) {
            anomalies.push({
                type: 'no_base_latency',
                description: 'Base latency information not available',
                severity: 'low'
            });
        }

        return anomalies;
    }

    /**
     * Test WebRTC audio codec support with SDP parsing
     * @private
     */
    async _testWebRTCCodecs() {
        if (!window.RTCPeerConnection) {
            return { supported: false, reason: 'WebRTC not available' };
        }

        try {
            const pc = new RTCPeerConnection({
                iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
            });
            
            const transceiver = pc.addTransceiver('audio', {
                direction: 'sendrecv'
            });

            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            
            const sdp = offer.sdp;
            const codecs = this._parseAudioCodecsFromSDP(sdp);
            
            let codecPreferences = null;
            if (transceiver.getCodecPreferences) {
                codecPreferences = transceiver.getCodecPreferences();
            }
            
            pc.close();
            
            return {
                supported: true,
                codecs: codecs,
                codecPreferences: codecPreferences,
                sdpFingerprint: this._generateSDPFingerprint(sdp)
            };

        } catch (error) {
            return { supported: false, error: error.message };
        }
    }

    /**
     * Parse audio codecs from SDP
     * @private
     */
    _parseAudioCodecsFromSDP(sdp) {
        const codecs = {};
        const lines = sdp.split('\n');
        const rtpmapRegex = /^a=rtpmap:(\d+)\s+(\S+)\/(\d+)(?:\/(\d+))?/;
        
        lines.forEach(line => {
            const match = line.match(rtpmapRegex);
            if (match) {
                const [, payloadType, codecName, clockRate, channels] = match;
                codecs[codecName.toLowerCase()] = {
                    name: codecName,
                    clockRate: parseInt(clockRate),
                    channels: channels ? parseInt(channels) : 1,
                    payloadType: parseInt(payloadType),
                    supported: true
                };
            }
        });
        
        return codecs;
    }

    /**
     * Generate SDP fingerprint for unique identification
     * @private
     */
    _generateSDPFingerprint(sdp) {
        // Extract stable SDP characteristics that don't change between sessions
        const fingerprint = {
            audioCodecOrder: [],
            rtcpFeatures: [],
            audioExtensions: []
        };
        
        const lines = sdp.split('\n');
        
        lines.forEach(line => {
            // Extract audio codec order
            if (line.startsWith('m=audio')) {
                const parts = line.split(' ');
                fingerprint.audioCodecOrder = parts.slice(3);
            }
            
            // Extract RTCP features
            if (line.includes('rtcp-fb')) {
                fingerprint.rtcpFeatures.push(line.split(':')[1]?.trim());
            }
            
            // Extract audio extensions
            if (line.startsWith('a=extmap') && lines.indexOf(line) > lines.findIndex(l => l.startsWith('m=audio'))) {
                const extMatch = line.match(/a=extmap:(\d+)\s+(\S+)/);
                if (extMatch) {
                    fingerprint.audioExtensions.push(extMatch[2]);
                }
            }
        });
        
        return fingerprint;
    }

    /**
     * Detect audio driver type based on comprehensive audio signatures
     * @private
     */
    _detectAudioDriver(audioData) {
        const signatures = {
            realtek: {
                sampleRates: [44100, 48000, 96000, 192000],
                channelPatterns: [2, 4, 6, 8],
                characteristics: ['high-definition', 'multi-channel']
            },
            nvidia: {
                sampleRates: [48000, 96000, 192000],
                channelPatterns: [2, 6, 8],
                characteristics: ['hdmi-audio', 'high-sample-rate']
            },
            intel: {
                sampleRates: [44100, 48000],
                channelPatterns: [2],
                characteristics: ['integrated', 'standard']
            },
            creative: {
                sampleRates: [44100, 48000, 96000],
                channelPatterns: [2, 4, 6],
                characteristics: ['gaming-audio', 'eax-support']
            },
            usb_audio: {
                sampleRates: [44100, 48000, 88200, 96000],
                channelPatterns: [2, 4],
                characteristics: ['external', 'variable-latency']
            },
            apple: {
                sampleRates: [44100, 48000, 88200, 96000],
                channelPatterns: [2],
                characteristics: ['core-audio', 'low-latency']
            }
        };
        
        // Calculate signature match scores
        const scores = {};
        
        for (const [driver, signature] of Object.entries(signatures)) {
            let score = 0;
            
            // Check sample rate match
            if (signature.sampleRates.includes(audioData.sampleRate)) {
                score += 3;
            }
            
            // Check channel configuration match
            if (signature.channelPatterns.includes(audioData.maxChannelCount)) {
                score += 2;
            }
            
            // Check for specific audio features
            if (audioData.audioFingerprint) {
                // Analyze frequency response patterns
                const frequencyPattern = this._analyzeFrequencyPattern(audioData.audioFingerprint);
                
                // Different drivers have different frequency response characteristics
                if (driver === 'realtek' && frequencyPattern.balanced) score += 2;
                if (driver === 'creative' && frequencyPattern.enhancedBass) score += 2;
                if (driver === 'apple' && frequencyPattern.flat) score += 2;
            }
            
            // Check latency patterns
            if (audioData.baseLatency) {
                if (driver === 'apple' && audioData.baseLatency < 0.01) score += 1;
                if (driver === 'usb_audio' && audioData.baseLatency > 0.02) score += 1;
            }
            
            scores[driver] = score;
        }
        
        // Find best match
        const bestMatch = Object.entries(scores).reduce((a, b) => 
            scores[a[0]] > scores[b[0]] ? a : b
        );
        
        // Return driver info
        return {
            detected: bestMatch[0],
            scores: scores,
            characteristics: this._getDriverCharacteristics(bestMatch[0], audioData)
        };
    }

    /**
     * Analyze frequency pattern from audio fingerprint
     * @private
     */
    _analyzeFrequencyPattern(fingerprint) {
        if (!fingerprint.frequencyData) {
            return { unknown: true };
        }
        
        const freqData = fingerprint.frequencyData;
        let dataArray;
        
        try {
            if (typeof freqData === 'string') {
                dataArray = freqData.split(',').map(Number);
            } else if (Array.isArray(freqData)) {
                dataArray = freqData;
            } else {
                return { unknown: true };
            }
        } catch (error) {
            return { unknown: true };
        }
        
        if (dataArray.length === 0) {
            return { unknown: true };
        }
        
        // Analyze frequency distribution
        const bassRange = dataArray.slice(0, Math.floor(dataArray.length * 0.1));
        const midRange = dataArray.slice(Math.floor(dataArray.length * 0.1), Math.floor(dataArray.length * 0.5));
        const trebleRange = dataArray.slice(Math.floor(dataArray.length * 0.5));
        
        const avgBass = bassRange.reduce((a, b) => a + b, 0) / bassRange.length || 0;
        const avgMid = midRange.reduce((a, b) => a + b, 0) / midRange.length || 0;
        const avgTreble = trebleRange.reduce((a, b) => a + b, 0) / trebleRange.length || 0;
        
        return {
            balanced: Math.abs(avgBass - avgMid) < 10 && Math.abs(avgMid - avgTreble) < 10,
            enhancedBass: avgBass > avgMid * 1.2,
            flat: Math.abs(avgBass - avgMid) < 5 && Math.abs(avgMid - avgTreble) < 5,
            vShaped: avgBass > avgMid && avgTreble > avgMid
        };
    }

    /**
     * Get detailed driver characteristics
     * @private
     */
    _getDriverCharacteristics(driver, audioData) {
        const characteristics = {
            vendor: driver,
            type: 'unknown',
            quality: 'standard',
            features: []
        };
        
        // Determine type based on driver and configuration
        if (driver === 'realtek' || driver === 'intel') {
            characteristics.type = 'integrated';
        } else if (driver === 'usb_audio') {
            characteristics.type = 'external';
        } else if (driver === 'nvidia') {
            characteristics.type = 'hdmi';
        } else if (driver === 'creative') {
            characteristics.type = 'discrete';
        }
        
        // Determine quality based on capabilities
        if (audioData.sampleRate >= 96000) {
            characteristics.quality = 'high-definition';
        } else if (audioData.sampleRate >= 48000 && audioData.maxChannelCount > 2) {
            characteristics.quality = 'enhanced';
        }
        
        // Add detected features
        if (audioData.maxChannelCount > 2) {
            characteristics.features.push('multi-channel');
        }
        if (audioData.sampleRate >= 96000) {
            characteristics.features.push('hi-res-audio');
        }
        if (audioData.audioWorkletSupported) {
            characteristics.features.push('low-latency-processing');
        }
        
        return characteristics;
    }

    /**
     * Generate unique audio fingerprint using oscillators and processing
     * @private
     */
    async _generateAudioFingerprint(audioContext, delay = 300) {
        try {
            const fingerprint = {};
            
            const oscillator = audioContext.createOscillator();
            const analyser = audioContext.createAnalyser();
            const gainNode = audioContext.createGain();
    
            // Optional compressor/filter logic (your existing code)
            const compressor = audioContext.createDynamicsCompressor();
            const filter = audioContext.createBiquadFilter();
    
            oscillator.type = 'triangle';
            oscillator.frequency.value = 1000;
            analyser.fftSize = 2048;
            analyser.smoothingTimeConstant = 0;
    
            gainNode.gain.value = 0; // mute output
    
            // Connect nodes
            oscillator.connect(filter);
            filter.connect(compressor);
            compressor.connect(analyser);
            analyser.connect(gainNode);
            gainNode.connect(audioContext.destination);
    
            oscillator.start(0);
    
            return new Promise((resolve) => {
                setTimeout(() => {
                    const frequencyData = new Float32Array(analyser.frequencyBinCount);
                    analyser.getFloatFrequencyData(frequencyData);
    
                    const timeDomainData = new Float32Array(analyser.fftSize);
                    analyser.getFloatTimeDomainData(timeDomainData);
    
                    fingerprint.frequencyData = this._calculateFrequencySignature(frequencyData);
                    fingerprint.timeDomainData = this._calculateTimeDomainSignature(timeDomainData);
                    fingerprint.dynamicsSignature = this._calculateDynamicsSignature(compressor);
                    fingerprint.filterSignature = this._calculateFilterSignature(filter);

    
                    oscillator.stop();
                    oscillator.disconnect();
                    filter.disconnect();
                    compressor.disconnect();
                    analyser.disconnect();
                    gainNode.disconnect();
    
                    resolve(fingerprint);
                }, delay); // wait more time than before
            });
        } catch (error) {
            return {
                error: error.message,
                fallback: this._generateFallbackFingerprint(audioContext)
            };
        }
    }
    

    /**
     * Calculate frequency signature from frequency data
     * @private
     */
    _calculateFrequencySignature(frequencyData) {
        // Extract key frequency characteristics
        const validData = frequencyData.filter(v => v !== -Infinity && !isNaN(v));
        
        if (validData.length === 0) {
            return 'no-frequency-data';
        }
        
        // Calculate statistical measures
        const mean = validData.reduce((a, b) => a + b, 0) / validData.length;
        const variance = validData.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / validData.length;
        const peaks = this._findPeaks(validData);
        
        // Create signature - return as string for WebFingerprinter compatibility
        const signature = {
            mean: mean.toFixed(4),
            variance: variance.toFixed(4),
            peakCount: peaks.length,
            peakPositions: peaks.slice(0, 5).map(p => p.position),
            spectralCentroid: this._calculateSpectralCentroid(validData).toFixed(4)
        };
        
        return JSON.stringify(signature);
    }

    /**
     * Calculate time domain signature
     * @private
     */
    _calculateTimeDomainSignature(timeDomainData) {
        const validData = timeDomainData.filter(v => !isNaN(v));
        
        if (validData.length === 0) {
            return 'no-time-data';
        }
        
        // Calculate zero crossing rate
        let zeroCrossings = 0;
        for (let i = 1; i < validData.length; i++) {
            if ((validData[i] >= 0) !== (validData[i - 1] >= 0)) {
                zeroCrossings++;
            }
        }
        
        // Calculate RMS
        const rms = Math.sqrt(validData.reduce((a, b) => a + b * b, 0) / validData.length);
        
        return {
            zeroCrossingRate: (zeroCrossings / validData.length).toFixed(4),
            rms: rms.toFixed(6),
            crestFactor: (Math.max(...validData.map(Math.abs)) / rms).toFixed(4)
        };
    }

    /**
     * Calculate dynamics compressor signature
     * @private
     */
    _calculateDynamicsSignature(compressor) {
        return {
            reduction: compressor.reduction,
            threshold: compressor.threshold.value,
            knee: compressor.knee.value,
            ratio: compressor.ratio.value,
            attack: compressor.attack.value,
            release: compressor.release.value
        };
    }

    /**
     * Calculate filter signature
     * @private
     */
    _calculateFilterSignature(filter) {
        // Get frequency response
        const frequencyHz = new Float32Array([125, 250, 500, 1000, 2000, 4000, 8000, 16000]);
        const magResponse = new Float32Array(frequencyHz.length);
        const phaseResponse = new Float32Array(frequencyHz.length);
        
        filter.getFrequencyResponse(frequencyHz, magResponse, phaseResponse);
        
        return {
            type: filter.type,
            frequency: filter.frequency.value,
            Q: filter.Q.value,
            gain: filter.gain.value,
            magnitudeResponse: Array.from(magResponse).map(v => v.toFixed(4)),
            phaseResponse: Array.from(phaseResponse).map(v => v.toFixed(4))
        };
    }

    /**
     * Find peaks in frequency data
     * @private
     */
    _findPeaks(data, threshold = -30) {
        const peaks = [];
        
        for (let i = 1; i < data.length - 1; i++) {
            if (data[i] > threshold && 
                data[i] > data[i - 1] && 
                data[i] > data[i + 1]) {
                peaks.push({
                    position: i,
                    value: data[i]
                });
            }
        }
        
        return peaks.sort((a, b) => b.value - a.value);
    }

    /**
     * Calculate spectral centroid
     * @private
     */
    _calculateSpectralCentroid(frequencyData) {
        let weightedSum = 0;
        let magnitudeSum = 0;
        
        for (let i = 0; i < frequencyData.length; i++) {
            const magnitude = Math.pow(10, frequencyData[i] / 20);
            weightedSum += i * magnitude;
            magnitudeSum += magnitude;
        }
        
        return magnitudeSum > 0 ? weightedSum / magnitudeSum : 0;
    }

    /**
     * Generate fallback fingerprint if main method fails
     * @private
     */
    _generateFallbackFingerprint(audioContext) {
        return {
            sampleRate: audioContext.sampleRate,
            baseLatency: audioContext.baseLatency || null,
            outputLatency: audioContext.outputLatency || null,
            state: audioContext.state,
            simple: true,
            frequencyData: 'fallback-fingerprint'
        };
    }

    /**
     * Error result helper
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

export default AudioTechniques;