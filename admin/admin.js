/**
 * TFG Admin Panel - Secure Management Interface
 * Complete JavaScript implementation with authentication and user management
 * @version 2.0.0
 * @author Manuel Bona - TFG 2025
 */

// Spanish date format utility (DD/MM/YYYY)
function formatSpainTime(dateString) {
    if (!dateString) return 'N/A';
    
    try {
        const date = new Date(dateString);
        
        // Spanish date format: DD/MM/YYYY, HH:MM:SS
        return date.toLocaleString('en-GB', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        });
    } catch (error) {
        console.warn('Date formatting error:', error);
        return dateString;
    }
}

class AdminPanel {
    constructor() {
        this.token = localStorage.getItem('admin_token');
        this.baseURL = this.detectBaseURL();
        this.eventSource = null;
        this.currentUser = null;
        this.refreshInterval = null;
        
        // State management
        this.state = {
            authenticated: false,
            users: [],
            fingerprints: [],
            stats: {},
            loading: false,
            connecting: false
        };
        
        // Initialize panel
        this.init();
    }
    
    /**
     * Initialize the admin panel
     */
    async init() {
        console.log('🔐 Initializing TFG Admin Panel...');
        
        try {
            // Check authentication status
            await this.checkAuthStatus();
            
            if (this.state.authenticated) {
                this.showDashboard();
                await this.loadDashboardData();
                this.setupEventListeners();
                this.connectLiveUpdates();
            } else {
                this.showAuthScreen();
            }
        } catch (error) {
            console.error('❌ Failed to initialize admin panel:', error);
            this.showError('Failed to initialize admin panel');
            this.showAuthScreen();
        }
    }
    
    /**
     * Detect the correct base URL for API calls
     */
    detectBaseURL() {
        if (typeof window !== 'undefined') {
            const hostname = window.location.hostname;
            const protocol = window.location.protocol;
            const isHTTPS = protocol === 'https:';
            
            // Use HTTPS port if available, otherwise HTTP
            const port = isHTTPS ? 3443 : 3000;
            return `${protocol}//${hostname}:${port}`;
        }
        return 'http://localhost:3000';
    }
    
    /**
     * Check authentication status
     */
    async checkAuthStatus() {
        if (!this.token) {
            // Check if we need initial setup
            const setupStatus = await this.checkSetupStatus();
            this.state.needsSetup = setupStatus.needsSetup;
            return;
        }
        
        try {
            const response = await this.apiCall('/api/auth/verify', 'POST');
            if (response.success) {
                this.state.authenticated = true;
                this.currentUser = response.data;
                console.log('✅ Authentication verified:', this.currentUser.username);
            } else {
                this.clearAuth();
            }
        } catch (error) {
            console.warn('⚠️ Token verification failed:', error.message);
            this.clearAuth();
        }
    }
    
    /**
     * Check if initial setup is needed
     */
    async checkSetupStatus() {
        try {
            const response = await this.apiCall('/api/auth/check-setup', 'POST');
            return response.data;
        } catch (error) {
            console.error('❌ Failed to check setup status:', error);
            return { needsSetup: true, hasAdmin: false };
        }
    }
    
    /**
     * Show appropriate authentication screen
     */
    async showAuthScreen() {
        this.hideAllScreens();
        
        if (this.state.needsSetup) {
            document.getElementById('setup-screen').style.display = 'flex';
            this.setupRegistrationForm();
        } else {
            document.getElementById('login-screen').style.display = 'flex';
            this.setupLoginForm();
        }
    }
    
    /**
     * Setup registration form handlers
     */
    setupRegistrationForm() {
        const form = document.getElementById('setup-form');
        const usernameInput = document.getElementById('setup-username');
        const passwordInput = document.getElementById('setup-password');
        const confirmPasswordInput = document.getElementById('setup-password-confirm');
        const errorDiv = document.getElementById('setup-error');
        
        form.onsubmit = async (e) => {
            e.preventDefault();
            errorDiv.style.display = 'none';
            
            const username = usernameInput.value.trim();
            const password = passwordInput.value;
            const confirmPassword = confirmPasswordInput.value;
            
            // Validation
            if (username.length < 3) {
                this.showFormError(errorDiv, 'Username must be at least 3 characters long');
                return;
            }
            
            if (password.length < 8) {
                this.showFormError(errorDiv, 'Password must be at least 8 characters long');
                return;
            }
            
            if (password !== confirmPassword) {
                this.showFormError(errorDiv, 'Passwords do not match');
                return;
            }
            
            // Submit registration
            try {
                this.showLoadingOverlay();
                const response = await this.apiCall('/api/auth/register', 'POST', {
                    username,
                    password
                });
                
                if (response.success) {
                    this.showSuccess('Admin account created successfully! Please login.');
                    this.state.needsSetup = false;
                    setTimeout(() => {
                        this.showAuthScreen(); // This will show login screen
                    }, 2000);
                } else {
                    this.showFormError(errorDiv, response.error || 'Registration failed');
                }
            } catch (error) {
                console.error('❌ Registration error:', error);
                this.showFormError(errorDiv, error.message || 'Registration failed');
            } finally {
                this.hideLoadingOverlay();
            }
        };
    }
    
