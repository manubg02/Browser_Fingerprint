/**
 * Simplified Unit Tests for Rendering Techniques (src/techniques/rendering.js)
 * Tests: Canvas Fingerprinting, WebGL, Font Detection, CSS Media
 * 
 * @version 5.7.0
 * @author TFG Tests - Simplified
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('Rendering Techniques', () => {
  let RenderingTechniques, renderingTechniques;

  beforeEach(async () => {
    // Import the RenderingTechniques class and instantiate it
    RenderingTechniques = (await import('../../src/techniques/rendering.js')).default;
    renderingTechniques = new RenderingTechniques();
  });

  describe('getCanvasFingerprint', () => {
    it('should extract canvas fingerprint', () => {
      const result = renderingTechniques.getCanvasFingerprint();
      
      expect(result).toBeDefined();
      expect(result.timestamp).toBeTypeOf('number');
      expect(typeof result.available).toBe('boolean');
    });

    it('should handle missing canvas API gracefully', () => {
      // Mock missing canvas
      const originalCreateElement = global.document.createElement;
      global.document.createElement = vi.fn(() => null);

      const result = renderingTechniques.getCanvasFingerprint();
      
      expect(result).toBeDefined();
      expect(typeof result.available).toBe('boolean');
      
      // Restore
      global.document.createElement = originalCreateElement;
    });
  });

  describe('getWebGLFingerprint', () => {
    it('should extract WebGL fingerprint', () => {
      const result = renderingTechniques.getWebGLFingerprint();
      
      expect(result).toBeDefined();
      expect(result.timestamp).toBeTypeOf('number');
      expect(typeof result.available).toBe('boolean');
    });

    it('should handle missing WebGL support', () => {
      // Mock canvas getContext to return null for WebGL
      const originalGetContext = global.HTMLCanvasElement.prototype.getContext;
      global.HTMLCanvasElement.prototype.getContext = vi.fn((type) => {
        if (type === 'webgl' || type === 'webgl2') return null;
        return originalGetContext.call(this, type);
      });

      const result = renderingTechniques.getWebGLFingerprint();
      
      expect(result).toBeDefined();
      expect(typeof result.available).toBe('boolean');
      
      // Restore
      global.HTMLCanvasElement.prototype.getContext = originalGetContext;
    });
  });

  describe('getFontDetection', () => {
    it('should detect font availability', () => {
      const result = renderingTechniques.getFontDetection();
      
      expect(result).toBeDefined();
      expect(result.timestamp).toBeTypeOf('number');
      expect(typeof result.available).toBe('boolean');
    });
  });

  describe('getCSSMediaFingerprint', () => {
    it('should extract CSS media query fingerprint', () => {
      const result = renderingTechniques.getCSSMediaFingerprint();
      
      expect(result).toBeDefined();
      expect(result.timestamp).toBeTypeOf('number');
      expect(typeof result.available).toBe('boolean');
    });

    it('should handle missing matchMedia API', () => {
      // Mock missing matchMedia
      const originalMatchMedia = global.matchMedia;
      delete global.matchMedia;
      if (global.window) delete global.window.matchMedia;

      const result = renderingTechniques.getCSSMediaFingerprint();
      
      expect(result).toBeDefined();
      expect(typeof result.available).toBe('boolean');
      
      // Restore
      global.matchMedia = originalMatchMedia;
      if (global.window) global.window.matchMedia = originalMatchMedia;
    });
  });

  describe('Integration Tests', () => {
    it('should all rendering techniques have consistent structure', () => {
      const techniques = [
        () => renderingTechniques.getCanvasFingerprint(),
        () => renderingTechniques.getWebGLFingerprint(),
        () => renderingTechniques.getFontDetection(),
        () => renderingTechniques.getCSSMediaFingerprint()
      ];

      for (const technique of techniques) {
        const result = technique();
        
        expect(result).toMatchObject({
          timestamp: expect.any(Number)
        });
        
        // Available results should not have errors
        if (result.available) {
          expect(result).not.toHaveProperty('error');
        } else if (result.hasOwnProperty('available')) {
          expect(result.error).toBeDefined();
        }
      }
    });

    it('should handle concurrent rendering technique calls', () => {
      const results = [
        renderingTechniques.getCanvasFingerprint(),
        renderingTechniques.getWebGLFingerprint(),
        renderingTechniques.getFontDetection(),
        renderingTechniques.getCSSMediaFingerprint()
      ];

      results.forEach(result => {
        expect(result).toBeDefined();
        expect(typeof result.timestamp).toBe('number');
      });
    });
  });
});