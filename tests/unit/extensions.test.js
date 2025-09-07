/**
 * Simplified Unit Tests for Extension Techniques (src/techniques/extension.js)
 * Tests: Chrome Extension Detection
 * 
 * @version 5.7.0
 * @author TFG Tests - Simplified
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('Extension Techniques', () => {
  let ExtensionTechniques, extensionTechniques;

  beforeEach(async () => {
    // Mock fetch for extension database loading
    global.fetch = vi.fn().mockResolvedValue({
      json: () => Promise.resolve([
        { id: 'test-ext-1', name: 'Test Extension 1', web_accessible_resources: ['test.js'] },
        { id: 'test-ext-2', name: 'Test Extension 2', web_accessible_resources: ['script.js'] },
        { id: 'test-ext-3', name: 'Test Extension 3', web_accessible_resources: ['content.css'] }
      ])
    });
    
    // Import the ExtensionTechniques class and instantiate it
    ExtensionTechniques = (await import('../../src/techniques/extension.js')).default;
    extensionTechniques = new ExtensionTechniques();
  });

  describe('Extension Detection', () => {
    it('should run extension detection process', async () => {
      const result = await extensionTechniques.getExtensionFingerprint();
      
      expect(result).toBeDefined();
      expect(result.timestamp).toBeTypeOf('number');
      expect(typeof result.available).toBe('boolean');
      
      // Should complete without throwing errors
      if (result.available) {
        expect(result).not.toHaveProperty('error');
      }
    });

    it('should handle network errors gracefully', async () => {
      // Mock fetch to fail
      const originalFetch = global.fetch;
      global.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

      const result = await extensionTechniques.getExtensionFingerprint();
      
      expect(result).toBeDefined();
      expect(typeof result.available).toBe('boolean');
      expect(typeof result.timestamp).toBe('number');
      
      // Restore fetch
      global.fetch = originalFetch;
    });

    it('should handle missing fetch API', async () => {
      // Mock missing fetch
      const originalFetch = global.fetch;
      delete global.fetch;

      const result = await extensionTechniques.getExtensionFingerprint();
      
      expect(result).toBeDefined();
      expect(typeof result.available).toBe('boolean');
      
      // Restore fetch
      global.fetch = originalFetch;
    });
  });

  describe('Integration Tests', () => {
    it('should provide consistent technique structure', async () => {
      const result = await extensionTechniques.getExtensionFingerprint();
      
      expect(result).toMatchObject({
        timestamp: expect.any(Number)
      });
      
      // Available results should not have errors
      if (result.available) {
        expect(result).not.toHaveProperty('error');
      } else if (result.hasOwnProperty('available')) {
        expect(result.error).toBeDefined();
      }
    });

    it('should handle concurrent extension detection calls', async () => {
      const promises = [
        extensionTechniques.getExtensionFingerprint(),
        extensionTechniques.getExtensionFingerprint()
      ];

      const results = await Promise.all(promises);
      
      results.forEach(result => {
        expect(result).toBeDefined();
        expect(typeof result.timestamp).toBe('number');
      });
    });
  });
});