    /**
     * Setup login form handlers
     */
    setupLoginForm() {
        const form = document.getElementById('login-form');
        const usernameInput = document.getElementById('login-username');
        const passwordInput = document.getElementById('login-password');
        const errorDiv = document.getElementById('login-error');
        
        form.onsubmit = async (e) => {
            e.preventDefault();
            errorDiv.style.display = 'none';
            
            const username = usernameInput.value.trim();
            const password = passwordInput.value;
            
            if (!username || !password) {
                this.showFormError(errorDiv, 'Please enter both username and password');
                return;
            }
            
            try {
                this.showLoadingOverlay();
                const response = await this.apiCall('/api/auth/login', 'POST', {
                    username,
                    password
                });
                
                if (response.success) {
                    // Store token and user info
                    this.token = response.data.token;
                    this.currentUser = response.data;
                    localStorage.setItem('admin_token', this.token);
                    
                    this.state.authenticated = true;
                    
                    console.log('✅ Login successful:', this.currentUser.username);
                    this.showSuccess('Login successful! Loading dashboard...');
                    
                    // Show dashboard after brief delay
                    setTimeout(async () => {
                        this.showDashboard();
                        await this.loadDashboardData();
                        this.setupEventListeners();
                        this.connectLiveUpdates();
                    }, 1500);
                } else {
                    this.showFormError(errorDiv, response.error || 'Login failed');
                }
            } catch (error) {
                console.error('❌ Login error:', error);
                this.showFormError(errorDiv, error.message || 'Login failed');
            } finally {
                this.hideLoadingOverlay();
            }
        };
    }
    
    /**
     * Show dashboard
     */
    showDashboard() {
        this.hideAllScreens();
        document.getElementById('admin-dashboard').style.display = 'block';
        console.log('📊 Dashboard loaded');
    }
    
    /**
     * Load dashboard data
     */
    async loadDashboardData() {
        try {
            this.showDataLoading();
            
            const response = await this.apiCall('/admin/api/data', 'GET');
            if (response.success) {
                console.log('📊 Received data:', response.data);
                console.log('👥 Users data type:', typeof response.data.recentUsers, 'Is array:', Array.isArray(response.data.recentUsers));
                
                this.state.stats = response.data;
                this.state.users = response.data.recentUsers || [];
                this.state.fingerprints = response.data.recentFingerprints || [];
                
                this.updateStats();
                this.renderUsers();
                this.renderFingerprints();
                this.updateSystemInfo();
                
                console.log('✅ Dashboard data loaded');
            } else {
                throw new Error(response.error || 'Failed to load dashboard data');
            }
        } catch (error) {
            console.error('❌ Failed to load dashboard data:', error);
            this.showError('Failed to load dashboard data');
        }
    }
    
    /**
     * Update statistics display
     */
    updateStats() {
        const stats = this.state.stats;
        
        document.getElementById('user-count').textContent = stats.userCount || 0;
        document.getElementById('fingerprint-count').textContent = stats.fingerprintCount || 0;
        document.getElementById('extension-count').textContent = stats.extensionStats?.total_extensions || 0;
        document.getElementById('avg-extensions').textContent = stats.extensionStats?.average_extensions || 0;
    }
    
