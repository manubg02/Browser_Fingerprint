/**
 * Test Setup for TFG Privacy-First Fingerprinting Tests
 * Mocks browser APIs and sets up testing environment
 */

import { vi } from 'vitest';

// Mock performance.now() and preserve Date functionality  
global.mockPerformanceTime = 0;
global.performance = {
  now: vi.fn(() => {
    global.mockPerformanceTime += 50; // Fixed increment for deterministic results
    return 1640995200000 + global.mockPerformanceTime;
  })
};

// Mock Date.now while preserving Date constructor  
const OriginalDate = global.Date;
global.mockDateTime = 0;
global.Date.now = () => {
  global.mockDateTime += 100; // Fixed increment for deterministic results
  return 1640995200000 + global.mockDateTime;
};

// Mock crypto.subtle for SHA-256 hashing tests
global.crypto = {
  subtle: {
    digest: vi.fn(async (algorithm, data) => {
      // Simple mock - returns consistent hash for testing
      const encoder = new TextEncoder();
      const decoder = new TextDecoder();
      const dataString = decoder.decode(data);
      
      // Create a simple deterministic hash for testing
      let hash = 0;
      for (let i = 0; i < dataString.length; i++) {
        const char = dataString.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32-bit integer
      }
      
      // Return ArrayBuffer with consistent data
      const hashArray = new Uint8Array(32);
      for (let i = 0; i < 32; i++) {
        hashArray[i] = (hash + i) % 256;
      }
      return hashArray.buffer;
    })
  },
  randomBytes: vi.fn((size) => {
    return Buffer.from(Array(size).fill(0).map((_, i) => i % 256));
  })
};

// Mock Network Information API
Object.defineProperty(global.navigator, 'connection', {
  writable: true,
  value: {
    effectiveType: '4g',
    type: 'wifi',
    downlink: 10,
    downlinkMax: 50,
    rtt: 100,
    saveData: false
  }
});

// Mock MediaDevices API
Object.defineProperty(global.navigator, 'mediaDevices', {
  writable: true,
  value: {
    enumerateDevices: vi.fn().mockResolvedValue([
      { kind: 'audioinput', deviceId: 'default', label: 'Default - Microphone (Built-in)', groupId: 'group1' },
      { kind: 'audiooutput', deviceId: 'default', label: 'Default - Speaker (Built-in)', groupId: 'group1' },
      { kind: 'videoinput', deviceId: 'cam1', label: 'Camera (Built-in)', groupId: 'group2' }
    ])
  }
});

// Mock Service Worker API
Object.defineProperty(global.navigator, 'serviceWorker', {
  writable: true,
  value: {
    register: vi.fn().mockImplementation(async (scriptURL, options) => {
      return {
        scope: options?.scope || '/',
        installing: { state: 'installing' },
        active: null,
        waiting: null,
        updateViaCache: 'imports',
        unregister: vi.fn().mockResolvedValue(true),
        backgroundFetch: true,
        sync: true,
        pushManager: true,
        navigationPreload: true
      };
    }),
    getRegistrations: vi.fn().mockResolvedValue([
      {
        scope: 'https://example.com/',
        active: { state: 'activated' },
        installing: null,
        waiting: null
      }
    ])
  }
});

// Mock additional Service Worker globals
global.caches = {
  open: vi.fn().mockResolvedValue({
    match: vi.fn(),
    add: vi.fn(),
    put: vi.fn()
  })
};

global.PushManager = vi.fn();
global.Notification = {
  requestPermission: vi.fn().mockResolvedValue('granted')
};
global.BackgroundFetch = vi.fn();

// Mock navigator APIs
Object.defineProperty(global.navigator, 'userAgent', {
  writable: true,
  value: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.6778.86 Safari/537.36'
});

Object.defineProperty(global.navigator, 'platform', {
  writable: true,
  value: 'Linux x86_64'
});

Object.defineProperty(global.navigator, 'language', {
  writable: true,
  value: 'en-US'
});

Object.defineProperty(global.navigator, 'languages', {
  writable: true,
  value: ['en-US', 'en', 'es-ES']
});

Object.defineProperty(global.navigator, 'hardwareConcurrency', {
  writable: true,
  value: 8
});

Object.defineProperty(global.navigator, 'deviceMemory', {
  writable: true,
  value: 8
});

Object.defineProperty(global.navigator, 'maxTouchPoints', {
  writable: true,
  value: 0
});

Object.defineProperty(global.navigator, 'cookieEnabled', {
  writable: true,
  value: true
});

Object.defineProperty(global.navigator, 'doNotTrack', {
  writable: true,
  value: null
});

