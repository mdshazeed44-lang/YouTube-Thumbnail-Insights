/**
 * Outcomes Settings Page - OAuth connection management
 */

(function() {
  'use strict';

  // DOM Elements
  const pageStatus = document.getElementById('page-status');
  const gaStatusBadge = document.getElementById('ga-status-badge');
  const gaStatusText = document.getElementById('ga-status-text');
  const gaCachedBadge = document.getElementById('ga-cached-badge');
  const btnConnectGA = document.getElementById('btn-connect-ga');
  const btnDisconnectGA = document.getElementById('btn-disconnect-ga');
  const gaSetupInfo = document.getElementById('ga-setup-info');
  const gaConnectedInfo = document.getElementById('ga-connected-info');
  const oauthModal = document.getElementById('oauth-modal');
  const oauthRetryLink = document.getElementById('oauth-retry-link');
  const oauthCancel = document.getElementById('oauth-cancel');
  const toast = document.getElementById('toast');

  // State
  let connectionStatus = null;
  let oauthPopup = null;
  let pollInterval = null;

  /**
   * Show toast notification
   */
  function showToast(message, type = 'info') {
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    setTimeout(() => {
      toast.classList.remove('show');
    }, 4000);
  }

  /**
   * Update UI based on connection status
   */
  function updateUI(status) {
    connectionStatus = status;

    // Update page status notice
    if (status.configured) {
      pageStatus.textContent = status.authenticated ? 'Analytics connected ✓' : 'Ready to connect';
      pageStatus.style.background = status.authenticated ? 'rgba(52, 168, 83, 0.1)' : '';
    } else {
      pageStatus.textContent = 'OAuth not configured - see setup instructions below';
      pageStatus.style.background = 'rgba(251, 188, 5, 0.1)';
    }

    // Update status badge
    gaStatusBadge.className = 'status-badge';
    if (!status.configured) {
      gaStatusBadge.classList.add('not-configured');
      gaStatusText.textContent = 'Not Configured';
    } else if (status.authenticated && !status.tokenExpired) {
      gaStatusBadge.classList.add('connected');
      gaStatusText.textContent = 'Connected';
    } else if (status.authenticated && status.tokenExpired) {
      gaStatusBadge.classList.add('pending');
      gaStatusText.textContent = 'Token Expired';
    } else {
      gaStatusBadge.classList.add('disconnected');
      gaStatusText.textContent = 'Not Connected';
    }

    // Show/hide cached badge based on session
    if (status.sessionActive) {
      gaCachedBadge.classList.add('visible');
    } else {
      gaCachedBadge.classList.remove('visible');
    }

    // Update buttons
    btnConnectGA.disabled = !status.configured;
    if (status.authenticated && !status.tokenExpired) {
      btnConnectGA.style.display = 'none';
      btnDisconnectGA.style.display = 'inline-flex';
      gaSetupInfo.style.display = 'none';
      gaConnectedInfo.style.display = 'block';
    } else {
      btnConnectGA.style.display = 'inline-flex';
      btnDisconnectGA.style.display = 'none';
      gaSetupInfo.style.display = status.configured ? 'none' : 'block';
      gaConnectedInfo.style.display = 'none';
    }
  }

  /**
   * Fetch current OAuth status
   */
  async function fetchStatus() {
    try {
      const res = await fetch('/api/oauth/status');
      const data = await res.json();
      if (data.ok) {
        updateUI(data);
      } else {
        throw new Error(data.error || 'Failed to fetch status');
      }
    } catch (err) {
      console.error('Status fetch error:', err);
      pageStatus.textContent = 'Error loading status: ' + err.message;
      pageStatus.style.background = 'rgba(234, 67, 53, 0.1)';
    }
  }

  /**
   * Start OAuth flow
   */
  async function startOAuth() {
    try {
      const res = await fetch('/api/oauth/start');
      const data = await res.json();

      if (!data.ok) {
        throw new Error(data.error || 'Failed to start OAuth');
      }

      // Open popup window
      const width = 600;
      const height = 700;
      const left = (window.screen.width - width) / 2;
      const top = (window.screen.height - height) / 2;

      oauthPopup = window.open(
        data.authUrl,
        'oauth_popup',
        `width=${width},height=${height},left=${left},top=${top},scrollbars=yes`
      );

      if (!oauthPopup || oauthPopup.closed) {
        // Popup was blocked
        showToast('Popup blocked - click the retry link', 'error');
        oauthRetryLink.href = data.authUrl;
        oauthModal.classList.add('active');
        return;
      }

      // Show modal
      oauthModal.classList.add('active');

      // Poll for completion
      pollInterval = setInterval(() => {
        try {
          // Check if popup is closed
          if (oauthPopup.closed) {
            clearInterval(pollInterval);
            oauthModal.classList.remove('active');
            // Refresh status
            setTimeout(fetchStatus, 500);
          }
        } catch (e) {
          // Cross-origin error means still in OAuth flow
        }
      }, 500);

    } catch (err) {
      console.error('OAuth start error:', err);
      showToast('Failed to start OAuth: ' + err.message, 'error');
    }
  }

  /**
   * Disconnect OAuth
   */
  async function disconnectOAuth() {
    if (!confirm('Are you sure you want to disconnect Google Analytics?')) {
      return;
    }

    try {
      const res = await fetch('/api/oauth/logout', { method: 'POST' });
      const data = await res.json();

      if (data.ok) {
        showToast('Disconnected successfully', 'success');
        fetchStatus();
      } else {
        throw new Error(data.error || 'Failed to disconnect');
      }
    } catch (err) {
      console.error('Disconnect error:', err);
      showToast('Failed to disconnect: ' + err.message, 'error');
    }
  }

  /**
   * Cancel OAuth flow
   */
  function cancelOAuth() {
    if (pollInterval) {
      clearInterval(pollInterval);
    }
    if (oauthPopup && !oauthPopup.closed) {
      oauthPopup.close();
    }
    oauthModal.classList.remove('active');
  }

  /**
   * Check URL params for OAuth result
   */
  function checkURLParams() {
    const params = new URLSearchParams(window.location.search);

    if (params.has('connected') && params.get('connected') === 'true') {
      showToast('Google Analytics connected successfully!', 'success');
      // Clean up URL
      window.history.replaceState({}, '', window.location.pathname);
    }

    if (params.has('error')) {
      const error = params.get('error');
      showToast('Connection failed: ' + error, 'error');
      window.history.replaceState({}, '', window.location.pathname);
    }
  }

  // Event listeners
  btnConnectGA.addEventListener('click', startOAuth);
  btnDisconnectGA.addEventListener('click', disconnectOAuth);
  oauthCancel.addEventListener('click', cancelOAuth);
  oauthRetryLink.addEventListener('click', (e) => {
    e.preventDefault();
    startOAuth();
  });

  // Initialize
  checkURLParams();
  fetchStatus();

  // Expose for testing
  window.outcomesSettings = {
    fetchStatus,
    startOAuth,
    disconnectOAuth,
    getStatus: () => connectionStatus
  };
})();