    /**
     * Render users list
     */
    renderUsers() {
        const container = document.getElementById('users-container');
        const users = this.state.users;
        
        console.log('🔍 Users data:', users, 'Type:', typeof users, 'Is array:', Array.isArray(users));
        console.log('🔍 Users length:', users?.length);
        console.log('🔍 First user:', users?.[0]);
        
        if (!users || !Array.isArray(users) || users.length === 0) {
            console.warn('⚠️ No users to display:', { users, isArray: Array.isArray(users), length: users?.length });
            container.innerHTML = '<div class="loading">No users found</div>';
            return;
        }
        
        container.innerHTML = users.map(user => {
            const visitText = user.visit_count === 1 ? 'visit' : 'visits';
            const lastSeen = formatSpainTime(user.last_seen);
            const firstSeen = formatSpainTime(user.first_seen);
            
            return `
                <div class="data-item" data-user-uuid="${user.uuid}">
                    <div class="data-info">
                        <div class="data-title">${user.uuid}</div>
                        <div class="data-meta">
                            <span>👁️ ${user.visit_count} ${visitText}</span>
                            <span>🕒 Last: ${lastSeen}</span>
                            <span>📅 First: ${firstSeen}</span>
                            <span>🧩 Extensions: ${user.extension_count || 0}</span>
                        </div>
                    </div>
                    <div class="data-actions">
                        <button class="btn btn-danger btn-small" onclick="adminPanel.deleteUser('${user.uuid}')">
                            🗑️ Delete
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }
    
    /**
     * Render fingerprints list
     */
    renderFingerprints() {
        const container = document.getElementById('fingerprints-container');
        const fingerprints = this.state.fingerprints;
        
        if (!fingerprints || fingerprints.length === 0) {
            container.innerHTML = '<div class="loading">No fingerprints found</div>';
            return;
        }
        
        container.innerHTML = fingerprints.map(fp => {
            const createdAt = formatSpainTime(fp.created_at);
            
            return `
                <div class="data-item">
                    <div class="data-info">
                        <div class="data-title">FP #${fp.id}</div>
                        <div class="data-meta">
                            <span>👤 ${fp.user_uuid}</span>
                            <span>⚡ ${fp.total_techniques} techniques</span>
                            <span>🕒 ${createdAt}</span>
                        </div>
                    </div>
                    <div class="data-actions">
                        <button class="btn btn-danger btn-small" onclick="adminPanel.deleteFingerprint(${fp.id})">
                            🗑️ Delete
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }
    
    /**
     * Update system information
     */
    updateSystemInfo() {
        const stats = this.state.stats;
        
        // Database health
        const dbHealth = document.getElementById('db-health');
        if (stats.databaseStats?.status === 'healthy') {
            dbHealth.textContent = 'Healthy';
            dbHealth.className = 'health-status healthy';
        } else {
            dbHealth.textContent = 'Warning';
            dbHealth.className = 'health-status warning';
        }
        
        // Extension health
        const extHealth = document.getElementById('ext-health');
        const extUsers = stats.extensionStats?.total_users || 0;
        if (extUsers > 0) {
            extHealth.textContent = `${extUsers} Users`;
            extHealth.className = 'health-status healthy';
        } else {
            extHealth.textContent = 'No Data';
            extHealth.className = 'health-status warning';
        }
    }
    
    /**
     * Setup event listeners
     */
    setupEventListeners() {
        // Logout button
        document.getElementById('logout-btn').onclick = () => this.logout();
        
        // Refresh button
        document.getElementById('refresh-btn').onclick = () => this.loadDashboardData();
        
        // Clear all data button
        document.getElementById('clear-all-btn').onclick = () => this.confirmClearAllData();
        
        // Search and filter functionality
        this.setupSearchAndFilter();
        
        // Modal handlers
        this.setupModalHandlers();
    }
    
    /**
     * Setup search and filter functionality
     */
    setupSearchAndFilter() {
        const searchInput = document.getElementById('user-search');
        const sortSelect = document.getElementById('user-sort');
        
        if (searchInput) {
            searchInput.oninput = () => this.filterUsers();
        }
        
        if (sortSelect) {
            sortSelect.onchange = () => this.filterUsers();
        }
    }
    
    /**
     * Filter users based on search and sort criteria
     */
    filterUsers() {
        const searchTerm = document.getElementById('user-search')?.value.toLowerCase() || '';
        const sortBy = document.getElementById('user-sort')?.value || 'recent';
        
        let filteredUsers = [...this.state.users];
        
        // Apply search filter
        if (searchTerm) {
            filteredUsers = filteredUsers.filter(user => 
                user.uuid.toLowerCase().includes(searchTerm)
            );
        }
        
        // Apply sorting
        switch (sortBy) {
            case 'oldest':
                filteredUsers.sort((a, b) => new Date(a.first_seen) - new Date(b.first_seen));
                break;
            case 'most-fingerprints':
                filteredUsers.sort((a, b) => (b.visit_count || 0) - (a.visit_count || 0));
                break;
            case 'most-extensions':
                filteredUsers.sort((a, b) => (b.extension_count || 0) - (a.extension_count || 0));
                break;
            default: // recent
                filteredUsers.sort((a, b) => new Date(b.last_seen) - new Date(a.last_seen));
        }
        
        // Temporarily update users for rendering
        const originalUsers = this.state.users;
        this.state.users = filteredUsers;
        this.renderUsers();
        this.state.users = originalUsers;
    }
    
    /**
     * Setup modal handlers
     */
    setupModalHandlers() {
        document.getElementById('modal-cancel').onclick = () => this.hideModal();
        document.getElementById('modal-confirm').onclick = () => {
            if (this.pendingAction) {
                this.pendingAction();
                this.pendingAction = null;
            }
            this.hideModal();
        };
    }
    
    /**
     * Connect to live updates
     */
    connectLiveUpdates() {
        if (!this.token) {
            console.warn('⚠️ No token available for live updates');
            return;
        }
        
        try {
            console.log('🔗 Connecting to live updates with token...');
            const url = `${this.baseURL}/admin/api/live?token=${this.token}`;
            this.eventSource = new EventSource(url);
            
            this.eventSource.onopen = () => {
                console.log('✅ Live updates connected');
                document.getElementById('connection-status').className = 'status-dot connected';
                this.state.connecting = false;
            };
            
            this.eventSource.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    if (data.error) {
                        console.warn('⚠️ Live update error:', data.error);
                        return;
                    }
                    
                    // Update data
                    this.state.stats = data;
                    this.state.users = data.recentUsers || [];
                    this.state.fingerprints = data.recentFingerprints || [];
                    
                    // Update display
                    this.updateStats();
                    this.renderUsers();
                    this.renderFingerprints();
                    this.updateSystemInfo();
                    
                } catch (error) {
                    console.error('❌ Failed to process live update:', error);
                }
            };
            
            this.eventSource.onerror = (error) => {
                console.warn('⚠️ Live updates connection error:', error);
                document.getElementById('connection-status').className = 'status-dot disconnected';
                
                // Retry connection after delay
                setTimeout(() => this.reconnectLiveUpdates(), 5000);
            };
            
        } catch (error) {
            console.error('❌ Failed to connect live updates:', error);
        }
    }
    
