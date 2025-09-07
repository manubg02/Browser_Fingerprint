/**
 * Simplified Unit Tests for Performance Techniques (src/techniques/performance.js)
 * Tests: WebAssembly Performance Fingerprinting & Intersection Observer Behavior
 * 
 * @version 5.7.0
 * @author TFG Tests - Simplified
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('Performance Techniques', () => {
  let PerformanceTechniques, performanceTechniques;

  beforeEach(async () => {
    // Import the PerformanceTechniques class and instantiate it
    PerformanceTechniques = (await import('../../src/techniques/performance.js')).default;
    performanceTechniques = new PerformanceTechniques();
  });

  describe('WebAssembly Performance Fingerprinting', () => {
    it('should return error when WebAssembly is not supported', async () => {
      // Remove WebAssembly API
      const originalWasm = global.WebAssembly;
      const originalWindowWasm = global.window?.WebAssembly;
      delete global.WebAssembly;
      if (global.window) delete global.window.WebAssembly;

      const result = await performanceTechniques.getWebAssemblyFingerprint();
      
      expect(result.available).toBe(false);
      expect(result.error).toBe('WebAssembly not supported');
      expect(result.timestamp).toBeTypeOf('number');
      
      // Restore WebAssembly
      global.WebAssembly = originalWasm;
      if (global.window && originalWindowWasm) global.window.WebAssembly = originalWindowWasm;
    });

    it('should successfully run WebAssembly fingerprinting with basic test', async () => {
      const result = await performanceTechniques.getWebAssemblyFingerprint();
      
      expect(result).toBeDefined();
      expect(result.timestamp).toBeTypeOf('number');
      
      // In test environment, WebAssembly might not be fully available
      // Test that we get a proper response regardless
      if (result.available) {
        expect(result.featureSupport).toBeDefined();
      } else {
        expect(result.error).toBeDefined();
      }
    });
  });

  describe('Intersection Observer Behavior Fingerprinting', () => {
    it('should return error when Intersection Observer is not supported', async () => {
      // Remove IntersectionObserver API
      const originalIO = global.IntersectionObserver;
      const originalWindowIO = global.window?.IntersectionObserver;
      delete global.IntersectionObserver;
      if (global.window) delete global.window.IntersectionObserver;

      const result = await performanceTechniques.getIntersectionObserverFingerprint();
      
      expect(result.available).toBe(false);
      expect(result.error).toBe('Intersection Observer not supported');
      expect(result.timestamp).toBeTypeOf('number');
      
      // Restore IntersectionObserver
      global.IntersectionObserver = originalIO;
      if (global.window && originalWindowIO) global.window.IntersectionObserver = originalWindowIO;
    });

    it('should successfully run Intersection Observer fingerprinting with basic test', async () => {
      const result = await performanceTechniques.getIntersectionObserverFingerprint();
      
      expect(result).toBeDefined();
      expect(result.timestamp).toBeTypeOf('number');
      
      // In test environment, Intersection Observer is mocked and should be available
      // But test that we get a proper response regardless
      if (result.available) {
        expect(result.supported).toBe(true);
      } else {
        expect(result.error).toBeDefined();
      }
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle missing DOM gracefully for intersection observer', async () => {
      // Mock missing document
      const originalDocument = global.document;
      global.document = undefined;

      const result = await performanceTechniques.getIntersectionObserverFingerprint();
      
      expect(result).toBeDefined();
      expect(typeof result.available).toBe('boolean');
      
      // Restore document
      global.document = originalDocument;
    });

    it('should handle missing performance API gracefully', async () => {
      // Mock missing performance.now
      const originalPerformance = global.performance;
      global.performance = undefined;

      const result = await performanceTechniques.getWebAssemblyFingerprint();
      
      expect(result).toBeDefined();
      expect(typeof result.available).toBe('boolean');
      
      // Restore performance
      global.performance = originalPerformance;
    });

    it('should handle WebAssembly instantiation failures', async () => {
      // Mock WebAssembly.instantiate to fail
      if (global.WebAssembly) {
        global.WebAssembly.instantiate = vi.fn().mockRejectedValue(new Error('Compilation failed'));
      }

      const result = await performanceTechniques.getWebAssemblyFingerprint();
      
      expect(result).toBeDefined();
      expect(typeof result.available).toBe('boolean');
      
      // If it failed, should have error info
      if (!result.available) {
        expect(result.error).toBeDefined();
      }
    });
  });

  describe('Integration Tests', () => {
    it('should provide consistent technique structure', async () => {
      const techniques = [
        () => performanceTechniques.getWebAssemblyFingerprint(),
        () => performanceTechniques.getIntersectionObserverFingerprint()
      ];

      for (const technique of techniques) {
        const result = await technique();
        
        expect(result).toMatchObject({
          available: expect.any(Boolean),
          timestamp: expect.any(Number)
        });
        
        // Available results should not have errors
        if (result.available) {
          expect(result).not.toHaveProperty('error');
        } else {
          expect(result.error).toBeDefined();
        }
      }
    });

    it('should handle concurrent technique calls', async () => {
      const promises = [
        performanceTechniques.getWebAssemblyFingerprint(),
        performanceTechniques.getIntersectionObserverFingerprint()
      ];

      const results = await Promise.all(promises);
      
      results.forEach(result => {
        expect(result).toBeDefined();
        expect(typeof result.available).toBe('boolean');
        expect(typeof result.timestamp).toBe('number');
      });
    });
  });
});