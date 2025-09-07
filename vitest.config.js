/**
 * Vitest Configuration for TFG Privacy-First Fingerprinting Tests
 * Tests for src/techniques/* modules
 */

import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  test: {
    // Test environment
    environment: 'jsdom',
    
    // Global test setup
    globals: true,
    
    // Test file patterns
    include: [
      'tests/**/*.test.js',
      'src/**/*.test.js'
    ],
    
    // Coverage configuration
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'json'],
      reportsDirectory: './coverage',
      include: [
        'src/techniques/**/*.js',
        'src/WebFingerprinter.js',
        'src/utils.js'
      ],
      exclude: [
        'src/data/**',
        '**/*.test.js',
        'tests/**'
      ],
      // Aim for good coverage
      thresholds: {
        global: {
          branches: 70,
          functions: 70,
          lines: 70,
          statements: 70
        }
      }
    },
    
    // Test timeout (important for techniques that may be slow)
    testTimeout: 10000,
    
    // Setup files
    setupFiles: [resolve(__dirname, './tests/setup.js')],
    
    // Mock browser APIs that jsdom doesn't provide
    env: {
      NODE_ENV: 'test'
    }
  },
  
  // Resolve aliases (same as your vite.config.js)
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      '@tests': resolve(__dirname, './tests')
    }
  }
});