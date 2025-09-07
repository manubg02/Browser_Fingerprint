/**
 * WebFingerprinter - Privacy-First Browser Fingerprinting System
 * Academic Research Project - TFG (Final Degree Project)
 *
 * Main orchestrator class that coordinates all fingerprinting techniques
 * while maintaining strict privacy standards through SHA-256 hashing.
 *
 * @version 5.7.0 - Added Service Worker Fingerprinting
 * @author Research Project
 */
import BasicTechniques from './techniques/basic.js';
import HardwareTechniques from './techniques/hardware.js';
import RenderingTechniques from './techniques/rendering.js';
import AudioTechniques from './techniques/audio.js';
import NetworkTechniques from './techniques/network.js';
import PluginTechniques from './techniques/plugins.js';
import ExtensionTechniques from './techniques/extension.js';
import PerformanceTechniques from './techniques/performance.js';
import {
  hashData,
  hashString,
  generateFingerprint as generateFingerprintHash
} from './utils.js';

class WebFingerprinter {
  constructor(config = {}) {
    this.config = {
      targetBrowser: 'Chrome',
      ...config
    };
    
    this.basicTechniques = new BasicTechniques();
    this.hardwareTechniques = new HardwareTechniques();
    this.renderingTechniques = new RenderingTechniques();
    this.audioTechniques = new AudioTechniques();
    this.networkTechniques = new NetworkTechniques();
    this.pluginTechniques = new PluginTechniques();
    this.extensionTechniques = new ExtensionTechniques();
    this.performanceTechniques = new PerformanceTechniques();
    
    this.startTime = null;
    this.executionStats = {
      techniquesExecuted: 0,
      techniquesSuccessful: 0,
      errors: 0,
      executionTime: 0
    };
  }

