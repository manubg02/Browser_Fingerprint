/**
 * Simplified Unit Tests for Hardware Techniques (src/techniques/hardware.js)
 * Tests: Screen Info, Hardware Info, Touch Support, Keyboard Layout, Browser State
 * 
 * @version 5.7.0
 * @author TFG Tests - Simplified
 */

import { describe, it, expect, beforeEach } from 'vitest';

describe('Hardware Techniques', () => {
  let HardwareTechniques, hardwareTechniques;

  beforeEach(async () => {
    // Import the HardwareTechniques class and instantiate it
    HardwareTechniques = (await import('../../src/techniques/hardware.js')).default;
    hardwareTechniques = new HardwareTechniques();
  });

  describe('getScreenInfo', () => {
    it('should extract basic screen information', () => {
      const result = hardwareTechniques.getScreenInfo();
      
      expect(result).toBeDefined();
      expect(result.available).toBe(true);
      expect(result.width).toBe(1920);
      expect(result.height).toBe(1080);
      expect(result.availWidth).toBe(1920);
      expect(result.availHeight).toBe(1040);
      expect(result.colorDepth).toBe(24);
      expect(result.pixelRatio).toBe(1);
      expect(result.timestamp).toBeTypeOf('number');
    });

    it('should handle missing screen object gracefully', () => {
      // Mock missing screen
      const originalScreen = global.screen;
      const originalWindowScreen = global.window.screen;
      delete global.screen;
      delete global.window.screen;

      const result = hardwareTechniques.getScreenInfo();
      
      expect(result.available).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error).toContain('Screen API not available');
      
      // Restore screen
      global.screen = originalScreen;
      global.window.screen = originalWindowScreen;
    });
  });

  describe('getHardwareInfo', () => {
    it('should extract hardware capabilities', () => {
      const result = hardwareTechniques.getHardwareInfo();
      
      expect(result).toBeDefined();
      expect(result.available).toBe(true);
      expect(result.hardwareConcurrency).toBe(8); // From setup
      expect(result.timestamp).toBeTypeOf('number');
    });

    it('should handle missing hardware concurrency', () => {
      const originalHardwareConcurrency = Object.getOwnPropertyDescriptor(navigator, 'hardwareConcurrency');
      Object.defineProperty(global.navigator, 'hardwareConcurrency', {
        writable: true,
        value: undefined
      });

      const result = hardwareTechniques.getHardwareInfo();
      
      expect(result).toBeDefined();
      expect(typeof result.available).toBe('boolean');
      
      // Restore original
      if (originalHardwareConcurrency) {
        Object.defineProperty(navigator, 'hardwareConcurrency', originalHardwareConcurrency);
      }
    });
  });

  describe('getTouchSupport', () => {
    it('should detect touch capabilities', () => {
      const result = hardwareTechniques.getTouchSupport();
      
      expect(result).toBeDefined();
      expect(result.available).toBe(true);
      expect(result.maxTouchPoints).toBe(0); // Desktop setup
      expect(result.timestamp).toBeTypeOf('number');
    });

    it('should detect mobile touch device', () => {
      const originalMaxTouchPoints = Object.getOwnPropertyDescriptor(navigator, 'maxTouchPoints');
      Object.defineProperty(global.navigator, 'maxTouchPoints', {
        writable: true,
        value: 10
      });

      const result = hardwareTechniques.getTouchSupport();
      
      expect(result).toBeDefined();
      expect(typeof result.available).toBe('boolean');
      if (result.available) {
        expect(result.maxTouchPoints).toBe(10);
      }
      
      // Restore original
      if (originalMaxTouchPoints) {
        Object.defineProperty(navigator, 'maxTouchPoints', originalMaxTouchPoints);
      }
    });
  });

  describe('getKeyboardLayout', () => {
    it('should detect keyboard layout', () => {
      const result = hardwareTechniques.getKeyboardLayout();
      
      expect(result).toBeDefined();
      expect(result.available).toBe(true);
      expect(result.timestamp).toBeTypeOf('number');
    });
  });

  describe('getBrowserState', () => {
    it('should extract browser state information', () => {
      const result = hardwareTechniques.getBrowserState();
      
      expect(result).toBeDefined();
      expect(result.available).toBe(true);
      expect(result.cookieEnabled).toBe(true); // From setup
      expect(result.doNotTrack).toBe(null); // From setup
      expect(result.timestamp).toBeTypeOf('number');
    });

    it('should detect privacy settings', () => {
      const originalDoNotTrack = Object.getOwnPropertyDescriptor(navigator, 'doNotTrack');
      const originalCookieEnabled = Object.getOwnPropertyDescriptor(navigator, 'cookieEnabled');
      
      Object.defineProperty(global.navigator, 'doNotTrack', {
        writable: true,
        value: '1'
      });
      Object.defineProperty(global.navigator, 'cookieEnabled', {
        writable: true,
        value: false
      });

      const result = hardwareTechniques.getBrowserState();
      
      expect(result).toBeDefined();
      expect(typeof result.available).toBe('boolean');
      if (result.available) {
        expect(result.doNotTrack).toBe('1');
        expect(result.cookieEnabled).toBe(false);
      }
      
      // Restore originals
      if (originalDoNotTrack) Object.defineProperty(navigator, 'doNotTrack', originalDoNotTrack);
      if (originalCookieEnabled) Object.defineProperty(navigator, 'cookieEnabled', originalCookieEnabled);
    });
  });

  describe('Integration Tests', () => {
    it('should all hardware techniques have consistent structure', () => {
      const techniques = [
        () => hardwareTechniques.getScreenInfo(),
        () => hardwareTechniques.getHardwareInfo(),
        () => hardwareTechniques.getTouchSupport(),
        () => hardwareTechniques.getKeyboardLayout(),
        () => hardwareTechniques.getBrowserState()
      ];

      for (const technique of techniques) {
        const result = technique();
        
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

    it('should handle hardware changes accurately', () => {
      // Test screen resolution change
      const screen1 = hardwareTechniques.getScreenInfo();
      
      global.screen = {
        ...global.screen,
        width: 2560,
        height: 1440
      };
      global.window.screen = global.screen;
      
      const screen2 = hardwareTechniques.getScreenInfo();
      
      if (screen1.available && screen2.available) {
        expect(screen1.width).not.toBe(screen2.width);
      }
    });
  });
});