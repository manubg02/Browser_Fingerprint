# Project Structure

```
tfg/
├── src/
│   ├── WebFingerprinter.js          # Master orchestrator
│   ├── api-client.js                # Robust HTTP client with retry logic and error handling
│   ├── utils.js                     # Shared utilities and helper functions (SHA-256 hashing)
│   └── techniques/
│       ├── basic.js                 # 4 basic techniques: User-Agent, Platform, Languages, Timezone
│       ├── hardware.js              # 5 hardware techniques: Screen, CPU, Memory, Touch, Browser State
│       ├── rendering.js             # 4 rendering techniques: Canvas, WebGL, Fonts, CSS Media Queries
│       ├── audio.js                 # 3 audio techniques: Audio Context, Processing, Codec Support
│       ├── network.js               # 3 network techniques: WebRTC, Connection Info, Service Worker
│       ├── plugins.js               # 2 plugin techniques: Plugin Detection, Media Plugin Support
│       ├── extension.js             # 1 extension technique: Chrome Extension Detection via WAR
│       └── performance.js           # 2 performance techniques: WebAssembly, Intersection Observer
├── demo/
│   ├── index.html                   # Interactive demo
│   ├── style.css                    # CSS
│   └── demo.js                      # Demo JavaScript
├── admin/
│   ├── index.html                   # Admin panel interface
│   ├── admin.css                    # Admin panel styling
│   └── admin.js                     # Admin panel JavaScript (authentication, dashboard, management)
├── server/
│   ├── index.js                     # Express server
│   ├── reidentification.js          # Advanced re-identification algorithm
│   ├── weights.js                   # Weighted similarity algorithm (114 points) with OS bonuses
│   ├── database/
│   │   ├── index.js                 # SQLite connection and configuration
│   │   ├── operations.js            # CRUD operations and advanced database logic
│   │   └── schema.js                # Complete schema (users, fingerprints, visits, analytics)
│   ├── routes/
│   │   ├── fingerprint.js           # API endpoints for 24 techniques and statistics
│   │   ├── admin.js                 # Admin panel API endpoints (data, users, live updates)
│   │   └── auth.js                  # Authentication routes (register, login, JWT verification)
│   ├── data/
│   │   ├── fingerprints.db          # SQLite database (auto-generated)
│   │   ├── extensions.json          # Chrome extension data for re-identification
│   │   └── admin.json               # Admin credentials and configuration (auto-generated)
│   ├── package.json                 # Server dependencies
│   └── node_modules/                # Server dependencies (installed)
├── src/data/
│   └── extensions.json              # Chrome extension database (13k+ extensions)
├── node_modules/                    # Main project dependencies
├── package.json                     # Dependencies and automated scripts
├── package-lock.json               # Dependency lock file
├── vite.config.js                   # Build and development configuration
├── project-structure.md            # This file - project structure documentation
└── README.md                        # Main project documentation
```