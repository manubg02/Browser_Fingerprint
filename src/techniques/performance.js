/**
 * Performance Fingerprinting Techniques - Chrome Optimized
 * 
 * Implements performance-based fingerprinting techniques for Google Chrome:
 * 1. WebAssembly Capabilities (compilation performance, execution speed, feature support)
 * 2. Intersection Observer Behavior (viewport rendering patterns, timing precision)
 * 
 * These techniques provide high entropy (13-20 bits) and are extremely stable as they
 * depend on hardware capabilities, CPU architecture, browser implementation, and
 * rendering engine behavior. Performance characteristics are hardware-bound and very
 * difficult to spoof.
 * 
 * @author Manuel Bona
 * @module PerformanceTechniques
 * @version 1.1.0 - Added Intersection Observer Fingerprinting
 */
class PerformanceTechniques {
    constructor() {
        this.name = 'PerformanceTechniques';
        this.version = '1.1.0';
        this.targetBrowser = 'Chrome';
    }

    /**
     * Extracts WebAssembly performance fingerprint through compilation and execution benchmarks
     */
    async getWebAssemblyFingerprint() {
        try {
            const result = {
                available: false,
                timestamp: Date.now()
            };

            // Check WebAssembly support
            if (!window.WebAssembly) {
                return this._createErrorResult('WebAssembly not supported');
            }

            result.available = true;
            result.supported = true;

            // Test core WASM modules for fingerprinting
            const testResults = await Promise.all([
                this._testBasicArithmetic(),
                this._testMemoryOperations(),
                this._testFeatureSupport()
            ]);

            result.basicArithmetic = testResults[0];
            result.memoryOperations = testResults[1];
            result.featureSupport = testResults[2];

            // Performance signature
            result.performanceSignature = this._generatePerformanceSignature(testResults);
            result.performanceClass = this._classifyPerformance(testResults);
            result.engineFingerprint = this._detectWasmEngine(testResults);

            return result;
        } catch (error) {
            return this._createErrorResult(error.message);
        }
    }

    /**
     * Extracts Intersection Observer viewport behavior fingerprint
     */
    async getIntersectionObserverFingerprint() {
        try {
            const result = {
                available: false,
                timestamp: Date.now()
            };

            // Check Intersection Observer support
            if (!window.IntersectionObserver) {
                return this._createErrorResult('Intersection Observer not supported');
            }

            result.available = true;
            result.supported = true;

            // Run core intersection observer tests
            const testResults = await Promise.all([
                this._testBasicIntersectionTiming(),
                this._testMultipleThresholds(),
                this._testPerformanceStress()
            ]);

            result.basicTiming = testResults[0];
            result.thresholdBehavior = testResults[1];
            result.performanceStress = testResults[2];

            // Generate behavior signature
            result.behaviorSignature = this._generateIntersectionBehaviorSignature(testResults);
            result.engineBehavior = this._classifyIntersectionEngine(testResults);

            return result;
        } catch (error) {
            return this._createErrorResult(error.message);
        }
    }

    // ==========================================
    // WEBASSEMBLY TEST MODULES (Private)
    // ==========================================

    async _testBasicArithmetic() {
        try {
            // Simple addition WASM module
            const wasmCode = new Uint8Array([
                0x00, 0x61, 0x73, 0x6d, // WASM magic number
                0x01, 0x00, 0x00, 0x00, // Version
                0x01, 0x07, 0x01, 0x60, 0x02, 0x7f, 0x7f, 0x01, 0x7f, // Type section: (i32, i32) -> i32
                0x03, 0x02, 0x01, 0x00, // Function section
                0x07, 0x07, 0x01, 0x03, 0x61, 0x64, 0x64, 0x00, 0x00, // Export section: "add"
                0x0a, 0x09, 0x01, 0x07, 0x00, 0x20, 0x00, 0x20, 0x01, 0x6a, 0x0b // Code section
            ]);

            const startCompile = performance.now();
            const module = await WebAssembly.compile(wasmCode);
            const compileTime = performance.now() - startCompile;

            const startInstantiate = performance.now();
            const instance = await WebAssembly.instantiate(module);
            const instantiateTime = performance.now() - startInstantiate;

            // Performance benchmark
            const addFunc = instance.exports.add;
            const iterations = 50000;
            
            const startExec = performance.now();
            let result = 0;
            for (let i = 0; i < iterations; i++) {
                result = addFunc(i, i + 1);
            }
            const executionTime = performance.now() - startExec;

            return {
                success: true,
                compileTime: Math.round(compileTime * 1000) / 1000,
                instantiateTime: Math.round(instantiateTime * 1000) / 1000,
                executionTime: Math.round(executionTime * 1000) / 1000,
                operationsPerMs: Math.round(iterations / executionTime),
                iterations: iterations
            };
        } catch (error) {
            return {
                success: false,
                error: error.message,
                compileTime: -1,
                executionTime: -1
            };
        }
    }