  /**
   * Show progress alert for extension detection
   * @private
   */
  showExtensionProgressAlert() {
    if (typeof window === 'undefined') return;
    
    const modal = document.createElement('div');
    modal.id = 'extension-progress-modal';
    modal.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.7);
      z-index: 10000;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    `;
    
    modal.innerHTML = `
      <div style="
        background: white;
        padding: 30px;
        border-radius: 12px;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
        max-width: 400px;
        text-align: center;
        border: 2px solid #007bff;
      ">
        <h3 style="margin: 0 0 15px 0; color: #333; font-size: 18px;">
          🧩 Extension Detection
        </h3>
        <p style="margin: 0 0 20px 0; color: #666; font-size: 14px;">
          Scanning for installed Chrome extensions...<br>
          This may take ~30 seconds
        </p>
        <div id="extension-progress-bar" style="
          width: 100%;
          height: 20px;
          background: #f0f0f0;
          border-radius: 10px;
          overflow: hidden;
          margin-bottom: 15px;
        ">
          <div id="extension-progress-fill" style="
            width: 0%;
            height: 100%;
            background: linear-gradient(90deg, #007bff, #0056b3);
            transition: width 0.3s ease;
            border-radius: 10px;
          "></div>
        </div>
        <div id="extension-progress-text" style="
          font-size: 12px;
          color: #888;
          margin: 0;
        ">Starting...</div>
      </div>
    `;
    
    document.body.appendChild(modal);
    
    this.extensionTechniques.setProgressCallback((progress) => {
      const progressFill = document.getElementById('extension-progress-fill');
      const progressText = document.getElementById('extension-progress-text');
      
      if (progressFill && progressText) {
        progressFill.style.width = `${progress.percentage}%`;
        progressText.textContent = `${progress.current}/${progress.total} extensions checked (${progress.detectedCount} found)`;
      }
    });
  }

  /**
   * Hide progress alert for extension detection
   * @private
   */
  hideExtensionProgressAlert() {
    if (typeof window === 'undefined') return;
    
    const modal = document.getElementById('extension-progress-modal');
    if (modal) {
      modal.style.opacity = '0';
      modal.style.transition = 'opacity 0.3s ease';
      
      setTimeout(() => {
        if (modal.parentNode) {
          modal.parentNode.removeChild(modal);
        }
      }, 300);
    }
    
    if (this.extensionTechniques) {
      this.extensionTechniques.setProgressCallback(null);
    }
  }

  /**
   * Execute extension fingerprinting techniques
   * @returns {Promise<Object>} Hashed extension technique data
   */
  async executeExtensionTechniques() {
    try {
      if (this.cachedExtensionData) {
        return this.cachedExtensionData;
      }
      
      this.showExtensionProgressAlert();
      
      const extensionData = await this.extensionTechniques.getExtensionFingerprint();
      
      this.hideExtensionProgressAlert();
      
      const hashedData = {
        technique: 'extensions',
        detectedExtensionsMap: extensionData.detectedExtensionsMap || {},
        detectedCount: extensionData.detectedCount || 0,
        totalChecked: extensionData.totalExtensionsChecked || 0,
        hash: await hashString(
          JSON.stringify({
            detectedExtensionsMap: extensionData.detectedExtensionsMap || {},
            detectedCount: extensionData.detectedCount || 0
          })
        )
      };

      this.executionStats.techniquesExecuted += 1;
      this.executionStats.techniquesSuccessful += 1;

      
      this.cachedExtensionData = hashedData;
      
      return hashedData;

    } catch (error) {
      console.error('Extension techniques execution error:', error);
      this.executionStats.errors++;
      
      return {
        technique: 'extensions',
        hash: await hashString('extensions_error'),
        extensions: {
          technique: 'extensions',
          hash: await hashString('{}'),
          detectedExtensionsMap: {},
          detectedCount: 0,
          totalChecked: 0,
          error: error.message
        }
      };
    }
  }

  /**
   * Execute performance fingerprinting techniques
   * @returns {Promise<Object>} Hashed performance technique data
   */
  async executePerformanceTechniques() {
    try {
      
      const wasmData = await this.performanceTechniques.getWebAssemblyFingerprint();
      const intersectionData = await this.performanceTechniques.getIntersectionObserverFingerprint();
      
      const stableWasmData = { ...wasmData };
      delete stableWasmData.performanceSignature;
      delete stableWasmData.basicArithmetic;
      
      const stableIntersectionData = { ...intersectionData };
      delete stableIntersectionData.basicTiming;

      const hashedData = {
        technique: 'performance',
        hash: await hashString('performance'),
        webAssemblyFingerprint: {
          technique: 'webAssemblyFingerprint',
          hash: await hashData(stableWasmData), // Use stable data without variable parameters
          memoryOperations: {
            technique: 'wasmMemoryOperations',
            hash: await hashString(JSON.stringify({
              compileTime: Math.round(wasmData.memoryOperations?.compileTime || 0),
              executionTime: Math.round(wasmData.memoryOperations?.executionTime || 0),
              bytesPerMs: wasmData.memoryOperations?.bytesPerMs || 0
            })),
          },
          featureSupport: {
            technique: 'wasmFeatureSupport',
            hash: await hashString(JSON.stringify(wasmData.featureSupport?.features || {})),
          },
          engineFingerprint: {
            technique: 'wasmEngineFingerprint',
            hash: await hashString(JSON.stringify({
              errorSignature: wasmData.engineFingerprint?.errorSignature || null,
              hasV8Experimental: wasmData.featureSupport?.features?.v8Experimental || false,
              hasExceptionHandling: wasmData.featureSupport?.features?.exceptionHandling || false,
              hasThreads: wasmData.featureSupport?.features?.threads || false,
              hasSIMD: wasmData.featureSupport?.features?.simd || false,
              supportedFeatureCount: wasmData.featureSupport?.supportedCount || 0
            })),
          }
        },
        intersectionObserverFingerprint: {
          technique: 'intersectionObserverFingerprint',
          hash: await hashData(stableIntersectionData), // Use stable data without variable parameters
          behaviorSignature: {
            technique: 'intersectionBehaviorSignature',
            hash: await hashString(JSON.stringify(intersectionData.behaviorSignature || {})),
          },
          engineBehavior: {
            technique: 'intersectionEngineBehavior',
            hash: await hashString(JSON.stringify({
              supportLevel: 'intersection_observer_supported',
              apiAvailable: !!intersectionData.available,
              basicSupport: !!intersectionData.supported
            })),
          }
        }
      };
      
      hashedData.hash = await hashData(hashedData);
      this.executionStats.techniquesExecuted += 2;
      this.executionStats.techniquesSuccessful += (wasmData.available ? 1 : 0) + (intersectionData.available ? 1 : 0);

      return hashedData;

    } catch (error) {
      console.error('Performance techniques execution error:', error);
      this.executionStats.errors++;
      
      return {
        technique: 'performance',
        hash: await hashString('performance_error'),
        webAssemblyFingerprint: {
          technique: 'webAssemblyFingerprint',
          hash: await hashString('wasm_error'),
          error: error.message
        },
        intersectionObserverFingerprint: {
          technique: 'intersectionObserverFingerprint',
          hash: await hashString('intersection_error'),
          error: error.message
        }
      };
    }
  }

  /**
   * Execute network fingerprinting techniques
   * @returns {Promise<Object>} Hashed network technique data
   */
  async executeNetworkTechniques() {
    try {
      const webrtcData = await this.networkTechniques.getWebRTCFingerprint();
      const connectionData = this.networkTechniques.getConnectionInfo();
      const serviceWorkerData = await this.networkTechniques.getServiceWorkerFingerprint();
      const hashedData = {
        technique: 'network',
        hash: await hashString('network'),
        webrtc: {
          technique: 'webrtc',
          hash: await hashString(
            JSON.stringify({
              candidateCount: webrtcData.candidateCount || 0,
              localIPCount: webrtcData.localIPCount || 0,
              candidateTypes: webrtcData.candidateTypes || [],
              protocols: webrtcData.protocols || [],
              natType: webrtcData.analysis?.natType || 'unknown'
            })
          ),
          candidates: {
            technique: 'webrtcCandidates',
            hash: await hashString(String(webrtcData.candidateCount || 0)),
          },
          network: {
            technique: 'webrtcNetwork',
            hash: await hashString(
              `${webrtcData.analysis?.connectionType || 'unknown'}_${webrtcData.analysis?.networkTopology || 'unknown'}`
            ),
          },
          mediaDevices: {
            technique: 'webrtcMediaDevices',
            hash: await hashString(
              JSON.stringify({
                audio: webrtcData.mediaDevices?.audioInput || 0,
                video: webrtcData.mediaDevices?.videoInput || 0
              })
            ),
          }
        },
        connection: {
          technique: 'connection',
          hash: await hashString(
            JSON.stringify({
              effectiveType: connectionData.effectiveType || 'unknown',
              type: connectionData.type || 'unknown',
              saveData: connectionData.saveData || false
            })
          ),
          networkType: {
            technique: 'connectionType',
            hash: await hashString(
              `${connectionData.effectiveType || 'unknown'}_${connectionData.type || 'unknown'}`
            ),
          },
          quality: {
            technique: 'connectionQuality',
            hash: await hashString(
              connectionData.analysis?.connectionQuality || 'unknown'
            ),
          }
        },
        serviceWorker: {
          technique: 'serviceWorker',
          hash: await hashData(serviceWorkerData),
          capabilities: {
            technique: 'serviceWorkerCapabilities',
            hash: await hashString(JSON.stringify({
              push_manager: serviceWorkerData.capabilities?.push_manager || false,
              notification_api: serviceWorkerData.capabilities?.notification_api || false,
              cache_api: serviceWorkerData.capabilities?.cache_api || false,
              background_fetch: serviceWorkerData.capabilities?.background_fetch || false,
              web_share: serviceWorkerData.capabilities?.web_share || false
            })),
          },
          usagePatterns: {
            technique: 'serviceWorkerUsage',
            hash: await hashString(JSON.stringify({
              registrations: serviceWorkerData.usage_patterns?.existing_registrations || 0,
              has_active: serviceWorkerData.usage_patterns?.has_active_registrations || false,
              likely_pwa_user: serviceWorkerData.usage_patterns?.likely_pwa_user || false
            })),
          },
          registrationBehavior: {
            technique: 'serviceWorkerRegistration',
            hash: await hashString(JSON.stringify({
              can_register: serviceWorkerData.registration_behavior?.can_register || false,
              registration_time_range: serviceWorkerData.registration_behavior?.registration_time ? 
                Math.floor(serviceWorkerData.registration_behavior.registration_time / 10) * 10 : -1, // Round to 10ms ranges
              supports_scope: serviceWorkerData.registration_behavior?.supports_scope || false,
              enterprise_restricted: serviceWorkerData.registration_behavior?.likely_enterprise_restricted || false
            })),
          }
        }
      };
      const networkTechniqueHashes = [
        hashedData.webrtc.hash,
        hashedData.connection.hash,
        hashedData.serviceWorker.hash
      ]
        .sort()
        .join(',');
      hashedData.hash = await hashString(networkTechniqueHashes);
      this.executionStats.techniquesExecuted += 3;
      this.executionStats.techniquesSuccessful += (webrtcData.available ? 1 : 0) + 
                                                   (connectionData.available ? 1 : 0) + 
                                                   (serviceWorkerData.available ? 1 : 0);
      return hashedData;
    } catch (error) {
      console.error('Network techniques execution error:', error);
      this.executionStats.errors++;
      throw error;
    }
  }

  /**
   * Execute audio fingerprinting techniques
   * @returns {Promise<Object>} Hashed audio technique data
   */
  async executeAudioTechniques() {
    try {
      const userAgentData = this.basicTechniques.getUserAgent();
      const osName = userAgentData?.analysis?.os?.name || "unknown";
      let audioContextData, audioProcessingData, audioCodecsData;
      if (osName !== "Linux" && osName !== "Windows"){
        audioContextData = this.audioTechniques.getAudioContextFingerprint(); 
        audioProcessingData = this.audioTechniques.getAudioProcessingCapabilities();
        audioCodecsData = this.audioTechniques.getAudioCodecSupport();
      }else{
        audioContextData = await this.audioTechniques.getAudioContextFingerprint(); 
        audioProcessingData = this.audioTechniques.getAudioProcessingCapabilities();
        audioCodecsData = await this.audioTechniques.getAudioCodecSupport();
      }
      
      const hashedData = {
        technique: 'audio',
        hash: await hashString('audio'),
        audioContext: {
          technique: 'audioContext',
          hash: await hashString(audioContextData.audioFingerprint?.frequencyData || ''),
          sampleRate: {
            technique: 'audioSampleRate',
            hash: await hashString(String(audioContextData.sampleRate || 0)),
          },
          channelConfig: {
            technique: 'audioChannelConfig',
            hash: await hashString(`${audioContextData.maxChannelCount || 0}_${audioContextData.channelCountMode || 'default'}`),
          },
          contextState: {
            technique: 'audioContextState',
            hash: await hashString(audioContextData.state || 'unknown'),
          }
        },
        audioProcessing: {
          technique: 'audioProcessing',
          hash: await hashString(
            JSON.stringify({
              sampleRates: audioProcessingData.sampleRates?.supported?.sort() || [],
              bufferSizes: audioProcessingData.bufferSizes?.supported?.sort() || [],
              audioWorklet: audioProcessingData.audioWorkletSupported || false
            })
          ),
          sampleRateSupport: {
            technique: 'audioSampleRateSupport',
            hash: await hashString((audioProcessingData.sampleRates?.supported || []).sort().join(',')),
          },
          bufferSupport: {
            technique: 'audioBufferSupport',
            hash: await hashString((audioProcessingData.bufferSizes?.supported || []).sort().join(',')),
          },
          modernFeatures: {
            technique: 'audioModernFeatures',
            hash: await hashString(
              `${audioProcessingData.audioWorkletSupported || false}_${audioProcessingData.offlineCapabilities?.supported || false}`
            ),
          }
        },
        audioCodecs: {
          technique: 'audioCodecs',
          hash: await hashString(
            JSON.stringify(
              Object.entries(audioCodecsData.htmlAudioCodecs || {})
                .filter(([_, codec]) => codec.canPlay)
                .map(([name]) => name)
                .sort()
            )
          ),
          htmlCodecs: {
            technique: 'htmlAudioCodecs',
            hash: await hashString(
              Object.entries(audioCodecsData.htmlAudioCodecs || {})
                .filter(([_, codec]) => codec.canPlay)
                .map(([name]) => name)
                .sort()
                .join(',')
            ),
          },
          modernCodecs: {
            technique: 'modernAudioCodecs',
            hash: await hashString(
              ['opus', 'flac', 'webm-opus', 'webm-vorbis']
                .filter(codec => audioCodecsData.htmlAudioCodecs?.[codec]?.canPlay)
                .join(',')
            ),
          },
          mediaSourceSupport: {
            technique: 'mediaSourceAudio',
            hash: await hashString(String(audioCodecsData.mediaSourceCodecs?.supported || false)),
          }
        }
      };
      const audioTechniqueHashes = [
        hashedData.audioContext.hash,
        hashedData.audioProcessing.hash,
        hashedData.audioCodecs.hash
      ]
        .sort()
        .join(',');
      hashedData.hash = await hashString(audioTechniqueHashes);
      this.executionStats.techniquesExecuted += 3;
      this.executionStats.techniquesSuccessful += 3;
      return hashedData;
    } catch (error) {
      console.error('Audio techniques execution error:', error);
      this.executionStats.errors++;
      throw error;
    }
  }

  /**
   * Execute all fingerprinting techniques and generate complete fingerprint
   * @returns {Promise<Object>} Complete hashed fingerprint data
   */
  async generateFingerprint() {
    this.startTime = performance.now();
    
    try {
      const basicData = await this.executeBasicTechniques();
      const hardwareData = await this.executeHardwareTechniques();
      const renderingData = await this.executeRenderingTechniques();
      const audioData = await this.executeAudioTechniques();
      const networkData = await this.executeNetworkTechniques();
      const pluginData = await this.executePluginTechniques();
      const extensionData = await this.executeExtensionTechniques();
      const performanceData = await this.executePerformanceTechniques();

      const techniques = {
        basic: basicData,
        hardware: hardwareData,
        rendering: renderingData,
        audio: audioData,
        network: networkData,
        plugins: pluginData,
        extensions: extensionData,
        performance: performanceData
      };

      const fingerprintHash = await this.generateOverallFingerprint(techniques);

      return {
        fingerprint: fingerprintHash,
        techniques,
        metadata: this.generateMetadata(),
        timestamp: Date.now()
      };
    } catch (error) {
      console.error('WebFingerprinter execution error:', error);
      this.executionStats.errors++;
      throw error;
    }
  }

  /**
   * Execute basic fingerprinting techniques
   * @returns {Promise<Object>} Hashed basic technique data
   */
  async executeBasicTechniques() {
    try {
      const userAgentData = this.basicTechniques.getUserAgent();
      const platformData = this.basicTechniques.getPlatform();
      const languagesData = this.basicTechniques.getLanguages();
      const timezoneData = this.basicTechniques.getTimezone();
      const hashedData = {
        technique: 'basic',
        hash: await hashString('basic'),
        userAgent: {
          technique: 'userAgent',
          hash: await hashString(userAgentData.raw || ''),
          browser: {
            technique: 'browser',
            hash: await hashString(userAgentData.analysis?.browser?.name || 'unknown')
          },
          os: {
            technique: 'os',
            hash: await hashString(
              `${userAgentData.analysis?.os?.name || 'unknown'} ${userAgentData.analysis?.os?.version || ''}`.trim()
            )
          },
          version: {
            technique: 'browserVersion',
            hash: await hashString(userAgentData.analysis?.browser?.version || 'unknown')
          }
        },
        platform: {
          technique: 'platform',
          hash: await hashString(platformData.raw || '')
        },
        languages: {
          technique: 'languages',
          hash: await hashString(
            JSON.stringify([languagesData.primary, ...(languagesData.languages || [])].filter(Boolean).sort())
          ),
          primary: {
            technique: 'primaryLanguage',
            hash: await hashString(languagesData.primary || 'unknown')
          },
          count: {
            technique: 'languageCount',
            hash: await hashString(String(languagesData.count ?? 0))
          }
        },
        timezone: {
          technique: 'timezone',
          hash: await hashString(timezoneData.timezone || ''),
          offset: {
            technique: 'timezoneOffset',
            hash: await hashString(String(timezoneData.offset ?? 0))
          }
        }
      };
      const basicTechniqueHashes = [
        hashedData.userAgent.hash,
        hashedData.platform.hash,
        hashedData.languages.hash,
        hashedData.timezone.hash
      ]
        .sort()
        .join(',');
      hashedData.hash = await hashString(basicTechniqueHashes);
      this.executionStats.techniquesExecuted += 4;
      this.executionStats.techniquesSuccessful += 4;
      return hashedData;
    } catch (error) {
      console.error('Basic techniques execution error:', error);
      this.executionStats.errors++;
      throw error;
    }
  }

  /**
   * Execute hardware fingerprinting techniques
   * @returns {Promise<Object>} Hashed hardware technique data
   */
  async executeHardwareTechniques() {
    try {
      const screenData = this.hardwareTechniques.getScreenInfo();
      const hardwareData = this.hardwareTechniques.getHardwareInfo();
      const touchData = this.hardwareTechniques.getTouchSupport();
      const browserStateData = this.hardwareTechniques.getBrowserState();
      const keyboardData = this.hardwareTechniques.getKeyboardLayout();
      const hashedData = {
        technique: 'hardware',
        hash: await hashString('hardware'),
        screenInfo: {
          technique: 'screenInfo',
          hash: await hashData(screenData),
          resolution: {
            technique: 'screenResolution',
            hash: await hashString(`${screenData.width || 0}x${screenData.height || 0}`)
          },
          colorDepth: {
            technique: 'colorDepth',
            hash: await hashString(String(screenData.colorDepth || 0))
          },
          pixelRatio: {
            technique: 'pixelRatio',
            hash: await hashString(String(screenData.pixelRatio || 1))
          }
        },
        hardwareInfo: {
          technique: 'hardwareInfo',
          hash: await hashData(hardwareData),
          cpu: {
            technique: 'cpuCores',
            hash: await hashString(String(hardwareData.hardwareConcurrency || 0))
          },
          memory: {
            technique: 'deviceMemory',
            hash: await hashString(String(hardwareData.deviceMemory || 0))
          }
        },
        touchSupport: {
          technique: 'touchSupport',
          hash: await hashData(touchData),
          maxPoints: {
            technique: 'maxTouchPoints',
            hash: await hashString(String(touchData.maxTouchPoints || 0))
          },
          formFactor: {
            technique: 'deviceFormFactor',
            hash: await hashString(touchData.analysis?.formFactor || 'unknown')
          }
        },
        browserState: {
          technique: 'browserState',
          hash: await hashData(browserStateData),
          cookies: {
            technique: 'cookiesEnabled',
            hash: await hashString(String(browserStateData.cookieEnabled || false))
          },
          privacy: {
            technique: 'privacyLevel',
            hash: await hashString(String(browserStateData.doNotTrack || ''))
          }
        },
        keyboardLayout: {
          technique: 'keyboardLayout',
          hash: await hashData(keyboardData),
          layout: {
            technique: 'detectedLayout',
            hash: await hashString(keyboardData.detectedLayout || 'QWERTY')
          }
        }
      };
      hashedData.hash = await hashData(hashedData);
      this.executionStats.techniquesExecuted += 5;
      this.executionStats.techniquesSuccessful += 5;
      return hashedData;
    } catch (error) {
      console.error('Hardware techniques execution error:', error);
      this.executionStats.errors++;
      throw error;
    }
  }

  /**
   * Execute rendering fingerprinting techniques
   * @returns {Promise<Object>} Hashed rendering technique data
   */
  async executeRenderingTechniques() {
    try {
      const canvasData = this.renderingTechniques.getCanvasFingerprint();
      const webglData = this.renderingTechniques.getWebGLFingerprint();
      const fontData = this.renderingTechniques.getFontDetection();
      const cssMediaData = this.renderingTechniques.getCSSMediaFingerprint();
      const hashedData = {
        technique: 'rendering',
        hash: await hashString('rendering'),
        canvasFingerprint: {
          technique: 'canvasFingerprint',
          hash: await hashData(canvasData),
          canvasHash: {
            technique: 'canvasHash',
            hash: await hashString(canvasData.rawCanvasData || canvasData.canvasHash || '')
          },
          dataLength: {
            technique: 'canvasDataLength',
            hash: await hashString(String(canvasData.dataLength || 0))
          }
        },
        webglFingerprint: {
          technique: 'webglFingerprint',
          hash: await hashData(webglData),
          gpu: {
            technique: 'gpuRenderer',
            hash: await hashString(webglData.renderer || 'unknown')
          },
          vendor: {
            technique: 'webglVendor',
            hash: await hashString(webglData.vendor || 'unknown')
          },
          extensions: {
            technique: 'webglExtensions',
            hash: await hashString((webglData.extensions || []).join(','))
          }
        },
        fontDetection: {
          technique: 'fontDetection',
          hash: await hashData(fontData),
          installedFonts: {
            technique: 'installedFonts',
            hash: await hashString((fontData.installedFonts || []).join(','))
          },
          fontCount: {
            technique: 'fontCount',
            hash: await hashString(String(fontData.fontCount || 0))
          },
          osHints: {
            technique: 'fontOSHints',
            hash: await hashString((fontData.analysis?.osHints || []).join(','))
          }
        },
        cssMediaFingerprint: {
          technique: 'cssMediaFingerprint',
          hash: await hashData(cssMediaData),
          matchedQueries: {
            technique: 'cssMediaQueries',
            hash: await hashString(
              JSON.stringify(cssMediaData.fingerprintData?.matchedQueries || [])
            )
          },
          deviceProfile: {
            technique: 'cssMediaDeviceProfile',
            hash: await hashString(cssMediaData.deviceProfile?.signature || 'unknown')
          },
          colorPreferences: {
            technique: 'cssMediaColorPreferences',
            hash: await hashString(
              JSON.stringify({
                darkMode: cssMediaData.categoryAnalysis?.colorPreferences?.darkMode || false,
                colorGamut: cssMediaData.categoryAnalysis?.colorPreferences?.colorGamut || 0
              })
            )
          },
          accessibility: {
            technique: 'cssMediaAccessibility',
            hash: await hashString(
              JSON.stringify({
                reducedMotion: cssMediaData.categoryAnalysis?.accessibility?.reducedMotion || false,
                highContrast: cssMediaData.categoryAnalysis?.accessibility?.highContrast || false,
                forcedColors: cssMediaData.categoryAnalysis?.accessibility?.forcedColors || false
              })
            )
          }
        }
      };
      hashedData.hash = await hashData(hashedData);
      this.executionStats.techniquesExecuted += 4;
      this.executionStats.techniquesSuccessful += 4;
      return hashedData;
    } catch (error) {
      console.error('Rendering techniques execution error:', error);
      this.executionStats.errors++;
      throw error;
    }
  }

  /**
   * Execute plugin fingerprinting techniques
   * @returns {Promise<Object>} Hashed plugin technique data
   */
  async executePluginTechniques() {
    try {
      const pluginData = this.pluginTechniques.getPluginFingerprint();
      const mediaPluginData = this.pluginTechniques.getMediaPluginSupport();
      const hashedData = {
        technique: 'plugins',
        hash: await hashString('plugins'),
        pluginDetection: {
          technique: 'pluginDetection',
          hash: await hashString(
            JSON.stringify({
              pluginCount: pluginData.navigatorPlugins?.count || 0,
              mimeTypeCount: pluginData.mimeTypes?.count || 0,
              activeXSupported: pluginData.activeXSupport?.supported || false,
              pluginSignatures: (pluginData.navigatorPlugins?.signatures || []).map(s => s.name).sort()
            })
          ),
          navigatorPlugins: {
            technique: 'navigatorPlugins',
            hash: await hashString(String(pluginData.navigatorPlugins?.count || 0)),
          },
          mimeTypes: {
            technique: 'mimeTypes',
            hash: await hashString(String(pluginData.mimeTypes?.count || 0)),
          },
          pluginFeatures: {
            technique: 'pluginFeatures',
            hash: await hashString(
              JSON.stringify({
                flash: pluginData.featureDetection?.flash?.supported || false,
                java: pluginData.featureDetection?.java?.supported || false,
                silverlight: pluginData.featureDetection?.silverlight?.supported || false,
                pdf: pluginData.featureDetection?.pdfViewer?.supported || false
              })
            ),
          }
        },
        mediaPluginSupport: {
          technique: 'mediaPluginSupport',
          hash: await hashString(
            JSON.stringify({
              videoCodecs: Object.keys(mediaPluginData.videoCodecs || {}).filter(k => 
                mediaPluginData.videoCodecs[k].canPlay).sort(),
              audioCodecs: Object.keys(mediaPluginData.audioCodecs || {}).filter(k => 
                mediaPluginData.audioCodecs[k].canPlay).sort(),
              legacyPlugins: {
                flash: mediaPluginData.flashSupport?.supported || false,
                silverlight: mediaPluginData.silverlightSupport?.supported || false,
                java: mediaPluginData.javaSupport?.supported || false,
                quicktime: mediaPluginData.quickTimeSupport?.supported || false
              }
            })
          ),
          videoCodecs: {
            technique: 'videoCodecs',
            hash: await hashString(
              Object.keys(mediaPluginData.videoCodecs || {})
                .filter(k => mediaPluginData.videoCodecs[k].canPlay)
                .sort()
                .join(',')
            ),
          },
          audioCodecs: {
            technique: 'audioCodecs',
            hash: await hashString(
              Object.keys(mediaPluginData.audioCodecs || {})
                .filter(k => mediaPluginData.audioCodecs[k].canPlay)
                .sort()
                .join(',')
            ),
          },
          legacyPlugins: {
            technique: 'legacyPlugins',
            hash: await hashString(
              `${mediaPluginData.flashSupport?.supported || false}_${mediaPluginData.silverlightSupport?.supported || false}_${mediaPluginData.javaSupport?.supported || false}`
            ),
          },
          modernApis: {
            technique: 'modernMediaApis',
            hash: await hashString(
              `${mediaPluginData.mediaSourceExtensions?.supported || false}_${mediaPluginData.encryptedMediaExtensions?.supported || false}_${mediaPluginData.webRTCMediaSupport?.supported || false}`
            ),
          }
        }
      };
      const pluginTechniqueHashes = [
        hashedData.pluginDetection.hash,
        hashedData.mediaPluginSupport.hash
      ]
        .sort()
        .join(',');
      hashedData.hash = await hashString(pluginTechniqueHashes);
      this.executionStats.techniquesExecuted += 2;
      this.executionStats.techniquesSuccessful += 2;
      return hashedData;
    } catch (error) {
      console.error('Plugin techniques execution error:', error);
      this.executionStats.errors++;
      throw error;
    }
  }

  /**
   * Generate overall fingerprint hash from all techniques
   * @param {Object} techniques - Combined technique data
   * @returns {Promise<string>} Overall fingerprint hash
   */
  async generateOverallFingerprint(techniques) {
    const stablePerformanceHash = await this.generateStablePerformanceHash(techniques.performance);
    
    const fingerprintData = {
      basic: techniques.basic.hash,
      hardware: techniques.hardware.hash,
      rendering: techniques.rendering.hash,
      audio: techniques.audio.hash,
      network: techniques.network.hash,
      plugins: techniques.plugins.hash,
      extensions: techniques.extensions.hash,
      stablePerformance: stablePerformanceHash
    };
    
    return generateFingerprintHash(fingerprintData);
  }

  /**
   * Generate stable performance hash excluding timing-dependent parameters
   * @param {Object} performanceData - Performance technique data
   * @returns {Promise<string>} Hash of stable performance characteristics
   */
  async generateStablePerformanceHash(performanceData) {
    if (!performanceData || !performanceData.webAssemblyFingerprint || !performanceData.intersectionObserverFingerprint) {
      return await hashString('performance_unavailable');
    }

    const stableCharacteristics = {
      wasmMemoryOperations: performanceData.webAssemblyFingerprint.memoryOperations?.hash || '',
      wasmFeatureSupport: performanceData.webAssemblyFingerprint.featureSupport?.hash || '',
      wasmEngineFingerprint: performanceData.webAssemblyFingerprint.engineFingerprint?.hash || '',
      
      intersectionBehaviorSignature: performanceData.intersectionObserverFingerprint.behaviorSignature?.hash || '',
      intersectionEngineBehavior: performanceData.intersectionObserverFingerprint.engineBehavior?.hash || ''
    };

    return await hashString(JSON.stringify(stableCharacteristics));
  }


  /**
   * Generate metadata for fingerprint response
   * @returns {Object} Metadata object
   */
  generateMetadata() {
    const executionTime = performance.now() - this.startTime;
    this.executionStats.executionTime = Math.round(executionTime);
    return {
      version: this.version,
      executionTime: this.executionStats.executionTime,
      totalTechniques: this.executionStats.techniquesExecuted
    };
  }


  /**
   * Get system health status
   * @returns {Object} Health check information
   */
  getHealthStatus() {
    return {
      status: 'healthy',
      version: this.version,
      supportedTechniques: {
        basic: 4,
        hardware: 5,
        rendering: 4,
        audio: 3,
        network: 3,
        plugins: 2,
        extensions: 1,
        performance: 2,
        total: 24
      },
      browser: {
        userAgent: navigator.userAgent,
        supported: navigator.userAgent.includes('Chrome')
      },
      timestamp: Date.now()
    };
  }


}

export default WebFingerprinter;