// Mock screen object
global.screen = {
  width: 1920,
  height: 1080,
  availWidth: 1920,
  availHeight: 1040,
  availTop: 0,
  availLeft: 0,
  colorDepth: 24,
  pixelDepth: 24
};

// Mock devicePixelRatio
global.devicePixelRatio = 1;

// Mock Intl APIs
global.Intl = {
  DateTimeFormat: function MockDateTimeFormat() {
    return {
      resolvedOptions() {
        return {
          timeZone: 'Europe/Madrid',
          locale: 'es-ES'
        };
      }
    };
  }
};

// Mock Canvas API
global.HTMLCanvasElement.prototype.toDataURL = vi.fn(() => 'data:image/png;base64,mock_canvas_data');
global.HTMLCanvasElement.prototype.getContext = vi.fn((type) => {
  if (type === '2d') {
    return {
      fillStyle: '',
      fillRect: vi.fn(),
      fillText: vi.fn(),
      font: '',
      textAlign: '',
      textBaseline: '',
      createLinearGradient: vi.fn(() => ({
        addColorStop: vi.fn()
      })),
      createRadialGradient: vi.fn(() => ({
        addColorStop: vi.fn()
      })),
      beginPath: vi.fn(),
      arc: vi.fn(),
      closePath: vi.fn(),
      fill: vi.fn(),
      measureText: vi.fn((text) => ({
        width: text.length * 10 // Mock width calculation
      })),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
      getImageData: vi.fn(() => ({
        data: new Uint8ClampedArray(280 * 60 * 4).fill(128)
      }))
    };
  }
  
  if (type === 'webgl' || type === 'webgl2') {
    return {
      getParameter: vi.fn((param) => {
        const mockValues = {
          7936: 'ANGLE (Intel, Intel(R) UHD Graphics 620, OpenGL 4.6.0)', // RENDERER
          7937: 'Google Inc. (Intel)',  // VENDOR
          7938: 'OpenGL ES 2.0 (ANGLE 2.1.0.devel)',  // VERSION
          7939: 'OpenGL ES GLSL ES 1.00 (ANGLE 2.1.0.devel)',   // SHADING_LANGUAGE_VERSION
          3379: 16384, // MAX_TEXTURE_SIZE
          34921: 16,   // MAX_VERTEX_ATTRIBS
          36347: 256,  // MAX_VERTEX_UNIFORM_VECTORS
          36348: 30,   // MAX_VARYING_VECTORS
          36349: 256   // MAX_FRAGMENT_UNIFORM_VECTORS
        };
        return mockValues[param] || 'mock_value';
      }),
      getSupportedExtensions: vi.fn(() => [
        'ANGLE_instanced_arrays',
        'EXT_blend_minmax',
        'EXT_color_buffer_half_float'
      ])
    };
  }
  
  return null;
});

// Mock AudioContext
global.AudioContext = vi.fn().mockImplementation(() => ({
  sampleRate: 44100,
  maxChannelCount: 32,
  channelCountMode: 'max',
  state: 'running',
  createOscillator: vi.fn(() => ({
    frequency: { value: 440 },
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn()
  })),
  createAnalyser: vi.fn(() => ({
    frequencyBinCount: 1024,
    getFloatFrequencyData: vi.fn((array) => {
      // Fill with mock frequency data
      for (let i = 0; i < array.length; i++) {
        array[i] = Math.sin(i * 0.1) * 100;
      }
    })
  })),
  createGain: vi.fn(() => ({
    connect: vi.fn(),
    gain: { value: 1 }
  })),
  destination: {}
}));

// Mock WebRTC for network techniques
global.RTCPeerConnection = vi.fn().mockImplementation(() => {
  const mockPeerConnection = {
    createDataChannel: vi.fn((name, options) => ({
      reliable: true,
      ordered: true,
      maxPacketLifeTime: null,
      maxRetransmits: null,
      protocol: '',
      negotiated: false,
      id: Math.floor(Math.random() * 1000)
    })),
    createOffer: vi.fn().mockResolvedValue({}),
    setLocalDescription: vi.fn().mockResolvedValue(),
    addStream: vi.fn(),
    getStats: vi.fn(),
    getTransceivers: vi.fn(() => []),
    onicecandidate: null,
    close: vi.fn()
  };
  
  // Simulate ICE candidate gathering after a short delay
  setTimeout(() => {
    if (mockPeerConnection.onicecandidate) {
      // Generate mock candidates
      const mockCandidates = [
        {
          candidate: 'candidate:1 1 UDP 2130706431 192.168.1.100 54321 typ host',
          type: 'host',
          protocol: 'udp',
          address: '192.168.1.100',
          port: 54321,
          priority: 2130706431
        },
        {
          candidate: 'candidate:2 1 UDP 1694498815 203.0.113.1 54322 typ srflx',
          type: 'srflx',
          protocol: 'udp',
          address: '203.0.113.1',
          port: 54322,
          priority: 1694498815
        }
      ];
      
      // Send mock candidates
      mockCandidates.forEach(candidate => {
        mockPeerConnection.onicecandidate({ candidate });
      });
      
      // Signal end of candidates
      setTimeout(() => {
        mockPeerConnection.onicecandidate({ candidate: null });
      }, 50);
    }
  }, 10);
  
  return mockPeerConnection;
});

