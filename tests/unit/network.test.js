/**
 * Simplified Unit Tests for Network Techniques (src/techniques/network.js)
 * Tests: WebRTC, Connection Info, Service Worker
 * 
 * @version 5.7.0
 * @author TFG Tests - Simplified
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('Network Techniques', () => {
  let NetworkTechniques, networkTechniques;

  beforeEach(async () => {
    // Import the NetworkTechniques class and instantiate it
    NetworkTechniques = (await import('../../src/techniques/network.js')).default;
    networkTechniques = new NetworkTechniques();
  });

  describe('getWebRTCFingerprint', () => {
    it('should extract WebRTC fingerprint', async () => {
      const result = await networkTechniques.getWebRTCFingerprint();
      
      expect(result).toBeDefined();
      expect(result.timestamp).toBeTypeOf('number');
      expect(typeof result.available).toBe('boolean');
    });

    it('should handle missing WebRTC API gracefully', async () => {
      // Mock missing RTCPeerConnection
      const originalRTC = global.RTCPeerConnection;
      const originalWindowRTC = global.window?.RTCPeerConnection;
      delete global.RTCPeerConnection;
      if (global.window) delete global.window.RTCPeerConnection;

      const result = await networkTechniques.getWebRTCFingerprint();
      
      expect(result).toBeDefined();
      expect(typeof result.available).toBe('boolean');
      
      // Restore
      global.RTCPeerConnection = originalRTC;
      if (global.window && originalWindowRTC) global.window.RTCPeerConnection = originalWindowRTC;
    });
  });

  describe('getConnectionInfo', () => {
    it('should extract connection information', () => {
      const result = networkTechniques.getConnectionInfo();
      
      expect(result).toBeDefined();
      expect(result.timestamp).toBeTypeOf('number');
      expect(typeof result.available).toBe('boolean');
    });
  });

  describe('getServiceWorkerFingerprint', () => {
    it('should extract service worker fingerprint', async () => {
      const result = await networkTechniques.getServiceWorkerFingerprint();
      
      expect(result).toBeDefined();
      expect(result.timestamp).toBeTypeOf('number');
      expect(typeof result.available).toBe('boolean');
    });

    it('should handle missing Service Worker API', async () => {
      // Mock missing serviceWorker by setting to undefined
      const originalSW = global.navigator.serviceWorker;
      Object.defineProperty(global.navigator, 'serviceWorker', {
        writable: true,
        value: undefined
      });

      const result = await networkTechniques.getServiceWorkerFingerprint();
      
      expect(result).toBeDefined();
      expect(typeof result.available).toBe('boolean');
      
      // Restore
      Object.defineProperty(global.navigator, 'serviceWorker', {
        writable: true,
        value: originalSW
      });
    });
  });

  describe('Integration Tests', () => {
    it('should all network techniques have consistent structure', async () => {
      const techniques = [
        () => networkTechniques.getWebRTCFingerprint(),
        () => networkTechniques.getConnectionInfo(),
        () => networkTechniques.getServiceWorkerFingerprint()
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

    it('should handle concurrent network technique calls', async () => {
      const promises = [
        networkTechniques.getWebRTCFingerprint(),
        networkTechniques.getConnectionInfo(),
        networkTechniques.getServiceWorkerFingerprint()
      ];

      const results = await Promise.allSettled(promises);
      
      results.forEach(settledResult => {
        if (settledResult.status === 'fulfilled') {
          const result = settledResult.value;
          expect(result).toBeDefined();
          expect(typeof result.timestamp).toBe('number');
        }
      });
    });
  });
});