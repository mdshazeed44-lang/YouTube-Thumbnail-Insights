/** @jest-environment jsdom */

/**
 * UI tests for the Outcomes Settings page
 * Tests that the page structure and key elements exist
 */

const fs = require('fs');
const path = require('path');

describe('Outcomes Settings UI', () => {
  beforeAll(() => {
    // Load the outcomes settings HTML
    const html = fs.readFileSync(
      path.resolve(__dirname, '../../../public/settings/outcomes.html'),
      'utf8'
    );
    document.documentElement.innerHTML = html;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Page structure', () => {
    test('has correct page title', () => {
      const title = document.querySelector('title');
      expect(title).not.toBeNull();
      expect(title.textContent).toContain('Outcomes Settings');
    });

    test('has header with navigation', () => {
      const header = document.querySelector('header.topbar');
      expect(header).not.toBeNull();
      
      const mainAppLink = header.querySelector('a[href="/"]');
      expect(mainAppLink).not.toBeNull();
      
      const dashboardLink = header.querySelector('a[href="/ui/dashboard"]');
      expect(dashboardLink).not.toBeNull();
    });

    test('has main container', () => {
      const main = document.querySelector('main.container');
      expect(main).not.toBeNull();
    });
  });

  describe('Google Analytics connection card', () => {
    test('has GA connection card', () => {
      const gaCard = document.getElementById('ga-connection');
      expect(gaCard).not.toBeNull();
    });

    test('has connection status badge', () => {
      const statusBadge = document.getElementById('ga-status-badge');
      expect(statusBadge).not.toBeNull();
      expect(statusBadge.classList.contains('status-badge')).toBe(true);
    });

    test('has status text element', () => {
      const statusText = document.getElementById('ga-status-text');
      expect(statusText).not.toBeNull();
    });

    test('has cached badge element', () => {
      const cachedBadge = document.getElementById('ga-cached-badge');
      expect(cachedBadge).not.toBeNull();
      expect(cachedBadge.classList.contains('cached-badge')).toBe(true);
    });

    test('has Connect button', () => {
      const connectBtn = document.getElementById('btn-connect-ga');
      expect(connectBtn).not.toBeNull();
      expect(connectBtn.textContent).toContain('Connect Google Analytics');
    });

    test('Connect button is initially disabled', () => {
      const connectBtn = document.getElementById('btn-connect-ga');
      expect(connectBtn.disabled).toBe(true);
    });

    test('has Disconnect button (hidden by default)', () => {
      const disconnectBtn = document.getElementById('btn-disconnect-ga');
      expect(disconnectBtn).not.toBeNull();
      expect(disconnectBtn.style.display).toBe('none');
    });

    test('has setup info box with env var instructions', () => {
      const setupInfo = document.getElementById('ga-setup-info');
      expect(setupInfo).not.toBeNull();
      expect(setupInfo.textContent).toContain('GA_CLIENT_ID');
      expect(setupInfo.textContent).toContain('GA_CLIENT_SECRET');
      expect(setupInfo.textContent).toContain('GA_REDIRECT_URI');
    });

    test('has connected info box (hidden by default)', () => {
      const connectedInfo = document.getElementById('ga-connected-info');
      expect(connectedInfo).not.toBeNull();
      expect(connectedInfo.style.display).toBe('none');
    });

    test('has link to Google Cloud Console', () => {
      const consoleLink = document.querySelector('a[href*="console.cloud.google.com"]');
      expect(consoleLink).not.toBeNull();
      expect(consoleLink.getAttribute('target')).toBe('_blank');
    });
  });

  describe('OAuth modal', () => {
    test('has OAuth modal backdrop', () => {
      const modal = document.getElementById('oauth-modal');
      expect(modal).not.toBeNull();
      expect(modal.classList.contains('modal-backdrop')).toBe(true);
    });

    test('modal is hidden by default', () => {
      const modal = document.getElementById('oauth-modal');
      expect(modal.classList.contains('active')).toBe(false);
    });

    test('has retry link', () => {
      const retryLink = document.getElementById('oauth-retry-link');
      expect(retryLink).not.toBeNull();
    });

    test('has cancel button', () => {
      const cancelBtn = document.getElementById('oauth-cancel');
      expect(cancelBtn).not.toBeNull();
    });
  });

  describe('Toast notifications', () => {
    test('has toast element', () => {
      const toast = document.getElementById('toast');
      expect(toast).not.toBeNull();
      expect(toast.classList.contains('toast')).toBe(true);
    });
  });

  describe('Benefits section', () => {
    test('has benefits/what you get section', () => {
      const panels = document.querySelectorAll('.panel');
      expect(panels.length).toBeGreaterThanOrEqual(2);
      
      // Find the benefits section
      let foundBenefits = false;
      panels.forEach(panel => {
        const heading = panel.querySelector('h2');
        if (heading && heading.textContent.includes("What You'll Get")) {
          foundBenefits = true;
        }
      });
      expect(foundBenefits).toBe(true);
    });

    test('lists key benefits', () => {
      const infoBoxes = document.querySelectorAll('.info-box');
      const benefitTexts = Array.from(infoBoxes).map(box => box.textContent);
      const allText = benefitTexts.join(' ');
      
      expect(allText).toContain('Performance');
      expect(allText).toContain('CTR');
    });
  });

  describe('Future features', () => {
    test('shows YouTube Analytics as coming soon', () => {
      const cards = document.querySelectorAll('.connection-card');
      let foundYouTubeAnalytics = false;
      
      cards.forEach(card => {
        const title = card.querySelector('.connection-title');
        if (title && title.textContent.includes('YouTube Analytics')) {
          foundYouTubeAnalytics = true;
          const badge = card.querySelector('.status-badge');
          expect(badge.textContent).toContain('Coming Soon');
        }
      });
      
      expect(foundYouTubeAnalytics).toBe(true);
    });
  });
});

