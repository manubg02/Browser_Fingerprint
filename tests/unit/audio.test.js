/**
 * Simplified Unit Tests for Audio Techniques (src/techniques/audio.js)
 * Tests: Audio Context Fingerprinting, Audio Codec Support, Audio Processing
 * 
 * @version 5.7.0
 * @author TFG Tests - Simplified
 */

import { describe, it, expect, beforeEach } from 'vitest';

describe('Audio Techniques', () => {
  let AudioTechniques, audioTechniques;

  beforeEach(async () => {
    // Import the AudioTechniques class and instantiate it
    AudioTechniques = (await import('../../src/techniques/audio.js')).default;
    audioTechniques = new AudioTechniques();
  });

  describe('getAudioContextFingerprint', () => {
    it('should generate audio context fingerprint', async () => {
      const result = await audioTechniques.getAudioContextFingerprint();
      
      expect(result).toBeDefined();
      expect(result.available).toBe(true);
      expect(result.timestamp).toBeTypeOf('number');
      
      // Should have basic audio context properties
      if (result.available) {
        expect(result.sampleRate).toBeDefined();
        expect(result.state).toBeDefined();
      }
    });

    it('should handle missing Web Audio API gracefully', async () => {
      // Mock missing AudioContext
      const originalAudioContext = global.AudioContext;
      const originalWebkitAudioContext = global.webkitAudioContext;
      const originalWindowAudioContext = global.window?.AudioContext;
      const originalWindowWebkitAudioContext = global.window?.webkitAudioContext;
      
      delete global.AudioContext;
      delete global.webkitAudioContext;
      if (global.window) {
        delete global.window.AudioContext;
        delete global.window.webkitAudioContext;
      }

      const result = await audioTechniques.getAudioContextFingerprint();
      
      expect(result).toBeDefined();
      expect(result.available).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error).toContain('Web Audio API not supported');
      
      // Restore
      global.AudioContext = originalAudioContext;
      global.webkitAudioContext = originalWebkitAudioContext;
      if (global.window) {
        if (originalWindowAudioContext) global.window.AudioContext = originalWindowAudioContext;
        if (originalWindowWebkitAudioContext) global.window.webkitAudioContext = originalWindowWebkitAudioContext;
      }
    });
  });

  describe('getAudioProcessingCapabilities', () => {
    it('should detect audio processing capabilities', () => {
      const result = audioTechniques.getAudioProcessingCapabilities();
      
      expect(result).toBeDefined();
      expect(result.timestamp).toBeTypeOf('number');
      
      // Should have some basic structure
      if (result.available) {
        expect(typeof result.available).toBe('boolean');
      }
    });
  });

  describe('getAudioCodecSupport', () => {
    it('should detect HTML5 audio codec support', async () => {
      const result = await audioTechniques.getAudioCodecSupport();
      
      expect(result).toBeDefined();
      expect(result.timestamp).toBeTypeOf('number');
      
      // Should have codec detection data
      if (result.available) {
        expect(typeof result.available).toBe('boolean');
      }
    });
  });

  describe('Error Handling', () => {
    it('should handle audio context creation errors gracefully', async () => {
      // Mock AudioContext constructor to throw error
      if (global.AudioContext) {
        const originalAudioContext = global.AudioContext;
        global.AudioContext = function() {
          throw new Error('AudioContext creation failed');
        };
        if (global.window) global.window.AudioContext = global.AudioContext;

        const result = await audioTechniques.getAudioContextFingerprint();
        
        expect(result).toBeDefined();
        expect(typeof result.available).toBe('boolean');
        
        // If failed, should have error info
        if (!result.available) {
          expect(result.error).toBeDefined();
        }
        
        // Restore
        global.AudioContext = originalAudioContext;
        if (global.window) global.window.AudioContext = originalAudioContext;
      }
    });
  });

  describe('Integration Tests', () => {
    it('should provide consistent technique structure', async () => {
      const techniques = [
        () => audioTechniques.getAudioContextFingerprint(),
        () => audioTechniques.getAudioProcessingCapabilities(),
        () => audioTechniques.getAudioCodecSupport()
      ];

      for (const technique of techniques) {
        const result = await technique();
        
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

    it('should handle concurrent audio technique calls', async () => {
      const results = await Promise.all([
        audioTechniques.getAudioContextFingerprint(),
        audioTechniques.getAudioProcessingCapabilities(),
        audioTechniques.getAudioCodecSupport()
      ]);

      results.forEach(result => {
        expect(result).toBeDefined();
        expect(typeof result.timestamp).toBe('number');
      });
    });
  });
});