    async _testMemoryOperations() {
        try {
            // WASM module with memory operations
            const wasmCode = new Uint8Array([
                0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00, // Header
                0x01, 0x08, 0x01, 0x60, 0x02, 0x7f, 0x7f, 0x01, 0x7f, // Type: (i32, i32) -> i32
                0x02, 0x0e, 0x01, 0x02, 0x6a, 0x73, 0x03, 0x6d, 0x65, 0x6d, 0x02, 0x01, 0x01, 0x01, // Import memory
                0x03, 0x02, 0x01, 0x00, // Function
                0x07, 0x0a, 0x01, 0x06, 0x6d, 0x65, 0x6d, 0x63, 0x70, 0x79, 0x00, 0x00, // Export "memcpy"
                0x0a, 0x1e, 0x01, 0x1c, 0x01, 0x01, 0x7f, // Code section start
                0x03, 0x40, // Loop
                0x20, 0x02, 0x20, 0x01, 0x41, 0x01, 0x6b, 0x22, 0x01, 0x6a, // Memory operations
                0x20, 0x00, 0x20, 0x01, 0x6a, 0x2d, 0x00, 0x00, // Load from memory
                0x3a, 0x00, 0x00, // Store to memory  
                0x20, 0x01, 0x0d, 0x01, 0x0c, 0x00, 0x0b, 0x0b, 0x20, 0x02, 0x0b // Loop end and return
            ]);

            const memory = new WebAssembly.Memory({ initial: 1 });
            
            const startCompile = performance.now();
            const module = await WebAssembly.compile(wasmCode);
            const compileTime = performance.now() - startCompile;

            const startInstantiate = performance.now();
            const instance = await WebAssembly.instantiate(module, { 
                js: { mem: memory } 
            });
            const instantiateTime = performance.now() - startInstantiate;

            // Memory performance test
            const memcpyFunc = instance.exports.memcpy;
            const testSize = 1000;
            
            // Fill memory with test data
            const uint8View = new Uint8Array(memory.buffer);
            for (let i = 0; i < testSize; i++) {
                uint8View[i] = i % 256;
            }

            const startExec = performance.now();
            memcpyFunc(0, testSize, testSize); // Copy memory block
            const executionTime = performance.now() - startExec;

            return {
                success: true,
                compileTime: Math.round(compileTime * 1000) / 1000,
                instantiateTime: Math.round(instantiateTime * 1000) / 1000,
                executionTime: Math.round(executionTime * 1000) / 1000,
                bytesPerMs: Math.round(testSize / executionTime),
                testSize: testSize
            };
        } catch (error) {
            return {
                success: false,
                error: error.message,
                compileTime: -1,
                executionTime: -1
            };
        }
    }