// Mock Web Audio API
global.AudioContext = vi.fn().mockImplementation(() => ({
  sampleRate: 44100,
  state: 'running',
  currentTime: 0,
  destination: {
    maxChannelCount: 2,
    numberOfInputs: 1,
    numberOfOutputs: 0,
    channelCount: 2,
    channelCountMode: 'max',
    channelInterpretation: 'speakers'
  },
  createOscillator: vi.fn(() => ({
    type: 'sine',
    frequency: { setValueAtTime: vi.fn() },
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn()
  })),
  createAnalyser: vi.fn(() => ({
    fftSize: 2048,
    frequencyBinCount: 1024,
    minDecibels: -100,
    maxDecibels: -30,
    smoothingTimeConstant: 0.8,
    getByteFrequencyData: vi.fn((array) => {
      // Fill with mock frequency data
      for (let i = 0; i < array.length && i < 50; i++) {
        array[i] = Math.floor(Math.random() * 256);
      }
    }),
    connect: vi.fn()
  })),
  createGain: vi.fn(() => ({
    gain: { setValueAtTime: vi.fn() },
    connect: vi.fn()
  })),
  createDynamicsCompressor: vi.fn(() => ({
    threshold: { setValueAtTime: vi.fn() },
    knee: { setValueAtTime: vi.fn() },
    ratio: { setValueAtTime: vi.fn() },
    attack: { setValueAtTime: vi.fn() },
    release: { setValueAtTime: vi.fn() },
    reduction: -5,
    connect: vi.fn()
  })),
  createScriptProcessor: vi.fn((bufferSize) => ({
    bufferSize: bufferSize,
    disconnect: vi.fn()
  })),
  close: vi.fn()
}));

global.webkitAudioContext = global.AudioContext;

// Mock OfflineAudioContext
global.OfflineAudioContext = vi.fn().mockImplementation((channels, length, sampleRate) => ({
  length: length,
  sampleRate: sampleRate,
  destination: {
    numberOfChannels: channels,
    maxChannelCount: channels
  },
  close: vi.fn()
}));

// Make OfflineAudioContext available globally (not just on window)
global.globalThis.OfflineAudioContext = global.OfflineAudioContext;

// Mock AudioWorklet classes (newer Web Audio API features)
global.AudioWorkletNode = vi.fn();
global.AudioWorkletProcessor = vi.fn();

// Mock MediaSource API
global.MediaSource = {
  isTypeSupported: vi.fn((type) => {
    const supportedTypes = [
      'audio/mp4; codecs="mp4a.40.2"',
      'audio/webm; codecs="opus"',
      'audio/webm; codecs="vorbis"'
    ];
    return supportedTypes.includes(type);
  })
};

// Make MediaSource available globally (not just on window)
global.globalThis.MediaSource = global.MediaSource;

// Mock fetch for extension detection
global.fetch = vi.fn();

// Mock Storage APIs for hardware tests
global.localStorage = {
  setItem: vi.fn(),
  getItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
  length: 0,
  key: vi.fn()
};

global.sessionStorage = {
  setItem: vi.fn(),
  getItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
  length: 0,
  key: vi.fn()
};

global.indexedDB = {
  open: vi.fn(),
  deleteDatabase: vi.fn(),
  cmp: vi.fn()
};

// Mock IntersectionObserver for performance tests
global.IntersectionObserver = vi.fn().mockImplementation((callback, options) => {
  const mockObserver = {
    observe: vi.fn((element) => {
      // Simulate intersection changes after a short delay
      setTimeout(() => {
        callback([{
          target: element,
          intersectionRatio: 0.5,
          isIntersecting: true,
          boundingClientRect: { top: 0, bottom: 50, left: 0, right: 50, width: 50, height: 50 },
          rootBounds: { top: 0, bottom: 100, left: 0, right: 100, width: 100, height: 100 },
          time: performance.now()
        }]);
      }, 10);
    }),
    disconnect: vi.fn(),
    unobserve: vi.fn(),
    root: null,
    rootMargin: '0px',
    thresholds: options?.threshold || [0]
  };
  return mockObserver;
});

