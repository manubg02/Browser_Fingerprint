# 🔒 Privacy-First Web Fingerprinting System

**Advanced browser fingerprinting system with re-identification capabilities and privacy preservation through SHA-256 hashing**

## What is this?

Academic research project that implements **24 browser fingerprinting techniques** with an advanced re-identification system. Collects browser characteristics and stores only SHA-256 hashes (never raw data) to preserve privacy while enabling research on browser uniqueness and user tracking.

**Key Features:**
- **24 fingerprinting techniques** across 8 categories 
- **Privacy-first**: Only stores SHA-256 hashes, never raw data
- **re-identification accuracy** with weighted similarity algorithm
- **Private mode detection** across different platforms
- **13k+ Chrome extensions detection** via Web Accessible Resources

## Quick Start

### Prerequisites
- **Node.js** >= 18.0.0
- **Google Chrome** 70+ (recommended browser)

### Installation & Run
```bash
# Clone repository
git clone https://github.com/manubg02/tfg.git
cd tfg

#Generate certificates
chmod +x generate-certs.sh
./generate-certs.sh
# Complete setup and start everything
npm run dev:all
```

**That's it!** This single command:
-  Installs all dependencies
-  Starts HTTP server (port 3000) and HTTPS server (port 3443)  
-  Starts demo interface with HTTPS (port 3001)
-  Creates SQLite database automatically
-  Opens browser automatically at https://localhost:3001
-  Admin panel: http://localhost:3000/admin/ 


## How to Use

1. **Run the demo**: Access https://localhost:3001 in Chrome
There can also ber another remote use, it is generated dinamically by the local IP address:
➜  Local:   https://localhost:3001/
➜  Network: https://192.168.1.42:3001/   (For example)
2. **Generate fingerprint**: Click "🚀 Generate Fingerprint" 
3. **View results**: See all 24 techniques and their collected data
4. **Privacy preserved**: Only hashes are stored in the database, never raw data

## What Does It Collect?

The system implements 24 different fingerprinting techniques:

- **Basic (4)**: User-Agent, Platform, Languages, Timezone
- **Hardware (5)**: Screen Info, CPU/Memory, Touch Support, Browser State, Keyboard Layout  
- **Rendering (4)**: Canvas, WebGL, Font Detection (81 fonts), CSS Media Queries
- **Audio (3)**: Audio Context, Audio Processing, Audio Codecs
- **Network (3)**: WebRTC, Connection Info, Service Worker
- **Plugin (2)**: Plugin Detection, Media Plugin Support
- **Extensions (1)**: Chrome Extension Detection (13k+ extensions)
- **Performance (2)**: WebAssembly, Intersection Observer

## Privacy & Compliance

- **Hash-only storage**: Only SHA-256 hashes stored, never raw data
- **GDPR compliant**: Complete data erasure endpoints
- **Academic use only**: University research project
- **No commercial tracking**: Open source, non-commercial

## Technical Details

- **Backend**: Node.js + Express + SQLite
- **Frontend**: Vite + vanilla JavaScript  
- **Security**: HTTPS support, rate limiting, CORS protection
- **Database**: 114+ hash fields, optimized for privacy

## Project Structure

```
tfg/
├── src/                    # Core fingerprinting library
├── demo/                   # Interactive web demo
├── server/                 # Express API server + database
├── docs/                   # Technical documentation
└── certs/                  # SSL certificates (auto-generated)
```

## Academic Context

**Final Degree Project (TFG)**
- **Author**: Manuel Bona
- **University**: Universidad Carlos III de Madrid
- **Year**: 2024-2025
- **Purpose**: Academic research on browser fingerprinting and privacy

## License

MIT License - Academic and educational use encouraged