    /**
     * Reconnect live updates
     */
    reconnectLiveUpdates() {
        if (this.eventSource) {
            this.eventSource.close();
        }
        this.connectLiveUpdates();
    }
    
    /**
     * Delete user with confirmation
     */
    async deleteUser(uuid) {
        this.showModal(
            'Delete User',
            `Are you sure you want to delete user ${uuid}? This will remove all their data including fingerprints and extensions.`,
            async () => {
                try {
                    this.showLoadingOverlay();
                    
                    const response = await this.apiCall(`/admin/api/user/${uuid}`, 'DELETE');
                    if (response.success) {
                        this.showSuccess('User deleted successfully');
                        // Data will update via live updates
                    } else {
                        throw new Error(response.error || 'Failed to delete user');
                    }
                } catch (error) {
                    console.error('❌ Failed to delete user:', error);
                    this.showError('Failed to delete user: ' + error.message);
                } finally {
                    this.hideLoadingOverlay();
                }
            }
        );
    }
    
    /**
     * Delete fingerprint with confirmation
     */
    async deleteFingerprint(id) {
        this.showModal(
            'Delete Fingerprint',
            `Are you sure you want to delete fingerprint #${id}?`,
            async () => {
                try {
                    this.showLoadingOverlay();
                    
                    const response = await this.apiCall(`/admin/api/fingerprint/${id}`, 'DELETE');
                    if (response.success) {
                        this.showSuccess('Fingerprint deleted successfully');
                        // Data will update via live updates
                    } else {
                        throw new Error(response.error || 'Failed to delete fingerprint');
                    }
                } catch (error) {
                    console.error('❌ Failed to delete fingerprint:', error);
                    this.showError('Failed to delete fingerprint: ' + error.message);
                } finally {
                    this.hideLoadingOverlay();
                }
            }
        );
    }
    
    /**
     * Confirm clear all data
     */
    confirmClearAllData() {
        this.showModal(
            'Clear All Data',
            '⚠️ WARNING: This will permanently delete ALL users, fingerprints, and extension data. This action cannot be undone!',
            async () => {
                try {
                    this.showLoadingOverlay();
                    
                    const response = await this.apiCall('/admin/api/clear-all', 'DELETE');
                    if (response.success) {
                        this.showSuccess('All data cleared successfully');
                        // Data will update via live updates
                    } else {
                        throw new Error(response.error || 'Failed to clear data');
                    }
                } catch (error) {
                    console.error('❌ Failed to clear all data:', error);
                    this.showError('Failed to clear data: ' + error.message);
                } finally {
                    this.hideLoadingOverlay();
                }
            }
        );
    }
    
