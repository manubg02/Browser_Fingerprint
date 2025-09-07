# 🧪 Testing Suite for TFG Privacy-First Fingerprinting

This testing suite provides comprehensive unit and integration tests for all 24 fingerprinting techniques implemented in the project.

## 🚀 Quick Start

### 1. Install Testing Dependencies
```bash
npm run test:setup
```

### 2. Run All Tests
```bash
npm test
```

### 3. Open Visual Test UI
```bash
npm run test:ui
```

## 📋 Test Structure

```
tests/
├── setup.js                 # Global test configuration & mocks
├── unit/                     # Individual technique tests
│   ├── basic.test.js        # Basic techniques (4 tests)
│   ├── hardware.test.js     # Hardware techniques (5 tests) 
│   ├── rendering.test.js    # Rendering techniques (4 tests)
│   ├── audio.test.js        # Audio techniques (3 tests)
│   ├── network.test.js      # Network techniques (3 tests)
│   ├── plugins.test.js      # Plugin techniques (2 tests)
│   ├── extensions.test.js   # Extension techniques (1 test)
│   └── performance.test.js  # Performance techniques (2 tests)
├── integration/             # End-to-end tests
│   └── webfingerprinter.test.js  # Full WebFingerprinter class
└── mocks/                   # Mock data and utilities
```

## 🎯 Available Test Commands

| Command | Description |
|---------|-------------|
| `npm test` | Run all tests in watch mode |
| `npm run test:run` | Run all tests once |
| `npm run test:ui` | Open Vitest web interface |
| `npm run test:coverage` | Generate coverage report |
| `npm run test:basic` | Test only basic techniques |
| `npm run test:hardware` | Test only hardware techniques |
| `npm run test:rendering` | Test only rendering techniques |
| `npm run test:audio` | Test only audio techniques |
| `npm run test:network` | Test only network techniques |
| `npm run test:plugins` | Test only plugin techniques |
| `npm run test:extensions` | Test only extension techniques |
| `npm run test:performance` | Test only performance techniques |
| `npm run test:integration` | Test WebFingerprinter integration |

## 🔧 Testing Stack

- **Vitest**: Fast, Vite-native test runner
- **jsdom**: Browser environment simulation  
- **@testing-library/dom**: DOM testing utilities
- **Puppeteer**: Real browser testing (for complex APIs)

## 📊 Coverage Goals

The test suite aims for:
- **Lines**: 70%+ coverage
- **Functions**: 70%+ coverage  
- **Branches**: 70%+ coverage
- **Statements**: 70%+ coverage

## 🎨 Test Categories

### **Unit Tests**
Test individual techniques in isolation:
- Mock browser APIs (Canvas, WebGL, AudioContext, etc.)
- Verify hash generation consistency
- Test error handling
- Validate entropy calculations

### **Integration Tests**  
Test the complete fingerprinting process:
- All 24 techniques working together
- Privacy-first behavior (no raw data exposure)
- Performance characteristics
- Error recovery

## 🛠️ Mocked Browser APIs

The testing environment mocks these browser APIs:
- `navigator.*` (userAgent, platform, languages, etc.)
- `screen` object
- `crypto.subtle` for SHA-256 hashing
- Canvas 2D and WebGL contexts
- `AudioContext` and Web Audio API
- `RTCPeerConnection` for WebRTC
- `fetch` for extension detection
- `matchMedia` for CSS media queries

## 📝 Writing New Tests

### Example Test Structure:
```javascript
import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('New Technique', () => {
  let techniqueModule;

  beforeEach(async () => {
    techniqueModule = await import('../../src/techniques/new.js');
  });

  describe('getTechniqueFingerprint', () => {
    it('should generate valid fingerprint', async () => {
      const result = await techniqueModule.getTechniqueFingerprint();
      
      expect(result).toMatchObject({
        hash: expect.any(String),
        value: expect.any(Object),
        entropy: expect.any(Number)
      });
      
      // Hash should be SHA-256 format
      expect(result.hash).toMatch(/^[a-f0-9]{64}$/);
      expect(result.entropy).toBeGreaterThan(0);
    });
  });
});
```

## 🐛 Debugging Tests

### View Test Results in Browser:
```bash
npm run test:ui
```

### Run Specific Test File:
```bash
npx vitest run tests/unit/basic.test.js
```

### Debug with Console Output:
```bash
npx vitest run --reporter=verbose
```

## 🚨 Common Issues

### **Canvas/WebGL Tests Failing**
- Ensure jsdom environment is properly configured
- Check that mocked contexts return expected values

### **Timing-Related Test Failures**
- Use `vi.useFakeTimers()` for consistent timing
- Mock `performance.now()` for predictable results

### **Extension Detection Tests**
- Mock `fetch` responses appropriately
- Consider network timeout scenarios

## 📈 Performance Testing

While unit tests focus on functionality, performance characteristics are verified:
- Execution time should be reasonable (< 5s total)
- Memory usage should be stable
- No memory leaks in technique execution

## 🔐 Privacy Testing

Tests verify privacy-first principles:
- No raw data in fingerprint results
- All sensitive data properly hashed
- SHA-256 hash format consistency
- Extension IDs never exposed in plaintext

## 📊 Coverage Reports

Coverage reports are generated in `./coverage/`:
- **HTML Report**: `./coverage/index.html`
- **JSON Report**: `./coverage/coverage-final.json`
- **Text Report**: Console output

View coverage:
```bash
npm run test:coverage
open coverage/index.html
```

---

## 🎯 Testing Philosophy

This testing suite ensures:
1. **Reliability**: Each technique works correctly in isolation
2. **Privacy**: No sensitive data leaks into fingerprints  
3. **Performance**: Acceptable execution times
4. **Robustness**: Graceful handling of API failures
5. **Consistency**: Deterministic hash generation

**Happy Testing! 🧪**