// Mock WebAssembly for performance tests
global.WebAssembly = {
  compile: vi.fn().mockResolvedValue({}),
  instantiate: vi.fn().mockResolvedValue({
    instance: {
      exports: {
        test: vi.fn(() => 42)
      }
    }
  }),
  Module: vi.fn(),
  Instance: vi.fn(),
  Memory: vi.fn(() => ({
    buffer: new ArrayBuffer(1024)
  })),
  Table: vi.fn(),
  CompileError: Error,
  LinkError: Error,
  RuntimeError: Error,
  validate: vi.fn().mockReturnValue(true)
};

// Mock matchMedia for CSS media queries
global.matchMedia = vi.fn((query) => {
  const matches = {
    '(hover: hover)': true,
    '(pointer: fine)': true,
    '(hover: none)': false,
    '(pointer: coarse)': false,
    '(orientation: landscape)': true,
    '(orientation: portrait)': false
  };
  
  return {
    matches: matches[query] || false,
    media: query,
    onchange: null,
    addListener: vi.fn(), // deprecated
    removeListener: vi.fn(), // deprecated
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn()
  };
});

// Mock document object
global.document = {
  createElement: vi.fn((tag) => {
    if (tag === 'canvas') {
      const canvas = {
        width: 280,
        height: 60,
        getContext: global.HTMLCanvasElement.prototype.getContext,
        toDataURL: global.HTMLCanvasElement.prototype.toDataURL
      };
      return canvas;
    }
    if (tag === 'audio') {
      return {
        canPlayType: vi.fn((mime) => {
          const supportedMimes = {
            'audio/mpeg': 'probably',
            'audio/wav': 'probably',
            'video/mp4; codecs="avc1.42E01E"': 'probably',
            'video/webm; codecs="vp8"': 'probably',
            'video/webm; codecs="vp9"': 'probably',
            'audio/ogg; codecs="vorbis"': 'maybe',
            'audio/aac': 'probably',
            'audio/mp4; codecs="mp4a.40.2"': 'probably',
            'audio/flac': '',
            'audio/ogg; codecs="opus"': 'maybe',
            'audio/webm': 'maybe',
            'audio/webm; codecs="opus"': 'maybe',
            'audio/webm; codecs="vorbis"': 'maybe'
          };
          return supportedMimes[mime] || '';
        }),
        // Audio element properties
        autoplay: true,
        controls: true,
        loop: true,
        muted: false,
        volume: 1.0,
        playbackRate: 1.0,
        crossOrigin: null
      };
    }
    if (tag === 'video') {
      return {
        canPlayType: vi.fn((mime) => {
          const supportedMimes = {
            'video/mp4; codecs="avc1.42E01E"': 'probably',
            'video/webm; codecs="vp8"': 'probably',
            'video/webm; codecs="vp9"': 'probably',
            'video/ogg; codecs="theora"': '',
            'video/x-msvideo': 'maybe'
          };
          return supportedMimes[mime] || '';
        })
      };
    }
    // Return a generic mock element for other tags (like div)
    return {
      id: '',
      innerHTML: '',
      style: {},
      appendChild: vi.fn(),
      removeChild: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      setAttribute: vi.fn(),
      getAttribute: vi.fn(),
      hasAttribute: vi.fn(() => false),
      classList: {
        add: vi.fn(),
        remove: vi.fn(),
        contains: vi.fn(() => false)
      }
    };
  }),
  body: {
    appendChild: vi.fn(),
    removeChild: vi.fn(),
    contains: vi.fn(() => false)
  },
  getElementById: vi.fn((id) => null),
  querySelector: vi.fn((selector) => null),
  querySelectorAll: vi.fn((selector) => []),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn()
};

// Mock window object for CSS media queries and Web Audio API
global.window = {
  matchMedia: global.matchMedia,
  AudioContext: global.AudioContext,
  webkitAudioContext: global.webkitAudioContext,
  OfflineAudioContext: global.OfflineAudioContext,
  MediaSource: global.MediaSource,
  RTCPeerConnection: global.RTCPeerConnection,
  screen: global.screen,
  devicePixelRatio: global.devicePixelRatio,
  isSecureContext: false,
  location: {
    protocol: 'http:',
    hostname: 'localhost',
    href: 'http://localhost'
  },
  navigator: global.navigator,
  document: global.document
};

// Mock console methods to avoid spam in tests (disabled for debugging)
// global.console.log = vi.fn();
// global.console.warn = vi.fn();
// global.console.error = vi.fn();

console.log('🧪 Test environment setup complete');