    /**
     * Logout
     */
    async logout() {
        try {
            // Call logout endpoint
            await this.apiCall('/api/auth/logout', 'POST');
        } catch (error) {
            console.warn('⚠️ Logout API call failed:', error);
        }
        
        this.clearAuth();
        this.showSuccess('Logged out successfully');
        setTimeout(() => this.showAuthScreen(), 1500);
    }
    
    /**
     * Clear authentication data
     */
    clearAuth() {
        this.token = null;
        this.currentUser = null;
        this.state.authenticated = false;
        localStorage.removeItem('admin_token');
        
        // Close live updates connection
        if (this.eventSource) {
            this.eventSource.close();
            this.eventSource = null;
        }
        
        // Clear refresh interval
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
            this.refreshInterval = null;
        }
    }
    
    // === UTILITY METHODS ===
    
    /**
     * Make API call with authentication
     */
    async apiCall(endpoint, method = 'GET', data = null) {
        const url = `${this.baseURL}${endpoint}`;
        const options = {
            method,
            headers: {
                'Content-Type': 'application/json',
            }
        };
        
        // Add authorization header if we have a token
        if (this.token) {
            options.headers['Authorization'] = `Bearer ${this.token}`;
        }
        
        // Add request body for POST/PUT/DELETE
        if (data) {
            options.body = JSON.stringify(data);
        }
        
        const response = await fetch(url, options);
        const result = await response.json();
        
        if (!response.ok) {
            throw new Error(result.error || `HTTP ${response.status}`);
        }
        
        return result;
    }
    
    /**
     * Show/hide screens
     */
    hideAllScreens() {
        ['setup-screen', 'login-screen', 'admin-dashboard'].forEach(id => {
            document.getElementById(id).style.display = 'none';
        });
    }
    
    showDataLoading() {
        document.getElementById('users-container').innerHTML = '<div class="loading">Loading users...</div>';
        document.getElementById('fingerprints-container').innerHTML = '<div class="loading">Loading fingerprints...</div>';
    }
    
    /**
     * Show/hide loading overlay
     */
    showLoadingOverlay() {
        document.getElementById('loading-overlay').style.display = 'flex';
    }
    
    hideLoadingOverlay() {
        document.getElementById('loading-overlay').style.display = 'none';
    }
    
    /**
     * Modal management
     */
    showModal(title, message, confirmAction) {
        document.getElementById('modal-title').textContent = title;
        document.getElementById('modal-message').textContent = message;
        document.getElementById('confirmation-modal').style.display = 'flex';
        this.pendingAction = confirmAction;
    }
    
    hideModal() {
        document.getElementById('confirmation-modal').style.display = 'none';
        this.pendingAction = null;
    }
    
    /**
     * Show form error
     */
    showFormError(errorDiv, message) {
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
    }
    
    /**
     * Status notifications
     */
    showSuccess(message) {
        this.showNotification(message, 'success');
    }
    
    showError(message) {
        this.showNotification(message, 'error');
    }
    
    showNotification(message, type = 'info') {
        // Remove existing notifications
        document.querySelectorAll('.notification').forEach(n => n.remove());
        
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 1rem 1.5rem;
            border-radius: 8px;
            font-weight: 500;
            z-index: 3000;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            animation: slideInRight 0.3s ease-out;
            max-width: 400px;
        `;
        
        // Style based on type
        switch (type) {
            case 'success':
                notification.style.background = '#d1fae5';
                notification.style.color = '#065f46';
                notification.style.border = '1px solid #10b981';
                break;
            case 'error':
                notification.style.background = '#fee2e2';
                notification.style.color = '#991b1b';
                notification.style.border = '1px solid #ef4444';
                break;
            default:
                notification.style.background = '#dbeafe';
                notification.style.color = '#1e40af';
                notification.style.border = '1px solid #2563eb';
        }
        
        notification.textContent = message;
        document.body.appendChild(notification);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.style.opacity = '0';
                setTimeout(() => notification.remove(), 300);
            }
        }, 5000);
    }
}

// Initialize admin panel when DOM is loaded
let adminPanel;
document.addEventListener('DOMContentLoaded', () => {
    adminPanel = new AdminPanel();
});

// Add slideInRight animation if not present
if (!document.querySelector('style[data-admin-animations]')) {
    const style = document.createElement('style');
    style.setAttribute('data-admin-animations', 'true');
    style.textContent = `
        @keyframes slideInRight {
            from { opacity: 0; transform: translateX(100%); }
            to { opacity: 1; transform: translateX(0); }
        }
    `;
    document.head.appendChild(style);
}