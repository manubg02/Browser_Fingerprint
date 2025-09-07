/**
 * Simplified Unit Tests for Basic Techniques (src/techniques/basic.js)
 * Tests: User-Agent, Platform, Languages, Timezone
 * 
 * @version 5.7.0
 * @author TFG Tests - Simplified
 */

import { describe, it, expect, beforeEach } from 'vitest';

describe('Basic Techniques', () => {
  let basicTechniques;

  beforeEach(async () => {
    // Import the BasicTechniques class and instantiate it
    const BasicTechniques = (await import('../../src/techniques/basic.js')).default;
    basicTechniques = new BasicTechniques();
  });

  describe('getUserAgent', () => {
    it('should extract browser info from user agent', () => {
      const result = basicTechniques.getUserAgent();
      
      expect(result).toBeDefined();
      expect(result.available).toBe(true);
      expect(result.raw).toBeDefined();
      expect(result.raw).toBe(navigator.userAgent);
      expect(result.analysis).toBeDefined();
      expect(result.timestamp).toBeTypeOf('number');
      
      // Verify browser parsing works
      expect(result.analysis.browser).toBeDefined();
      expect(result.analysis.os).toBeDefined();
      expect(result.analysis.browser.name).toBeDefined();
    });

    it('should return consistent data for same user agent', () => {
      const result1 = basicTechniques.getUserAgent();
      const result2 = basicTechniques.getUserAgent();
      
      expect(result1.raw).toBe(result2.raw);
      expect(result1.analysis.browser.name).toBe(result2.analysis.browser.name);
    });

    it('should handle missing user agent gracefully', () => {
      // Mock navigator.userAgent as undefined/empty
      const originalUserAgent = Object.getOwnPropertyDescriptor(navigator, 'userAgent');
      Object.defineProperty(navigator, 'userAgent', {
        writable: true,
        value: undefined
      });

      const result = basicTechniques.getUserAgent();
      
      expect(result).toBeDefined();
      expect(result.available).toBe(false);
      expect(result.error).toBeDefined();
      
      // Restore original
      if (originalUserAgent) {
        Object.defineProperty(navigator, 'userAgent', originalUserAgent);
      }
    });
  });

  describe('getPlatform', () => {
    it('should extract platform information', () => {
      const result = basicTechniques.getPlatform();
      
      expect(result).toBeDefined();
      expect(result.available).toBe(true);
      expect(result.raw).toBe('Linux x86_64');
      expect(result.analysis).toBeDefined();
      expect(result.timestamp).toBeTypeOf('number');
    });

    it('should detect different architectures', () => {
      // Test with different platform values
      const platforms = ['Win32', 'MacIntel', 'Linux x86_64', 'Linux armv7l'];
      
      for (const platform of platforms) {
        const originalPlatform = Object.getOwnPropertyDescriptor(navigator, 'platform');
        Object.defineProperty(navigator, 'platform', {
          writable: true,
          value: platform
        });

        const result = basicTechniques.getPlatform();
        expect(result.raw).toBe(platform);
        
        // Restore original
        if (originalPlatform) {
          Object.defineProperty(navigator, 'platform', originalPlatform);
        }
      }
    });
  });

  describe('getLanguages', () => {
    it('should extract language preferences', () => {
      const result = basicTechniques.getLanguages();
      
      expect(result).toBeDefined();
      expect(result.available).toBe(true);
      expect(result.primary).toBe('en-US');
      expect(result.languages).toEqual(['en-US', 'en', 'es-ES']);
      expect(result.count).toBe(3);
      expect(result.analysis).toBeDefined();
      expect(result.analysis.primaryLanguage).toBe('en-US');
      expect(result.analysis.languageCount).toBe(3);
      expect(result.analysis.pattern).toBeDefined();
      expect(result.timestamp).toBeTypeOf('number');
    });

    it('should handle single language setup', () => {
      const originalLanguages = Object.getOwnPropertyDescriptor(navigator, 'languages');
      Object.defineProperty(navigator, 'languages', {
        writable: true,
        value: ['en-US']
      });

      const result = basicTechniques.getLanguages();
      
      expect(result.count).toBe(1);
      expect(result.primary).toBe('en-US');
      expect(result.languages).toEqual(['en-US']);
      expect(result.analysis.pattern).toBeDefined();
      
      // Restore original
      if (originalLanguages) {
        Object.defineProperty(navigator, 'languages', originalLanguages);
      }
    });

    it('should calculate language diversity', () => {
      // More languages should provide more information
      const originalLanguages = Object.getOwnPropertyDescriptor(navigator, 'languages');
      Object.defineProperty(navigator, 'languages', {
        writable: true,
        value: ['en-US', 'es-ES', 'fr-FR', 'de-DE']
      });

      const result = basicTechniques.getLanguages();
      
      expect(result.count).toBe(4);
      expect(result.languages).toEqual(['en-US', 'es-ES', 'fr-FR', 'de-DE']);
      expect(result.analysis.pattern).toBeDefined();
      
      // Restore original
      if (originalLanguages) {
        Object.defineProperty(navigator, 'languages', originalLanguages);
      }
    });
  });

  describe('getTimezone', () => {
    it('should extract timezone information', () => {
      const result = basicTechniques.getTimezone();
      
      expect(result).toBeDefined();
      expect(result.available).toBe(true);
      expect(result.timezone).toBe('Europe/Madrid');
      expect(result.offset).toBe(-120); // Mocked timezone offset
      expect(result.offsetHours).toBe(2);
      expect(result.analysis).toBeDefined();
      expect(result.timestamp).toBeTypeOf('number');
    });

    it('should detect timezone changes consistently', () => {
      const result = basicTechniques.getTimezone();
      
      // Timezone data should be consistent
      expect(result.timezone).toBe('Europe/Madrid');
      expect(result.offset).toBe(-120);
      expect(result.offsetHours).toBe(2);
      expect(result.analysis).toBeDefined();
    });

    it('should handle timezone calculation errors gracefully', () => {
      // Mock Intl to throw error
      const originalIntl = global.Intl;
      global.Intl = {
        DateTimeFormat: () => {
          throw new Error('Mock Intl error');
        }
      };

      const result = basicTechniques.getTimezone();
      
      expect(result).toBeDefined();
      expect(result.available).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error).toContain('Mock Intl error');
      
      // Restore original Intl
      global.Intl = originalIntl;
    });
  });

  describe('Integration Tests', () => {
    it('should return different data for different browser configurations', () => {
      const ua1 = basicTechniques.getUserAgent();
      const platform1 = basicTechniques.getPlatform();
      
      // Modify navigator properties
      const originalUserAgent = Object.getOwnPropertyDescriptor(navigator, 'userAgent');
      const originalPlatform = Object.getOwnPropertyDescriptor(navigator, 'platform');
      
      Object.defineProperty(navigator, 'userAgent', {
        writable: true,
        value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      });
      
      Object.defineProperty(navigator, 'platform', {
        writable: true,
        value: 'Win32'
      });

      const ua2 = basicTechniques.getUserAgent();
      const platform2 = basicTechniques.getPlatform();
      
      expect(ua1.raw).not.toBe(ua2.raw);
      expect(platform1.raw).not.toBe(platform2.raw);
      expect(ua2.raw).toContain('Windows NT 10.0');
      expect(platform2.raw).toBe('Win32');
      
      // Restore originals
      if (originalUserAgent) Object.defineProperty(navigator, 'userAgent', originalUserAgent);
      if (originalPlatform) Object.defineProperty(navigator, 'platform', originalPlatform);
    });

    it('should all techniques return proper basic structure', () => {
      const techniques = [
        () => basicTechniques.getUserAgent(),
        () => basicTechniques.getPlatform(),
        () => basicTechniques.getLanguages(),
        () => basicTechniques.getTimezone()
      ];

      for (const technique of techniques) {
        const result = technique();
        
        // Verify basic technique structure
        expect(result).toMatchObject({
          available: expect.any(Boolean),
          timestamp: expect.any(Number)
        });
        
        // Available results should have data
        if (result.available) {
          expect(result).not.toHaveProperty('error');
          expect(result.analysis).toBeDefined();
        } else {
          expect(result.error).toBeDefined();
        }
      }
    });
  });
});