    async _testFeatureSupport() {
        const features = {
            basic: false,
            threads: false,
            simd: false,
            bulkMemory: false,
            multiValue: false,
            referenceTypes: false
        };

        try {
            // Basic WebAssembly
            features.basic = typeof WebAssembly !== 'undefined' && 
                            typeof WebAssembly.compile === 'function';

            // Threads support (SharedArrayBuffer required)
            features.threads = typeof SharedArrayBuffer !== 'undefined' && 
                              typeof WebAssembly.Memory !== 'undefined';

            // SIMD support
            try {
                features.simd = typeof WebAssembly.v128 !== 'undefined' ||
                               'v128' in WebAssembly;
            } catch (e) {
                features.simd = false;
            }

            // Bulk memory operations
            try {
                features.bulkMemory = typeof WebAssembly.Memory.prototype.grow !== 'undefined' &&
                                     typeof WebAssembly.Table !== 'undefined';
            } catch (e) {
                features.bulkMemory = false;
            }

            // Multi-value returns
            try {
                const multiValueTest = new Uint8Array([
                    0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00, // Header
                    0x01, 0x07, 0x01, 0x60, 0x00, 0x02, 0x7f, 0x7f, // Type: () -> (i32, i32)
                ]);
                await WebAssembly.compile(multiValueTest);
                features.multiValue = true;
            } catch (e) {
                features.multiValue = false;
            }

            // Reference types
            try {
                features.referenceTypes = typeof WebAssembly.Global !== 'undefined' &&
                                         'externref' in WebAssembly || 'funcref' in WebAssembly;
            } catch (e) {
                features.referenceTypes = false;
            }

            const supportedCount = Object.values(features).filter(Boolean).length;
            const totalCount = Object.keys(features).length;

            return {
                success: true,
                features: features,
                supportedCount: supportedCount,
                totalCount: totalCount,
                supportPercentage: Math.round((supportedCount / totalCount) * 100)
            };
        } catch (error) {
            return {
                success: false,
                error: error.message,
                features: features
            };
        }
    }

    // ==========================================
    // INTERSECTION OBSERVER TEST METHODS (Private)
    // ==========================================

    async _testBasicIntersectionTiming() {
        return new Promise((resolve) => {
            try {
                const results = {
                    success: false,
                    timing_precision: 0,
                    callback_count: 0,
                    timing_intervals: []
                };

                const container = document.createElement('div');
                container.style.cssText = 'position:fixed;top:-100px;left:0;width:1px;height:1px;overflow:hidden;';
                
                const target = document.createElement('div');
                target.style.cssText = 'width:1px;height:1px;background:red;';
                container.appendChild(target);
                document.body.appendChild(container);

                let observationCount = 0;
                const timings = [];

                const observer = new IntersectionObserver((entries) => {
                    observationCount++;
                    const currentTime = performance.now();
                    timings.push(currentTime);

                    if (observationCount >= 5) {
                        if (timings.length >= 2) {
                            const intervals = timings.slice(1).map((t, i) => t - timings[i]);
                            results.timing_intervals = intervals.map(t => Math.round(t * 100) / 100);
                            results.timing_precision = Math.min(...intervals.filter(t => t > 0)) || 0;
                        }

                        results.success = true;
                        results.callback_count = observationCount;
                        observer.disconnect();
                        document.body.removeChild(container);
                        resolve(results);
                    }
                }, {
                    threshold: [0, 0.25, 0.5, 0.75, 1.0]
                });

                observer.observe(target);

                // Trigger observations by moving element
                setTimeout(() => container.style.top = '0px', 10);
                setTimeout(() => container.style.top = '50px', 25);
                setTimeout(() => container.style.top = '-50px', 40);
                setTimeout(() => container.style.top = '25px', 55);
                setTimeout(() => container.style.top = '100px', 70);

                // Timeout fallback
                setTimeout(() => {
                    if (observationCount < 5) {
                        results.success = observationCount > 0;
                        results.callback_count = observationCount;
                        observer.disconnect();
                        if (document.body.contains(container)) {
                            document.body.removeChild(container);
                        }
                        resolve(results);
                    }
                }, 200);
            } catch (error) {
                resolve({
                    success: false,
                    error: error.message,
                    timing_precision: -1
                });
            }
        });
    }

