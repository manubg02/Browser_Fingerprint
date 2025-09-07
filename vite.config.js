/**
 * Vite Configuration for Privacy-First Fingerprinting Demo
 * TFG - Manuel Bona 2025
 * GitHub: https://github.com/manubg02/tfg
 */

import { defineConfig } from 'vite';
import { resolve } from 'path';
import fs from "fs";

export default defineConfig({
  // Root directory for the demo
  root: './demo',
  
  // Public directory for static assets
  publicDir: '../public',
  
  // Build configuration
  build: {
    // Output directory (relative to root)
    outDir: '../dist',
    
    // Empty output directory before build
    emptyOutDir: true,
    
    // Generate source maps for debugging
    sourcemap: true,
    
    // Target modern browsers (Chrome 70+)
    target: 'chrome70',
    
    // Rollup options
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'demo/index.html')
      },
      output: {
        // Clean filenames for production
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]'
      }
    },
    
    // Minification options
    minify: 'terser',
    terserOptions: {
      compress: {
        // Remove console.log in production
        drop_console: true,
        drop_debugger: true
      }
    }
  },
  
  // Development server configuration
  server: {
    port: 3001,
    host: true, // Listen on all addresses
    open: true, // Auto-open browser
    cors: true,
    https: {
      key: fs.readFileSync("./certs/key.pem"),
      cert: fs.readFileSync("./certs/cert.pem"),
    },
    
    // Proxy API requests to backend server
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false
      },
      '/health': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false
      }
    }
  },
  
  // Preview server configuration (for built files)
  preview: {
    port: 3001,
    host: true,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false
      },
      '/health': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false
      }
    }
  },
  
  // Module resolution
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      '@demo': resolve(__dirname, './demo'),
      '@server': resolve(__dirname, './server')
    }
  },
  
  // CSS configuration
  css: {
    devSourcemap: true
  },
  
  // Plugin configuration
  plugins: [],
  
  // Optimization
  optimizeDeps: {
    // Include these dependencies in optimization
    include: []
  },
  
  // Environment variables
  define: {
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version || '5.0.0'),
    __BUILD_DATE__: JSON.stringify(new Date().toISOString()),
    __GITHUB_REPO__: JSON.stringify('https://github.com/manubg02/tfg')
  },
  
  // Experimental features
  experimental: {
    renderBuiltUrl(filename, { hostType }) {
      // Custom URL rendering if needed
      return filename;
    }
  }
});