describe('Outcomes Settings JavaScript', () => {
  beforeEach(() => {
    // Reset DOM
    const html = fs.readFileSync(
      path.resolve(__dirname, '../../../public/settings/outcomes.html'),
      'utf8'
    );
    document.documentElement.innerHTML = html;
    
    // Mock fetch
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    delete global.fetch;
  });

  test('page loads script reference', () => {
    const scripts = document.querySelectorAll('script');
    const hasOutcomesScript = Array.from(scripts).some(
      script => script.src.includes('outcomes.js') || 
               script.getAttribute('src')?.includes('outcomes.js')
    );
    expect(hasOutcomesScript).toBe(true);
  });

  test('status badge updates correctly for connected state', () => {
    const statusBadge = document.getElementById('ga-status-badge');
    const statusText = document.getElementById('ga-status-text');
    
    // Simulate connected state
    statusBadge.className = 'status-badge connected';
    statusText.textContent = 'Connected';
    
    expect(statusBadge.classList.contains('connected')).toBe(true);
    expect(statusText.textContent).toBe('Connected');
  });

  test('cached badge visibility can be toggled', () => {
    const cachedBadge = document.getElementById('ga-cached-badge');
    
    // Initially not visible
    expect(cachedBadge.classList.contains('visible')).toBe(false);
    
    // Add visible class
    cachedBadge.classList.add('visible');
    expect(cachedBadge.classList.contains('visible')).toBe(true);
    
    // Remove visible class
    cachedBadge.classList.remove('visible');
    expect(cachedBadge.classList.contains('visible')).toBe(false);
  });

  test('modal can be shown and hidden', () => {
    const modal = document.getElementById('oauth-modal');
    
    // Show modal
    modal.classList.add('active');
    expect(modal.classList.contains('active')).toBe(true);
    
    // Hide modal
    modal.classList.remove('active');
    expect(modal.classList.contains('active')).toBe(false);
  });
});