    async _testMultipleThresholds() {
        return new Promise((resolve) => {
            try {
                const results = {
                    success: false,
                    thresholds_tested: [],
                    unique_ratios: new Set()
                };

                const container = document.createElement('div');
                container.style.cssText = 'position:fixed;top:-50px;left:0;width:100px;height:100px;overflow:hidden;';
                
                const target = document.createElement('div');
                target.style.cssText = 'width:50px;height:50px;background:blue;';
                container.appendChild(target);
                document.body.appendChild(container);

                const testThresholds = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1.0];
                results.thresholds_tested = testThresholds;

                let callbackCount = 0;

                const observer = new IntersectionObserver((entries) => {
                    callbackCount++;
                    
                    entries.forEach(entry => {
                        const ratio = Math.round(entry.intersectionRatio * 1000) / 1000;
                        results.unique_ratios.add(ratio);
                    });

                    if (callbackCount >= 6) {
                        results.success = true;
                        results.unique_ratios = Array.from(results.unique_ratios);
                        observer.disconnect();
                        document.body.removeChild(container);
                        resolve(results);
                    }
                }, {
                    threshold: testThresholds
                });

                observer.observe(target);

                // Gradually move element through viewport
                let position = -50;
                const moveInterval = setInterval(() => {
                    position += 10;
                    container.style.top = position + 'px';
                    
                    if (position > 100) {
                        clearInterval(moveInterval);
                        setTimeout(() => {
                            if (callbackCount < 6) {
                                results.success = callbackCount > 0;
                                results.unique_ratios = Array.from(results.unique_ratios);
                                observer.disconnect();
                                if (document.body.contains(container)) {
                                    document.body.removeChild(container);
                                }
                                resolve(results);
                            }
                        }, 50);
                    }
                }, 15);
            } catch (error) {
                resolve({
                    success: false,
                    error: error.message,
                    thresholds_tested: []
                });
            }
        });
    }

    async _testPerformanceStress() {
        return new Promise((resolve) => {
            try {
                const results = {
                    success: false,
                    observers_count: 0,
                    elements_count: 0,
                    total_callbacks: 0,
                    average_callback_time: 0
                };

                const numObservers = 3;
                const numElementsPerObserver = 2;
                const observers = [];
                const containers = [];
                const callbackTimes = [];

                let totalCallbacks = 0;
                const expectedCallbacks = numObservers * numElementsPerObserver * 2;

                for (let i = 0; i < numObservers; i++) {
                    const observer = new IntersectionObserver((entries) => {
                        const callbackStart = performance.now();
                        totalCallbacks++;
                        
                        const callbackTime = performance.now() - callbackStart;
                        callbackTimes.push(callbackTime);

                        if (totalCallbacks >= expectedCallbacks * 0.7) {
                            finishTest();
                        }
                    }, {
                        threshold: [0, 0.5, 1.0]
                    });

                    observers.push(observer);

                    // Create elements for this observer
                    for (let j = 0; j < numElementsPerObserver; j++) {
                        const container = document.createElement('div');
                        container.style.cssText = `position:fixed;top:${-20 - (i * 30) - (j * 10)}px;left:${i * 10}px;width:5px;height:5px;`;
                        
                        const target = document.createElement('div');
                        target.style.cssText = 'width:5px;height:5px;background:purple;';
                        container.appendChild(target);
                        document.body.appendChild(container);
                        containers.push(container);
                        observer.observe(target);
                    }
                }

                results.observers_count = numObservers;
                results.elements_count = numObservers * numElementsPerObserver;

                // Move all elements
                let position = -50;
                const moveInterval = setInterval(() => {
                    position += 20;
                    containers.forEach((container, index) => {
                        container.style.top = (position + (index * 5)) + 'px';
                    });
                    
                    if (position > 100) {
                        clearInterval(moveInterval);
                        setTimeout(() => finishTest(), 100);
                    }
                }, 30);

                const finishTest = () => {
                    // Clean up
                    observers.forEach(observer => observer.disconnect());
                    containers.forEach(container => {
                        if (document.body.contains(container)) {
                            document.body.removeChild(container);
                        }
                    });

                    results.success = true;
                    results.total_callbacks = totalCallbacks;
                    results.average_callback_time = callbackTimes.length > 0 ? 
                        callbackTimes.reduce((a, b) => a + b) / callbackTimes.length : 0;
                    
                    resolve(results);
                };

                // Timeout fallback
                setTimeout(() => {
                    if (!results.success) {
                        finishTest();
                    }
                }, 1000);
            } catch (error) {
                resolve({
                    success: false,
                    error: error.message,
                    observers_count: 0
                });
            }
        });
    }

    // ==========================================
    // ANALYSIS METHODS (Private)
    // ==========================================

    _generatePerformanceSignature(testResults) {
        const [arithmetic, memory, features] = testResults;
        
        const signature = {
            compileSpeed: 'unknown',
            executionSpeed: 'unknown',
            memoryPerformance: 'unknown',
            featureLevel: 'unknown'
        };

        // Classify compile speed
        const avgCompileTime = [arithmetic, memory]
            .filter(t => t.success && t.compileTime > 0)
            .reduce((sum, t, _, arr) => sum + t.compileTime / arr.length, 0);
            
        if (avgCompileTime < 1) signature.compileSpeed = 'fast';
        else if (avgCompileTime < 5) signature.compileSpeed = 'medium';
        else signature.compileSpeed = 'slow';

        // Classify execution speed
        if (arithmetic.success) {
            const opsPerMs = arithmetic.operationsPerMs;
            if (opsPerMs > 5000) signature.executionSpeed = 'fast';
            else if (opsPerMs > 1000) signature.executionSpeed = 'medium';
            else signature.executionSpeed = 'slow';
        }

        // Classify memory performance
        if (memory.success) {
            const bytesPerMs = memory.bytesPerMs;
            if (bytesPerMs > 10000) signature.memoryPerformance = 'fast';
            else if (bytesPerMs > 1000) signature.memoryPerformance = 'medium';
            else signature.memoryPerformance = 'slow';
        }

        // Classify feature support level
        if (features.success) {
            const supportPercentage = features.supportPercentage;
            if (supportPercentage >= 75) signature.featureLevel = 'advanced';
            else if (supportPercentage >= 50) signature.featureLevel = 'standard';
            else signature.featureLevel = 'basic';
        }

        return signature;
    }

    _classifyPerformance(testResults) {
        const [arithmetic, memory, features] = testResults;
        
        let score = 0;
        let maxScore = 0;

        // Arithmetic performance scoring
        if (arithmetic.success) {
            maxScore += 30;
            if (arithmetic.compileTime < 2) score += 10;
            else if (arithmetic.compileTime < 5) score += 5;
            
            if (arithmetic.operationsPerMs > 5000) score += 20;
            else if (arithmetic.operationsPerMs > 2000) score += 15;
            else if (arithmetic.operationsPerMs > 500) score += 5;
        }

        // Memory performance scoring
        if (memory.success) {
            maxScore += 35;
            if (memory.compileTime < 2) score += 10;
            else if (memory.compileTime < 5) score += 5;
            
            if (memory.bytesPerMs > 8000) score += 25;
            else if (memory.bytesPerMs > 3000) score += 15;
            else if (memory.bytesPerMs > 1000) score += 5;
        }

        // Feature support scoring
        if (features.success) {
            maxScore += 35;
            score += Math.round((features.supportPercentage / 100) * 35);
        }

        const percentage = maxScore > 0 ? (score / maxScore) * 100 : 0;
        
        if (percentage >= 80) return 'high-performance';
        else if (percentage >= 60) return 'medium-performance';
        else if (percentage >= 40) return 'low-performance';
        else return 'very-low-performance';
    }

    _detectWasmEngine(testResults) {
        const [arithmetic, memory, features] = testResults;
        
        const engine = {
            likely: 'unknown',
            confidence: 'low',
            characteristics: []
        };

        // Check if we're in Chrome (desktop/mobile but not iOS)
        const userAgent = navigator.userAgent;
        const isChrome = userAgent.includes('Chrome/') && !userAgent.includes('CriOS');
        
        if (isChrome) {
            engine.likely = 'v8';
            engine.confidence = 'high';
            engine.characteristics.push('chrome_detected');
            return engine;
        }
    
        // --- V8 (Chrome desktop/Android) characteristics ---
        if (arithmetic.success && arithmetic.compileTime < 3 && arithmetic.operationsPerMs > 3000) {
            engine.characteristics.push('fast_arithmetic');
        }
        if (features.success && features.supportedCount >= 4) {
            engine.characteristics.push('advanced_features');
        }
        if (memory.success && memory.bytesPerMs > 5000) {
            engine.characteristics.push('fast_memory');
        }
    
        const fastCompile = [arithmetic, memory].every(t => 
            t.success && t.compileTime < 5);
        const fastExecution = arithmetic.success && arithmetic.operationsPerMs > 2000;
        const goodFeatures = features.success && features.supportedCount >= 3;
    
        if (fastCompile && fastExecution && goodFeatures) {
            engine.likely = 'v8';
            engine.confidence = 'medium';
        } 
        // JavaScriptCore (iOS Safari/Chrome/other WebKit browsers)
        else if (/iP(ad|hone|od)/.test(navigator.userAgent) || 
                 (navigator.userAgent.includes('AppleWebKit') && navigator.userAgent.includes('Safari') && navigator.userAgent.includes('CriOS'))) {
            engine.likely = 'jsc';
            engine.confidence = 'medium';
            engine.characteristics.push('ios_webkit_engine');
        } 
        // Generic modern engine
        else if (fastExecution && goodFeatures) {
            engine.likely = 'modern';
            engine.confidence = 'low';
        }
    
        return engine;
    }

    _generateIntersectionBehaviorSignature(testResults) {
        const [basicTiming, thresholds, performance] = testResults;
        
        const signature = {
            timing_class: 'unknown',
            threshold_precision: 'unknown',
            performance_class: 'unknown'
        };

        // Classify timing behavior
        if (basicTiming.success && basicTiming.timing_precision > 0) {
            if (basicTiming.timing_precision < 1) signature.timing_class = 'high_precision';
            else if (basicTiming.timing_precision < 5) signature.timing_class = 'medium_precision';
            else signature.timing_class = 'low_precision';
        }

        // Classify threshold behavior
        if (thresholds.success && thresholds.unique_ratios) {
            const ratioCount = thresholds.unique_ratios.length;
            if (ratioCount >= 6) signature.threshold_precision = 'high';
            else if (ratioCount >= 4) signature.threshold_precision = 'medium';
            else signature.threshold_precision = 'low';
        }

        // Classify performance
        if (performance.success) {
            if (performance.average_callback_time < 0.5) signature.performance_class = 'fast';
            else if (performance.average_callback_time < 2.0) signature.performance_class = 'medium';
            else signature.performance_class = 'slow';
        }

        return signature;
    }

    _classifyIntersectionEngine(testResults) {
        const [basicTiming, thresholds, performance] = testResults;
        
        const engine = {
            likely: 'unknown',
            confidence: 'low',
            characteristics: []
        };

        // Direct Chrome/Blink detection first
        if (navigator.userAgent.includes('Chrome/') && !/CriOS/.test(navigator.userAgent)) {
            engine.likely = 'blink';
            engine.confidence = 'high';
            engine.characteristics.push('chrome_detected');
            return engine;
        }

        // Chrome characteristics
        let chromeScore = 0;
        if (basicTiming.success && basicTiming.timing_precision < 2) {
            chromeScore += 2;
            engine.characteristics.push('precise_timing');
        }
        if (thresholds.success && thresholds.unique_ratios && thresholds.unique_ratios.length >= 5) {
            chromeScore += 2;
            engine.characteristics.push('accurate_thresholds');
        }
        if (performance.success && performance.average_callback_time < 1.0) {
            chromeScore += 2;
            engine.characteristics.push('fast_callbacks');
        }

        if (chromeScore >= 4) {
            engine.likely = 'blink';
            engine.confidence = 'high';
        } else if (chromeScore >= 2) {
            engine.likely = 'blink';
            engine.confidence = 'medium';
        } 
        // Chrome fallback detection
        else if (navigator.userAgent.includes('Chrome/') && !/CriOS/.test(navigator.userAgent)) {
            engine.likely = 'blink';
            engine.confidence = 'low';
            engine.characteristics.push('chrome_blink_fallback');
        }

        return engine;
    }

    _createErrorResult(errorMessage) {
        return {
            available: false,
            supported: false,
            error: errorMessage,
            timestamp: Date.now()
        };
    }
}

export default PerformanceTechniques;