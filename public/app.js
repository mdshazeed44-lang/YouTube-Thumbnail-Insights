// YouTube Title Analyzer - Frontend

class TitleAnalyzer {
  constructor() {
    this.videos = [];
    this.trackedChannels = [];
    // Title evolution tracker
    this.titleEvolution = [];
    this.evolutionDebounceTimer = null;
    this.lastTrackedTitle = '';
    // Undo/Redo state for title input
    this.undoStack = [];
    this.redoStack = [];
    this.undoDebounceTimer = null;
    this.lastUndoState = '';
    // Draft persistence
    this.draftDebounceTimer = null;
    // Trending outlier scan data
    this.outlierData = null;
    // Quick Compare Stack
    this.compareStack = [];
    this.maxCompareItems = 8;
    // Title score cache for sort-by-score
    this.titleScoreCache = {};
    this.isScoringTrending = false;
    // Swipe File bulk selection
    this.bulkSelectMode = false;
    this.selectedSwipeItems = new Set();
    // Competitor Activity Monitor
    this.seenActivityVideos = JSON.parse(localStorage.getItem('yta_seen_activity') || '[]');
    this.activityLoaded = false;
    this.init();
  }

  async init() {
    this.setupToastContainer();
    this.setupTheme();
    this.setupTips();
    this.setupTabs();
    this.setupControls();
    this.setupKeyboardShortcuts();
    this.setupYouTubePreview();
    this.setupUndoRedo();
    this.setupVideoLookup();
    this.setupAutocomplete();
    this.setupTitleAnatomy();
    this.setupPreflightChecklist();
    this.setupPublishedTitles();
    this.restoreTitleDraft();
    this.setupFocusMode();
    this.setupCompareStack();
    this.setupActivityMonitor();
    await this.checkApiStatus();
    await this.loadRegions();
    await this.loadCategories();
    await this.loadTrending();
    this.updateStatusBar();
    // Refresh status bar periodically
    setInterval(() => this.updateStatusBar(), 60000);
  }

  // Tips
  setupTips() {
    this.tips = [
      "Titles between 40-60 characters tend to perform best in search results.",
      "Numbers in titles (like '7 Ways' or '2024') increase click-through rates.",
      "Questions create curiosity and encourage clicks. Try starting with 'Why' or 'How'.",
      "Power words like 'Ultimate', 'Secret', or 'Amazing' trigger emotional responses.",
      "Avoid clickbait that doesn't deliver — it hurts watch time and algorithm ranking.",
      "Front-load important keywords — they get cut off on mobile and in search.",
      "One emoji can add personality, but too many look spammy.",
      "Use brackets [Tutorial] or (2024) to add context without cluttering the title.",
      "ALL CAPS words create emphasis, but use sparingly — one per title max.",
      "Test variations! The best YouTubers A/B test their titles constantly.",
      "Study your competitors' top-performing titles for patterns in your niche.",
      "Colons and pipes help structure titles: 'Topic: Specific Angle'",
      "Trending titles often use present tense and active voice.",
      "Specificity beats vagueness: '5 Minutes' is better than 'Quick'."
    ];
    this.currentTip = Math.floor(Math.random() * this.tips.length);
    this.showTip();
    
    document.getElementById('next-tip').addEventListener('click', () => {
      this.currentTip = (this.currentTip + 1) % this.tips.length;
      this.showTip();
    });
  }

  showTip() {
    const tipText = document.getElementById('tip-text');
    tipText.style.opacity = '0';
    setTimeout(() => {
      tipText.textContent = this.tips[this.currentTip];
      tipText.style.opacity = '1';
    }, 150);
  }

  // Theme toggle
  setupTheme() {
    const saved = localStorage.getItem('yta_theme') || 'dark';
    document.documentElement.setAttribute('data-theme', saved);
    this.updateThemeIcon(saved);

    document.getElementById('theme-toggle').addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'dark';
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('yta_theme', next);
      this.updateThemeIcon(next);
    });
  }

  updateThemeIcon(theme) {
    const btn = document.getElementById('theme-toggle');
    btn.textContent = theme === 'dark' ? '☀️' : '🌙';
    btn.title = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
  }

  // Toast notification system
  setupToastContainer() {
    const container = document.createElement('div');
    container.className = 'toast-container';
    container.id = 'toast-container';
    document.body.appendChild(container);
  }

  toast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <span>${type === 'success' ? '✓' : type === 'error' ? '✗' : 'ℹ'}</span>
      <span>${message}</span>
    `;
    container.appendChild(toast);
    
    setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  // Enhanced Status Bar - Updates the footer with quick stats
  async updateStatusBar() {
    try {
      // Update API quota
      const quotaRes = await fetch('/api/quota');
      if (quotaRes.ok) {
        const quota = await quotaRes.json();
        const percentUsed = quota.percentUsed || 0;
        const fill = document.getElementById('status-quota-fill');
        const text = document.getElementById('status-quota-text');
        
        if (fill && text) {
          fill.style.width = `${percentUsed}%`;
          fill.classList.remove('warning', 'danger');
          if (percentUsed >= 80) {
            fill.classList.add('danger');
          } else if (percentUsed >= 50) {
            fill.classList.add('warning');
          }
          text.textContent = `${quota.used}/${quota.limit}`;
        }
      }
    } catch (e) {
      // Silently fail for quota
    }
    
    // Update titles scored today (from localStorage history)
    const history = JSON.parse(localStorage.getItem('yta_score_history') || '[]');
    const today = new Date().toDateString();
    const scoredToday = history.filter(h => {
      const ts = h.at || h.timestamp;
      if (!ts) return false;
      return new Date(ts).toDateString() === today;
    }).length;
    const scoredEl = document.getElementById('status-scored-count');
    if (scoredEl) scoredEl.textContent = scoredToday;
    
    // Update tracked channels count
    const trackedEl = document.getElementById('status-tracked-count');
    if (trackedEl) {
      trackedEl.textContent = this.trackedChannels?.length || 0;
    }
    
    // Update swipe file count (check both old and new storage keys)
    let swipeCount = 0;
    const swipeDataV2 = localStorage.getItem('yta_favorites_v2');
    if (swipeDataV2) {
      const parsed = JSON.parse(swipeDataV2);
      swipeCount = parsed.titles?.length || 0;
    } else {
      const oldSwipe = JSON.parse(localStorage.getItem('yta_swipefile') || '[]');
      swipeCount = oldSwipe.length;
    }
    const swipeEl = document.getElementById('status-swipe-count');
    if (swipeEl) swipeEl.textContent = swipeCount;
    
    // Make quota section clickable to show details
    const quotaSection = document.getElementById('status-quota-section');
    if (quotaSection && !quotaSection.dataset.bound) {
      quotaSection.dataset.bound = 'true';
      quotaSection.addEventListener('click', () => {
        this.showQuotaDetails();
      });
    }
    
    // Make weekly report button clickable
    const weeklyBtn = document.getElementById('status-weekly-report');
    if (weeklyBtn && !weeklyBtn.dataset.bound) {
      weeklyBtn.dataset.bound = 'true';
      weeklyBtn.addEventListener('click', () => {
        this.showWeeklyReport();
      });
    }
  }
  
  async showQuotaDetails() {
    try {
      const res = await fetch('/api/quota');
      if (!res.ok) throw new Error('Failed to fetch quota');
      const quota = await res.json();
      
      const modal = document.createElement('div');
      modal.className = 'modal-overlay quota-modal';
      modal.innerHTML = `
        <div class="modal-content quota-details-modal">
          <div class="modal-header">
            <h3>📊 API Quota Details</h3>
            <button class="modal-close">×</button>
          </div>
          <div class="modal-body">
            <div class="quota-summary">
              <div class="quota-big-number">${quota.used}<span class="quota-limit">/ ${quota.limit}</span></div>
              <div class="quota-percent">${quota.percentUsed}% used today</div>
              <div class="quota-remaining">${quota.remaining} calls remaining</div>
            </div>
            
            <div class="quota-bar-large">
              <div class="quota-bar-fill ${quota.percentUsed >= 80 ? 'danger' : quota.percentUsed >= 50 ? 'warning' : ''}" 
                   style="width: ${quota.percentUsed}%"></div>
            </div>
            
            <div class="quota-breakdown">
              <h4>Calls by Type</h4>
              ${Object.entries(quota.calls || {}).map(([op, count]) => `
                <div class="quota-row">
                  <span class="quota-op">${op}</span>
                  <span class="quota-count">${count}</span>
                </div>
              `).join('') || '<p class="empty-text">No API calls today</p>'}
            </div>
            
            ${quota.history && quota.history.length > 0 ? `
              <div class="quota-history">
                <h4>Recent History</h4>
                ${quota.history.slice(0, 5).map(h => `
                  <div class="quota-row">
                    <span class="quota-date">${h.date}</span>
                    <span class="quota-count">${h.used} used</span>
                  </div>
                `).join('')}
              </div>
            ` : ''}
            
            <p class="quota-note">Quota resets daily at midnight Pacific Time (YouTube API)</p>
          </div>
        </div>
      `;
      
      document.body.appendChild(modal);
      
      // Close handlers
      modal.querySelector('.modal-close').addEventListener('click', () => modal.remove());
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.remove();
      });
      
      // Animate in
      requestAnimationFrame(() => modal.classList.add('active'));
      
    } catch (e) {
      this.toast('Failed to load quota details', 'error');
    }
  }

  // Weekly Progress Report
  async showWeeklyReport() {
    try {
      // Gather data from localStorage
      const scoreHistory = JSON.parse(localStorage.getItem('yta_score_history') || '[]');
      const achievementsData = JSON.parse(localStorage.getItem('yta_achievements') || '{}');
      
      const res = await fetch('/api/weekly-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scoreHistory,
          achievements: achievementsData
        })
      });
      
      if (!res.ok) throw new Error('Failed to generate report');
      const { report } = await res.json();
      
      // Pattern name mapping
      const patternNames = {
        numbers: '🔢 Numbers',
        questions: '❓ Questions',
        emojis: '😊 Emojis',
        howTo: '📖 How-To',
        listicle: '📋 Listicle',
        brackets: '📌 Brackets',
        caps: '🔠 ALL CAPS'
      };
      
      // Trend emoji
      const trendEmoji = {
        improving: '📈',
        declining: '📉',
        stable: '➡️'
      };
      
      const modal = document.createElement('div');
      modal.className = 'modal-overlay weekly-report-modal';
      modal.innerHTML = `
        <div class="modal-content weekly-report-content">
          <div class="modal-header">
            <h3>📊 Weekly Progress Report</h3>
            <button class="modal-close">×</button>
          </div>
          <div class="modal-body">
            <div class="report-period">
              <span>📅 ${report.week.start} → ${report.week.end}</span>
            </div>
            
            <div class="report-stats-grid">
              <div class="report-stat-card">
                <div class="stat-icon">✨</div>
                <div class="stat-value">${report.titlesScored.thisWeek}</div>
                <div class="stat-label">Titles Scored</div>
                <div class="stat-change ${report.titlesScored.change >= 0 ? 'positive' : 'negative'}">
                  ${report.titlesScored.change >= 0 ? '+' : ''}${report.titlesScored.change} vs last week
                </div>
              </div>
              
              <div class="report-stat-card">
                <div class="stat-icon">${trendEmoji[report.avgScore.trend]}</div>
                <div class="stat-value">${report.avgScore.thisWeek || '--'}</div>
                <div class="stat-label">Avg Score</div>
                <div class="stat-change ${report.avgScore.change >= 0 ? 'positive' : 'negative'}">
                  ${report.avgScore.change >= 0 ? '+' : ''}${report.avgScore.change} pts ${report.avgScore.trend}
                </div>
              </div>
              
              <div class="report-stat-card">
                <div class="stat-icon">🏆</div>
                <div class="stat-value">${report.bestTitle ? report.bestTitle.score : '--'}</div>
                <div class="stat-label">Best Score</div>
                ${report.bestTitle ? `<div class="stat-subtitle" title="${this.escapeHtml(report.bestTitle.title)}">"${report.bestTitle.title.substring(0, 25)}..."</div>` : ''}
              </div>
              
              <div class="report-stat-card">
                <div class="stat-icon">🎖️</div>
                <div class="stat-value">${report.achievements.rank}</div>
                <div class="stat-label">Current Rank</div>
                <div class="stat-subtitle">${report.achievements.points} pts • ${report.achievements.unlocked} unlocked</div>
              </div>
            </div>
            
            ${report.titlesScored.thisWeek > 0 ? `
              <div class="report-section">
                <h4>📊 Grade Distribution</h4>
                <div class="grade-distribution">
                  ${Object.entries(report.gradeDistribution).map(([grade, count]) => `
                    <div class="grade-bar-item">
                      <span class="grade-label">${grade}</span>
                      <div class="grade-bar-track">
                        <div class="grade-bar-fill grade-${grade.replace('+', 'plus')}" 
                             style="width: ${report.titlesScored.thisWeek > 0 ? (count / report.titlesScored.thisWeek * 100) : 0}%"></div>
                      </div>
                      <span class="grade-count">${count}</span>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : ''}
            
            ${report.mostUsedPatterns.length > 0 ? `
              <div class="report-section">
                <h4>🎨 Your Top Patterns</h4>
                <div class="pattern-list">
                  ${report.mostUsedPatterns.map(p => `
                    <div class="pattern-item">
                      <span class="pattern-name">${patternNames[p.pattern] || p.pattern}</span>
                      <span class="pattern-stats">${p.count} titles (${p.percentage}%)</span>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : ''}
            
            ${report.blindSpots.length > 0 && report.titlesScored.thisWeek >= 3 ? `
              <div class="report-section">
                <h4>🔍 Patterns to Try</h4>
                <div class="blindspot-list">
                  ${report.blindSpots.map(p => `
                    <span class="blindspot-tag">${patternNames[p] || p}</span>
                  `).join('')}
                </div>
                <p class="report-hint">These patterns are underused in your titles — experiment with them!</p>
              </div>
            ` : ''}
            
            ${report.insights.length > 0 ? `
              <div class="report-section">
                <h4>💡 Insights</h4>
                <div class="insights-list">
                  ${report.insights.map(i => `<div class="insight-item">${i}</div>`).join('')}
                </div>
              </div>
            ` : ''}
            
            ${report.recommendations.length > 0 ? `
              <div class="report-section">
                <h4>🎯 Recommendations</h4>
                <div class="recommendations-list">
                  ${report.recommendations.map(r => `
                    <div class="recommendation-item">
                      <span class="rec-icon">${r.icon}</span>
                      <span class="rec-text">${r.text}</span>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : ''}
            
            <div class="report-actions">
              <button class="btn btn-secondary" id="export-weekly-report">📄 Export as Markdown</button>
              <button class="btn btn-primary" id="close-weekly-report">Got it!</button>
            </div>
          </div>
        </div>
      `;
      
      document.body.appendChild(modal);
      
      // Export handler
      modal.querySelector('#export-weekly-report').addEventListener('click', () => {
        const md = this.generateWeeklyReportMarkdown(report);
        this.downloadFile(md, `weekly-report-${report.week.end}.md`, 'text/markdown');
        this.toast('Report exported!', 'success');
      });
      
      // Close handlers
      modal.querySelector('.modal-close').addEventListener('click', () => modal.remove());
      modal.querySelector('#close-weekly-report').addEventListener('click', () => modal.remove());
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.remove();
      });
      
      // Escape to close
      const escHandler = (e) => {
        if (e.key === 'Escape') {
          modal.remove();
          document.removeEventListener('keydown', escHandler);
        }
      };
      document.addEventListener('keydown', escHandler);
      
      // Animate in
      requestAnimationFrame(() => modal.classList.add('active'));
      
      // Track achievement
      window.achievementTracker?.track('weeklyReportViewed');
      
    } catch (e) {
      console.error('Weekly report error:', e);
      this.toast('Failed to generate weekly report', 'error');
    }
  }
  
  generateWeeklyReportMarkdown(report) {
    const patternNames = {
      numbers: 'Numbers', questions: 'Questions', emojis: 'Emojis',
      howTo: 'How-To', listicle: 'Listicle', brackets: 'Brackets', caps: 'ALL CAPS'
    };
    
    let md = `# Weekly Progress Report\n\n`;
    md += `**Period:** ${report.week.start} → ${report.week.end}\n`;
    md += `**Generated:** ${new Date(report.generatedAt).toLocaleString()}\n\n`;
    
    md += `## 📊 Summary\n\n`;
    md += `| Metric | This Week | Last Week | Change |\n`;
    md += `|--------|-----------|-----------|--------|\n`;
    md += `| Titles Scored | ${report.titlesScored.thisWeek} | ${report.titlesScored.lastWeek} | ${report.titlesScored.change >= 0 ? '+' : ''}${report.titlesScored.change} |\n`;
    md += `| Average Score | ${report.avgScore.thisWeek} | ${report.avgScore.lastWeek} | ${report.avgScore.change >= 0 ? '+' : ''}${report.avgScore.change} (${report.avgScore.trend}) |\n\n`;
    
    if (report.bestTitle) {
      md += `## 🏆 Best Title\n\n`;
      md += `> "${report.bestTitle.title}"\n\n`;
      md += `**Score:** ${report.bestTitle.score}/100\n\n`;
    }
    
    if (report.mostUsedPatterns.length > 0) {
      md += `## 🎨 Top Patterns Used\n\n`;
      report.mostUsedPatterns.forEach(p => {
        md += `- **${patternNames[p.pattern] || p.pattern}**: ${p.count} titles (${p.percentage}%)\n`;
      });
      md += '\n';
    }
    
    if (report.blindSpots.length > 0) {
      md += `## 🔍 Patterns to Explore\n\n`;
      md += report.blindSpots.map(p => patternNames[p] || p).join(', ') + '\n\n';
    }
    
    if (Object.values(report.gradeDistribution).some(v => v > 0)) {
      md += `## 📈 Grade Distribution\n\n`;
      Object.entries(report.gradeDistribution).forEach(([grade, count]) => {
        if (count > 0) md += `- **${grade}**: ${count} title${count > 1 ? 's' : ''}\n`;
      });
      md += '\n';
    }
    
    if (report.insights.length > 0) {
      md += `## 💡 Insights\n\n`;
      report.insights.forEach(i => md += `- ${i}\n`);
      md += '\n';
    }
    
    if (report.recommendations.length > 0) {
      md += `## 🎯 Recommendations\n\n`;
      report.recommendations.forEach(r => md += `- ${r.icon} ${r.text}\n`);
      md += '\n';
    }
    
    md += `---\n*Generated by YouTube Title Analyzer*\n`;
    
    return md;
  }

  // Keyboard shortcuts
  setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Don't trigger shortcuts when typing in inputs (except command palette which captures everything)
      const isInput = ['INPUT', 'TEXTAREA'].includes(e.target.tagName);
      const isCommandPaletteInput = e.target.id === 'command-palette-input';
      
      // Cmd/Ctrl + K to open command palette (works everywhere)
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        this.toggleCommandPalette();
        return;
      }
      
      // Cmd/Ctrl + Shift + F to open Focus Mode (works everywhere)
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        if (this.focusModeOpen) {
          this.closeFocusMode();
        } else {
          this.openFocusMode();
        }
        return;
      }
      
      // Handle command palette specific shortcuts when it's open
      if (this.isCommandPaletteOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          this.hideCommandPalette();
          return;
        }
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          this.selectNextCommand();
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          this.selectPrevCommand();
          return;
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          this.executeSelectedCommand();
          return;
        }
        return; // Don't process other shortcuts when palette is open
      }
      
      // Ctrl/Cmd + number to switch tabs
      if ((e.ctrlKey || e.metaKey) && e.key >= '1' && e.key <= '4') {
        e.preventDefault();
        const tabs = document.querySelectorAll('.tab');
        const index = parseInt(e.key) - 1;
        if (tabs[index]) tabs[index].click();
      }
      
      // Ctrl/Cmd + R to refresh (in Trending tab)
      if ((e.ctrlKey || e.metaKey) && e.key === 'r') {
        const trendingTab = document.getElementById('trending');
        if (trendingTab.classList.contains('active')) {
          e.preventDefault();
          this.loadTrending();
        }
      }
      
      // / to focus filter
      if (e.key === '/' && !isInput) {
        e.preventDefault();
        document.getElementById('title-filter')?.focus();
      }
      
      // ? to show shortcuts
      if (e.key === '?' && !isInput) {
        e.preventDefault();
        this.showShortcuts();
      }
      
      // Escape to close modals/panels
      if (e.key === 'Escape') {
        document.getElementById('channel-videos-section')?.classList.add('hidden');
        this.hideShortcuts();
        this.hideCompareMode();
        this.hideCommandPalette();
        this.closeTournamentModal?.();
      }
    });
    
    // Setup command palette
    this.setupCommandPalette();
  }

  showShortcuts() {
    document.getElementById('shortcuts-modal').classList.remove('hidden');
  }

  hideShortcuts() {
    document.getElementById('shortcuts-modal').classList.add('hidden');
  }

  // ============================================
  // COMMAND PALETTE (Cmd+K / Ctrl+K)
  // ============================================
  
  setupCommandPalette() {
    this.isCommandPaletteOpen = false;
    this.selectedCommandIndex = 0;
    this.filteredCommands = [];
    
    // Define all available commands
    this.commands = [
      // Navigation
      { id: 'nav-trending', name: 'Go to Trending', desc: 'View trending YouTube titles', icon: '🔥', category: 'Navigation', shortcut: ['⌘', '1'], action: () => this.switchTab('trending') },
      { id: 'nav-crossniche', name: 'Go to Cross-Niche', desc: 'Discover patterns across categories', icon: '🌐', category: 'Navigation', action: () => this.switchTab('crossniche') },
      { id: 'nav-analysis', name: 'Go to Analysis', desc: 'Deep-dive into title patterns', icon: '📈', category: 'Navigation', shortcut: ['⌘', '2'], action: () => this.switchTab('analysis') },
      { id: 'nav-scorer', name: 'Go to Score Title', desc: 'Score and optimize your titles', icon: '✨', category: 'Navigation', shortcut: ['⌘', '3'], action: () => this.switchTab('scorer') },
      { id: 'nav-generator', name: 'Go to Generator', desc: 'Generate titles from video content', icon: '🎬', category: 'Navigation', action: () => this.switchTab('generator') },
      { id: 'nav-swipefile', name: 'Go to Swipe File', desc: 'Your saved title collection', icon: '📚', category: 'Navigation', action: () => this.switchTab('swipefile') },
      { id: 'nav-tracker', name: 'Go to Tracker', desc: 'Track competitor channels', icon: '👀', category: 'Navigation', shortcut: ['⌘', '4'], action: () => this.switchTab('tracker') },
      { id: 'nav-optimizer', name: 'Go to Optimizer', desc: 'Resurrect old video titles', icon: '🔧', category: 'Navigation', action: () => this.switchTab('optimizer') },
      
      // Actions - Trending
      { id: 'action-refresh', name: 'Refresh Trending', desc: 'Fetch latest trending videos', icon: '🔄', category: 'Actions', shortcut: ['⌘', 'R'], action: () => { this.switchTab('trending'); this.loadTrending(); } },
      { id: 'action-copy-all', name: 'Copy All Titles', desc: 'Copy all trending titles to clipboard', icon: '📋', category: 'Actions', action: () => { this.switchTab('trending'); this.copyAllTitles(); } },
      { id: 'action-export-csv', name: 'Export to CSV', desc: 'Download titles as CSV file', icon: '📥', category: 'Actions', action: () => { this.switchTab('trending'); document.getElementById('export-csv')?.click(); } },
      { id: 'action-export-json', name: 'Export to JSON', desc: 'Download data as JSON file', icon: '📦', category: 'Actions', action: () => { this.switchTab('trending'); document.getElementById('export-json')?.click(); } },
      
      // Actions - Scorer
      { id: 'action-score', name: 'Score a Title', desc: 'Analyze and score your title idea', icon: '💯', category: 'Actions', action: () => { this.switchTab('scorer'); document.getElementById('title-input')?.focus(); } },
      { id: 'action-video-lookup', name: 'Analyze from YouTube URL', desc: 'Fetch and analyze any video\'s title', icon: '🔗', category: 'Actions', action: () => { this.switchTab('scorer'); this.openVideoLookup(); } },
      { id: 'action-beat-title', name: 'Beat a Competitor Title', desc: 'Generate titles to outperform competitors', icon: '⚔️', category: 'Actions', action: () => { this.switchTab('scorer'); this.openVideoLookup(); this.toast('Paste competitor URL, fetch, then click "Beat This Title"', 'info'); } },
      { id: 'action-compare', name: 'Compare Two Titles', desc: 'A/B test two title variations', icon: '⚖️', category: 'Actions', action: () => { this.switchTab('scorer'); this.showCompareMode?.(); } },
      { id: 'action-brainstorm', name: 'Brainstorm Titles', desc: 'Generate title ideas for a topic', icon: '💡', category: 'Actions', action: () => { this.switchTab('scorer'); this.scrollToSection('brainstormer-section'); } },
      { id: 'action-templates', name: 'Browse Templates', desc: 'View proven title templates', icon: '📝', category: 'Actions', action: () => { this.switchTab('scorer'); this.scrollToSection('templates-section'); } },
      { id: 'action-my-templates', name: 'My Custom Templates', desc: 'View your saved title templates', icon: '🗂️', category: 'Actions', action: () => { this.switchTab('scorer'); this.scrollToSection('my-templates-section'); } },
      { id: 'action-niche-templates', name: 'Niche Template Packs', desc: 'Browse templates for specific YouTube niches', icon: '🎯', category: 'Actions', action: () => { this.switchTab('scorer'); this.scrollToSection('niche-templates-section'); } },
      { id: 'action-niche-gaming', name: 'Gaming Templates', desc: 'Templates for gaming channels', icon: '🎮', category: 'Quick Tools', action: () => { this.switchTab('scorer'); this.selectNiche('gaming'); } },
      { id: 'action-niche-tech', name: 'Tech Templates', desc: 'Templates for tech reviews & tutorials', icon: '💻', category: 'Quick Tools', action: () => { this.switchTab('scorer'); this.selectNiche('tech'); } },
      { id: 'action-niche-finance', name: 'Finance Templates', desc: 'Templates for finance & investing channels', icon: '💰', category: 'Quick Tools', action: () => { this.switchTab('scorer'); this.selectNiche('finance'); } },
      { id: 'action-niche-cooking', name: 'Cooking Templates', desc: 'Templates for food & cooking channels', icon: '🍳', category: 'Quick Tools', action: () => { this.switchTab('scorer'); this.selectNiche('cooking'); } },
      { id: 'action-niche-fitness', name: 'Fitness Templates', desc: 'Templates for fitness & health channels', icon: '💪', category: 'Quick Tools', action: () => { this.switchTab('scorer'); this.selectNiche('fitness'); } },
      { id: 'action-niche-random', name: 'Random Niche Template', desc: 'Load a random template from selected niche', icon: '🎲', category: 'Quick Tools', action: () => { this.loadRandomNicheTemplate(); } },
      { id: 'action-create-template', name: 'Create New Template', desc: 'Save a new custom title template', icon: '➕', category: 'Actions', action: () => { this.switchTab('scorer'); this.scrollToSection('my-templates-section'); this.openMyTemplateModal?.(); } },
      { id: 'action-export-templates', name: 'Export My Templates', desc: 'Export custom templates as JSON', icon: '📤', category: 'Actions', action: () => { this.exportMyTemplates?.(); } },
      { id: 'action-import-templates', name: 'Import Templates', desc: 'Import custom templates from JSON', icon: '📥', category: 'Actions', action: () => { document.getElementById('import-templates-file')?.click(); } },
      { id: 'action-hooks', name: 'Browse Hooks', desc: 'Find powerful opening hooks', icon: '🪝', category: 'Actions', action: () => { this.switchTab('scorer'); this.scrollToSection('hooks-library-section'); } },
      { id: 'action-platform-adapt', name: 'Adapt for Other Platforms', desc: 'Optimize title for TikTok, Instagram, LinkedIn, etc.', icon: '🌐', category: 'Actions', action: () => { this.switchTab('scorer'); this.scrollToSection('platform-adaptor-section'); } },
      { id: 'action-bulk-import', name: 'Bulk Import & Score', desc: 'Import and score up to 50 titles at once', icon: '📋', category: 'Actions', action: () => { this.switchTab('scorer'); this.showBatchScoreModal(); } },
      { id: 'action-tournament', name: 'Title Tournament', desc: 'Battle Royale: find the best title through bracket competition', icon: '🏆', category: 'Actions', action: () => { this.switchTab('scorer'); this.showTournamentModal(); } },
      { id: 'action-keyword-discovery', name: 'Keyword Discovery', desc: 'Find what people actually search on YouTube', icon: '🔍', category: 'Actions', action: () => this.openKeywordDiscovery() },
      
      // Actions - Analysis
      { id: 'action-playlist-analyzer', name: 'Analyze Playlist', desc: 'Analyze any YouTube playlist titles', icon: '📋', category: 'Actions', action: () => { this.switchTab('analysis'); document.getElementById('playlist-url-input')?.focus(); } },
      
      // Actions - Tracker
      { id: 'action-niche-gaps', name: 'Analyze Niche Gaps', desc: 'Find untapped patterns your competitors aren\'t using', icon: '🎯', category: 'Actions', action: () => { this.switchTab('tracker'); this.analyzeNicheGaps(); } },
      { id: 'action-competitor-activity', name: 'Check Competitor Activity', desc: 'See new videos from tracked channels', icon: '🔔', category: 'Actions', action: () => { this.switchTab('tracker'); this.checkCompetitorActivity(); document.getElementById('activity-monitor')?.classList.remove('collapsed'); } },
      { id: 'action-mark-activity-seen', name: 'Mark All Activity Seen', desc: 'Mark all competitor videos as seen', icon: '✓', category: 'Actions', action: () => { this.markAllActivitySeen(); } },
      
      // Actions - Cross-Niche
      { id: 'action-scan-niches', name: 'Scan All Niches', desc: 'Discover viral patterns across categories', icon: '🔍', category: 'Actions', action: () => { this.switchTab('crossniche'); document.getElementById('scan-cross-niche')?.click(); } },
      { id: 'action-publish-times', name: 'Peak Publishing Times', desc: 'See when top videos are published', icon: '⏰', category: 'Actions', action: () => { this.switchTab('analysis'); this.scrollToSection('publish-times-section'); } },
      
      // Quick Tools
      { id: 'tool-dark-mode', name: 'Toggle Dark/Light Mode', desc: 'Switch color theme', icon: '🌙', category: 'Quick Tools', action: () => document.getElementById('theme-toggle')?.click() },
      { id: 'tool-emoji-picker', name: 'Smart Emoji Picker', desc: 'Get context-aware emoji suggestions for your title', icon: '😀', category: 'Quick Tools', action: () => { this.switchTab('scorer'); this.scrollToSection('emoji-picker-section'); } },
      { id: 'tool-seasonality', name: 'Seasonality Advisor', desc: 'Check if your title is timely for seasonal trends', icon: '📅', category: 'Quick Tools', action: () => { this.switchTab('scorer'); this.scrollToSection('seasonality-section'); } },
      { id: 'tool-seasonal-context', name: 'View Seasonal Opportunities', desc: 'See what holidays and events are coming up', icon: '🎯', category: 'Quick Tools', action: () => { this.switchTab('scorer'); this.scrollToSection('seasonality-section'); } },
      { id: 'tool-market-scout', name: 'Title Market Scout', desc: 'Analyze competitive landscape for your title', icon: '🔭', category: 'Quick Tools', action: () => { this.switchTab('scorer'); this.scoutMarket(); } },
      { id: 'tool-shortcuts', name: 'Keyboard Shortcuts', desc: 'View all keyboard shortcuts', icon: '⌨️', category: 'Quick Tools', shortcut: ['?'], action: () => this.showShortcuts() },
      { id: 'tool-filter', name: 'Focus Filter', desc: 'Focus the title filter input', icon: '🔎', category: 'Quick Tools', shortcut: ['/'], action: () => { this.switchTab('trending'); document.getElementById('title-filter')?.focus(); } },
      { id: 'tool-pattern-filter', name: 'Filter by Pattern', desc: 'Filter trending titles by viral pattern', icon: '🎯', category: 'Quick Tools', action: () => { this.switchTab('trending'); document.getElementById('pattern-filter')?.focus(); } },
      { id: 'pattern-howto', name: 'Show How-To Titles', desc: 'Filter to How-To format titles', icon: '📚', category: 'Pattern Filter', action: () => { this.switchTab('trending'); this.setPatternFilter('pattern-howto'); } },
      { id: 'pattern-listicle', name: 'Show Listicle Titles', desc: 'Filter to numbered list format titles', icon: '📋', category: 'Pattern Filter', action: () => { this.switchTab('trending'); this.setPatternFilter('pattern-listicle'); } },
      { id: 'pattern-vs', name: 'Show Vs Titles', desc: 'Filter to comparison format titles', icon: '⚔️', category: 'Pattern Filter', action: () => { this.switchTab('trending'); this.setPatternFilter('pattern-vs'); } },
      { id: 'pattern-challenge', name: 'Show Challenge Titles', desc: 'Filter to challenge/experiment format titles', icon: '🧪', category: 'Pattern Filter', action: () => { this.switchTab('trending'); this.setPatternFilter('pattern-challenge'); } },
      { id: 'pattern-secret', name: 'Show Secret/Reveal Titles', desc: 'Filter to curiosity-driven format titles', icon: '🔮', category: 'Pattern Filter', action: () => { this.switchTab('trending'); this.setPatternFilter('pattern-secret'); } },
      { id: 'pattern-clear', name: 'Clear Pattern Filter', desc: 'Show all titles (remove pattern filter)', icon: '✖️', category: 'Pattern Filter', action: () => { this.switchTab('trending'); this.setPatternFilter(''); } },
      // Age/Freshness filter commands
      { id: 'age-24h', name: 'Show Last 24 Hours', desc: 'Filter to videos published in last 24 hours', icon: '🔥', category: 'Freshness Filter', action: () => { this.switchTab('trending'); this.setAgeFilter('24h'); } },
      { id: 'age-48h', name: 'Show Last 48 Hours', desc: 'Filter to videos published in last 48 hours', icon: '⚡', category: 'Freshness Filter', action: () => { this.switchTab('trending'); this.setAgeFilter('48h'); } },
      { id: 'age-7d', name: 'Show This Week', desc: 'Filter to videos published in last 7 days', icon: '📅', category: 'Freshness Filter', action: () => { this.switchTab('trending'); this.setAgeFilter('7d'); } },
      { id: 'age-14d', name: 'Show Last 2 Weeks', desc: 'Filter to videos published in last 14 days', icon: '📆', category: 'Freshness Filter', action: () => { this.switchTab('trending'); this.setAgeFilter('14d'); } },
      { id: 'age-clear', name: 'Clear Freshness Filter', desc: 'Show all videos (remove freshness filter)', icon: '✖️', category: 'Freshness Filter', action: () => { this.switchTab('trending'); this.setAgeFilter(''); } },
      // Trending outlier scanner commands
      { id: 'outlier-scan', name: 'Scan for Channel Outliers', desc: 'Find trending videos outperforming their channel average', icon: '🚀', category: 'Outlier Scanner', action: () => { this.switchTab('trending'); this.scanTrendingOutliers(); } },
      { id: 'outlier-2x', name: 'Show 2x+ Channel Avg', desc: 'Filter to videos with 2x their channel avg views', icon: '🔥', category: 'Outlier Scanner', action: () => { this.switchTab('trending'); this.setTrendingOutlierFilter('2x'); } },
      { id: 'outlier-3x', name: 'Show 3x+ Channel Avg', desc: 'Filter to videos with 3x their channel avg views', icon: '⚡', category: 'Outlier Scanner', action: () => { this.switchTab('trending'); this.setTrendingOutlierFilter('3x'); } },
      { id: 'outlier-5x', name: 'Show 5x+ Channel Avg', desc: 'Filter to videos with 5x their channel avg views', icon: '💎', category: 'Outlier Scanner', action: () => { this.switchTab('trending'); this.setTrendingOutlierFilter('5x'); } },
      { id: 'outlier-10x', name: 'Show 10x+ Channel Avg', desc: 'Filter to mega outliers (10x+ channel avg)', icon: '🚀', category: 'Outlier Scanner', action: () => { this.switchTab('trending'); this.setTrendingOutlierFilter('10x'); } },
      { id: 'outlier-clear', name: 'Clear Outlier Scan', desc: 'Remove outlier badges and filter', icon: '✖️', category: 'Outlier Scanner', action: () => { this.switchTab('trending'); this.clearOutlierScan(); } },
      // Velocity filter commands
      { id: 'velocity-rocket', name: 'Show Rockets (100K+/hr)', desc: 'Filter to videos growing at 100K+ views/hour', icon: '🚀', category: 'Velocity Filter', action: () => { this.switchTab('trending'); this.setVelocityFilter('rocket'); } },
      { id: 'velocity-fast', name: 'Show Fast (50K+/hr)', desc: 'Filter to videos growing at 50K+ views/hour', icon: '⚡', category: 'Velocity Filter', action: () => { this.switchTab('trending'); this.setVelocityFilter('fast'); } },
      { id: 'velocity-growing', name: 'Show Growing (10K+/hr)', desc: 'Filter to videos growing at 10K+ views/hour', icon: '📈', category: 'Velocity Filter', action: () => { this.switchTab('trending'); this.setVelocityFilter('growing'); } },
      { id: 'velocity-fresh', name: 'Show Fresh Videos', desc: 'Filter to videos less than 24 hours old', icon: '🆕', category: 'Velocity Filter', action: () => { this.switchTab('trending'); this.setVelocityFilter('fresh'); } },
      { id: 'velocity-clear', name: 'Clear Velocity Filter', desc: 'Show all videos (remove velocity filter)', icon: '✖️', category: 'Velocity Filter', action: () => { this.switchTab('trending'); this.setVelocityFilter(''); } },
      // Tracked Channel Filter commands
      { id: 'tracked-only', name: 'Show Tracked Channels Only', desc: 'Filter to videos from channels you\'re tracking', icon: '👀', category: 'Channel Filter', action: () => { this.switchTab('trending'); this.setTrackedFilter('tracked'); } },
      { id: 'tracked-new', name: 'Show New Channels Only', desc: 'Filter to videos from channels you\'re NOT tracking', icon: '🆕', category: 'Channel Filter', action: () => { this.switchTab('trending'); this.setTrackedFilter('not-tracked'); } },
      { id: 'tracked-clear', name: 'Clear Channel Filter', desc: 'Show all channels (remove tracked filter)', icon: '✖️', category: 'Channel Filter', action: () => { this.switchTab('trending'); this.setTrackedFilter(''); } },
      { id: 'sort-velocity', name: 'Sort by Velocity', desc: 'Sort trending videos by views per hour', icon: '🚀', category: 'Sorting', action: () => { this.switchTab('trending'); document.getElementById('sort-by').value = 'velocity'; this.sortAndRenderVideos(); this.toast('Sorted by velocity', 'info'); } },
      { id: 'sort-title-score', name: 'Sort by Title Score', desc: 'Sort trending videos by their title quality score', icon: '✨', category: 'Sorting', action: () => { this.switchTab('trending'); this.setSortByTitleScore(); } },
      // Pattern Trends commands
      { id: 'pattern-trends', name: 'View Pattern Trends', desc: 'See which patterns are rising or fading over time', icon: '📈', category: 'Trending Analysis', action: () => { this.switchTab('trending'); this.scrollToPatternTrends(); } },
      { id: 'pattern-trends-clear', name: 'Clear Pattern History', desc: 'Delete saved pattern history data', icon: '🗑️', category: 'Trending Analysis', action: () => { this.clearPatternHistory(); } },
      { id: 'pattern-forecast', name: 'Pattern Forecast', desc: 'Predict which patterns will be hot or cooling next week', icon: '🔮', category: 'Trending Analysis', action: () => { this.switchTab('trending'); this.scrollToPatternForecast(); } },
      { id: 'pattern-combos', name: 'Pattern Combos', desc: 'See which element combinations work best together', icon: '🧬', category: 'Trending Analysis', action: () => { this.switchTab('trending'); this.scrollToPatternCombos(); } },
      { id: 'why-trending', name: 'Why Trending? Explainer', desc: 'Click 💡 on any trending video to understand why it\'s trending', icon: '💡', category: 'Trending Analysis', action: () => { this.switchTab('trending'); this.toast('Click 💡 on any video card to analyze why it\'s trending', 'info'); } },
      // Cross-niche performance filter commands
      { id: 'perf-outliers', name: 'Show Outliers (2x+)', desc: 'Filter cross-niche to videos 2x above category avg', icon: '🔥', category: 'Performance Filter', action: () => { this.switchTab('crossniche'); this.setPerformanceFilter('2x'); } },
      { id: 'perf-super', name: 'Show Super Outliers (3x+)', desc: 'Filter cross-niche to videos 3x above category avg', icon: '⚡', category: 'Performance Filter', action: () => { this.switchTab('crossniche'); this.setPerformanceFilter('3x'); } },
      { id: 'perf-top', name: 'Show Top Performers (5x+)', desc: 'Filter cross-niche to videos 5x above category avg', icon: '💎', category: 'Performance Filter', action: () => { this.switchTab('crossniche'); this.setPerformanceFilter('5x'); } },
      { id: 'perf-top3', name: 'Show Category Top 3', desc: 'Filter cross-niche to top 3 videos per category', icon: '🏆', category: 'Performance Filter', action: () => { this.switchTab('crossniche'); this.setPerformanceFilter('top3'); } },
      { id: 'perf-clear', name: 'Clear Performance Filter', desc: 'Show all cross-niche titles', icon: '✖️', category: 'Performance Filter', action: () => { this.switchTab('crossniche'); this.setPerformanceFilter(''); } },
      { id: 'tool-quota', name: 'Check API Quota', desc: 'View YouTube API usage', icon: '📊', category: 'Quick Tools', action: () => this.showQuotaDetails?.() || this.toast('Quota info in header', 'info') },
      { id: 'tool-weekly-report', name: 'Weekly Progress Report', desc: 'View your weekly title creation summary', icon: '📈', category: 'Quick Tools', action: () => this.showWeeklyReport() },
      { id: 'tool-undo', name: 'Undo Title Edit', desc: 'Revert to previous title version', icon: '↶', category: 'Quick Tools', shortcut: ['⌘', 'Z'], action: () => { this.switchTab('scorer'); this.undoTitleInput(); } },
      { id: 'tool-redo', name: 'Redo Title Edit', desc: 'Restore undone title version', icon: '↷', category: 'Quick Tools', shortcut: ['⌘', '⇧', 'Z'], action: () => { this.switchTab('scorer'); this.redoTitleInput(); } },
      { id: 'tool-clear-draft', name: 'Clear Title Draft', desc: 'Clear the saved title draft', icon: '🗑️', category: 'Quick Tools', action: () => { this.switchTab('scorer'); const input = document.getElementById('title-input'); if (input) { input.value = ''; input.dispatchEvent(new Event('input')); } this.clearTitleDraft(); this.toast('Draft cleared', 'info'); } },
      { id: 'tool-auto-score-paste', name: 'Toggle Auto-Score on Paste', desc: this.autoScoreOnPaste ? 'Currently ON - Click to disable' : 'Currently OFF - Click to enable', icon: '⚡', category: 'Quick Tools', action: () => this.toggleAutoScoreOnPaste() },
      
      // Swipe File
      { id: 'swipe-new-folder', name: 'Create Swipe Folder', desc: 'Create a new folder in Swipe File', icon: '📁', category: 'Swipe File', action: () => { this.switchTab('swipefile'); document.getElementById('create-folder-btn')?.click(); } },
      { id: 'swipe-export', name: 'Export Swipe File', desc: 'Export saved titles with notes as markdown', icon: '📤', category: 'Swipe File', action: () => { this.switchTab('swipefile'); document.getElementById('export-swipefile')?.click(); } },
      { id: 'swipe-search', name: 'Search Swipe File', desc: 'Search titles and notes in your saved collection', icon: '🔍', category: 'Swipe File', action: () => { this.switchTab('swipefile'); document.getElementById('swipefile-search')?.focus(); } },
      { id: 'swipe-filter-howto', name: 'Filter: How-To Titles', desc: 'Show only How-To pattern titles in Swipe File', icon: '📚', category: 'Swipe File', action: () => { this.switchTab('swipefile'); this.setSwipePatternFilter('pattern-howto'); } },
      { id: 'swipe-filter-listicle', name: 'Filter: Listicle Titles', desc: 'Show only Listicle pattern titles in Swipe File', icon: '📋', category: 'Swipe File', action: () => { this.switchTab('swipefile'); this.setSwipePatternFilter('pattern-listicle'); } },
      { id: 'swipe-filter-questions', name: 'Filter: Question Titles', desc: 'Show only Question pattern titles in Swipe File', icon: '❓', category: 'Swipe File', action: () => { this.switchTab('swipefile'); this.setSwipePatternFilter('question'); } },
      { id: 'swipe-filter-numbers', name: 'Filter: Titles with Numbers', desc: 'Show only titles with numbers in Swipe File', icon: '🔢', category: 'Swipe File', action: () => { this.switchTab('swipefile'); this.setSwipePatternFilter('number'); } },
      { id: 'swipe-filter-clear', name: 'Clear Pattern Filter', desc: 'Show all titles in Swipe File', icon: '🎯', category: 'Swipe File', action: () => { this.switchTab('swipefile'); this.setSwipePatternFilter('all'); } },
      { id: 'swipe-bulk-select', name: 'Select Multiple Titles', desc: 'Enter bulk selection mode in Swipe File', icon: '☑️', category: 'Swipe File', action: () => { this.switchTab('swipefile'); if (!this.bulkSelectMode) this.toggleBulkSelectMode(); } },
      { id: 'swipe-select-all', name: 'Select All in Swipe File', desc: 'Select all visible titles for bulk operations', icon: '✅', category: 'Swipe File', action: () => { this.switchTab('swipefile'); if (!this.bulkSelectMode) this.toggleBulkSelectMode(); this.selectAllSwipeItems(true); } },
      { id: 'swipe-bulk-delete', name: 'Delete Selected Titles', desc: 'Remove all selected titles from Swipe File', icon: '🗑️', category: 'Swipe File', action: () => { if (this.bulkSelectMode && this.selectedSwipeItems.size > 0) this.bulkDeleteSelected(); else this.toast('Select titles first (☑️ Select)', 'error'); } },
      { id: 'swipe-bulk-copy', name: 'Copy Selected Titles', desc: 'Copy all selected titles to clipboard', icon: '📋', category: 'Swipe File', action: () => { if (this.bulkSelectMode && this.selectedSwipeItems.size > 0) this.bulkCopySelected(); else this.toast('Select titles first (☑️ Select)', 'error'); } },
      { id: 'swipe-bulk-export', name: 'Export Selected Titles', desc: 'Export selected titles as markdown file', icon: '📥', category: 'Swipe File', action: () => { if (this.bulkSelectMode && this.selectedSwipeItems.size > 0) this.bulkExportSelected(); else this.toast('Select titles first (☑️ Select)', 'error'); } },
      
      // Backup & Restore
      { id: 'backup-open', name: 'Backup & Restore', desc: 'Export or import all your data', icon: '💾', category: 'Data', action: () => this.showBackupModal() },
      { id: 'backup-export', name: 'Quick Export Backup', desc: 'Download full backup immediately', icon: '📥', category: 'Data', action: () => this.exportFullBackup() },
      
      // Score History
      { id: 'history-export', name: 'Export Score History', desc: 'Download score history as CSV', icon: '📊', category: 'Data', action: () => { this.switchTab('scorer'); this.exportScoreHistoryCSV(); } },
      { id: 'history-search', name: 'Search Score History', desc: 'Focus the history search box', icon: '🔍', category: 'Quick Tools', action: () => { this.switchTab('scorer'); document.getElementById('history-search')?.focus(); this.scrollToSection('history'); } },
      { id: 'tool-deja-vu', name: 'Check Déjà Vu', desc: 'Manually check if current title is similar to history', icon: '🔮', category: 'Quick Tools', action: () => { this.switchTab('scorer'); const input = document.getElementById('title-input'); if (input?.value) { this.dejaVuDismissed = null; this.performDejaVuCheck(input.value); this.toast('Déjà Vu check complete', 'info'); } else { this.toast('Enter a title first', 'error'); } } },
      { id: 'tool-starter', name: 'Title Inspiration', desc: 'Show inspiration panel with trending patterns and your best titles', icon: '💡', category: 'Quick Tools', action: () => { this.switchTab('scorer'); this.showStarterPanel(); document.getElementById('title-input')?.focus(); } },
      { id: 'tool-totd', name: 'Title of the Day', desc: 'View today\'s featured title with educational breakdown', icon: '🌟', category: 'Quick Tools', action: () => { this.switchTab('trending'); localStorage.removeItem('yta_totd_dismissed'); this.updateTitleOfDay(); document.getElementById('title-of-day')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); } },
      { id: 'tool-anatomy', name: 'Title Anatomy', desc: 'See visual breakdown of title structure and components', icon: '🧬', category: 'Quick Tools', action: () => this.openTitleAnatomy() },
      { id: 'tool-score-story', name: 'Score Story', desc: 'See plain-English explanation of why your title got its score', icon: '📖', category: 'Quick Tools', action: () => { this.switchTab('scorer'); this.scrollToSection('score-story-section'); if (this.lastScoreResult) { this.fetchScoreStory(document.getElementById('title-input')?.value, this.lastScoreResult); } } },
      { id: 'tool-focus-mode', name: 'Focus Mode', desc: 'Distraction-free zen writing mode for crafting titles', icon: '🧘', category: 'Quick Tools', shortcut: ['⌘', '⇧', 'F'], action: () => this.openFocusMode() },
    ];
    
    // Setup event listeners
    const backdrop = document.querySelector('.command-palette-backdrop');
    if (backdrop) {
      backdrop.addEventListener('click', () => this.hideCommandPalette());
    }
    
    const input = document.getElementById('command-palette-input');
    if (input) {
      input.addEventListener('input', (e) => this.filterCommands(e.target.value));
    }
    
    // Initialize filtered commands
    this.filteredCommands = [...this.commands];
  }
  
  toggleCommandPalette() {
    if (this.isCommandPaletteOpen) {
      this.hideCommandPalette();
    } else {
      this.showCommandPalette();
    }
  }
  
  showCommandPalette() {
    const palette = document.getElementById('command-palette');
    const input = document.getElementById('command-palette-input');
    
    if (!palette) return;
    
    palette.classList.remove('hidden');
    this.isCommandPaletteOpen = true;
    this.selectedCommandIndex = 0;
    this.filteredCommands = [...this.commands];
    
    // Clear and focus input
    if (input) {
      input.value = '';
      setTimeout(() => input.focus(), 50);
    }
    
    this.renderCommandResults();
  }
  
  hideCommandPalette() {
    const palette = document.getElementById('command-palette');
    if (palette) {
      palette.classList.add('hidden');
    }
    this.isCommandPaletteOpen = false;
  }
  
  filterCommands(query) {
    const q = query.toLowerCase().trim();
    
    if (!q) {
      this.filteredCommands = [...this.commands];
    } else {
      this.filteredCommands = this.commands.filter(cmd => {
        const nameMatch = cmd.name.toLowerCase().includes(q);
        const descMatch = cmd.desc.toLowerCase().includes(q);
        const categoryMatch = cmd.category.toLowerCase().includes(q);
        return nameMatch || descMatch || categoryMatch;
      });
      
      // Sort by relevance (name match first)
      this.filteredCommands.sort((a, b) => {
        const aName = a.name.toLowerCase().includes(q) ? 0 : 1;
        const bName = b.name.toLowerCase().includes(q) ? 0 : 1;
        return aName - bName;
      });
    }
    
    this.selectedCommandIndex = 0;
    this.renderCommandResults();
  }
  
  renderCommandResults() {
    const resultsContainer = document.getElementById('command-palette-results');
    if (!resultsContainer) return;
    
    if (this.filteredCommands.length === 0) {
      resultsContainer.innerHTML = `
        <div class="command-palette-empty">
          <div class="command-palette-empty-icon">🔍</div>
          <div>No commands found</div>
        </div>
      `;
      return;
    }
    
    // Group commands by category
    const grouped = {};
    this.filteredCommands.forEach((cmd, index) => {
      if (!grouped[cmd.category]) {
        grouped[cmd.category] = [];
      }
      grouped[cmd.category].push({ ...cmd, globalIndex: index });
    });
    
    let html = '';
    for (const [category, commands] of Object.entries(grouped)) {
      html += `<div class="command-palette-group">`;
      html += `<div class="command-palette-group-title">${category}</div>`;
      
      for (const cmd of commands) {
        const isSelected = cmd.globalIndex === this.selectedCommandIndex;
        const shortcutHtml = cmd.shortcut 
          ? `<div class="command-item-shortcut">${cmd.shortcut.map(k => `<kbd>${k}</kbd>`).join('')}</div>`
          : '';
        
        html += `
          <div class="command-palette-item ${isSelected ? 'selected' : ''}" 
               data-index="${cmd.globalIndex}" 
               onclick="window.analyzer.executeCommand(${cmd.globalIndex})">
            <div class="command-item-icon">${cmd.icon}</div>
            <div class="command-item-text">
              <div class="command-item-name">${cmd.name}</div>
              <div class="command-item-desc">${cmd.desc}</div>
            </div>
            ${shortcutHtml}
          </div>
        `;
      }
      
      html += `</div>`;
    }
    
    resultsContainer.innerHTML = html;
    
    // Scroll selected into view
    const selected = resultsContainer.querySelector('.command-palette-item.selected');
    if (selected) {
      selected.scrollIntoView({ block: 'nearest' });
    }
  }
  
  selectNextCommand() {
    if (this.filteredCommands.length === 0) return;
    this.selectedCommandIndex = (this.selectedCommandIndex + 1) % this.filteredCommands.length;
    this.renderCommandResults();
  }
  
  selectPrevCommand() {
    if (this.filteredCommands.length === 0) return;
    this.selectedCommandIndex = (this.selectedCommandIndex - 1 + this.filteredCommands.length) % this.filteredCommands.length;
    this.renderCommandResults();
  }
  
  executeSelectedCommand() {
    if (this.filteredCommands.length === 0) return;
    this.executeCommand(this.selectedCommandIndex);
  }
  
  executeCommand(index) {
    const cmd = this.filteredCommands[index];
    if (!cmd) return;
    
    this.hideCommandPalette();
    
    // Small delay to let palette close animation finish
    setTimeout(() => {
      if (cmd.action) {
        cmd.action();
      }
    }, 50);
  }
  
  switchTab(tabId) {
    const tab = document.querySelector(`.tab[data-tab="${tabId}"]`);
    if (tab) {
      tab.click();
    }
  }
  
  scrollToSection(sectionId) {
    const section = document.getElementById(sectionId);
    if (section) {
      section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  copyAllTitles() {
    if (this.videos.length === 0) {
      this.toast('No videos loaded', 'error');
      return;
    }
    const titles = this.videos.map(v => v.title).join('\n');
    this.copyToClipboard(titles);
    this.toast(`Copied ${this.videos.length} titles!`, 'success');
  }

  // ============================================
  // CROSS-NICHE TITLE MINING
  // ============================================

  async scanNiches() {
    const checkboxes = document.querySelectorAll('#niche-checkboxes input:checked');
    const categories = Array.from(checkboxes).map(cb => cb.value);

    if (categories.length === 0) {
      this.toast('Select at least one niche', 'error');
      return;
    }

    const btn = document.getElementById('scan-niches');
    btn.disabled = true;
    btn.textContent = 'Scanning...';

    try {
      const res = await fetch(`/api/cross-niche?categories=${categories.join(',')}`);
      const data = await res.json();

      if (data.error) {
        this.toast('Scan failed: ' + data.error, 'error');
        return;
      }

      this.crossNicheData = data;
      this.renderCrossNicheResults(data);
      document.getElementById('crossniche-results').classList.remove('hidden');
      document.getElementById('export-crossniche').disabled = false;
      this.toast(`Scanned ${data.videos.length} titles across ${categories.length} niches`, 'success');
      
      // Track achievement
      if (window.achievementTracker) {
        window.achievementTracker.trackCrossNiche();
      }
      
      // Refresh quota after API call
      this.refreshQuota();

    } catch (e) {
      console.error('Cross-niche scan failed:', e);
      this.toast('Scan failed', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = '🔍 Scan Niches';
    }
  }

  exportCrossNicheData() {
    if (!this.crossNicheData) {
      this.toast('No data to export', 'error');
      return;
    }

    const exportData = {
      exportedAt: new Date().toISOString(),
      patterns: this.crossNicheData.patterns.map(p => ({
        pattern: p.pattern,
        count: p.count,
        avgViews: p.avgViews,
        nicheCount: p.categoriesCount,
        examples: p.examples.slice(0, 3)
      })),
      videos: this.crossNicheData.videos.map(v => ({
        title: v.title,
        views: v.viewCount,
        category: v.categoryName || v.categoryId,
        channelTitle: v.channelTitle
      }))
    };

    this.downloadFile(
      JSON.stringify(exportData, null, 2),
      `cross-niche-data-${new Date().toISOString().split('T')[0]}.json`,
      'application/json'
    );
    this.toast('Data exported!', 'success');
  }

  renderCrossNicheResults(data) {
    // Render "What's Working Now" leaderboard
    this.renderWorkingNow(data.patterns);

    // Render transferable patterns
    this.renderCrossNichePatterns(data.patterns);

    // Populate niche filter
    const filterSelect = document.getElementById('filter-niche');
    const uniqueCategories = [...new Set(data.videos.map(v => v.categoryId))];
    filterSelect.innerHTML = '<option value="">All Niches</option>' +
      uniqueCategories.map(cat => `<option value="${cat}">${this.getCategoryName(cat)}</option>`).join('');

    // Render scanned titles
    document.getElementById('scanned-count').textContent = data.videos.length;
    this.renderScannedTitles(data.videos);
  }

  renderScannedTitles(videos, allVideos = null) {
    const container = document.getElementById('scanned-titles');
    
    // Use all videos (or crossNicheData) to calculate category stats
    const sourceVideos = allVideos || (this.crossNicheData?.videos) || videos;
    
    // Calculate category averages and rankings
    const categoryStats = this.calculateCategoryStats(sourceVideos);
    
    container.innerHTML = videos.slice(0, 100).map(v => {
      const stats = categoryStats[v.categoryId];
      const performanceBadge = this.getPerformanceBadge(v, stats);
      
      const inCompare = this.isInCompareStack(v.title);
      return `
      <div class="scanned-title-item ${performanceBadge.class}" data-title="${this.escapeHtml(v.title)}" data-multiplier="${performanceBadge.multiplier}" data-rank="${performanceBadge.rank}">
        <span class="niche-tag">${this.getCategoryName(v.categoryId)}</span>
        ${performanceBadge.html}
        <span class="title-text">${this.escapeHtml(v.title)}</span>
        <span class="views">${this.formatNumber(v.viewCount)}</span>
        <button class="btn-copy" data-title="${this.escapeHtml(v.title)}">📋</button>
        <button class="btn-add-compare ${inCompare ? 'active' : ''}" 
                data-title="${this.escapeHtml(v.title)}" 
                data-views="${v.viewCount}"
                title="${inCompare ? 'In compare stack' : 'Add to compare stack'}">${inCompare ? '📊' : '➕'}</button>
      </div>
    `}).join('');

    // Wire up copy buttons
    container.querySelectorAll('.btn-copy').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.copyToClipboard(btn.dataset.title, btn);
      });
    });
    
    // Wire up compare stack buttons
    container.querySelectorAll('.btn-add-compare').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const title = btn.dataset.title;
        if (this.isInCompareStack(title)) {
          this.removeFromCompareStack(title);
          btn.classList.remove('active');
          btn.textContent = '➕';
          btn.title = 'Add to compare stack';
        } else {
          this.addToCompareStack(title, {
            views: parseInt(btn.dataset.views) || 0
          });
          btn.classList.add('active');
          btn.textContent = '📊';
          btn.title = 'In compare stack';
        }
      });
    });

    // Wire up click to score
    container.querySelectorAll('.scanned-title-item').forEach(item => {
      item.addEventListener('click', (e) => {
        // Don't trigger if clicking a button
        if (e.target.tagName === 'BUTTON') return;
        this.quickScore(item.dataset.title);
      });
    });
  }

  // Calculate average views and rankings per category
  calculateCategoryStats(videos) {
    const stats = {};
    
    // Group videos by category
    const byCategory = {};
    videos.forEach(v => {
      if (!byCategory[v.categoryId]) byCategory[v.categoryId] = [];
      byCategory[v.categoryId].push(v);
    });
    
    // Calculate stats per category
    Object.entries(byCategory).forEach(([catId, catVideos]) => {
      const views = catVideos.map(v => v.viewCount).filter(v => v > 0);
      const avgViews = views.length > 0 ? views.reduce((a, b) => a + b, 0) / views.length : 0;
      
      // Sort by views to get rankings
      const sorted = [...catVideos].sort((a, b) => b.viewCount - a.viewCount);
      const rankings = {};
      sorted.forEach((v, i) => {
        rankings[v.id || v.title] = i + 1;
      });
      
      stats[catId] = {
        avgViews,
        count: catVideos.length,
        rankings,
        topIds: sorted.slice(0, 3).map(v => v.id || v.title)
      };
    });
    
    return stats;
  }
  
  // Generate performance badge HTML and class based on category stats
  getPerformanceBadge(video, categoryStats) {
    if (!categoryStats || !categoryStats.avgViews) {
      return { html: '', class: '', multiplier: 0, rank: 999 };
    }
    
    const multiplier = categoryStats.avgViews > 0 
      ? Math.round((video.viewCount / categoryStats.avgViews) * 10) / 10 
      : 0;
    const rank = categoryStats.rankings[video.id || video.title] || 999;
    const isTop3 = categoryStats.topIds.includes(video.id || video.title);
    
    let html = '';
    let cssClass = '';
    
    // Top 3 in category badge (highest priority)
    if (isTop3) {
      const medals = ['🥇', '🥈', '🥉'];
      html = `<span class="perf-badge perf-top3" title="Top ${rank} in ${this.getCategoryName(video.categoryId)}">${medals[rank - 1]} #${rank}</span>`;
      cssClass = 'outlier-item top3-item';
    }
    // 5x+ super performer
    else if (multiplier >= 5) {
      html = `<span class="perf-badge perf-5x" title="${multiplier}x the ${this.getCategoryName(video.categoryId)} category average">💎 ${multiplier}x</span>`;
      cssClass = 'outlier-item super-outlier';
    }
    // 3x+ strong outlier
    else if (multiplier >= 3) {
      html = `<span class="perf-badge perf-3x" title="${multiplier}x the ${this.getCategoryName(video.categoryId)} category average">⚡ ${multiplier}x</span>`;
      cssClass = 'outlier-item strong-outlier';
    }
    // 2x+ outlier
    else if (multiplier >= 2) {
      html = `<span class="perf-badge perf-2x" title="${multiplier}x the ${this.getCategoryName(video.categoryId)} category average">🔥 ${multiplier}x</span>`;
      cssClass = 'outlier-item';
    }
    
    return { html, class: cssClass, multiplier, rank };
  }

  sortPatterns() {
    if (!this.crossNicheData || !this.crossNicheData.patterns) return;
    
    const sortBy = document.getElementById('pattern-sort').value;
    const sorted = [...this.crossNicheData.patterns].sort((a, b) => {
      switch (sortBy) {
        case 'views': return b.avgViews - a.avgViews;
        case 'uses': return b.count - a.count;
        default: return b.categoriesCount - a.categoriesCount || b.count - a.count;
      }
    });
    
    // Re-render with sorted patterns
    const tempData = { ...this.crossNicheData, patterns: sorted };
    this.renderCrossNichePatterns(tempData.patterns);
  }

  renderWorkingNow(patterns) {
    const container = document.getElementById('working-now-list');
    
    // Sort by total views (count * avgViews)
    const ranked = [...patterns]
      .map(p => ({ ...p, totalViews: p.count * p.avgViews }))
      .sort((a, b) => b.totalViews - a.totalViews)
      .slice(0, 5);

    const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];

    container.innerHTML = ranked.map((p, i) => `
      <div class="working-now-item" data-pattern="${this.escapeHtml(p.pattern)}">
        <div class="rank">${medals[i]}</div>
        <div class="pattern-name">${p.pattern}</div>
        <div class="total-views">${this.formatNumber(p.totalViews)}</div>
        <div class="uses">${p.count} uses · ${p.categoriesCount} niches</div>
      </div>
    `).join('');

    // Click to jump to pattern
    container.querySelectorAll('.working-now-item').forEach(item => {
      item.addEventListener('click', () => {
        // Scroll to that pattern in the list
        const patternCards = document.querySelectorAll('.pattern-card .pattern-name');
        patternCards.forEach(card => {
          if (card.textContent.includes(item.dataset.pattern)) {
            card.closest('.pattern-card').scrollIntoView({ behavior: 'smooth', block: 'center' });
            card.closest('.pattern-card').style.animation = 'pulse 0.5s ease';
          }
        });
      });
    });
  }

  renderCrossNichePatterns(patterns) {
    const patternsContainer = document.getElementById('transferable-patterns');
    
    if (patterns.length === 0) {
      patternsContainer.innerHTML = '<p style="color: var(--text-secondary)">No transferable patterns found. Try scanning more niches.</p>';
    } else {
      patternsContainer.innerHTML = patterns.map(p => `
        <div class="pattern-card">
          <div class="pattern-header">
            <span class="pattern-name">"${p.pattern}"</span>
            <div class="pattern-stats">
              <span class="pattern-stat hot">${p.categoriesCount} niches</span>
              <span class="pattern-stat">${p.count} uses</span>
              <span class="pattern-stat">${this.formatNumber(p.avgViews)} avg views</span>
            </div>
          </div>
          <div class="pattern-formula">
            <span class="formula-label">Formula:</span>
            <code>${this.getPatternFormula(p.pattern)}</code>
            <button class="btn-use-pattern" data-formula="${this.escapeHtml(this.getPatternFormula(p.pattern))}">Use This →</button>
            <button class="btn-steal-structure" data-pattern="${this.escapeHtml(p.pattern)}">🎯 Steal Structure</button>
          </div>
          <div class="pattern-examples">
            ${p.examples.map(ex => `
              <div class="pattern-example">
                <span class="niche-tag">${this.getCategoryName(ex.category)}</span>
                <span class="title-text">${this.escapeHtml(ex.title)}</span>
                <span class="views">${this.formatNumber(ex.views)}</span>
              </div>
            `).join('')}
          </div>
        </div>
      `).join('');

      // Wire up "Use This" buttons
      patternsContainer.querySelectorAll('.btn-use-pattern').forEach(btn => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.tab')[4].click(); // Scorer tab (index shifted)
          document.getElementById('title-input').value = btn.dataset.formula;
          document.getElementById('char-count').textContent = btn.dataset.formula.length;
          this.toast('Pattern loaded! Fill in the [brackets]', 'success');
        });
      });

      // Wire up "Steal Structure" buttons
      patternsContainer.querySelectorAll('.btn-steal-structure').forEach(btn => {
        btn.addEventListener('click', () => this.showStealStructureModal(btn.dataset.pattern));
      });
    }
  }

  async showStealStructureModal(pattern) {
    const niche = document.getElementById('target-niche')?.value || 'general';
    
    // Create modal
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
      <div class="steal-structure-modal">
        <h3>🎯 Steal This Structure</h3>
        <p class="section-desc">Pattern: "${pattern}"</p>
        
        <div class="steal-inputs">
          <div class="input-group">
            <label>Your topic/subject:</label>
            <input type="text" id="steal-topic" placeholder="e.g., morning routine, gaming setup, investing">
          </div>
          <div class="input-group">
            <label>Your niche:</label>
            <select id="steal-niche">
              <option value="general">General</option>
              <option value="gaming">Gaming</option>
              <option value="tech">Tech</option>
              <option value="education">Education</option>
              <option value="entertainment">Entertainment</option>
              <option value="fitness">Fitness</option>
              <option value="finance">Finance</option>
              <option value="howto">How-to</option>
            </select>
          </div>
        </div>
        
        <button id="generate-stolen" class="btn primary">Generate Variations</button>
        
        <div id="stolen-results" class="stolen-results"></div>
        
        <button class="btn secondary" onclick="this.closest('.modal').remove()">Close</button>
      </div>
    `;

    document.body.appendChild(modal);
    
    // Set niche if known
    if (niche) {
      modal.querySelector('#steal-niche').value = niche;
    }

    // Wire up generate button
    modal.querySelector('#generate-stolen').addEventListener('click', async () => {
      const topic = modal.querySelector('#steal-topic').value.trim();
      const selectedNiche = modal.querySelector('#steal-niche').value;
      const resultsDiv = modal.querySelector('#stolen-results');
      
      resultsDiv.innerHTML = '<div class="loading">Generating...</div>';
      
      try {
        const res = await fetch('/api/steal-structure', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pattern, niche: selectedNiche, topic })
        });
        const data = await res.json();
        
        resultsDiv.innerHTML = data.variations.map(v => `
          <div class="stolen-item" data-title="${this.escapeHtml(v.title)}">
            <span class="stolen-title">${this.escapeHtml(v.title)}</span>
            <div class="stolen-actions">
              <button class="btn-copy" data-title="${this.escapeHtml(v.title)}">📋</button>
              <button class="btn-quick-score" data-title="${this.escapeHtml(v.title)}">✨</button>
            </div>
          </div>
        `).join('');

        // Wire up actions
        resultsDiv.querySelectorAll('.btn-copy').forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.copyToClipboard(btn.dataset.title, btn);
          });
        });
        resultsDiv.querySelectorAll('.btn-quick-score').forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            modal.remove();
            this.quickScore(btn.dataset.title);
          });
        });
        resultsDiv.querySelectorAll('.stolen-item').forEach(item => {
          item.addEventListener('click', () => {
            modal.remove();
            this.quickScore(item.dataset.title);
          });
        });
        
      } catch (e) {
        resultsDiv.innerHTML = '<div class="warning">Generation failed</div>';
      }
    });

    // Close on overlay click
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.remove();
    });
  }

  filterScannedTitles() {
    if (!this.crossNicheData) return;

    const nicheFilter = document.getElementById('filter-niche').value;
    const viewsFilter = document.getElementById('filter-views').value;
    const performanceFilter = document.getElementById('filter-performance')?.value || '';
    const textFilter = document.getElementById('crossniche-filter').value.toLowerCase();

    // Calculate category stats using ALL videos (before filtering)
    const categoryStats = this.calculateCategoryStats(this.crossNicheData.videos);

    let filtered = this.crossNicheData.videos;

    if (nicheFilter) {
      filtered = filtered.filter(v => v.categoryId === nicheFilter);
    }

    if (viewsFilter) {
      const minViews = viewsFilter === '1m' ? 1000000 : viewsFilter === '5m' ? 5000000 : viewsFilter === '10m' ? 10000000 : 0;
      filtered = filtered.filter(v => v.viewCount >= minViews);
    }

    // Performance filter (outliers, super outliers, top 3)
    if (performanceFilter) {
      filtered = filtered.filter(v => {
        const stats = categoryStats[v.categoryId];
        if (!stats || !stats.avgViews) return false;
        
        const multiplier = stats.avgViews > 0 ? v.viewCount / stats.avgViews : 0;
        const isTop3 = stats.topIds.includes(v.id || v.title);
        
        switch (performanceFilter) {
          case '2x': return multiplier >= 2;
          case '3x': return multiplier >= 3;
          case '5x': return multiplier >= 5;
          case 'top3': return isTop3;
          default: return true;
        }
      });
    }

    if (textFilter) {
      filtered = filtered.filter(v => v.title.toLowerCase().includes(textFilter));
    }

    // Sort by views descending
    filtered.sort((a, b) => b.viewCount - a.viewCount);

    document.getElementById('scanned-count').textContent = filtered.length;
    // Pass all videos so category stats remain accurate
    this.renderScannedTitles(filtered, this.crossNicheData.videos);
  }

  getCategoryName(catId) {
    const names = {
      '10': 'Music', '17': 'Sports', '20': 'Gaming', '22': 'People',
      '23': 'Comedy', '24': 'Entertainment', '25': 'News', '26': 'Howto',
      '27': 'Education', '28': 'Science'
    };
    return names[catId] || catId;
  }

  // Get template formula for a pattern
  getPatternFormula(patternName) {
    const formulas = {
      'X left Y speechless': '[Person] left [audience] speechless',
      'X reacts to Y': '[Creator] reacts to [thing]',
      'I tried X for Y days': 'I tried [thing] for [number] days',
      'What happens when': 'What happens when [scenario]?',
      'The truth about X': 'The truth about [topic]',
      'X vs Y': '[Option A] vs [Option B]',
      'Number + superlative': '[Number] [superlative] [things]',
      'How I made/got X': 'How I [achieved] [result]',
      'This X changed Y': 'This [thing] changed [outcome]',
      'Question hook': '[Statement that creates curiosity]?',
      'CAPS emphasis': '[words] [EMPHASIS] [words]',
      'Nobody talks about': 'Nobody talks about [hidden topic]',
      'I found/discovered': 'I finally discovered [revelation]',
      'Challenge format': 'The [X] challenge',
      'Parenthetical hook': '[Title] (outcome/hook)',
      'Year tag': '[Topic] [2024/2025]',
      'Emotional opener': 'I/We/My [personal story]'
    };
    return formulas[patternName] || `Use the "${patternName}" format`;
  }

  analyzeTrending() {
    if (this.videos.length === 0) {
      this.toast('No videos loaded to analyze', 'error');
      return;
    }
    // Switch to analysis tab and run analysis
    document.querySelectorAll('.tab')[1].click();
    this.runAnalysis();
  }

  toggleLengthHeatmap() {
    const heatmapDiv = document.getElementById('length-heatmap');
    const btn = document.getElementById('qa-toggle-heatmap');
    
    if (heatmapDiv.classList.contains('hidden')) {
      this.renderLengthHeatmap();
      heatmapDiv.classList.remove('hidden');
      btn.classList.add('active');
    } else {
      heatmapDiv.classList.add('hidden');
      btn.classList.remove('active');
    }
  }

  renderLengthHeatmap() {
    if (!this.videos.length) return;

    const buckets = [
      { min: 0, max: 30, count: 0, label: '0-30' },
      { min: 31, max: 45, count: 0, label: '31-45', optimal: true },
      { min: 46, max: 60, count: 0, label: '46-60', optimal: true },
      { min: 61, max: 80, count: 0, label: '61-80' },
      { min: 81, max: 200, count: 0, label: '80+' }
    ];

    // Count titles in each bucket
    this.videos.forEach(v => {
      const len = v.title.length;
      const bucket = buckets.find(b => len >= b.min && len <= b.max);
      if (bucket) bucket.count++;
    });

    const maxCount = Math.max(...buckets.map(b => b.count), 1);
    const barsDiv = document.getElementById('heatmap-bars');

    barsDiv.innerHTML = buckets.map(b => {
      const height = Math.max(10, (b.count / maxCount) * 100);
      return `
        <div class="heatmap-bar ${b.optimal ? 'optimal' : ''}" 
             style="height: ${height}%" 
             title="${b.label} chars: ${b.count} titles">
          <span class="bar-count">${b.count}</span>
        </div>
      `;
    }).join('');
  }

  quickFilter(filterType) {
    // Clear active state from all buttons
    document.querySelectorAll('.qa-btn').forEach(btn => btn.classList.remove('active'));
    
    if (filterType === 'clear' || !this.videos.length) {
      this.sortAndRenderVideos();
      return;
    }

    // Set active state
    const btnMap = { best: 'qa-best-titles', short: 'qa-short-titles', questions: 'qa-questions', numbers: 'qa-with-numbers' };
    document.getElementById(btnMap[filterType])?.classList.add('active');

    let filtered;
    switch (filterType) {
      case 'best':
        // Sort by structure score and show top 10
        filtered = [...this.videos]
          .map(v => ({ ...v, structureScore: this.quickStructureScore(v.title) }))
          .sort((a, b) => b.structureScore - a.structureScore)
          .slice(0, 10);
        break;
      case 'short':
        filtered = this.videos.filter(v => v.title.length <= 45).sort((a, b) => a.title.length - b.title.length);
        break;
      case 'questions':
        filtered = this.videos.filter(v => v.title.includes('?'));
        break;
      case 'numbers':
        filtered = this.videos.filter(v => /\d/.test(v.title));
        break;
      default:
        filtered = this.videos;
    }

    this.renderVideos(filtered);
    this.toast(`Showing ${filtered.length} ${filterType} titles`, 'info');
  }

  filterVideos(query = null) {
    const textQuery = query !== null ? query : (document.getElementById('title-filter')?.value || '');
    const patternFilter = document.getElementById('pattern-filter')?.value || '';
    const ageFilter = document.getElementById('age-filter')?.value || '';
    const outlierFilter = document.getElementById('outlier-filter')?.value || '';
    const velocityFilter = document.getElementById('velocity-filter')?.value || '';
    const trackedFilter = document.getElementById('tracked-filter')?.value || '';
    
    // If no filters, show all sorted
    if (!textQuery.trim() && !patternFilter && !ageFilter && !outlierFilter && !velocityFilter && !trackedFilter) {
      this.sortAndRenderVideos();
      return;
    }
    
    let filtered = this.videos;
    
    // Apply age/freshness filter
    if (ageFilter) {
      const now = Date.now();
      const ageMs = {
        '24h': 24 * 60 * 60 * 1000,
        '48h': 48 * 60 * 60 * 1000,
        '7d': 7 * 24 * 60 * 60 * 1000,
        '14d': 14 * 24 * 60 * 60 * 1000
      };
      const maxAge = ageMs[ageFilter];
      if (maxAge) {
        filtered = filtered.filter(v => {
          if (!v.publishedAt) return true; // Include if no date
          const publishTime = new Date(v.publishedAt).getTime();
          return (now - publishTime) <= maxAge;
        });
      }
    }
    
    // Apply text filter
    if (textQuery.trim()) {
      const q = textQuery.toLowerCase();
      filtered = filtered.filter(v => 
        v.title.toLowerCase().includes(q) || 
        v.channelTitle.toLowerCase().includes(q)
      );
    }
    
    // Apply pattern filter
    if (patternFilter) {
      filtered = filtered.filter(v => {
        const patternBadges = this.detectViralPatternBadges(v.title);
        return patternBadges.some(badge => badge.type === patternFilter);
      });
    }
    
    // Apply outlier filter (requires scan first)
    if (outlierFilter && this.outlierData) {
      const minMultiplier = {
        '2x': 2,
        '3x': 3,
        '5x': 5,
        '10x': 10
      };
      const threshold = minMultiplier[outlierFilter] || 2;
      filtered = filtered.filter(v => {
        const od = this.outlierData[v.id];
        return od && od.multiplier !== null && od.multiplier >= threshold;
      });
    }
    
    // Apply velocity filter
    if (velocityFilter) {
      const now = Date.now();
      
      if (velocityFilter === 'fresh') {
        // Fresh = less than 24h old
        filtered = filtered.filter(v => {
          if (!v.publishedAt) return false;
          const publishTime = new Date(v.publishedAt).getTime();
          return (now - publishTime) <= 24 * 60 * 60 * 1000;
        });
      } else {
        // Filter by velocity tier
        const minVelocity = {
          'rocket': 100000,
          'fast': 50000,
          'growing': 10000
        };
        const threshold = minVelocity[velocityFilter];
        if (threshold) {
          filtered = filtered.filter(v => {
            const velocity = this.calculateVelocity(v);
            return velocity !== null && velocity >= threshold;
          });
        }
      }
    }
    
    // Apply tracked channel filter
    if (trackedFilter) {
      if (trackedFilter === 'tracked') {
        filtered = filtered.filter(v => this.isChannelTracked(v.channelId));
      } else if (trackedFilter === 'not-tracked') {
        filtered = filtered.filter(v => !this.isChannelTracked(v.channelId));
      }
    }
    
    this.renderVideos(filtered);
    
    // Update count display
    const countEl = document.getElementById('video-count');
    if (countEl && (textQuery.trim() || patternFilter || ageFilter || outlierFilter || velocityFilter || trackedFilter)) {
      countEl.textContent = `${filtered.length} / ${this.videos.length}`;
    }
  }

  // Set pattern filter programmatically (from Command Palette)
  setPatternFilter(patternType) {
    const select = document.getElementById('pattern-filter');
    if (select) {
      select.value = patternType;
      this.filterVideos();
      if (patternType) {
        this.toast(`Filtered by ${select.options[select.selectedIndex]?.text || patternType}`, 'info');
      } else {
        this.toast('Pattern filter cleared', 'info');
      }
    }
  }

  // Set age filter programmatically (from Command Palette)
  setAgeFilter(ageValue) {
    const select = document.getElementById('age-filter');
    if (select) {
      select.value = ageValue;
      this.filterVideos();
      if (ageValue) {
        const labels = { '24h': 'last 24 hours', '48h': 'last 48 hours', '7d': 'this week', '14d': 'last 2 weeks' };
        this.toast(`Showing videos from ${labels[ageValue] || ageValue}`, 'info');
      } else {
        this.toast('Freshness filter cleared', 'info');
      }
    }
  }

  // Set performance filter for cross-niche outliers
  setPerformanceFilter(perfValue) {
    const select = document.getElementById('filter-performance');
    if (select) {
      select.value = perfValue;
      this.filterScannedTitles();
      if (perfValue) {
        const labels = { 
          '2x': 'outliers (2x+ category avg)', 
          '3x': 'super outliers (3x+ category avg)', 
          '5x': 'top performers (5x+ category avg)', 
          'top3': 'category top 3' 
        };
        this.toast(`Filtering to ${labels[perfValue] || perfValue}`, 'info');
      } else {
        this.toast('Performance filter cleared', 'info');
      }
    }
  }

  // Set trending outlier filter programmatically (from Command Palette)
  setTrendingOutlierFilter(outlierValue) {
    const select = document.getElementById('outlier-filter');
    if (select) {
      // If no scan data yet, run scan first
      if (!this.outlierData && outlierValue) {
        this.toast('Running outlier scan first...', 'info');
        this.scanTrendingOutliers().then(() => {
          select.value = outlierValue;
          this.filterVideos();
        });
        return;
      }
      
      select.value = outlierValue;
      this.filterVideos();
      if (outlierValue) {
        const labels = { '2x': '2x+', '3x': '3x+', '5x': '5x+', '10x': '10x+' };
        this.toast(`Showing videos ${labels[outlierValue] || outlierValue} their channel average`, 'info');
      } else {
        this.toast('Outlier filter cleared', 'info');
      }
    }
  }

  // Export functions
  exportCSV() {
    if (this.videos.length === 0) {
      this.toast('No videos to export', 'error');
      return;
    }

    const headers = ['Title', 'Channel', 'Views', 'Likes', 'Length', 'Has Emoji', 'Has Number', 'Has Question', 'URL'];
    const rows = this.videos.map(v => {
      const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u;
      return [
        `"${v.title.replace(/"/g, '""')}"`,
        `"${v.channelTitle.replace(/"/g, '""')}"`,
        v.viewCount,
        v.likeCount,
        v.title.length,
        emojiRegex.test(v.title) ? 'Yes' : 'No',
        /\d/.test(v.title) ? 'Yes' : 'No',
        v.title.includes('?') ? 'Yes' : 'No',
        `https://youtube.com/watch?v=${v.id}`
      ].join(',');
    });

    const csv = [headers.join(','), ...rows].join('\n');
    this.downloadFile(csv, 'youtube-titles.csv', 'text/csv');
    this.toast('Exported to CSV!', 'success');
  }

  exportJSON() {
    if (this.videos.length === 0) {
      this.toast('No videos to export', 'error');
      return;
    }

    const data = {
      exportedAt: new Date().toISOString(),
      count: this.videos.length,
      videos: this.videos.map(v => ({
        title: v.title,
        channel: v.channelTitle,
        views: v.viewCount,
        likes: v.likeCount,
        titleLength: v.title.length,
        url: `https://youtube.com/watch?v=${v.id}`
      }))
    };

    const json = JSON.stringify(data, null, 2);
    this.downloadFile(json, 'youtube-titles.json', 'application/json');
    this.toast('Exported to JSON!', 'success');
  }

  downloadFile(content, filename, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // Copy to clipboard
  async copyToClipboard(text, btn) {
    try {
      await navigator.clipboard.writeText(text);
      if (btn) {
        const original = btn.textContent;
        btn.textContent = '✓ Copied';
        btn.classList.add('copied');
        setTimeout(() => {
          btn.textContent = original;
          btn.classList.remove('copied');
        }, 2000);
      }
      this.toast('Copied to clipboard!', 'success');
    } catch (e) {
      this.toast('Failed to copy', 'error');
    }
  }

  // Copy with A/B variations
  async copyWithVariations(title) {
    const variations = this.generateQuickVariations(title);
    const text = `Original: ${title}\n\nA/B Test Variations:\n${variations.map((v, i) => `${i + 1}. ${v}`).join('\n')}`;
    
    try {
      await navigator.clipboard.writeText(text);
      this.toast(`Copied title + ${variations.length} variations!`, 'success');
    } catch (e) {
      this.toast('Failed to copy', 'error');
    }
  }

  generateQuickVariations(title) {
    const variations = [];
    
    // Add number if missing
    if (!/\d/.test(title)) {
      variations.push(title.replace(/^(\w+)/, '7 $1'));
    }
    
    // Add emoji if missing
    if (!/[\u{1F300}-\u{1F9FF}]/u.test(title)) {
      variations.push(title + ' 🔥');
    }
    
    // Make it a question if not already
    if (!title.includes('?')) {
      variations.push('Why ' + title.charAt(0).toLowerCase() + title.slice(1) + '?');
    }
    
    // Add bracket context if missing
    if (!/[\[\(]/.test(title)) {
      variations.push(title + ' [2024]');
    }
    
    // Capitalize first word
    if (!/^[A-Z]{2,}/.test(title)) {
      const words = title.split(' ');
      words[0] = words[0].toUpperCase();
      variations.push(words.join(' '));
    }
    
    return variations.slice(0, 4);
  }

  setupTabs() {
    const activateTab = (tabId) => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      document.querySelectorAll('.mobile-nav-item').forEach(i => i.classList.remove('active'));

      // Top tabs (desktop)
      const desktopTab = document.querySelector(`.tab[data-tab="${tabId}"]`);
      if (desktopTab) desktopTab.classList.add('active');

      // Mobile nav
      const mobileTab = document.querySelector(`.mobile-nav-item[data-tab="${tabId}"]`);
      if (mobileTab) mobileTab.classList.add('active');

      const section = document.getElementById(tabId);
      if (section) section.classList.add('active');

      // Track current tab
      this.currentTab = tabId;
      
      // Update starter panel visibility when switching to scorer
      if (tabId === 'scorer') {
        this.updateStarterPanelVisibility?.();
      }

      // Persist last tab
      try { localStorage.setItem('yta_last_tab', tabId); } catch {}
    };

    // Desktop tab clicks
    document.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', () => activateTab(tab.dataset.tab));
    });

    // Mobile nav clicks
    document.querySelectorAll('.mobile-nav-item').forEach(item => {
      item.addEventListener('click', () => activateTab(item.dataset.tab));
    });

    // Deep-link support: /?tab=scorer
    const params = new URLSearchParams(window.location.search);
    const initialTab = params.get('tab') || localStorage.getItem('yta_last_tab') || 'trending';
    activateTab(initialTab);
  }

  setupControls() {
    document.getElementById('refresh-btn').addEventListener('click', () => this.loadTrending());
    document.getElementById('region').addEventListener('change', () => this.loadTrending());
    document.getElementById('category').addEventListener('change', () => this.loadTrending());
    document.getElementById('sort-by').addEventListener('change', () => this.sortAndRenderVideos());
    
    // Region/category presets
    this.setupPresets();

    // Quick actions
    document.getElementById('qa-best-titles').addEventListener('click', () => this.quickFilter('best'));
    document.getElementById('qa-short-titles').addEventListener('click', () => this.quickFilter('short'));
    document.getElementById('qa-questions').addEventListener('click', () => this.quickFilter('questions'));
    document.getElementById('qa-with-numbers').addEventListener('click', () => this.quickFilter('numbers'));
    document.getElementById('qa-clear-filter').addEventListener('click', () => this.quickFilter('clear'));
    document.getElementById('qa-toggle-heatmap').addEventListener('click', () => this.toggleLengthHeatmap());
    document.getElementById('run-analysis').addEventListener('click', () => this.runAnalysis());
    this.setupHeatmapControls();
    document.getElementById('batch-score').addEventListener('click', () => this.batchScoreTitles());

    // Topic Research
    this.setupTopicResearch();
    
    // Playlist Analyzer
    this.setupPlaylistAnalyzer();

    // Cross-niche
    document.getElementById('scan-niches').addEventListener('click', () => this.scanNiches());
    document.getElementById('filter-niche').addEventListener('change', () => this.filterScannedTitles());
    document.getElementById('crossniche-filter').addEventListener('input', () => this.filterScannedTitles());
    document.getElementById('pattern-sort').addEventListener('change', () => this.sortPatterns());
    document.getElementById('filter-views').addEventListener('change', () => this.filterScannedTitles());
    document.getElementById('filter-performance')?.addEventListener('change', () => this.filterScannedTitles());
    document.getElementById('export-crossniche').addEventListener('click', () => this.exportCrossNicheData());
    
    // Scorer controls
    document.getElementById('score-btn').addEventListener('click', () => this.scoreTitle());
    document.getElementById('generate-btn').addEventListener('click', () => this.generateVariations());
    document.getElementById('focus-mode-btn')?.addEventListener('click', () => this.openFocusMode());
    
    // Market Scout
    document.getElementById('market-scout-btn')?.addEventListener('click', () => this.scoutMarket());
    document.getElementById('market-scout-toggle')?.addEventListener('click', () => {
      const section = document.getElementById('market-scout-section');
      if (section) section.classList.toggle('collapsed');
    });
    
    // Weights panel
    this.setupWeightsPanel();
    
    // Character count with visual feedback + power word suggestions
    const titleInput = document.getElementById('title-input');
    this.setupPowerWordSuggestions(titleInput);
    
    titleInput.addEventListener('input', () => {
      const len = titleInput.value.length;
      const countEl = document.querySelector('.char-count');
      document.getElementById('char-count').textContent = len;
      
      // Update color based on length
      countEl.classList.remove('optimal', 'warning', 'danger');
      if (len >= 40 && len <= 60) {
        countEl.classList.add('optimal');
      } else if ((len >= 30 && len < 40) || (len > 60 && len <= 70)) {
        countEl.classList.add('warning');
      } else if (len > 70) {
        countEl.classList.add('danger');
      }
      
      // Show power word suggestions
      this.showPowerWordSuggestions(titleInput);
      
      // Update real-time health indicator
      this.updateTitleHealth(titleInput.value);
      
      // Update truncation preview
      this.updateTruncationPreview(titleInput.value);
      
      // Track title evolution (debounced)
      this.trackTitleEvolution(titleInput.value);
      
      // Update word swap display
      this.updateWordSwapDisplay(titleInput.value);
      
      // Save draft (debounced)
      this.saveTitleDraft(titleInput.value);
      
      // Check for similar titles in history (déjà vu detection - debounced)
      this.checkDejaVu(titleInput.value);
    });
    
    // Setup déjà vu banner buttons
    this.setupDejaVuBanner();
    this.setupTitleStarterPanel();
    
    // Enter to score
    titleInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.scoreTitle();
      }
    });
    
    // Auto-Score on Paste
    this.autoScoreOnPaste = localStorage.getItem('yta_auto_score_paste') !== 'false'; // enabled by default
    
    // Setup the toggle checkbox
    const autoScoreToggle = document.getElementById('auto-score-toggle');
    if (autoScoreToggle) {
      autoScoreToggle.checked = this.autoScoreOnPaste;
      autoScoreToggle.addEventListener('change', () => {
        this.autoScoreOnPaste = autoScoreToggle.checked;
        localStorage.setItem('yta_auto_score_paste', this.autoScoreOnPaste.toString());
        this.toast(
          this.autoScoreOnPaste 
            ? '⚡ Auto-Score on Paste: ON' 
            : '⚡ Auto-Score on Paste: OFF',
          'info'
        );
      });
    }
    
    titleInput.addEventListener('paste', (e) => {
      if (!this.autoScoreOnPaste) return;
      
      // Wait for paste to complete, then score
      setTimeout(() => {
        const value = titleInput.value.trim();
        if (value.length >= 10) { // Only auto-score if meaningful content
          this.showAutoScoreIndicator();
          this.scoreTitle();
          this.toast('⚡ Auto-scored pasted title', 'info');
        }
      }, 100);
    });
    
    // Export controls
    document.getElementById('export-csv').addEventListener('click', () => this.exportCSV());
    document.getElementById('export-json').addEventListener('click', () => this.exportJSON());

    // Filter
    document.getElementById('title-filter').addEventListener('input', (e) => this.filterVideos(e.target.value));
    document.getElementById('pattern-filter').addEventListener('change', () => this.filterVideos());
    document.getElementById('age-filter').addEventListener('change', () => this.filterVideos());
    document.getElementById('outlier-filter').addEventListener('change', () => this.filterVideos());
    document.getElementById('velocity-filter').addEventListener('change', () => this.filterVideos());
    document.getElementById('tracked-filter').addEventListener('change', () => this.filterVideos());

    // Outlier scanner
    document.getElementById('scan-outliers').addEventListener('click', () => this.scanTrendingOutliers());
    document.getElementById('clear-outlier-scan').addEventListener('click', () => this.clearOutlierScan());

    // Analyze trending (quick jump to analysis)
    document.getElementById('analyze-trending').addEventListener('click', () => this.analyzeTrending());

    // Copy all titles
    document.getElementById('copy-all-titles').addEventListener('click', () => this.copyAllTitles());

    // Shortcuts modal
    document.getElementById('show-shortcuts').addEventListener('click', () => this.showShortcuts());
    document.getElementById('close-shortcuts').addEventListener('click', () => this.hideShortcuts());
    document.getElementById('shortcuts-modal').addEventListener('click', (e) => {
      if (e.target.id === 'shortcuts-modal') this.hideShortcuts();
    });
    
    // Tracker controls
    document.getElementById('search-channels-btn').addEventListener('click', () => this.searchChannels());
    document.getElementById('channel-search').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.searchChannels();
    });
    document.getElementById('close-videos').addEventListener('click', () => {
      document.getElementById('channel-videos-section').classList.add('hidden');
      document.getElementById('channel-analysis').classList.add('hidden');
    });
    document.getElementById('analyze-channel').addEventListener('click', () => this.analyzeChannelTitles());
    document.getElementById('find-outliers').addEventListener('click', () => this.findOutliers());
    document.getElementById('compare-to-trending').addEventListener('click', () => this.compareToTrending());
    document.getElementById('export-channel-report').addEventListener('click', () => this.exportChannelReport());
    
    // Favorites + Score history
    this.loadFavorites();
    document.getElementById('clear-history').addEventListener('click', () => this.clearScoreHistory());
    document.getElementById('toggle-history-stats').addEventListener('click', () => this.toggleHistoryStats());
    document.getElementById('use-best-title')?.addEventListener('click', () => this.useBestTitle());
    this.loadScoreHistory();
    
    // Score history search & filter
    document.getElementById('history-search').addEventListener('input', () => this.filterScoreHistory());
    document.getElementById('history-score-filter').addEventListener('change', () => this.filterScoreHistory());
    document.getElementById('history-grade-filter').addEventListener('change', () => this.filterScoreHistory());
    document.getElementById('export-history-csv').addEventListener('click', () => this.exportScoreHistoryCSV());

    // Load templates
    this.loadTemplates();
    
    // Niche Template Packs
    this.setupNicheTemplates();
    
    // My Custom Templates
    this.setupMyTemplates();

    // Load hooks library
    this.setupHooksLibrary();
    
    // Trending Topics Radar filters
    this.setupTopicsRadarFilters();
    
    // Title Brainstormer
    this.setupBrainstormer();
    
    // Style-Aware Title Advisor
    this.setupStyleAdvisor();
    
    // Interactive Word Swap Tool
    this.setupWordSwapTool();

    // Compare mode
    document.getElementById('compare-btn').addEventListener('click', () => this.showCompareMode());
    document.getElementById('close-compare').addEventListener('click', () => this.hideCompareMode());
    document.getElementById('run-compare').addEventListener('click', () => this.runComparison());

    // Random title
    document.getElementById('random-btn').addEventListener('click', () => this.insertRandomTitle());

    // vs Trending comparison
    document.getElementById('vs-trending').addEventListener('click', () => this.compareTitleVsTrending());

    // Batch scoring
    document.getElementById('batch-score-btn').addEventListener('click', () => this.showBatchScoreModal());

    // Decode title
    document.getElementById('decode-btn').addEventListener('click', () => this.decodeTitle());

    // Rewrite title
    document.getElementById('rewrite-btn').addEventListener('click', () => this.rewriteTitle());
    
    // Find similar titles
    document.getElementById('find-similar-btn').addEventListener('click', () => this.findSimilarTitles());

    // Share score
    document.getElementById('share-score').addEventListener('click', () => this.shareScore());

    // Swipe file
    document.getElementById('export-swipefile').addEventListener('click', () => this.exportSwipeFile());
    document.getElementById('clear-swipefile').addEventListener('click', () => this.clearSwipeFile());
    this.setupSwipeFile();

    // Title evolution tracker
    document.getElementById('clear-evolution').addEventListener('click', () => this.clearTitleEvolution());
    this.loadTitleEvolution();

    // Load tracked channels on init
    this.loadTrackedChannels();
    this.loadTitleChanges();
    
    // Render swipe file when tab is clicked
    document.querySelector('[data-tab="swipefile"]').addEventListener('click', () => this.renderSwipeFile());

    // Refresh title changes
    document.getElementById('refresh-changes').addEventListener('click', () => this.loadTitleChanges());
    
    // A/B Test Tracker - refresh stats
    document.getElementById('refresh-ab-stats')?.addEventListener('click', () => this.refreshAbTestStats());

    // Niche Pattern Gap Analyzer
    document.getElementById('analyze-niche-gaps')?.addEventListener('click', () => this.analyzeNicheGaps());

    // Grade Report Card
    this.setupGradeReport();
    
    // Title Tournament
    this.setupTournament();
  }

  async checkApiStatus() {
    try {
      const res = await fetch('/api/status');
      const data = await res.json();
      
      if (data.demoMode) {
        document.getElementById('demo-notice').classList.remove('hidden');
      } else if (!data.apiKeyConfigured) {
        document.getElementById('api-warning').classList.remove('hidden');
      }
      
      // Update cache status
      this.updateCacheStatus(data.cacheStats);
      
      // Update quota meter
      if (data.quota) {
        this.updateQuotaMeter(data.quota);
      }
    } catch (e) {
      console.error('Status check failed:', e);
    }
  }

  updateQuotaMeter(quota) {
    const meter = document.getElementById('quota-meter');
    const fill = document.getElementById('quota-fill');
    const text = document.getElementById('quota-text');
    
    if (!meter || !fill || !text) return;
    
    meter.classList.remove('hidden');
    
    const percent = quota.percentUsed || 0;
    const used = quota.used || 0;
    const limit = quota.limit || 10000;
    
    fill.style.width = `${Math.min(percent, 100)}%`;
    fill.classList.remove('warning', 'danger');
    
    if (percent >= 90) {
      fill.classList.add('danger');
    } else if (percent >= 70) {
      fill.classList.add('warning');
    }
    
    text.textContent = `${used.toLocaleString()} / ${limit.toLocaleString()}`;
    
    // Update tooltip with details
    const details = [];
    if (quota.calls) {
      Object.entries(quota.calls).forEach(([op, count]) => {
        details.push(`${op}: ${count}`);
      });
    }
    meter.title = `API Quota: ${used.toLocaleString()} of ${limit.toLocaleString()} units used today\n${details.join(', ')}`;
  }

  async refreshQuota() {
    try {
      const res = await fetch('/api/quota');
      const quota = await res.json();
      this.updateQuotaMeter(quota);
    } catch (e) {
      console.error('Failed to refresh quota:', e);
    }
  }

  updateCacheStatus(stats) {
    const el = document.getElementById('cache-status');
    if (!el || !stats) return;
    const regions = stats.trendingRegions || 0;
    el.textContent = regions > 0 ? `${regions} region(s) cached` : 'empty';
  }

  async loadRegions() {
    try {
      const res = await fetch('/api/regions');
      const regions = await res.json();
      
      const select = document.getElementById('region');
      select.innerHTML = regions.map(r => 
        `<option value="${r.code}">${r.name}</option>`
      ).join('');
    } catch (e) {
      console.error('Failed to load regions:', e);
    }
  }

  async loadCategories() {
    try {
      const res = await fetch('/api/categories');
      const categories = await res.json();
      
      if (Array.isArray(categories)) {
        const select = document.getElementById('category');
        select.innerHTML = '<option value="">All Categories</option>' +
          categories.map(c => `<option value="${c.id}">${c.title}</option>`).join('');
      }
    } catch (e) {
      console.error('Failed to load categories:', e);
    }
  }

  async loadTrending() {
    const btn = document.getElementById('refresh-btn');
    const btnText = btn.querySelector('.btn-text');
    const spinner = btn.querySelector('.spinner');
    const videoList = document.getElementById('video-list');

    // Show loading state with skeleton
    btn.disabled = true;
    btnText.textContent = 'Loading...';
    spinner.classList.remove('hidden');
    videoList.innerHTML = Array(5).fill().map(() => `
      <div class="video-card">
        <div class="skeleton" style="width: 160px; height: 90px; border-radius: 8px;"></div>
        <div class="video-info" style="flex: 1;">
          <div class="skeleton" style="width: 80%; height: 20px; margin-bottom: 8px;"></div>
          <div class="skeleton" style="width: 40%; height: 14px; margin-bottom: 8px;"></div>
          <div class="skeleton" style="width: 60%; height: 14px;"></div>
        </div>
      </div>
    `).join('');

    try {
      const region = document.getElementById('region').value;
      const category = document.getElementById('category').value;
      
      const url = `/api/trending?region=${region}&category=${category}`;
      const res = await fetch(url);
      const data = await res.json();

      if (data.error) {
        videoList.innerHTML = `<div class="warning">${data.error}</div>`;
        return;
      }

      this.videos = data.videos || [];
      this.sortAndRenderVideos();
      this.updateStats();
      
      // Update starter panel with fresh trending data
      this.populateStarterPanel();
      
      // Update Title of the Day
      this.updateTitleOfDay();
      
      document.getElementById('last-updated').textContent = 
        new Date().toLocaleTimeString();
      
      // Refresh quota after API call
      this.refreshQuota();

    } catch (e) {
      console.error('Failed to load trending:', e);
      videoList.innerHTML = '<div class="warning">Failed to load videos. Check console for details.</div>';
    } finally {
      btn.disabled = false;
      btnText.textContent = 'Refresh';
      spinner.classList.add('hidden');
    }
  }

  async sortAndRenderVideos() {
    const sortBy = document.getElementById('sort-by')?.value || 'views';
    
    // Handle title-score sorting with batch scoring
    if (sortBy === 'title-score') {
      await this.sortByTitleScore();
      return;
    }
    
    const sorted = [...this.videos].sort((a, b) => {
      switch (sortBy) {
        case 'title-length': return b.title.length - a.title.length;
        case 'title-short': return a.title.length - b.title.length;
        case 'engagement': 
          const engA = a.viewCount ? (a.likeCount / a.viewCount) : 0;
          const engB = b.viewCount ? (b.likeCount / b.viewCount) : 0;
          return engB - engA;
        case 'velocity':
          const velA = this.calculateVelocity(a) || 0;
          const velB = this.calculateVelocity(b) || 0;
          return velB - velA;
        default: return b.viewCount - a.viewCount;
      }
    });

    this.renderVideos(sorted);
  }

  // Sort trending videos by title score (with batch scoring)
  async sortByTitleScore() {
    if (this.isScoringTrending) return; // Prevent double-click
    this.isScoringTrending = true;
    
    const videoList = document.getElementById('video-list');
    const uncachedTitles = this.videos.filter(v => !(v.title in this.titleScoreCache));
    
    // Show loading if we need to score titles
    if (uncachedTitles.length > 0) {
      videoList.innerHTML = `
        <div class="scoring-progress">
          <div class="scoring-header">
            <span class="spinner-small"></span>
            <span>Scoring ${uncachedTitles.length} titles...</span>
          </div>
          <div class="scoring-progress-bar">
            <div class="scoring-progress-fill" id="scoring-progress-fill" style="width: 0%"></div>
          </div>
          <div class="scoring-progress-text" id="scoring-progress-text">0 / ${uncachedTitles.length}</div>
        </div>
      `;
      
      // Batch score in parallel (chunks of 5 to avoid overwhelming the server)
      const chunkSize = 5;
      let scored = 0;
      
      for (let i = 0; i < uncachedTitles.length; i += chunkSize) {
        const chunk = uncachedTitles.slice(i, i + chunkSize);
        await Promise.all(chunk.map(async (video) => {
          try {
            const response = await fetch('/api/score', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ title: video.title })
            });
            const data = await response.json();
            this.titleScoreCache[video.title] = data.score || 0;
          } catch (e) {
            // Use quick score as fallback
            this.titleScoreCache[video.title] = this.quickStructureScore(video.title) * 10;
          }
          scored++;
          const progressFill = document.getElementById('scoring-progress-fill');
          const progressText = document.getElementById('scoring-progress-text');
          if (progressFill) progressFill.style.width = `${(scored / uncachedTitles.length) * 100}%`;
          if (progressText) progressText.textContent = `${scored} / ${uncachedTitles.length}`;
        }));
      }
      
      this.toast(`Scored ${uncachedTitles.length} titles`, 'success');
    }
    
    // Sort by cached scores
    const sorted = [...this.videos].sort((a, b) => {
      const scoreA = this.titleScoreCache[a.title] || 0;
      const scoreB = this.titleScoreCache[b.title] || 0;
      return scoreB - scoreA;
    });
    
    this.isScoringTrending = false;
    this.renderVideos(sorted, true); // Pass flag to show scores
  }
  
  // Set sort by title score programmatically (for Command Palette)
  setSortByTitleScore() {
    const sortSelect = document.getElementById('sort-by');
    if (sortSelect) {
      sortSelect.value = 'title-score';
      this.sortAndRenderVideos();
    }
  }

  renderVideos(videos = this.videos, showScores = false) {
    const videoList = document.getElementById('video-list');
    const sortBy = document.getElementById('sort-by')?.value || 'views';
    const showTitleScores = showScores || sortBy === 'title-score';
    
    if (videos.length === 0) {
      videoList.innerHTML = '<div class="loading">No videos found</div>';
      return;
    }

    // Find best-structured title (quick heuristic score)
    const scored = videos.map(v => ({
      ...v,
      structureScore: this.quickStructureScore(v.title)
    }));
    const bestScore = Math.max(...scored.map(v => v.structureScore));
    const bestId = scored.find(v => v.structureScore === bestScore)?.id;

    videoList.innerHTML = videos.map((video, i) => {
      const isBest = video.id === bestId && bestScore >= 4;
      const badges = this.getTitleBadges(video.title);
      const viewCount = this.formatNumber(video.viewCount);
      const likeCount = this.formatNumber(video.likeCount);
      
      // Get outlier badge if scan has been run
      const outlierBadge = this.getOutlierBadge(video.id);
      const outlierClass = outlierBadge.class;
      
      // Get velocity badge
      const velocityBadge = this.getVelocityBadge(video);
      const velocityClass = velocityBadge.class;
      
      // Get title score badge if sorted by score
      const titleScore = this.titleScoreCache[video.title];
      const scoreBadge = showTitleScores && titleScore !== undefined 
        ? this.getTitleScoreBadge(titleScore, i)
        : { html: '', class: '' };

      const isFavorite = this.isFavorite(video.title);
      const isTracked = this.isChannelTracked(video.channelId);
      const trackedBadge = isTracked ? '<span class="tracked-badge" title="You\'re tracking this channel">👀 Tracked</span>' : '';
      const trackedClass = isTracked ? 'tracked-channel-video' : '';
      return `
        <div class="video-card fade-in ${isBest ? 'best-title' : ''} ${outlierClass} ${velocityClass} ${scoreBadge.class} ${trackedClass}" style="animation-delay: ${i * 0.05}s">
          <img class="video-thumbnail" 
               src="${video.thumbnail}" 
               alt="${this.escapeHtml(video.title)}"
               loading="lazy">
          <div class="video-info">
            <div>
              <h3 class="video-title">
                <a href="https://youtube.com/watch?v=${video.id}" target="_blank" rel="noopener">
                  ${this.escapeHtml(video.title)}
                </a>
                ${trackedBadge}
                ${scoreBadge.html}
                ${velocityBadge.html}
                ${outlierBadge.html}
                ${outlierBadge.html ? `<button class="btn-decode-outlier" data-video-id="${video.id}" data-title="${this.escapeHtml(video.title)}" data-channel-id="${video.channelId}" data-views="${video.viewCount}" title="Why did this title outperform?">🔍</button>` : ''}
                <button class="btn-copy" data-title="${this.escapeHtml(video.title)}" title="Copy title">📋</button>
                <button class="btn-copy-variations" data-title="${this.escapeHtml(video.title)}" title="Copy with A/B variations">📋+</button>
                <button class="btn-quick-score" data-title="${this.escapeHtml(video.title)}" title="Score this title">✨</button>
                <button class="btn-steal-format" data-title="${this.escapeHtml(video.title)}" title="Steal this format">🔄</button>
                <button class="btn-favorite ${isFavorite ? 'active' : ''}" data-title="${this.escapeHtml(video.title)}" title="${isFavorite ? 'Remove from favorites' : 'Add to favorites'}">${isFavorite ? '⭐' : '☆'}</button>
                <button class="btn-add-compare ${this.isInCompareStack(video.title) ? 'active' : ''}" 
                        data-title="${this.escapeHtml(video.title)}" 
                        data-channel="${this.escapeHtml(video.channelTitle)}"
                        data-views="${video.viewCount}"
                        data-video-id="${video.id}"
                        title="${this.isInCompareStack(video.title) ? 'In compare stack' : 'Add to compare stack'}">${this.isInCompareStack(video.title) ? '📊' : '➕'}</button>
                <button class="btn-why-trending" 
                        data-video-id="${video.id}"
                        data-title="${this.escapeHtml(video.title)}"
                        data-channel="${this.escapeHtml(video.channelTitle)}"
                        data-channel-id="${video.channelId}"
                        data-views="${video.viewCount}"
                        data-likes="${video.likeCount}"
                        data-published="${video.publishedAt || ''}"
                        title="Why is this trending?">💡</button>
              </h3>
              <p class="video-channel">${this.escapeHtml(video.channelTitle)}</p>
              <div class="title-meta">
                ${badges.map(b => `<span class="title-badge ${b.type}">${b.label}</span>`).join('')}
              </div>
            </div>
            <div class="video-stats">
              <span class="video-stat"><strong>${viewCount}</strong> views</span>
              <span class="video-stat"><strong>${likeCount}</strong> likes</span>
              <span class="video-stat"><strong>${video.title.length}</strong> chars</span>
              <span class="video-stat" title="Like-to-view ratio"><strong>${this.calcEngagement(video.viewCount, video.likeCount)}</strong> engagement</span>
            </div>
          </div>
        </div>
      `;
    }).join('');

    // Add copy button handlers
    videoList.querySelectorAll('.btn-copy').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.copyToClipboard(btn.dataset.title, btn);
      });
    });
    
    // Add copy with variations handlers
    videoList.querySelectorAll('.btn-copy-variations').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.copyWithVariations(btn.dataset.title);
      });
    });

    // Add quick-score handlers
    videoList.querySelectorAll('.btn-quick-score').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.quickScore(btn.dataset.title);
      });
    });

    // Add favorite handlers
    videoList.querySelectorAll('.btn-favorite').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.toggleFavorite(btn.dataset.title, btn);
      });
    });
    
    // Add steal format handlers
    videoList.querySelectorAll('.btn-steal-format').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.stealTitleFormat(btn.dataset.title);
      });
    });
    
    // Add decode outlier handlers
    videoList.querySelectorAll('.btn-decode-outlier').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const videoId = btn.dataset.videoId;
        const title = btn.dataset.title;
        const channelId = btn.dataset.channelId;
        const views = parseInt(btn.dataset.views) || 0;
        this.decodeOutlierSuccess(videoId, title, channelId, views);
      });
    });
    
    // Add compare stack handlers
    videoList.querySelectorAll('.btn-add-compare').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const title = btn.dataset.title;
        if (this.isInCompareStack(title)) {
          this.removeFromCompareStack(title);
          btn.classList.remove('active');
          btn.textContent = '➕';
          btn.title = 'Add to compare stack';
        } else {
          this.addToCompareStack(title, {
            channel: btn.dataset.channel,
            views: parseInt(btn.dataset.views) || 0,
            videoId: btn.dataset.videoId
          });
          btn.classList.add('active');
          btn.textContent = '📊';
          btn.title = 'In compare stack';
        }
      });
    });
    
    // Add why-trending handlers
    videoList.querySelectorAll('.btn-why-trending').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.analyzeWhyTrending({
          id: btn.dataset.videoId,
          title: btn.dataset.title,
          channelTitle: btn.dataset.channel,
          channelId: btn.dataset.channelId,
          viewCount: parseInt(btn.dataset.views) || 0,
          likeCount: parseInt(btn.dataset.likes) || 0,
          publishedAt: btn.dataset.published
        });
      });
    });
  }

  async quickScore(title) {
    // Switch to scorer tab and score the title
    document.querySelectorAll('.tab')[2].click(); // Scorer tab
    document.getElementById('title-input').value = title;
    document.getElementById('char-count').textContent = title.length;
    await this.scoreTitle();
    this.toast('Title scored!', 'success');
  }

  stealTitleFormat(title) {
    // Extract the format/structure of a title for reuse
    const format = this.extractTitleFormat(title);
    
    // Create modal
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
      <div class="steal-format-modal">
        <h3>🔄 Steal This Format</h3>
        
        <div class="original-title">
          <strong>Original:</strong> "${this.escapeHtml(title)}"
        </div>
        
        <div class="format-template">
          <strong>Format template:</strong>
          <code>${format.template}</code>
        </div>
        
        <div class="format-parts">
          <strong>Structure:</strong>
          <div class="parts-list">
            ${format.parts.map(p => `<span class="part-badge">${p}</span>`).join('')}
          </div>
        </div>
        
        <div class="fill-form">
          <strong>Fill in your version:</strong>
          ${format.placeholders.map((p, i) => `
            <div class="placeholder-input">
              <label>${p.label}</label>
              <input type="text" id="fill-${i}" placeholder="${p.hint}">
            </div>
          `).join('')}
        </div>
        
        <div class="preview-area">
          <strong>Your title:</strong>
          <div class="preview-title" id="steal-preview">${format.template}</div>
        </div>
        
        <div class="modal-actions">
          <button id="use-stolen" class="btn primary">Use This Title</button>
          <button class="btn secondary" onclick="this.closest('.modal').remove()">Cancel</button>
        </div>
      </div>
    `;
    
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
    
    // Live preview as user types
    const updatePreview = () => {
      let result = format.template;
      format.placeholders.forEach((p, i) => {
        const input = modal.querySelector(`#fill-${i}`);
        const value = input?.value || p.label;
        result = result.replace(`[${p.label}]`, value);
      });
      modal.querySelector('#steal-preview').textContent = result;
    };
    
    modal.querySelectorAll('.placeholder-input input').forEach(input => {
      input.addEventListener('input', updatePreview);
    });
    
    // Use this title button
    modal.querySelector('#use-stolen').addEventListener('click', () => {
      const preview = modal.querySelector('#steal-preview').textContent;
      document.getElementById('title-input').value = preview;
      document.getElementById('title-input').dispatchEvent(new Event('input'));
      document.querySelectorAll('.tab')[2].click(); // Go to Scorer tab
      modal.remove();
      this.toast('Format stolen! Now score your title.', 'success');
    });
  }
  
  extractTitleFormat(title) {
    // Identify and extract the structural format of a title
    let template = title;
    const parts = [];
    const placeholders = [];
    
    // Identify numbers
    const numberMatch = title.match(/\d+/);
    if (numberMatch) {
      template = template.replace(/\d+/, '[NUMBER]');
      parts.push('Number');
      placeholders.push({ label: 'NUMBER', hint: 'e.g., 7, 100, 2024' });
    }
    
    // Identify bracketed content
    const bracketMatch = title.match(/\(([^)]+)\)/);
    if (bracketMatch) {
      template = template.replace(/\([^)]+\)/, '([CONTEXT])');
      parts.push('Bracket context');
      placeholders.push({ label: 'CONTEXT', hint: bracketMatch[1] });
    }
    
    const squareBracketMatch = title.match(/\[([^\]]+)\]/);
    if (squareBracketMatch) {
      template = template.replace(/\[[^\]]+\]/, '[[TAG]]');
      parts.push('Tag');
      placeholders.push({ label: 'TAG', hint: squareBracketMatch[1] });
    }
    
    // Identify capitalized emphasis words
    const capsMatch = title.match(/\b[A-Z]{3,}\b/);
    if (capsMatch) {
      parts.push('CAPS emphasis');
    }
    
    // Find key nouns/topics (simplified: first long word that's not a common word)
    const words = title.split(/\s+/);
    const commonWords = new Set(['the', 'a', 'an', 'is', 'are', 'was', 'were', 'this', 'that', 'for', 'with', 'and', 'or', 'but', 'how', 'why', 'what', 'when', 'where', 'who', 'which', 'can', 'will', 'should', 'could', 'would', 'did', 'does', 'have', 'has', 'had', 'been', 'being', 'its', 'your', 'you', 'my', 'their']);
    
    const topicWord = words.find(w => w.length > 4 && !commonWords.has(w.toLowerCase()) && !/\d/.test(w));
    if (topicWord) {
      // Replace topic word with placeholder
      template = template.replace(topicWord, '[TOPIC]');
      parts.push('Topic');
      placeholders.push({ label: 'TOPIC', hint: `e.g., ${topicWord}` });
    }
    
    // Identify patterns
    if (title.includes('?')) parts.push('Question');
    if (title.includes('|')) parts.push('Pipe separator');
    if (title.includes(':')) parts.push('Colon separator');
    if (/[\u{1F300}-\u{1F9FF}]/u.test(title)) parts.push('Emoji');
    
    return {
      template,
      parts,
      placeholders
    };
  }

  // Quick structure score for identifying best titles (client-side)
  quickStructureScore(title) {
    let score = 0;
    const len = title.length;
    
    // Length (optimal 40-60)
    if (len >= 40 && len <= 60) score += 2;
    else if (len >= 30 && len <= 70) score += 1;
    
    // Has number
    if (/\d/.test(title)) score += 1;
    
    // Has power word
    const powerWords = /\b(amazing|best|ultimate|secret|how|why|top|new|first|must|real)\b/i;
    if (powerWords.test(title)) score += 1;
    
    // Has question or hook
    if (title.includes('?')) score += 1;
    
    // Has brackets for context
    if (/[\[\(]/.test(title)) score += 1;
    
    // Moderate emoji (1-2)
    const emojiCount = (title.match(/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]/gu) || []).length;
    if (emojiCount === 1 || emojiCount === 2) score += 1;
    
    // Not all caps
    if (title !== title.toUpperCase()) score += 1;
    
    return score;
  }

  // Get title score badge for display when sorted by score
  getTitleScoreBadge(score, position) {
    if (score === undefined) return { html: '', class: '' };
    
    // Determine grade and styling
    let grade, emoji, tierClass;
    if (score >= 90) { grade = 'A+'; emoji = '🏆'; tierClass = 'score-tier-excellent'; }
    else if (score >= 80) { grade = 'A'; emoji = '🌟'; tierClass = 'score-tier-great'; }
    else if (score >= 70) { grade = 'B'; emoji = '✨'; tierClass = 'score-tier-good'; }
    else if (score >= 60) { grade = 'C'; emoji = '📝'; tierClass = 'score-tier-ok'; }
    else { grade = 'D'; emoji = '📋'; tierClass = 'score-tier-low'; }
    
    // Add position badge for top 3
    const positionBadge = position === 0 ? ' 🥇' : position === 1 ? ' 🥈' : position === 2 ? ' 🥉' : '';
    
    return {
      html: `<span class="title-score-badge ${tierClass}" title="Title Score: ${score}/100 (${grade})">${emoji} ${score}${positionBadge}</span>`,
      class: tierClass
    };
  }

  // Decode why an outlier title outperformed - shows what made it different
  async decodeOutlierSuccess(videoId, title, channelId, views) {
    // Get outlier data
    const outlierInfo = this.outlierData ? this.outlierData[videoId] : null;
    if (!outlierInfo) {
      this.toast('Outlier data not available', 'error');
      return;
    }
    
    // Show loading modal
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
      <div class="outlier-decode-modal">
        <div class="modal-header">
          <h3>🔍 Why This Title Worked</h3>
          <button class="modal-close">&times;</button>
        </div>
        <div class="outlier-decode-content">
          <div class="loading-spinner">
            <div class="spinner"></div>
            <p>Analyzing title patterns...</p>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    
    // Close handlers
    modal.querySelector('.modal-close').addEventListener('click', () => modal.remove());
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
    
    try {
      const response = await fetch('/api/outlier/decode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          channelId,
          videoViews: outlierInfo.videoViews,
          channelAvgViews: outlierInfo.channelAvgViews,
          multiplier: outlierInfo.multiplier
        })
      });
      
      if (!response.ok) throw new Error('Failed to decode outlier');
      
      const analysis = await response.json();
      this.renderOutlierDecodeResults(modal, analysis, title);
      
    } catch (error) {
      console.error('Outlier decode error:', error);
      modal.querySelector('.outlier-decode-content').innerHTML = `
        <div class="error-message">
          <p>❌ Failed to analyze outlier</p>
          <p class="error-detail">${error.message}</p>
        </div>
      `;
    }
  }
  
  // Render the outlier decode results in the modal
  renderOutlierDecodeResults(modal, analysis, title) {
    const content = modal.querySelector('.outlier-decode-content');
    
    // Calculate tier emoji
    const tierEmoji = analysis.multiplier >= 10 ? '🚀' : 
                      analysis.multiplier >= 5 ? '💎' :
                      analysis.multiplier >= 3 ? '⚡' : '🔥';
    
    content.innerHTML = `
      <div class="outlier-decode-results">
        <div class="outlier-title-banner">
          <div class="outlier-title-text">"${this.escapeHtml(title)}"</div>
          <div class="outlier-performance">
            <span class="outlier-multiplier-badge ${analysis.multiplier >= 5 ? 'mega' : analysis.multiplier >= 3 ? 'strong' : 'normal'}">
              ${tierEmoji} ${analysis.multiplier}x channel average
            </span>
            <div class="outlier-views-compare">
              ${this.formatNumber(analysis.videoViews)} views vs ${this.formatNumber(analysis.channelAvgViews)} avg
            </div>
          </div>
        </div>
        
        ${analysis.differences.length > 0 ? `
          <div class="decode-section">
            <h4>🎯 What Made This Title Different</h4>
            <div class="differences-list">
              ${analysis.differences.map(diff => `
                <div class="difference-item ${diff.unusual ? 'unusual' : ''}">
                  <div class="diff-header">
                    <span class="diff-factor">${diff.factor}</span>
                    ${diff.channelRate ? `<span class="diff-stat">Channel only uses this ${diff.channelRate} of the time</span>` : ''}
                    ${diff.words ? `<span class="diff-words">${diff.words.join(', ')}</span>` : ''}
                  </div>
                  <p class="diff-insight">${diff.insight}</p>
                </div>
              `).join('')}
            </div>
          </div>
        ` : `
          <div class="decode-section">
            <h4>🎯 Analysis</h4>
            <p class="no-differences">This title follows the channel's typical patterns. Its success may be due to the topic, timing, or thumbnail rather than title structure.</p>
          </div>
        `}
        
        ${analysis.successFactors.length > 0 ? `
          <div class="decode-section">
            <h4>✨ Success Factors</h4>
            <ul class="success-factors-list">
              ${analysis.successFactors.map(f => `<li>${f}</li>`).join('')}
            </ul>
          </div>
        ` : ''}
        
        ${analysis.takeaways.length > 0 ? `
          <div class="decode-section">
            <h4>💡 Actionable Takeaways</h4>
            <div class="takeaways-list">
              ${analysis.takeaways.map(t => `
                <div class="takeaway-item">
                  <span class="takeaway-bullet">→</span>
                  ${t}
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
        
        <div class="decode-section channel-patterns-summary">
          <h4>📊 Channel Pattern Baseline</h4>
          <p class="baseline-note">Based on ${analysis.channelSampleSize} recent videos</p>
          <div class="pattern-baseline-grid">
            <div class="pattern-stat">
              <span class="stat-label">Avg Length</span>
              <span class="stat-value">${analysis.channelPatterns.avgLength} chars</span>
            </div>
            <div class="pattern-stat">
              <span class="stat-label">Emoji Use</span>
              <span class="stat-value">${analysis.channelPatterns.emojiRate}%</span>
            </div>
            <div class="pattern-stat">
              <span class="stat-label">Numbers</span>
              <span class="stat-value">${analysis.channelPatterns.numberRate}%</span>
            </div>
            <div class="pattern-stat">
              <span class="stat-label">Questions</span>
              <span class="stat-value">${analysis.channelPatterns.questionRate}%</span>
            </div>
          </div>
        </div>
        
        <div class="decode-actions">
          <button class="btn primary" onclick="this.closest('.modal').remove(); document.querySelector('[data-tab=\\'scorer\\']').click(); document.getElementById('title-input').value='${this.escapeHtml(title).replace(/'/g, "\\'")}'; document.getElementById('char-count').textContent='${title.length}';">
            ✨ Score This Title
          </button>
          <button class="btn secondary" onclick="navigator.clipboard.writeText('${this.escapeHtml(title).replace(/'/g, "\\'")}'); this.textContent='Copied!'; setTimeout(() => this.textContent='📋 Copy Title', 1500);">
            📋 Copy Title
          </button>
        </div>
      </div>
    `;
  }

  // ============================================
  // WHY TRENDING? EXPLAINER
  // ============================================
  async analyzeWhyTrending(video) {
    // Show loading modal
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
      <div class="why-trending-modal">
        <div class="modal-header">
          <h3>💡 Why Is This Trending?</h3>
          <button class="modal-close">&times;</button>
        </div>
        <div class="why-trending-content">
          <div class="loading-spinner">
            <div class="spinner"></div>
            <p>Analyzing trending factors...</p>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    
    // Close handlers
    modal.querySelector('.modal-close').addEventListener('click', () => modal.remove());
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
    document.addEventListener('keydown', function escHandler(e) {
      if (e.key === 'Escape') {
        modal.remove();
        document.removeEventListener('keydown', escHandler);
      }
    });
    
    try {
      const response = await fetch('/api/why-trending', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          video: video,
          channelStats: null, // Could fetch channel stats if needed
          trendingContext: {
            avgViews: this.videos?.length > 0 ? 
              Math.round(this.videos.reduce((sum, v) => sum + v.viewCount, 0) / this.videos.length) : null
          }
        })
      });
      
      if (!response.ok) throw new Error('Failed to analyze');
      
      const analysis = await response.json();
      this.renderWhyTrendingResults(modal, analysis, video);
      
      // Track achievement
      if (window.achievementTracker) {
        window.achievementTracker.trackFeatureUse('why-trending');
      }
      
    } catch (error) {
      console.error('Why trending error:', error);
      modal.querySelector('.why-trending-content').innerHTML = `
        <div class="error-message">
          <p>❌ Failed to analyze trending factors</p>
          <p class="error-detail">${error.message}</p>
        </div>
      `;
    }
  }
  
  renderWhyTrendingResults(modal, analysis, video) {
    const content = modal.querySelector('.why-trending-content');
    
    // Get impact colors
    const getImpactColor = (impact) => {
      switch (impact) {
        case 'high': return 'impact-high';
        case 'medium': return 'impact-medium';
        default: return 'impact-low';
      }
    };
    
    content.innerHTML = `
      <div class="why-trending-results">
        <!-- Video Header -->
        <div class="trending-video-header">
          <div class="trending-video-title">"${this.escapeHtml(analysis.video.title)}"</div>
          <div class="trending-video-stats">
            <span class="stat-badge">${this.formatNumber(analysis.video.views)} views</span>
            <span class="stat-badge">${analysis.video.engagement} engagement</span>
            <span class="stat-badge">${analysis.video.age}</span>
            ${analysis.video.velocity !== 'Unknown' ? `<span class="stat-badge velocity">${analysis.video.velocity}</span>` : ''}
          </div>
          <div class="trending-score-badge">
            <span class="score-value">${analysis.titleScore}</span>
            <span class="score-grade">${analysis.titleGrade}</span>
          </div>
        </div>
        
        <!-- Summary -->
        <div class="trending-summary">
          <p>${analysis.summary}</p>
        </div>
        
        <!-- Factors -->
        <div class="trending-factors-section">
          <h4>📊 Contributing Factors</h4>
          <div class="trending-factors-list">
            ${analysis.factors.map(factor => `
              <div class="trending-factor ${getImpactColor(factor.impact)}">
                <div class="factor-header">
                  <span class="factor-icon">${factor.icon}</span>
                  <span class="factor-title">${factor.title}</span>
                  <span class="factor-impact impact-${factor.impact}">${factor.impact} impact</span>
                </div>
                <p class="factor-explanation">${factor.explanation}</p>
                ${factor.details && factor.details.length > 0 ? `
                  <div class="factor-details">
                    ${factor.details.map(d => `<span class="detail-tag">✓ ${d}</span>`).join('')}
                  </div>
                ` : ''}
                ${factor.patterns && factor.patterns.length > 0 ? `
                  <div class="factor-patterns">
                    ${factor.patterns.map(p => `<span class="pattern-tag">${p}</span>`).join('')}
                  </div>
                ` : ''}
              </div>
            `).join('')}
          </div>
        </div>
        
        <!-- Takeaways -->
        ${analysis.takeaways && analysis.takeaways.length > 0 ? `
          <div class="trending-takeaways-section">
            <h4>💡 Learn From This</h4>
            <div class="takeaways-list">
              ${analysis.takeaways.map(t => `
                <div class="takeaway-item">
                  <span class="takeaway-icon">${t.icon}</span>
                  <span class="takeaway-text">${t.text}</span>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
        
        <!-- Actions -->
        <div class="trending-actions">
          <button class="btn primary" onclick="this.closest('.modal').remove(); document.querySelector('[data-tab=\\'scorer\\']').click(); document.getElementById('title-input').value='${this.escapeHtml(video.title).replace(/'/g, "\\'")}'; document.getElementById('char-count').textContent='${video.title.length}';">
            ✨ Score This Title
          </button>
          <button class="btn secondary" onclick="window.app.addToSwipeFile('${this.escapeHtml(video.title).replace(/'/g, "\\'")}', 'Why Trending Analysis'); this.textContent='Saved!'; setTimeout(() => this.textContent='💾 Save to Swipe File', 1500);">
            💾 Save to Swipe File
          </button>
          <button class="btn secondary" onclick="navigator.clipboard.writeText('${this.escapeHtml(video.title).replace(/'/g, "\\'")}'); this.textContent='Copied!'; setTimeout(() => this.textContent='📋 Copy', 1500);">
            📋 Copy
          </button>
          <a href="https://youtube.com/watch?v=${video.id}" target="_blank" rel="noopener" class="btn secondary">
            ▶️ Watch
          </a>
        </div>
      </div>
    `;
  }

  getTitleBadges(title) {
    const badges = [];
    
    // Check for emojis
    const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u;
    if (emojiRegex.test(title)) {
      badges.push({ type: 'emoji', label: '😀 Emoji' });
    }
    
    // Check for numbers
    if (/\d/.test(title)) {
      badges.push({ type: 'number', label: '# Number' });
    }
    
    // Check for question
    if (title.includes('?')) {
      badges.push({ type: 'question', label: '? Question' });
    }
    
    // Check for ALL CAPS words
    if (/\b[A-Z]{2,}\b/.test(title)) {
      badges.push({ type: 'caps', label: 'AA CAPS' });
    }

    // Detect viral patterns - these show which proven formats the title uses
    const patternBadges = this.detectViralPatternBadges(title);
    badges.push(...patternBadges);

    return badges;
  }

  // Detect which proven viral patterns a title uses
  detectViralPatternBadges(title) {
    const badges = [];
    const lowerTitle = title.toLowerCase();
    
    // Proven viral patterns with recognition
    const viralPatterns = [
      // Challenge/Experiment formats
      { regex: /\bi\s+tried\s+.+\s+for\s+\d+/i, label: '⏱️ X for Y Days', type: 'pattern-experiment' },
      { regex: /\b(challenge|experiment|test(ed|ing)?)\b/i, label: '🧪 Challenge', type: 'pattern-challenge' },
      
      // Educational formats
      { regex: /^(how\s+to|how\s+i)\b/i, label: '📚 How-To', type: 'pattern-howto' },
      { regex: /^\d+\s+(things?|ways?|tips?|tricks?|reasons?|hacks?|mistakes?|secrets?)\b/i, label: '📋 Listicle', type: 'pattern-listicle' },
      { regex: /\b(tutorial|guide|explained|breakdown)\b/i, label: '🎓 Tutorial', type: 'pattern-tutorial' },
      { regex: /\b(beginner|complete\s+guide|step.by.step)\b/i, label: '🆕 Beginner', type: 'pattern-beginner' },
      
      // Comparison/Battle formats
      { regex: /\bvs\.?\s*\b/i, label: '⚔️ Vs', type: 'pattern-vs' },
      { regex: /\b(better|best|worst)\s+(than|of)\b/i, label: '🏆 Ranking', type: 'pattern-ranking' },
      { regex: /\b(review|honest\s+(opinion|review)|verdict)\b/i, label: '⭐ Review', type: 'pattern-review' },
      
      // Story/Personal formats
      { regex: /\b(storytime|story\s+time|my\s+story)\b/i, label: '📖 Story', type: 'pattern-story' },
      { regex: /\b(what\s+happened|here'?s?\s+what)\b/i, label: '🎬 What Happened', type: 'pattern-reveal' },
      { regex: /\b(i\s+made|i\s+built|i\s+created)\b/i, label: '🛠️ I Made', type: 'pattern-maker' },
      
      // Curiosity/Hook formats
      { regex: /\b(secret|hidden|unknown|nobody\s+(knows?|talks?))\b/i, label: '🔮 Secret', type: 'pattern-secret' },
      { regex: /\b(truth|revealed|exposed|real\s+reason)\b/i, label: '💡 Revealed', type: 'pattern-truth' },
      { regex: /\b(you'?re\s+doing\s+it\s+wrong|you\s+need\s+to|stop\s+doing)\b/i, label: '⚠️ Warning', type: 'pattern-warning' },
      
      // Reaction/Response formats
      { regex: /\b(react(ion|ing|s)?|watching|reacts?\s+to)\b/i, label: '😱 Reaction', type: 'pattern-reaction' },
      { regex: /\b(roast(ing|ed)?|rating|judging)\b/i, label: '🔥 Roast', type: 'pattern-roast' },
      
      // Results/Transformation formats
      { regex: /\b(before\s*(and|&|n)?\s*after|transformation|results?)\b/i, label: '✨ Transform', type: 'pattern-transform' },
      { regex: /\b(finally|at\s+last|it'?s?\s+here)\b/i, label: '🎉 Finally', type: 'pattern-finally' },
      
      // News/Trending formats
      { regex: /\b(breaking|just\s+(in|happened)|news)\b/i, label: '📰 News', type: 'pattern-news' },
      { regex: /\b20\d{2}\b/, label: '📅 Dated', type: 'pattern-dated' },
      
      // Urgency/FOMO formats  
      { regex: /\b(before\s+(it'?s?|they)\s*(too\s+late|gone|deleted)|hurry|limited)\b/i, label: '⏰ Urgency', type: 'pattern-urgency' },
      { regex: /\b(don'?t\s+(miss|buy|watch)|must\s+(see|watch|know))\b/i, label: '🚨 FOMO', type: 'pattern-fomo' }
    ];

    // Only show first 2 pattern badges to avoid clutter
    let patternCount = 0;
    for (const pattern of viralPatterns) {
      if (patternCount >= 2) break;
      if (pattern.regex.test(title)) {
        badges.push({ type: pattern.type, label: pattern.label });
        patternCount++;
      }
    }

    return badges;
  }

  updateStats() {
    const count = this.videos.length;
    
    // Video count
    document.getElementById('video-count').textContent = count;
    
    if (count === 0) return;
    
    // Average title length
    const avgLength = Math.round(
      this.videos.reduce((sum, v) => sum + v.title.length, 0) / count
    );
    document.getElementById('avg-title-length').textContent = avgLength;
    
    // Average velocity (views per hour)
    const velocities = this.videos
      .map(v => this.calculateVelocity(v))
      .filter(v => v !== null);
    if (velocities.length > 0) {
      const avgVelocity = Math.round(velocities.reduce((sum, v) => sum + v, 0) / velocities.length);
      document.getElementById('avg-velocity').textContent = this.formatNumber(avgVelocity);
    } else {
      document.getElementById('avg-velocity').textContent = '-';
    }
    
    // Emoji percentage
    const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u;
    const emojiCount = this.videos.filter(v => emojiRegex.test(v.title)).length;
    const emojiPct = Math.round((emojiCount / count) * 100);
    document.getElementById('emoji-count').textContent = emojiPct + '%';
    
    // Number percentage
    const numberCount = this.videos.filter(v => /\d/.test(v.title)).length;
    const numberPct = Math.round((numberCount / count) * 100);
    document.getElementById('number-count').textContent = numberPct + '%';

    // Update insights panel
    this.updateInsights(count, avgLength, emojiPct, numberPct);

    // Update top title banner
    this.updateTopTitle();
    
    // Update hot tip
    this.updateHotTip(count, avgLength, emojiPct, numberPct);
  }
  
  updateHotTip(count, avgLength, emojiPct, numberPct) {
    const banner = document.getElementById('hot-tip-banner');
    const textEl = document.getElementById('hot-tip-text');
    
    // Check if dismissed this session
    if (sessionStorage.getItem('yta_hot_tip_dismissed')) {
      banner.classList.add('hidden');
      return;
    }
    
    if (count < 5) {
      banner.classList.add('hidden');
      return;
    }
    
    // Generate a contextual hot tip based on current trending data
    const tips = [];
    
    // Question percentage
    const questionCount = this.videos.filter(v => v.title.includes('?')).length;
    const questionPct = Math.round((questionCount / count) * 100);
    
    // CAPS percentage
    const capsCount = this.videos.filter(v => /\b[A-Z]{2,}\b/.test(v.title)).length;
    const capsPct = Math.round((capsCount / count) * 100);
    
    // Bracket usage
    const bracketCount = this.videos.filter(v => /[\[\(]/.test(v.title)).length;
    const bracketPct = Math.round((bracketCount / count) * 100);
    
    // Generate tips based on data
    if (numberPct >= 40) {
      tips.push(`<strong>${numberPct}%</strong> of trending titles use numbers. Try "5 Ways to...", "2024", or specific metrics.`);
    }
    if (questionPct >= 20) {
      tips.push(`<strong>${questionPct}%</strong> of trending titles are questions. Question hooks create curiosity.`);
    }
    if (emojiPct >= 15 && emojiPct <= 40) {
      tips.push(`<strong>${emojiPct}%</strong> use emoji strategically. 1-2 relevant emojis can boost visibility.`);
    }
    if (capsPct >= 30) {
      tips.push(`<strong>${capsPct}%</strong> use CAPS for emphasis. One strategic ALL CAPS word stands out.`);
    }
    if (bracketPct >= 25) {
      tips.push(`<strong>${bracketPct}%</strong> use brackets for context like (Official) or [Tutorial]. Great for clarity.`);
    }
    if (avgLength >= 40 && avgLength <= 55) {
      tips.push(`Average title length is <strong>${avgLength} chars</strong> — right in the sweet spot. Aim for similar.`);
    }
    
    if (tips.length === 0) {
      tips.push(`Today's trending shows diverse patterns. Experiment with numbers, questions, and brackets.`);
    }
    
    // Pick a random tip
    const tip = tips[Math.floor(Math.random() * tips.length)];
    textEl.innerHTML = `<strong>Hot Tip:</strong> ${tip}`;
    banner.classList.remove('hidden');
    
    // Wire up dismiss button
    document.getElementById('dismiss-hot-tip').onclick = () => {
      banner.classList.add('hidden');
      sessionStorage.setItem('yta_hot_tip_dismissed', 'true');
    };
  }

  updateTopTitle() {
    const banner = document.getElementById('top-title-banner');
    if (this.videos.length === 0) {
      banner.classList.add('hidden');
      return;
    }

    // Find video with most views
    const top = this.videos.reduce((a, b) => a.viewCount > b.viewCount ? a : b);
    
    document.getElementById('top-title-text').textContent = top.title;
    document.getElementById('top-title-views').textContent = this.formatNumber(top.viewCount) + ' views';
    banner.classList.remove('hidden');
  }

  updateInsights(count, avgLength, emojiPct, numberPct) {
    const insightsCard = document.getElementById('trending-insights');
    if (count === 0) {
      insightsCard.classList.add('hidden');
      return;
    }
    insightsCard.classList.remove('hidden');

    // Basic stats
    document.getElementById('insight-avg-length').textContent = avgLength;
    document.getElementById('insight-emoji-pct').textContent = emojiPct + '%';
    document.getElementById('insight-number-pct').textContent = numberPct + '%';

    // Question percentage
    const questionCount = this.videos.filter(v => v.title.includes('?')).length;
    const questionPct = Math.round((questionCount / count) * 100);
    document.getElementById('insight-question-pct').textContent = questionPct + '%';

    // CAPS percentage
    const capsCount = this.videos.filter(v => /\b[A-Z]{2,}\b/.test(v.title)).length;
    const capsPct = Math.round((capsCount / count) * 100);
    document.getElementById('insight-caps-pct').textContent = capsPct + '%';

    // Top word (quick analysis)
    const stopWords = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'is', 'it', 'this', 'that', 'i', 'you', 'my', 'new', 'how', 'why', 'what']);
    const wordFreq = {};
    this.videos.forEach(v => {
      const words = v.title.toLowerCase().replace(/[^\w\s]/g, ' ').split(/\s+/);
      words.forEach(w => {
        if (w.length > 2 && !stopWords.has(w)) {
          wordFreq[w] = (wordFreq[w] || 0) + 1;
        }
      });
    });
    const topWord = Object.entries(wordFreq).sort((a, b) => b[1] - a[1])[0];
    document.getElementById('insight-top-word').textContent = topWord ? `"${topWord[0]}"` : '-';
    
    // Save pattern snapshot and update trends panel
    this.savePatternSnapshot();
    this.updatePatternTrends();
    this.updatePatternForecast();
    this.updatePatternCombos();
  }

  // ============================================
  // TITLE OF THE DAY
  // ============================================
  
  updateTitleOfDay() {
    const container = document.getElementById('title-of-day');
    if (!container) return;
    
    // Check if dismissed today
    const today = new Date().toDateString();
    const dismissed = localStorage.getItem('yta_totd_dismissed');
    if (dismissed === today) {
      container.classList.add('hidden');
      return;
    }
    
    if (this.videos.length < 10) {
      container.classList.add('hidden');
      return;
    }
    
    // Select the "Title of the Day" - an educational, well-crafted title
    const selectedVideo = this.selectTitleOfDay();
    if (!selectedVideo) {
      container.classList.add('hidden');
      return;
    }
    
    // Store for actions
    this.titleOfDayVideo = selectedVideo;
    
    // Populate the UI
    document.getElementById('totd-title').textContent = selectedVideo.title;
    document.getElementById('totd-channel').textContent = selectedVideo.channelTitle || 'Unknown Channel';
    document.getElementById('totd-views').textContent = this.formatNumber(selectedVideo.viewCount) + ' views';
    
    // Generate educational breakdown
    const analysis = this.analyzeTitleOfDay(selectedVideo.title);
    
    const reasonsEl = document.getElementById('totd-reasons');
    reasonsEl.innerHTML = analysis.reasons.map(r => `<li>${r}</li>`).join('');
    
    const patternsEl = document.getElementById('totd-patterns');
    if (analysis.patterns.length > 0) {
      patternsEl.innerHTML = analysis.patterns
        .map(p => `<span class="totd-pattern-badge">${p}</span>`)
        .join('');
    } else {
      patternsEl.textContent = 'Clean & simple';
    }
    
    // Wire up action buttons (only once)
    if (!this.totdButtonsBound) {
      this.totdButtonsBound = true;
      
      document.getElementById('dismiss-totd')?.addEventListener('click', () => {
        localStorage.setItem('yta_totd_dismissed', new Date().toDateString());
        container.classList.add('hidden');
        this.toast('Title of the Day dismissed', 'info');
      });
      
      document.getElementById('totd-score')?.addEventListener('click', () => {
        if (this.titleOfDayVideo) {
          this.switchTab('scorer');
          const input = document.getElementById('title-input');
          if (input) {
            input.value = this.titleOfDayVideo.title;
            input.dispatchEvent(new Event('input'));
            this.scoreTitle();
            this.toast('Analyzing Title of the Day', 'success');
          }
        }
      });
      
      document.getElementById('totd-save')?.addEventListener('click', () => {
        if (this.titleOfDayVideo) {
          this.addToSwipeFile(this.titleOfDayVideo.title, 'Title of the Day');
          this.toast('Saved to Swipe File', 'success');
        }
      });
      
      document.getElementById('totd-copy')?.addEventListener('click', () => {
        if (this.titleOfDayVideo) {
          navigator.clipboard.writeText(this.titleOfDayVideo.title).then(() => {
            this.toast('Title copied!', 'success');
          });
        }
      });
      
      document.getElementById('totd-watch')?.addEventListener('click', () => {
        if (this.titleOfDayVideo) {
          window.open(`https://www.youtube.com/watch?v=${this.titleOfDayVideo.id}`, '_blank');
        }
      });
    }
    
    container.classList.remove('hidden');
  }
  
  selectTitleOfDay() {
    // Score each video for "educational value" as Title of the Day
    // We want titles that demonstrate multiple good practices
    const scored = this.videos.map(video => {
      let score = 0;
      const title = video.title;
      
      // Length in optimal range (40-60 chars)
      if (title.length >= 40 && title.length <= 60) score += 3;
      else if (title.length >= 35 && title.length <= 70) score += 1;
      
      // Has a number (specificity)
      if (/\d/.test(title)) score += 2;
      
      // Question format (curiosity)
      if (title.includes('?')) score += 2;
      
      // Power words
      const powerWords = /\b(secret|amazing|incredible|ultimate|complete|perfect|essential|powerful|proven|best|worst|must|never|always|finally|shocking|insane|crazy|epic|genius|brilliant)\b/i;
      if (powerWords.test(title)) score += 2;
      
      // How-To format (educational)
      if (/\bhow\s+to\b/i.test(title)) score += 2;
      
      // Uses brackets/parentheses (clarity)
      if (/[\[\(]/.test(title)) score += 1;
      
      // Strategic emoji (1-2 only)
      const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu;
      const emojis = title.match(emojiRegex) || [];
      if (emojis.length === 1 || emojis.length === 2) score += 1;
      
      // Caps for emphasis (but not all caps)
      const capsWords = title.match(/\b[A-Z]{2,}\b/g) || [];
      if (capsWords.length === 1) score += 1;
      if (capsWords.length > 3) score -= 2; // Too clickbaity
      
      // Engagement rate bonus
      if (video.viewCount > 0 && video.likeCount > 0) {
        const engagement = video.likeCount / video.viewCount;
        if (engagement > 0.04) score += 2; // 4%+ engagement is excellent
        else if (engagement > 0.02) score += 1;
      }
      
      // Views bonus (not too small, not relying only on channel size)
      if (video.viewCount > 100000) score += 1;
      if (video.viewCount > 1000000) score += 1;
      
      // Front-loaded keyword check (first 30 chars should have substance)
      const first30 = title.slice(0, 30).toLowerCase();
      if (/\d|how|why|what|top|best|I|you/.test(first30)) score += 1;
      
      return { video, score };
    });
    
    // Sort by score and pick from top 5 (add some variety)
    scored.sort((a, b) => b.score - a.score);
    const topCandidates = scored.slice(0, 5);
    
    // Use date-based seed for consistent "title of the day"
    const today = new Date().toDateString();
    const seed = this.hashString(today);
    const index = seed % topCandidates.length;
    
    return topCandidates[index]?.video;
  }
  
  hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash);
  }
  
  analyzeTitleOfDay(title) {
    const reasons = [];
    const patterns = [];
    
    // Length analysis
    if (title.length >= 40 && title.length <= 60) {
      reasons.push(`<strong>Optimal length</strong> (${title.length} chars) — fits well in search results without truncation`);
    } else if (title.length < 40) {
      reasons.push(`<strong>Concise</strong> (${title.length} chars) — short titles can work if punchy enough`);
    }
    
    // Number analysis
    const numbers = title.match(/\d+/g);
    if (numbers) {
      reasons.push(`<strong>Specific numbers</strong> (${numbers.join(', ')}) — creates credibility and sets expectations`);
      patterns.push('Numbers');
    }
    
    // Question analysis
    if (title.includes('?')) {
      reasons.push(`<strong>Question hook</strong> — activates curiosity and makes viewers want to know the answer`);
      patterns.push('Question');
    }
    
    // Power words
    const powerMatches = title.match(/\b(secret|amazing|incredible|ultimate|complete|perfect|essential|powerful|proven|best|worst|must|never|always|finally|shocking|insane|crazy|epic|genius|brilliant)\b/gi);
    if (powerMatches) {
      reasons.push(`<strong>Power word${powerMatches.length > 1 ? 's' : ''}</strong> ("${powerMatches.slice(0, 2).join('", "')}") — triggers emotional response`);
      patterns.push('Power Words');
    }
    
    // How-To
    if (/\bhow\s+to\b/i.test(title)) {
      reasons.push(`<strong>How-To format</strong> — signals clear value and educational content`);
      patterns.push('How-To');
    }
    
    // Listicle
    if (/^\d+\s+|top\s+\d+/i.test(title)) {
      reasons.push(`<strong>Listicle format</strong> — numbers at start grab attention and set scope`);
      patterns.push('Listicle');
    }
    
    // Brackets
    if (/\[([^\]]+)\]/.test(title)) {
      const bracket = title.match(/\[([^\]]+)\]/)[1];
      reasons.push(`<strong>Bracket tag</strong> [${bracket}] — adds context without cluttering the hook`);
      patterns.push('Brackets');
    } else if (/\(([^)]+)\)/.test(title)) {
      const paren = title.match(/\(([^)]+)\)/)[1];
      reasons.push(`<strong>Parenthetical</strong> (${paren}) — adds specificity as secondary info`);
      patterns.push('Parentheses');
    }
    
    // Emoji
    const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu;
    const emojis = title.match(emojiRegex) || [];
    if (emojis.length === 1 || emojis.length === 2) {
      reasons.push(`<strong>Strategic emoji</strong> (${emojis.join('')}) — adds visual interest without looking spammy`);
      patterns.push('Emoji');
    }
    
    // CAPS
    const capsWords = title.match(/\b[A-Z]{2,}\b/g) || [];
    if (capsWords.length === 1) {
      reasons.push(`<strong>Emphasis caps</strong> (${capsWords[0]}) — draws eye to key word`);
      patterns.push('CAPS');
    }
    
    // Front-loading
    const firstWord = title.split(/\s+/)[0].toLowerCase();
    if (['how', 'why', 'what', 'top', 'best', 'i', 'my', 'the'].includes(firstWord) || /^\d/.test(firstWord)) {
      reasons.push(`<strong>Strong opener</strong> — "${title.split(' ').slice(0, 3).join(' ')}" hooks immediately`);
    }
    
    // Colon/pipe structure
    if (/[:|]/.test(title)) {
      reasons.push(`<strong>Structured format</strong> — colon/pipe separates hook from detail`);
      patterns.push('Structure');
    }
    
    // Urgency/FOMO
    if (/\b(now|today|2024|2025|new|just|breaking|finally)\b/i.test(title)) {
      reasons.push(`<strong>Timeliness signal</strong> — creates urgency or relevance`);
      patterns.push('Timely');
    }
    
    // If no specific reasons, add generic analysis
    if (reasons.length === 0) {
      reasons.push(`<strong>Clean simplicity</strong> — sometimes less is more`);
      reasons.push(`<strong>Clear value proposition</strong> — viewer knows what they'll get`);
    }
    
    return { reasons: reasons.slice(0, 4), patterns: patterns.slice(0, 4) };
  }

  // ============================================
  // PATTERN HISTORY TRACKING
  // ============================================
  
  getCurrentPatterns() {
    const count = this.videos.length;
    if (count === 0) return null;
    
    const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u;
    
    return {
      emoji: Math.round((this.videos.filter(v => emojiRegex.test(v.title)).length / count) * 100),
      numbers: Math.round((this.videos.filter(v => /\d/.test(v.title)).length / count) * 100),
      questions: Math.round((this.videos.filter(v => v.title.includes('?')).length / count) * 100),
      caps: Math.round((this.videos.filter(v => /\b[A-Z]{2,}\b/.test(v.title)).length / count) * 100),
      brackets: Math.round((this.videos.filter(v => /[\[\(【]/.test(v.title)).length / count) * 100),
      howTo: Math.round((this.videos.filter(v => /\bhow\s+to\b/i.test(v.title)).length / count) * 100),
      listicle: Math.round((this.videos.filter(v => /^\d+\s+|top\s+\d+/i.test(v.title)).length / count) * 100),
      colons: Math.round((this.videos.filter(v => /[:|]/.test(v.title)).length / count) * 100),
      avgLength: Math.round(this.videos.reduce((sum, v) => sum + v.title.length, 0) / count)
    };
  }
  
  savePatternSnapshot() {
    const patterns = this.getCurrentPatterns();
    if (!patterns) return;
    
    const region = document.getElementById('region')?.value || 'US';
    const today = new Date().toISOString().split('T')[0];
    const key = `${region}_${today}`;
    
    try {
      const history = JSON.parse(localStorage.getItem('yta_pattern_history') || '{}');
      
      // Only save if we don't already have today's data for this region
      // or if it's significantly different (allows updates within same day)
      if (!history[key]) {
        history[key] = {
          date: today,
          region: region,
          patterns: patterns,
          videoCount: this.videos.length,
          savedAt: Date.now()
        };
        
        // Keep only last 14 days per region
        const cutoff = Date.now() - (14 * 24 * 60 * 60 * 1000);
        Object.keys(history).forEach(k => {
          if (history[k].savedAt < cutoff) {
            delete history[k];
          }
        });
        
        localStorage.setItem('yta_pattern_history', JSON.stringify(history));
      }
    } catch (e) {
      console.error('Failed to save pattern snapshot:', e);
    }
  }
  
  getPatternHistory(days = 7) {
    const region = document.getElementById('region')?.value || 'US';
    
    try {
      const history = JSON.parse(localStorage.getItem('yta_pattern_history') || '{}');
      const cutoff = Date.now() - (days * 24 * 60 * 60 * 1000);
      
      // Get snapshots for current region within date range
      return Object.values(history)
        .filter(h => h.region === region && h.savedAt >= cutoff)
        .sort((a, b) => new Date(a.date) - new Date(b.date));
    } catch (e) {
      console.error('Failed to get pattern history:', e);
      return [];
    }
  }
  
  calculatePatternTrend(patternKey, current, history) {
    if (history.length < 2) {
      return { change: 0, direction: 'stable', sparkline: [] };
    }
    
    // Get historical values for sparkline
    const sparkline = history.map(h => h.patterns[patternKey] || 0);
    sparkline.push(current);
    
    // Calculate average of historical data (excluding today)
    const historicalAvg = history.reduce((sum, h) => sum + (h.patterns[patternKey] || 0), 0) / history.length;
    
    // Calculate change
    const change = current - historicalAvg;
    const changePercent = historicalAvg > 0 ? Math.round((change / historicalAvg) * 100) : 0;
    
    // Determine direction (20% threshold for rising/fading)
    let direction = 'stable';
    if (changePercent >= 20) direction = 'rising';
    else if (changePercent <= -20) direction = 'fading';
    
    return {
      change: Math.round(change),
      changePercent,
      direction,
      historicalAvg: Math.round(historicalAvg),
      sparkline
    };
  }
  
  updatePatternTrends() {
    const panel = document.getElementById('pattern-trends-panel');
    const grid = document.getElementById('pattern-trends-grid');
    const daysLabel = document.getElementById('pattern-trends-days');
    
    const history = this.getPatternHistory(7);
    const current = this.getCurrentPatterns();
    
    if (!current || this.videos.length < 5) {
      panel.classList.add('hidden');
      return;
    }
    
    panel.classList.remove('hidden');
    daysLabel.textContent = history.length > 0 
      ? `${history.length + 1} day${history.length > 0 ? 's' : ''} of data`
      : 'Collecting data...';
    
    const patternLabels = {
      emoji: { name: '😀 Emojis', unit: '%' },
      numbers: { name: '🔢 Numbers', unit: '%' },
      questions: { name: '❓ Questions', unit: '%' },
      caps: { name: '🔠 CAPS', unit: '%' },
      brackets: { name: '【】 Brackets', unit: '%' },
      howTo: { name: '📚 How-To', unit: '%' },
      listicle: { name: '📋 Listicles', unit: '%' },
      colons: { name: ': Colons', unit: '%' },
      avgLength: { name: '📏 Avg Length', unit: '' }
    };
    
    const trends = {};
    const rising = [];
    const fading = [];
    
    Object.keys(patternLabels).forEach(key => {
      trends[key] = this.calculatePatternTrend(key, current[key], history);
      if (trends[key].direction === 'rising') rising.push(patternLabels[key].name);
      if (trends[key].direction === 'fading') fading.push(patternLabels[key].name);
    });
    
    // Render pattern cards
    grid.innerHTML = Object.entries(patternLabels).map(([key, label]) => {
      const trend = trends[key];
      const value = current[key];
      const unit = label.unit;
      
      // Build sparkline HTML
      const maxVal = Math.max(...trend.sparkline, 1);
      const sparklineHtml = trend.sparkline.length > 1 ? `
        <div class="pattern-trend-sparkline">
          ${trend.sparkline.map((v, i) => {
            const height = Math.max(4, (v / maxVal) * 20);
            const isLast = i === trend.sparkline.length - 1;
            const barClass = trend.direction !== 'stable' && isLast 
              ? (trend.direction === 'rising' ? 'rising-bar' : 'fading-bar') 
              : '';
            return `<div class="sparkline-bar ${barClass}" style="height: ${height}px;"></div>`;
          }).join('')}
        </div>
      ` : '';
      
      // Change indicator
      let changeHtml = '';
      if (history.length >= 1) {
        const changeIcon = trend.direction === 'rising' ? '↑' : trend.direction === 'fading' ? '↓' : '→';
        const changeText = trend.change !== 0 
          ? `${trend.change > 0 ? '+' : ''}${trend.change}${unit} vs avg`
          : 'No change';
        changeHtml = `<div class="pattern-trend-change ${trend.direction}">${changeIcon} ${changeText}</div>`;
      } else {
        changeHtml = `<div class="pattern-trend-change stable">Collecting data...</div>`;
      }
      
      return `
        <div class="pattern-trend-card ${trend.direction}">
          <div class="pattern-trend-name">${label.name}</div>
          <div class="pattern-trend-value">${value}${unit}</div>
          ${changeHtml}
          ${sparklineHtml}
        </div>
      `;
    }).join('');
    
    // Update summary
    document.getElementById('trends-rising-items').innerHTML = rising.length > 0 
      ? rising.map(r => `<span class="trend-badge rising">📈 ${r}</span>`).join(' ')
      : '<span style="color: var(--text-secondary);">None</span>';
    document.getElementById('trends-fading-items').innerHTML = fading.length > 0 
      ? fading.map(f => `<span class="trend-badge fading">📉 ${f}</span>`).join(' ')
      : '<span style="color: var(--text-secondary);">None</span>';
    
    // Setup toggle button
    const toggleBtn = document.getElementById('toggle-pattern-trends');
    if (toggleBtn && !toggleBtn._hasListener) {
      toggleBtn._hasListener = true;
      toggleBtn.addEventListener('click', () => {
        const isHidden = grid.style.display === 'none';
        grid.style.display = isHidden ? '' : 'none';
        document.getElementById('pattern-trends-summary').style.display = isHidden ? '' : 'none';
        toggleBtn.textContent = isHidden ? 'Hide' : 'Show';
      });
    }
  }
  
  scrollToPatternTrends() {
    const panel = document.getElementById('pattern-trends-panel');
    if (panel && !panel.classList.contains('hidden')) {
      panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      this.toast('Load trending videos to see pattern trends', 'info');
    }
  }
  
  scrollToPatternForecast() {
    const panel = document.getElementById('pattern-forecast-panel');
    if (panel && !panel.classList.contains('hidden')) {
      panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      this.toast('Need at least 3 days of pattern data for forecasts. Keep loading trending!', 'info');
    }
  }
  
  scrollToPatternCombos() {
    const panel = document.getElementById('pattern-combo-panel');
    if (panel && !panel.classList.contains('hidden')) {
      panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      this.toast('Load at least 10 trending videos to see pattern combos', 'info');
    }
  }
  
  clearPatternHistory() {
    if (confirm('Clear all pattern history data? This will reset trend tracking.')) {
      localStorage.removeItem('yta_pattern_history');
      this.updatePatternTrends();
      this.updatePatternForecast();
      this.toast('Pattern history cleared', 'success');
    }
  }

  // ============================================
  // PATTERN TREND FORECAST
  // ============================================
  
  calculatePatternForecast() {
    const history = this.getPatternHistory(14); // Use up to 14 days for better momentum detection
    const current = this.getCurrentPatterns();
    
    if (!current || history.length < 3) {
      return null; // Need at least 3 days of data for meaningful forecast
    }
    
    const patternLabels = {
      emoji: '😀 Emojis',
      numbers: '🔢 Numbers',
      questions: '❓ Questions',
      caps: '🔠 CAPS Words',
      brackets: '【】 Brackets',
      howTo: '📚 How-To',
      listicle: '📋 Listicles',
      colons: ': Colons/Pipes'
    };
    
    const forecasts = {};
    
    Object.keys(patternLabels).forEach(key => {
      const values = history.map(h => h.patterns[key] || 0);
      values.push(current[key]);
      
      if (values.length < 3) return;
      
      // Calculate simple momentum (rate of change)
      // Compare recent trend (last 3 days) vs earlier trend
      const recentValues = values.slice(-3);
      const earlierValues = values.slice(0, Math.max(1, values.length - 3));
      
      const recentAvg = recentValues.reduce((a, b) => a + b, 0) / recentValues.length;
      const earlierAvg = earlierValues.reduce((a, b) => a + b, 0) / earlierValues.length;
      
      // Calculate trend direction
      const trendChange = recentAvg - earlierAvg;
      const trendPercent = earlierAvg > 0 ? (trendChange / earlierAvg) * 100 : 0;
      
      // Calculate momentum (acceleration) - is the trend getting stronger or weaker?
      let momentum = 'steady';
      if (recentValues.length >= 3) {
        const firstHalf = recentValues.slice(0, Math.ceil(recentValues.length / 2));
        const secondHalf = recentValues.slice(Math.ceil(recentValues.length / 2));
        const firstHalfChange = firstHalf[firstHalf.length - 1] - firstHalf[0];
        const secondHalfChange = secondHalf[secondHalf.length - 1] - secondHalf[0];
        
        if (secondHalfChange > firstHalfChange + 2) momentum = 'accelerating';
        else if (secondHalfChange < firstHalfChange - 2) momentum = 'decelerating';
      }
      
      // Determine forecast category
      let category = 'stable';
      let confidence = 'medium';
      
      // High and accelerating = Hot next week
      if (recentAvg >= 15 && trendPercent > 10 && momentum === 'accelerating') {
        category = 'hot';
        confidence = 'high';
      }
      // Rising and accelerating = Hot next week
      else if (trendPercent > 15 && momentum === 'accelerating') {
        category = 'hot';
        confidence = 'medium';
      }
      // High but decelerating = At peak
      else if (recentAvg >= 20 && (momentum === 'decelerating' || trendPercent < 5)) {
        category = 'peak';
        confidence = 'high';
      }
      // Steady at high level = At peak
      else if (recentAvg >= 25 && Math.abs(trendPercent) < 10) {
        category = 'peak';
        confidence = 'medium';
      }
      // Declining = Cooling off
      else if (trendPercent < -15) {
        category = 'cooling';
        confidence = momentum === 'decelerating' ? 'high' : 'medium';
      }
      // Decelerating from high = Cooling off
      else if (recentAvg >= 15 && momentum === 'decelerating' && trendPercent < 0) {
        category = 'cooling';
        confidence = 'medium';
      }
      
      forecasts[key] = {
        name: patternLabels[key],
        current: Math.round(recentAvg),
        trend: trendPercent,
        momentum,
        category,
        confidence
      };
    });
    
    // Determine overall forecast confidence based on data amount
    let overallConfidence = 'low';
    if (history.length >= 7) overallConfidence = 'high';
    else if (history.length >= 4) overallConfidence = 'medium';
    
    return {
      forecasts,
      dataPoints: history.length + 1,
      confidence: overallConfidence
    };
  }
  
  generateForecastInsights(forecastData) {
    if (!forecastData) return [];
    
    const insights = [];
    const { forecasts } = forecastData;
    
    // Find hot patterns
    const hotPatterns = Object.entries(forecasts)
      .filter(([_, f]) => f.category === 'hot')
      .sort((a, b) => b[1].trend - a[1].trend);
    
    // Find cooling patterns
    const coolingPatterns = Object.entries(forecasts)
      .filter(([_, f]) => f.category === 'cooling')
      .sort((a, b) => a[1].trend - b[1].trend);
    
    // Find peaking patterns
    const peakingPatterns = Object.entries(forecasts)
      .filter(([_, f]) => f.category === 'peak');
    
    // Generate insights
    if (hotPatterns.length > 0) {
      const [key, pattern] = hotPatterns[0];
      const actionTemplates = {
        emoji: 'Try adding 1-2 relevant emojis to your title',
        numbers: 'Include specific numbers (3, 7, 10 work well)',
        questions: 'Frame your title as a question to boost curiosity',
        caps: 'Add 1-2 CAPS words for emphasis',
        brackets: 'Use [BRACKETS] for extra context or year',
        howTo: 'Start with "How to" for tutorial content',
        listicle: 'Try a listicle format (5 Ways, 10 Tips)',
        colons: 'Use a colon to add context (Topic: Specific)'
      };
      
      insights.push({
        priority: 'high',
        icon: '🔥',
        text: `${pattern.name} are rising fast (+${Math.round(pattern.trend)}%). ${actionTemplates[key] || 'Consider using this pattern.'}`,
        action: key
      });
    }
    
    if (coolingPatterns.length > 0) {
      const [key, pattern] = coolingPatterns[0];
      insights.push({
        priority: 'medium',
        icon: '⚠️',
        text: `${pattern.name} usage is declining (${Math.round(pattern.trend)}%). Consider diversifying if you rely heavily on this pattern.`,
        action: null
      });
    }
    
    if (peakingPatterns.length > 0) {
      const names = peakingPatterns.slice(0, 2).map(([_, p]) => p.name).join(' and ');
      insights.push({
        priority: 'medium',
        icon: '📍',
        text: `${names} ${peakingPatterns.length > 1 ? 'are' : 'is'} at peak popularity — great time to use ${peakingPatterns.length > 1 ? 'them' : 'it'}, but expect competition.`,
        action: null
      });
    }
    
    // Add general insight based on data quality
    if (forecastData.dataPoints < 5) {
      insights.push({
        priority: 'low',
        icon: '📊',
        text: `Keep loading trending to improve forecast accuracy. Currently using ${forecastData.dataPoints} day(s) of data.`,
        action: null
      });
    }
    
    return insights.slice(0, 4); // Max 4 insights
  }
  
  updatePatternForecast() {
    const panel = document.getElementById('pattern-forecast-panel');
    if (!panel) return;
    
    const forecastData = this.calculatePatternForecast();
    
    if (!forecastData) {
      panel.classList.add('hidden');
      return;
    }
    
    panel.classList.remove('hidden');
    
    // Update confidence badge
    const confidenceEl = document.getElementById('forecast-confidence');
    const confidenceLabels = {
      high: '⚡ High confidence',
      medium: '⚡ Medium confidence',
      low: '⚡ Low confidence'
    };
    confidenceEl.textContent = confidenceLabels[forecastData.confidence];
    confidenceEl.className = `forecast-confidence ${forecastData.confidence}`;
    
    // Categorize forecasts
    const hot = [];
    const peak = [];
    const cooling = [];
    
    Object.entries(forecastData.forecasts).forEach(([key, forecast]) => {
      const item = { key, ...forecast };
      if (forecast.category === 'hot') hot.push(item);
      else if (forecast.category === 'peak') peak.push(item);
      else if (forecast.category === 'cooling') cooling.push(item);
    });
    
    // Render each section
    const renderSection = (items, containerId, emptyText) => {
      const container = document.getElementById(containerId);
      if (items.length === 0) {
        container.innerHTML = `<div class="forecast-empty">${emptyText}</div>`;
        return;
      }
      
      container.innerHTML = items.map(item => `
        <div class="forecast-pattern-item">
          <span class="forecast-pattern-name">${item.name}</span>
          <span class="forecast-pattern-momentum ${item.momentum}">${item.current}% ${
            item.momentum === 'accelerating' ? '↑↑' :
            item.momentum === 'decelerating' ? '↓↓' :
            '→'
          }</span>
        </div>
      `).join('');
    };
    
    renderSection(hot, 'forecast-hot-content', 'No patterns with strong upward momentum');
    renderSection(peak, 'forecast-peak-content', 'No patterns at peak currently');
    renderSection(cooling, 'forecast-cooling-content', 'No patterns cooling off');
    
    // Render insights
    const insights = this.generateForecastInsights(forecastData);
    const insightsContainer = document.getElementById('forecast-insight-list');
    
    if (insights.length === 0) {
      insightsContainer.innerHTML = '<div class="forecast-empty">Load more data for actionable insights</div>';
    } else {
      insightsContainer.innerHTML = insights.map(insight => `
        <div class="forecast-insight-item priority-${insight.priority}">
          <span class="forecast-insight-icon">${insight.icon}</span>
          <span class="forecast-insight-text">${insight.text}</span>
        </div>
      `).join('');
    }
    
    // Setup toggle button
    const toggleBtn = document.getElementById('toggle-pattern-forecast');
    if (toggleBtn && !toggleBtn._hasListener) {
      toggleBtn._hasListener = true;
      toggleBtn.addEventListener('click', () => {
        const sections = panel.querySelector('.forecast-sections');
        const insightsDiv = panel.querySelector('.forecast-insights');
        const isHidden = sections.style.display === 'none';
        sections.style.display = isHidden ? '' : 'none';
        insightsDiv.style.display = isHidden ? '' : 'none';
        toggleBtn.textContent = isHidden ? 'Hide' : 'Show';
      });
    }
  }

  // ============================================
  // PATTERN COMBO ANALYZER
  // ============================================
  
  detectVideoPatterns(title) {
    const patterns = [];
    const t = title || '';
    const tLower = t.toLowerCase();
    
    // Detect individual patterns
    const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u;
    
    if (/\d/.test(t)) patterns.push('Number');
    if (t.includes('?')) patterns.push('Question');
    if (emojiRegex.test(t)) patterns.push('Emoji');
    if (/\b[A-Z]{2,}\b/.test(t)) patterns.push('CAPS');
    if (/[\[\(【]/.test(t)) patterns.push('Brackets');
    if (/\bhow\s+to\b/i.test(t)) patterns.push('How-To');
    if (/^\d+\s+|top\s+\d+/i.test(t)) patterns.push('Listicle');
    if (/[:|]/.test(t)) patterns.push('Colon');
    if (/\bsecret|hidden|truth|reveal/i.test(tLower)) patterns.push('Secret');
    if (/\bchallenge|tried|test|experiment/i.test(tLower)) patterns.push('Challenge');
    if (/\bvs\.?|versus|compared/i.test(tLower)) patterns.push('Versus');
    if (/\breview|unbox|first\s+look/i.test(tLower)) patterns.push('Review');
    if (/\breact|watch|reaction/i.test(tLower)) patterns.push('Reaction');
    if (/\bwhy\b.*\?|\bwhat\b.*\?/i.test(tLower)) patterns.push('Why/What');
    if (/\bnever|don't|stop|avoid|mistake/i.test(tLower)) patterns.push('Warning');
    if (/\bfinally|at\s+last|here'?s/i.test(tLower)) patterns.push('Finally');
    if (/\bnow|today|2024|2025|2026|breaking|just/i.test(tLower)) patterns.push('Urgency');
    if (/\bi\s+|my\s+|we\s+/i.test(tLower) && /\bstory|journey|experience/i.test(tLower)) patterns.push('Personal');
    
    return patterns;
  }
  
  generateCombos(patterns, size) {
    const results = [];
    
    function combine(start, combo) {
      if (combo.length === size) {
        results.push([...combo].sort());
        return;
      }
      for (let i = start; i < patterns.length; i++) {
        combo.push(patterns[i]);
        combine(i + 1, combo);
        combo.pop();
      }
    }
    
    combine(0, []);
    return results;
  }
  
  updatePatternCombos() {
    const panel = document.getElementById('pattern-combo-panel');
    if (!panel) return;
    
    if (this.videos.length < 10) {
      panel.classList.add('hidden');
      return;
    }
    
    panel.classList.remove('hidden');
    
    // Analyze all videos for patterns
    const videoPatternsMap = this.videos.map(v => ({
      title: v.title,
      patterns: this.detectVideoPatterns(v.title),
      viewCount: parseInt(v.viewCount) || 0
    }));
    
    // Count 2-element combos
    const twoCombos = {};
    const threeCombos = {};
    
    videoPatternsMap.forEach(vp => {
      if (vp.patterns.length >= 2) {
        const combos2 = this.generateCombos(vp.patterns, 2);
        combos2.forEach(c => {
          const key = c.join(' + ');
          if (!twoCombos[key]) {
            twoCombos[key] = { count: 0, totalViews: 0, elements: c, videos: [] };
          }
          twoCombos[key].count++;
          twoCombos[key].totalViews += vp.viewCount;
          if (twoCombos[key].videos.length < 3) {
            twoCombos[key].videos.push(vp.title);
          }
        });
      }
      
      if (vp.patterns.length >= 3) {
        const combos3 = this.generateCombos(vp.patterns, 3);
        combos3.forEach(c => {
          const key = c.join(' + ');
          if (!threeCombos[key]) {
            threeCombos[key] = { count: 0, totalViews: 0, elements: c, videos: [] };
          }
          threeCombos[key].count++;
          threeCombos[key].totalViews += vp.viewCount;
          if (threeCombos[key].videos.length < 3) {
            threeCombos[key].videos.push(vp.title);
          }
        });
      }
    });
    
    // Calculate averages and sort
    const processComboData = (combos) => {
      return Object.entries(combos)
        .map(([key, data]) => ({
          key,
          ...data,
          avgViews: Math.round(data.totalViews / data.count),
          frequency: Math.round((data.count / this.videos.length) * 100)
        }))
        .filter(c => c.count >= 2) // At least 2 occurrences
        .sort((a, b) => b.count - a.count);
    };
    
    const topTwoCombos = processComboData(twoCombos).slice(0, 8);
    const topThreeCombos = processComboData(threeCombos).slice(0, 6);
    
    // Calculate overall average views
    const overallAvgViews = Math.round(
      this.videos.reduce((sum, v) => sum + (parseInt(v.viewCount) || 0), 0) / this.videos.length
    );
    
    // Mark power combos (above-average views)
    topTwoCombos.forEach(c => {
      c.isPower = c.avgViews > overallAvgViews * 1.2;
    });
    topThreeCombos.forEach(c => {
      c.isPower = c.avgViews > overallAvgViews * 1.2;
    });
    
    // Update stats
    document.getElementById('combo-analyzed-count').textContent = `${this.videos.length} videos`;
    document.getElementById('combo-total-combos').textContent = topTwoCombos.length + topThreeCombos.length;
    document.getElementById('combo-power-count').textContent = 
      topTwoCombos.filter(c => c.isPower).length + topThreeCombos.filter(c => c.isPower).length;
    
    const topCombo = topTwoCombos[0];
    document.getElementById('combo-top-performer').textContent = 
      topCombo ? topCombo.key : '-';
    
    // Render 2-element combos
    const twoContainer = document.getElementById('two-element-combos');
    if (topTwoCombos.length === 0) {
      twoContainer.innerHTML = '<div class="combo-empty">Not enough pattern variety detected</div>';
    } else {
      twoContainer.innerHTML = topTwoCombos.map((c, i) => `
        <div class="combo-card ${c.isPower ? 'power-combo' : ''} ${i === 0 ? 'top-combo' : ''}" 
             title="Example: ${this.escapeHtml(c.videos[0] || '')}">
          <div class="combo-elements">
            ${c.elements.map(el => `<span class="combo-element">${el}</span>`).join('<span class="combo-plus">+</span>')}
          </div>
          <div class="combo-stats">
            <span class="combo-frequency">${c.frequency}%</span>
            <span class="combo-avg-views">${this.formatNumber(c.avgViews)} avg</span>
            ${c.isPower ? '<span class="combo-badge power">⚡</span>' : ''}
            ${i === 0 ? '<span class="combo-badge top">🏆</span>' : ''}
          </div>
        </div>
      `).join('');
    }
    
    // Render 3-element combos
    const threeContainer = document.getElementById('three-element-combos');
    if (topThreeCombos.length === 0) {
      threeContainer.innerHTML = '<div class="combo-empty">Need more pattern variety for 3-element combos</div>';
    } else {
      threeContainer.innerHTML = topThreeCombos.map((c, i) => `
        <div class="combo-card ${c.isPower ? 'power-combo' : ''}" 
             title="Example: ${this.escapeHtml(c.videos[0] || '')}">
          <div class="combo-elements">
            ${c.elements.map(el => `<span class="combo-element">${el}</span>`).join('<span class="combo-plus">+</span>')}
          </div>
          <div class="combo-stats">
            <span class="combo-frequency">${c.frequency}%</span>
            <span class="combo-avg-views">${this.formatNumber(c.avgViews)} avg</span>
            ${c.isPower ? '<span class="combo-badge power">⚡</span>' : ''}
          </div>
        </div>
      `).join('');
    }
    
    // Generate insights
    const insights = this.generateComboInsights(topTwoCombos, topThreeCombos, overallAvgViews);
    const insightsContainer = document.getElementById('combo-insight-list');
    
    if (insights.length === 0) {
      insightsContainer.innerHTML = '<div class="combo-empty">Load more trending videos for combo insights</div>';
    } else {
      insightsContainer.innerHTML = insights.map(insight => `
        <div class="combo-insight-item">${insight}</div>
      `).join('');
    }
    
    // Setup toggle button
    const toggleBtn = document.getElementById('toggle-pattern-combo');
    if (toggleBtn && !toggleBtn._hasListener) {
      toggleBtn._hasListener = true;
      toggleBtn.addEventListener('click', () => {
        const sections = panel.querySelector('.combo-sections');
        const insightsDiv = panel.querySelector('.combo-insights');
        const statsRow = panel.querySelector('.combo-stats-row');
        const isHidden = sections.style.display === 'none';
        sections.style.display = isHidden ? '' : 'none';
        insightsDiv.style.display = isHidden ? '' : 'none';
        statsRow.style.display = isHidden ? '' : 'none';
        toggleBtn.textContent = isHidden ? 'Hide' : 'Show';
      });
    }
  }
  
  generateComboInsights(twoCombos, threeCombos, overallAvg) {
    const insights = [];
    
    if (twoCombos.length === 0) return insights;
    
    // Top combo insight
    const top = twoCombos[0];
    if (top) {
      insights.push(`<strong>"${top.key}"</strong> is the most common combo, appearing in ${top.frequency}% of trending titles`);
    }
    
    // Power combos insight
    const powerCombos = twoCombos.filter(c => c.isPower);
    if (powerCombos.length > 0) {
      const powerNames = powerCombos.slice(0, 3).map(c => `"${c.key}"`).join(', ');
      insights.push(`⚡ <strong>Power combos</strong> (above-average views): ${powerNames}`);
    }
    
    // Question + Number combo (common high-performer)
    const qnCombo = twoCombos.find(c => 
      c.elements.includes('Question') && c.elements.includes('Number')
    );
    if (qnCombo && qnCombo.isPower) {
      insights.push(`💡 <strong>Question + Number</strong> combo outperforms average by ${Math.round((qnCombo.avgViews / overallAvg - 1) * 100)}%`);
    }
    
    // Emoji combo insight
    const emojiCombos = twoCombos.filter(c => c.elements.includes('Emoji'));
    if (emojiCombos.length > 0) {
      const bestEmojiCombo = emojiCombos.sort((a, b) => b.avgViews - a.avgViews)[0];
      if (bestEmojiCombo.isPower) {
        insights.push(`😊 <strong>Emoji + ${bestEmojiCombo.elements.find(e => e !== 'Emoji')}</strong> is the highest-performing emoji combo`);
      }
    }
    
    // 3-element super combo
    if (threeCombos.length > 0) {
      const topThree = threeCombos[0];
      if (topThree.isPower) {
        insights.push(`🔥 Triple combo <strong>"${topThree.key}"</strong> appears in ${topThree.frequency}% of videos with ${this.formatNumber(topThree.avgViews)} avg views`);
      }
    }
    
    return insights.slice(0, 5);
  }

  async runAnalysis() {
    if (this.videos.length === 0) {
      this.toast('Load trending videos first!', 'error');
      return;
    }

    const btn = document.getElementById('run-analysis');
    btn.disabled = true;
    btn.textContent = 'Analyzing...';

    try {
      // Send full video data for recency analysis
      const videosWithDates = this.videos.map(v => ({
        title: v.title,
        publishedAt: v.publishedAt,
        viewCount: v.viewCount
      }));
      
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videosWithDates })
      });
      
      const data = await res.json();
      
      if (data.error) {
        alert('Analysis failed: ' + data.error);
        return;
      }

      this.renderAnalysis(data);
      
      document.getElementById('analysis-empty').classList.add('hidden');
      document.getElementById('analysis-results').classList.remove('hidden');

    } catch (e) {
      console.error('Analysis failed:', e);
      alert('Analysis failed. Check console.');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Run Analysis';
    }
  }

  // ============================================
  // TOPIC TITLE RESEARCH
  // ============================================
  
  setupTopicResearch() {
    const researchBtn = document.getElementById('topic-research-btn');
    const queryInput = document.getElementById('topic-research-query');
    
    if (!researchBtn || !queryInput) return;
    
    // Main research button
    researchBtn.addEventListener('click', () => this.runTopicResearch());
    
    // Enter key to search
    queryInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        this.runTopicResearch();
      }
    });
    
    // Suggestion buttons
    document.querySelectorAll('.topic-suggestion').forEach(btn => {
      btn.addEventListener('click', () => {
        queryInput.value = btn.dataset.topic;
        this.runTopicResearch();
      });
    });
  }
  
  async runTopicResearch() {
    const queryInput = document.getElementById('topic-research-query');
    const orderSelect = document.getElementById('topic-research-order');
    const query = queryInput.value.trim();
    
    if (!query) {
      this.toast('Enter a topic to research', 'error');
      return;
    }
    
    const btn = document.getElementById('topic-research-btn');
    const emptyState = document.getElementById('topic-research-empty');
    const loadingState = document.getElementById('topic-research-loading');
    const resultsState = document.getElementById('topic-research-results');
    
    // Show loading
    btn.disabled = true;
    btn.querySelector('.btn-text').textContent = 'Researching...';
    btn.querySelector('.spinner').classList.remove('hidden');
    emptyState.classList.add('hidden');
    resultsState.classList.add('hidden');
    loadingState.classList.remove('hidden');
    
    try {
      const order = orderSelect?.value || 'viewCount';
      const res = await fetch(`/api/topic-research?q=${encodeURIComponent(query)}&order=${order}&limit=30`);
      const data = await res.json();
      
      if (data.error) {
        this.toast('Research failed: ' + data.error, 'error');
        emptyState.classList.remove('hidden');
        return;
      }
      
      if (!data.videos || data.videos.length === 0) {
        this.toast('No videos found for this topic', 'error');
        emptyState.classList.remove('hidden');
        return;
      }
      
      this.renderTopicResearchResults(data);
      resultsState.classList.remove('hidden');
      
    } catch (e) {
      console.error('Topic research failed:', e);
      this.toast('Research failed. Check console.', 'error');
      emptyState.classList.remove('hidden');
    } finally {
      loadingState.classList.add('hidden');
      btn.disabled = false;
      btn.querySelector('.btn-text').textContent = '🔬 Research Topic';
      btn.querySelector('.spinner').classList.add('hidden');
    }
  }
  
  renderTopicResearchResults(data) {
    const { query, videos, analysis, totalVideos } = data;
    
    // Update header
    document.getElementById('topic-results-query').textContent = query;
    document.getElementById('topic-titles-query').textContent = query;
    document.getElementById('topic-video-count').textContent = totalVideos;
    
    if (analysis) {
      // Stats
      document.getElementById('topic-avg-length').textContent = analysis.stats.avgLength;
      document.getElementById('topic-emoji-pct').textContent = analysis.stats.emojiPct + '%';
      document.getElementById('topic-number-pct').textContent = analysis.stats.numberPct + '%';
      document.getElementById('topic-question-pct').textContent = analysis.stats.questionPct + '%';
      
      // Calculate average score
      const avgScore = videos.length > 0 
        ? Math.round(videos.reduce((sum, v) => sum + v.score, 0) / videos.length)
        : 0;
      document.getElementById('topic-avg-score').textContent = avgScore;
      
      // Winning patterns
      const patternsContainer = document.getElementById('topic-patterns');
      if (analysis.winningPatterns.length > 0) {
        patternsContainer.innerHTML = analysis.winningPatterns.map(p => `
          <div class="topic-pattern-item">
            <div class="topic-pattern-name">
              <span>${p.icon}</span>
              <span>${p.pattern}</span>
            </div>
            <div class="topic-pattern-pct">${p.pct}% of top videos</div>
            <div class="topic-pattern-tip">${p.tip}</div>
          </div>
        `).join('');
      } else {
        patternsContainer.innerHTML = '<p class="no-patterns">No dominant patterns found — try different approaches!</p>';
      }
      
      // Common words
      const wordsContainer = document.getElementById('topic-common-words');
      if (analysis.commonWords.length > 0) {
        wordsContainer.innerHTML = analysis.commonWords.map(w => `
          <span class="topic-word" data-word="${w.word}" title="Used in ${w.pct}% of titles">
            ${w.word}<span class="word-count">(${w.count})</span>
          </span>
        `).join('');
        
        // Click to add to scorer
        wordsContainer.querySelectorAll('.topic-word').forEach(el => {
          el.addEventListener('click', () => {
            const word = el.dataset.word;
            const titleInput = document.getElementById('title-input');
            if (titleInput.value.trim()) {
              titleInput.value += ' ' + word;
            } else {
              titleInput.value = word;
            }
            this.switchToTab('scorer');
            this.toast(`Added "${word}" to your title`, 'success');
          });
        });
      } else {
        wordsContainer.innerHTML = '<p class="no-words">No common words found</p>';
      }
      
      // Recommendations
      const recsContainer = document.getElementById('topic-recommendations');
      if (analysis.recommendations.length > 0) {
        recsContainer.innerHTML = analysis.recommendations.map(r => `
          <div class="topic-recommendation ${r.type}">
            <span class="topic-recommendation-icon">${r.icon}</span>
            <span class="topic-recommendation-text">${r.text}</span>
          </div>
        `).join('');
      } else {
        recsContainer.innerHTML = '<p>No specific recommendations</p>';
      }
    }
    
    // Top titles list
    const titlesContainer = document.getElementById('topic-titles-list');
    titlesContainer.innerHTML = videos.slice(0, 15).map(v => `
      <div class="topic-title-item" data-id="${v.id}">
        <img src="${v.thumbnail}" alt="" class="topic-title-thumbnail" loading="lazy">
        <div class="topic-title-info">
          <div class="topic-title-text" data-title="${this.escapeHtml(v.title)}">${v.title}</div>
          <div class="topic-title-meta">
            <span>${v.channelTitle}</span>
            <span>${this.formatNumber(v.views)} views</span>
            <span>${this.formatRelativeDate(v.publishedAt)}</span>
          </div>
        </div>
        <div class="topic-title-actions">
          <span class="topic-title-score">${v.score}</span>
          <button class="topic-title-btn use-title-btn" title="Use in Scorer">✨</button>
          <button class="topic-title-btn save-title-btn" title="Save to Swipe File">⭐</button>
        </div>
      </div>
    `).join('');
    
    // Add event listeners for title actions
    titlesContainer.querySelectorAll('.topic-title-item').forEach(item => {
      const titleText = item.querySelector('.topic-title-text');
      const title = titleText.dataset.title;
      
      // Click title to use in scorer
      titleText.addEventListener('click', () => {
        document.getElementById('title-input').value = title;
        this.switchToTab('scorer');
        this.toast('Title loaded into Scorer', 'success');
      });
      
      // Use button
      item.querySelector('.use-title-btn').addEventListener('click', () => {
        document.getElementById('title-input').value = title;
        this.switchToTab('scorer');
        this.toast('Title loaded into Scorer', 'success');
      });
      
      // Save button
      item.querySelector('.save-title-btn').addEventListener('click', () => {
        this.addToSwipeFile(title);
        this.toast('Saved to Swipe File!', 'success');
      });
    });
  }

  // ============================================
  // PLAYLIST TITLE ANALYZER
  // ============================================
  
  setupPlaylistAnalyzer() {
    const analyzeBtn = document.getElementById('analyze-playlist-btn');
    const urlInput = document.getElementById('playlist-url-input');
    
    if (!analyzeBtn || !urlInput) return;
    
    // Main analyze button
    analyzeBtn.addEventListener('click', () => this.analyzePlaylist());
    
    // Enter key to analyze
    urlInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        this.analyzePlaylist();
      }
    });
    
    // Copy all titles button
    document.getElementById('playlist-copy-all')?.addEventListener('click', () => {
      if (this.playlistVideos && this.playlistVideos.length > 0) {
        const titles = this.playlistVideos.map(v => v.title).join('\n');
        navigator.clipboard.writeText(titles).then(() => {
          this.toast('All titles copied!', 'success');
        });
      }
    });
    
    // Save all titles button
    document.getElementById('playlist-save-all')?.addEventListener('click', () => {
      if (this.playlistVideos && this.playlistVideos.length > 0) {
        let saved = 0;
        this.playlistVideos.forEach(v => {
          if (this.addToSwipeFile(v.title, 'Playlist: ' + (this.currentPlaylist?.title || 'Unknown'))) {
            saved++;
          }
        });
        this.toast(`Saved ${saved} titles to Swipe File!`, 'success');
      }
    });
    
    // Video filter
    document.getElementById('playlist-video-filter')?.addEventListener('input', () => this.filterPlaylistVideos());
    
    // Video sort
    document.getElementById('playlist-video-sort')?.addEventListener('change', () => this.filterPlaylistVideos());
    
    // Best performer use button
    document.getElementById('pl-best-use')?.addEventListener('click', () => {
      if (this.playlistAnalysis?.bestPerformer) {
        document.getElementById('title-input').value = this.playlistAnalysis.bestPerformer.title;
        this.switchTab('scorer');
        this.toast('Best title loaded!', 'success');
      }
    });
  }
  
  async analyzePlaylist() {
    const urlInput = document.getElementById('playlist-url-input');
    const url = urlInput.value.trim();
    
    if (!url) {
      this.toast('Enter a playlist URL or ID', 'error');
      return;
    }
    
    const btn = document.getElementById('analyze-playlist-btn');
    const emptyState = document.getElementById('playlist-empty-state');
    const loadingState = document.getElementById('playlist-loading');
    const resultsState = document.getElementById('playlist-results');
    
    // Show loading
    btn.disabled = true;
    btn.querySelector('.btn-text').textContent = 'Analyzing...';
    btn.querySelector('.spinner').classList.remove('hidden');
    emptyState.classList.add('hidden');
    resultsState.classList.add('hidden');
    loadingState.classList.remove('hidden');
    
    try {
      const res = await fetch(`/api/playlist?url=${encodeURIComponent(url)}&limit=100`);
      const data = await res.json();
      
      if (data.error) {
        this.toast('Playlist error: ' + data.error, 'error');
        emptyState.classList.remove('hidden');
        return;
      }
      
      if (!data.videos || data.videos.length === 0) {
        this.toast('No videos found in playlist', 'error');
        emptyState.classList.remove('hidden');
        return;
      }
      
      // Store data
      this.currentPlaylist = data.playlist;
      this.playlistVideos = data.videos;
      this.playlistAnalysis = data.analysis;
      
      // Render results
      this.renderPlaylistResults(data);
      resultsState.classList.remove('hidden');
      this.toast(`Analyzed ${data.videos.length} videos!`, 'success');
      
      // Award achievement for using this feature
      if (typeof this.awardAchievement === 'function') {
        this.awardAchievement('playlist_analyzer');
      }
      
    } catch (e) {
      console.error('Playlist analysis failed:', e);
      this.toast('Analysis failed. Check console.', 'error');
      emptyState.classList.remove('hidden');
    } finally {
      loadingState.classList.add('hidden');
      btn.disabled = false;
      btn.querySelector('.btn-text').textContent = '📋 Analyze Playlist';
      btn.querySelector('.spinner').classList.add('hidden');
    }
  }
  
  renderPlaylistResults(data) {
    const { playlist, videos, analysis } = data;
    
    // Playlist info header
    document.getElementById('playlist-thumbnail').src = playlist.thumbnail || '';
    document.getElementById('playlist-title').textContent = playlist.title;
    document.getElementById('playlist-channel').textContent = playlist.channelTitle;
    document.getElementById('playlist-video-count').textContent = playlist.videoCount;
    document.getElementById('playlist-fetched-count').textContent = videos.length;
    
    // Stats
    if (analysis) {
      document.getElementById('pl-avg-length').textContent = analysis.avgLength || '0';
      document.getElementById('pl-questions').textContent = analysis.patterns?.questions || '0%';
      document.getElementById('pl-numbers').textContent = analysis.patterns?.numbers || '0%';
      document.getElementById('pl-howto').textContent = analysis.patterns?.howTo || '0%';
      document.getElementById('pl-listicle').textContent = analysis.patterns?.listicle || '0%';
      document.getElementById('pl-emojis').textContent = analysis.patterns?.emojis || '0%';
    }
    
    // Best performer banner
    const bestBanner = document.getElementById('playlist-best-banner');
    if (analysis?.bestPerformer) {
      bestBanner.classList.remove('hidden');
      document.getElementById('pl-best-title').textContent = analysis.bestPerformer.title;
      document.getElementById('pl-best-views').textContent = this.formatNumber(analysis.bestPerformer.views) + ' views';
    } else {
      bestBanner.classList.add('hidden');
    }
    
    // Top words
    const wordsContainer = document.getElementById('playlist-top-words');
    if (analysis?.topWords && analysis.topWords.length > 0) {
      wordsContainer.innerHTML = analysis.topWords.map(w => `
        <span class="playlist-word-tag" data-word="${this.escapeHtml(w.word)}" title="Click to use in title">
          ${this.escapeHtml(w.word)}
          <span class="word-count">${w.count}</span>
        </span>
      `).join('');
      
      // Add click handlers to use words
      wordsContainer.querySelectorAll('.playlist-word-tag').forEach(tag => {
        tag.addEventListener('click', () => {
          const word = tag.dataset.word;
          const input = document.getElementById('title-input');
          const currentVal = input.value;
          input.value = currentVal ? `${currentVal} ${word}` : word;
          this.switchTab('scorer');
          this.toast(`Added "${word}" to title`, 'info');
        });
      });
    } else {
      wordsContainer.innerHTML = '<span class="text-muted">No common words found</span>';
    }
    
    // Videos list
    this.renderPlaylistVideosList(videos);
  }
  
  renderPlaylistVideosList(videos) {
    const container = document.getElementById('playlist-videos-list');
    
    if (!videos || videos.length === 0) {
      container.innerHTML = '<div class="text-muted text-center p-2">No videos to display</div>';
      return;
    }
    
    container.innerHTML = videos.map((v, idx) => `
      <div class="playlist-video-item" data-index="${idx}">
        <span class="playlist-video-position">${v.position !== undefined ? v.position + 1 : idx + 1}</span>
        <img class="playlist-video-thumb" src="${v.thumbnail || ''}" alt="" loading="lazy">
        <div class="playlist-video-info">
          <p class="playlist-video-title" title="${this.escapeHtml(v.title)}">${this.escapeHtml(v.title)}</p>
          <div class="playlist-video-meta">
            <span>👁️ ${this.formatNumber(v.views)}</span>
            <span>👍 ${this.formatNumber(v.likes)}</span>
            <span>💬 ${this.formatNumber(v.comments)}</span>
            <span title="Engagement rate">📊 ${v.engagement}%</span>
          </div>
        </div>
        <div class="playlist-video-actions">
          <button class="pl-use-btn" title="Use in Scorer" data-title="${this.escapeHtml(v.title)}">✨</button>
          <button class="pl-save-btn" title="Save to Swipe File" data-title="${this.escapeHtml(v.title)}">💾</button>
          <button class="pl-copy-btn" title="Copy title" data-title="${this.escapeHtml(v.title)}">📋</button>
        </div>
      </div>
    `).join('');
    
    // Add event listeners
    container.querySelectorAll('.pl-use-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById('title-input').value = btn.dataset.title;
        this.switchTab('scorer');
        this.toast('Title loaded into Scorer', 'success');
      });
    });
    
    container.querySelectorAll('.pl-save-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.addToSwipeFile(btn.dataset.title, 'Playlist: ' + (this.currentPlaylist?.title || 'Unknown'));
        this.toast('Saved to Swipe File!', 'success');
      });
    });
    
    container.querySelectorAll('.pl-copy-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        navigator.clipboard.writeText(btn.dataset.title).then(() => {
          this.toast('Title copied!', 'success');
        });
      });
    });
  }
  
  filterPlaylistVideos() {
    if (!this.playlistVideos) return;
    
    const filter = (document.getElementById('playlist-video-filter')?.value || '').toLowerCase().trim();
    const sortBy = document.getElementById('playlist-video-sort')?.value || 'position';
    
    let videos = [...this.playlistVideos];
    
    // Filter
    if (filter) {
      videos = videos.filter(v => v.title.toLowerCase().includes(filter));
    }
    
    // Sort
    switch (sortBy) {
      case 'views':
        videos.sort((a, b) => b.views - a.views);
        break;
      case 'engagement':
        videos.sort((a, b) => parseFloat(b.engagement) - parseFloat(a.engagement));
        break;
      case 'length':
        videos.sort((a, b) => a.title.length - b.title.length);
        break;
      case 'position':
      default:
        videos.sort((a, b) => (a.position || 0) - (b.position || 0));
        break;
    }
    
    this.renderPlaylistVideosList(videos);
  }
  
  formatNumber(num) {
    if (num === undefined || num === null) return '0';
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  }
  
  async scoreTitle() {
    const input = document.getElementById('title-input');
    const title = input.value.trim();
    
    if (!title) {
      this.toast('Enter a title first!', 'error');
      return;
    }

    // Reset analysis results for fresh scoring
    this.analysisResults = { ctr: null, seo: null, shareability: null, originality: null, freshness: null, readability: null, psychology: null, audience: null };
    document.getElementById('grade-report-section')?.classList.add('hidden');

    const btn = document.getElementById('score-btn');
    btn.disabled = true;
    btn.textContent = 'Scoring...';

    try {
      const niche = document.getElementById('target-niche')?.value || '';
      const weights = this.getCustomWeights();
      
      const res = await fetch('/api/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, niche, weights })
      });
      
      const data = await res.json();
      
      if (data.error) {
        alert('Scoring failed: ' + data.error);
        return;
      }

      this.lastScoreResult = data;
      this.renderScoreResults(data);
      document.getElementById('score-results').classList.remove('hidden');
      document.getElementById('style-advisor-section').classList.remove('hidden');
      this.addToScoreHistory(data);
      
      // Fetch and display Score Story (narrative explanation)
      this.fetchScoreStory(title, data);
      
      // Enable "Mark as Published" button
      const markPublishedBtn = document.getElementById('mark-published-btn');
      if (markPublishedBtn) {
        markPublishedBtn.disabled = false;
        markPublishedBtn.title = 'Mark this title as published to YouTube';
      }
      
      // Fetch and display What If suggestions
      this.fetchWhatIf(title);
      
      // Fetch and display Originality analysis
      this.fetchOriginality(title);
      
      // Fetch and display Thumbnail Synergy advice
      this.fetchThumbnailSynergy(title);
      
      // Fetch and display SEO analysis
      this.fetchSEO(title);
      
      // Fetch and display CTR Predictor
      this.fetchCTR(title);
      
      // Fetch and display Viral Shareability analysis
      this.fetchShareability(title);
      
      // Fetch and display Energy Meter
      this.fetchEnergy(title);
      
      // Fetch and display Psychology Deep Dive
      this.fetchPsychology(title);

      // Fetch and display Target Audience Analysis
      this.fetchAudience(title);

      // Fetch and display Memorability Analysis
      this.fetchMemorability(title);

      // Fetch and display Voice & Tone Analysis
      this.fetchVoiceTone(title);

      // Fetch and display Speakability Analysis
      this.fetchSpeakability(title);

      // Fetch and display Clickbait/Authenticity Analysis
      this.fetchClickbait(title);
      
      // Fetch and display YouTube Shorts Optimization
      this.fetchShortsOptimize(title);
      
      // Fetch and display Multi-Platform Adaptation
      this.fetchPlatformAdapt(title);
      
      // Fetch and display Style-Aware analysis (if channel selected)
      this.fetchStyleMatch(title);
      
      // Fetch and display Smart Emoji Suggestions
      this.fetchEmojiSuggestions(title);

      // Fetch and display Seasonality & Timing analysis
      this.fetchSeasonality(title);
      
      // Show Market Scout section (user can click to scout)
      const marketScoutSection = document.getElementById('market-scout-section');
      if (marketScoutSection) marketScoutSection.classList.remove('hidden');

    } catch (e) {
      console.error('Scoring failed:', e);
      alert('Scoring failed. Check console.');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Score Title';
    }
  }

  // Weights panel setup
  setupWeightsPanel() {
    // Toggle panel
    document.getElementById('toggle-weights').addEventListener('click', () => {
      const panel = document.getElementById('weights-panel');
      panel.classList.toggle('hidden');
    });
    
    // Weight presets
    this.weightPresets = {
      default: { length: 1, clarity: 1, emotion: 1, curiosity: 1, specificity: 1 },
      tutorial: { length: 1, clarity: 1.5, emotion: 0.5, curiosity: 1, specificity: 1.5 },
      entertainment: { length: 0.8, clarity: 0.8, emotion: 1.5, curiosity: 1.5, specificity: 0.5 },
      news: { length: 1, clarity: 1.2, emotion: 1, curiosity: 1, specificity: 1.5 },
      gaming: { length: 0.8, clarity: 1, emotion: 1.5, curiosity: 1, specificity: 0.8 },
      tech: { length: 1, clarity: 1.2, emotion: 0.8, curiosity: 1, specificity: 1.5 },
      vlog: { length: 0.8, clarity: 1, emotion: 1.5, curiosity: 1.2, specificity: 0.5 }
    };
    
    // Preset selector
    document.getElementById('weight-preset').addEventListener('change', (e) => {
      const preset = e.target.value;
      if (preset !== 'custom' && this.weightPresets[preset]) {
        this.applyWeightPreset(this.weightPresets[preset]);
      }
    });
    
    // Individual sliders
    const categories = ['length', 'clarity', 'emotion', 'curiosity', 'specificity'];
    categories.forEach(cat => {
      const slider = document.getElementById(`weight-${cat}`);
      const valueEl = document.getElementById(`weight-${cat}-value`);
      
      slider.addEventListener('input', () => {
        valueEl.textContent = `${parseFloat(slider.value).toFixed(1)}x`;
        document.getElementById('weight-preset').value = 'custom';
      });
    });
    
    // Load saved weights
    const savedWeights = localStorage.getItem('yta_weights');
    if (savedWeights) {
      try {
        const weights = JSON.parse(savedWeights);
        this.applyWeightPreset(weights, false);
        document.getElementById('weight-preset').value = 'custom';
      } catch (e) {}
    }
  }
  
  applyWeightPreset(weights, save = true) {
    const categories = ['length', 'clarity', 'emotion', 'curiosity', 'specificity'];
    categories.forEach(cat => {
      const slider = document.getElementById(`weight-${cat}`);
      const valueEl = document.getElementById(`weight-${cat}-value`);
      const val = weights[cat] || 1;
      slider.value = val;
      valueEl.textContent = `${parseFloat(val).toFixed(1)}x`;
    });
    
    if (save) {
      localStorage.setItem('yta_weights', JSON.stringify(weights));
    }
  }
  
  getCustomWeights() {
    const categories = ['length', 'clarity', 'emotion', 'curiosity', 'specificity'];
    const weights = {};
    categories.forEach(cat => {
      const slider = document.getElementById(`weight-${cat}`);
      weights[cat] = parseFloat(slider?.value || 1);
    });
    
    // Save weights
    localStorage.setItem('yta_weights', JSON.stringify(weights));
    
    return weights;
  }

  // Region/Category presets
  setupPresets() {
    // Load saved presets
    this.regionPresets = JSON.parse(localStorage.getItem('yta_region_presets') || '[]');
    this.renderPresetOptions();
    
    // Preset selector
    document.getElementById('region-presets').addEventListener('change', (e) => {
      const idx = parseInt(e.target.value);
      if (!isNaN(idx) && this.regionPresets[idx]) {
        const preset = this.regionPresets[idx];
        document.getElementById('region').value = preset.region;
        document.getElementById('category').value = preset.category || '';
        this.loadTrending();
        this.toast(`Loaded preset: ${preset.name}`, 'success');
      }
      e.target.value = ''; // Reset to placeholder
    });
    
    // Save preset button
    document.getElementById('save-preset').addEventListener('click', () => this.saveCurrentAsPreset());
  }
  
  renderPresetOptions() {
    const select = document.getElementById('region-presets');
    const options = ['<option value="">📌 Presets</option>'];
    
    this.regionPresets.forEach((preset, idx) => {
      const label = preset.name || `${preset.region} - ${preset.categoryName || 'All'}`;
      options.push(`<option value="${idx}">${label}</option>`);
    });
    
    // Add delete option if presets exist
    if (this.regionPresets.length > 0) {
      options.push('<option value="manage">⚙️ Manage presets...</option>');
    }
    
    select.innerHTML = options.join('');
    
    // Handle manage option
    select.addEventListener('change', (e) => {
      if (e.target.value === 'manage') {
        this.showPresetManager();
        e.target.value = '';
      }
    });
  }
  
  async saveCurrentAsPreset() {
    const region = document.getElementById('region').value;
    const category = document.getElementById('category').value;
    const regionName = document.getElementById('region').selectedOptions[0]?.text || region;
    const categoryName = document.getElementById('category').selectedOptions[0]?.text || 'All';
    
    const name = prompt(`Save preset as:`, `${regionName} - ${categoryName}`);
    if (!name) return;
    
    this.regionPresets.push({
      name,
      region,
      category,
      regionName,
      categoryName,
      createdAt: new Date().toISOString()
    });
    
    localStorage.setItem('yta_region_presets', JSON.stringify(this.regionPresets));
    this.renderPresetOptions();
    this.toast(`Preset "${name}" saved!`, 'success');
  }
  
  showPresetManager() {
    const presets = this.regionPresets;
    if (presets.length === 0) {
      this.toast('No presets to manage', 'info');
      return;
    }
    
    const list = presets.map((p, i) => `${i + 1}. ${p.name}`).join('\n');
    const choice = prompt(`Current presets:\n${list}\n\nEnter number to delete (or cancel):`);
    
    if (choice) {
      const idx = parseInt(choice) - 1;
      if (idx >= 0 && idx < presets.length) {
        const removed = presets.splice(idx, 1)[0];
        localStorage.setItem('yta_region_presets', JSON.stringify(presets));
        this.renderPresetOptions();
        this.toast(`Deleted preset: ${removed.name}`, 'success');
      }
    }
  }

  renderScoreResults(data) {
    // Total score and grade
    document.getElementById('total-score').textContent = data.score;
    document.getElementById('score-grade').textContent = data.grade;
    
    // Score bars
    const scoreBars = document.getElementById('score-bars');
    const categories = [
      { key: 'length', label: 'Length', max: 20 },
      { key: 'clarity', label: 'Clarity', max: 20 },
      { key: 'emotion', label: 'Emotion', max: 20 },
      { key: 'curiosity', label: 'Curiosity', max: 20 },
      { key: 'specificity', label: 'Specificity', max: 20 }
    ];
    
    scoreBars.innerHTML = categories.map(c => {
      const score = data.scores[c.key] || 0;
      const weight = data.weights?.[c.key] || 1;
      const weighted = data.weightedScores?.[c.key] || score;
      const pct = (score / c.max) * 100;
      const weightLabel = weight !== 1 ? ` (${weight.toFixed(1)}x)` : '';
      return `
        <div class="score-bar">
          <span class="score-bar-label">${c.label}${weightLabel}</span>
          <div class="score-bar-track">
            <div class="score-bar-fill ${c.key}" style="width: ${pct}%"></div>
          </div>
          <span class="score-bar-value">${score}/${c.max}</span>
        </div>
      `;
    }).join('');
    
    // Breakdown factors
    const factors = document.getElementById('score-factors');
    factors.innerHTML = data.breakdown.map(b => `
      <div class="score-factor">
        ${b.factor}: ${b.note} <span class="factor-score">+${b.score}</span>
      </div>
    `).join('');
    
    // Warnings
    const warningsSection = document.getElementById('warnings-section');
    const warningsList = document.getElementById('warnings-list');
    if (data.warnings && data.warnings.length > 0) {
      warningsList.innerHTML = data.warnings.map(w => `<li>⚠️ ${w}</li>`).join('');
      warningsSection.classList.remove('hidden');
    } else {
      warningsSection.classList.add('hidden');
    }

    // Suggestions
    const suggestions = document.getElementById('suggestions-list');
    if (data.suggestions.length > 0) {
      suggestions.innerHTML = data.suggestions.map(s => `<li>${s}</li>`).join('');
    } else {
      suggestions.innerHTML = '<li>Great job! Your title looks solid.</li>';
    }

    // Matched patterns
    const patternsSection = document.getElementById('matched-patterns');
    const patternsList = document.getElementById('patterns-list');
    
    if (data.matchedPatterns && data.matchedPatterns.length > 0) {
      patternsList.innerHTML = data.matchedPatterns.map(p => 
        `<span class="pattern-badge">${p}</span>`
      ).join('');
      patternsSection.classList.remove('hidden');
    } else {
      patternsSection.classList.add('hidden');
    }

    // Meta tags
    if (data.meta) {
      document.getElementById('meta-chars').textContent = `${data.meta.charCount} chars`;
      document.getElementById('meta-words').textContent = `${data.meta.wordCount} words`;
      
      const emojiTag = document.getElementById('meta-emoji');
      emojiTag.textContent = data.meta.hasEmoji ? '✓ Has emoji' : 'No emoji';
      emojiTag.classList.toggle('active', data.meta.hasEmoji);
      
      const numberTag = document.getElementById('meta-number');
      numberTag.textContent = data.meta.hasNumber ? '✓ Has number' : 'No number';
      numberTag.classList.toggle('active', data.meta.hasNumber);
    }

    // Readability analysis
    this.renderReadability(data.readability);
    
    // Freshness & Longevity analysis
    this.renderFreshness(data.freshness);
    
    // Trending Rank Preview
    this.updateTrendingRankPreview(data.score);
    
    // Update Pre-Flight Checklist
    const titleInput = document.getElementById('title-input');
    this.updatePreflightChecklist(titleInput?.value || '', data);
  }

  // Trending Rank Preview - shows where your title would rank among scored trending titles
  updateTrendingRankPreview(userScore) {
    const preview = document.getElementById('trending-rank-preview');
    if (!preview) return;
    
    // Check if we have scored trending titles
    const scoredTitles = Object.entries(this.titleScoreCache);
    
    if (scoredTitles.length < 5) {
      // Not enough scored titles - show hint to sort by title score
      preview.classList.remove('hidden');
      document.getElementById('rank-position').textContent = '?';
      document.getElementById('rank-total').textContent = '?';
      const percentileEl = document.getElementById('rank-percentile');
      percentileEl.textContent = 'Unlock';
      percentileEl.className = 'rank-percentile below-avg';
      document.getElementById('rank-context').innerHTML = 
        '💡 <a href="#" onclick="app.switchTab(\'trending\'); app.setSortByTitleScore(); return false;" style="color: #8b5cf6;">Sort Trending by Title Score</a> to see where you\'d rank!';
      return;
    }
    
    // Sort scores descending
    const sortedScores = scoredTitles
      .map(([title, score]) => ({ title, score }))
      .sort((a, b) => b.score - a.score);
    
    // Find where user's score would rank
    const totalTitles = sortedScores.length;
    let rank = 1;
    for (const item of sortedScores) {
      if (userScore >= item.score) break;
      rank++;
    }
    
    // If score is lower than all, it's last place
    if (rank > totalTitles) rank = totalTitles + 1;
    
    // Calculate percentile (lower rank = better percentile)
    const percentile = Math.round((1 - (rank - 1) / totalTitles) * 100);
    
    // Determine percentile tier and class
    let percentileText, percentileClass;
    if (rank <= 3) {
      percentileText = rank === 1 ? '🥇 #1!' : rank === 2 ? '🥈 #2' : '🥉 #3';
      percentileClass = 'top-5';
    } else if (percentile >= 95) {
      percentileText = 'Top 5%';
      percentileClass = 'top-5';
    } else if (percentile >= 90) {
      percentileText = 'Top 10%';
      percentileClass = 'top-10';
    } else if (percentile >= 75) {
      percentileText = 'Top 25%';
      percentileClass = 'top-25';
    } else if (percentile >= 50) {
      percentileText = 'Above Avg';
      percentileClass = 'above-avg';
    } else {
      percentileText = 'Below Avg';
      percentileClass = 'below-avg';
    }
    
    // Update UI
    document.getElementById('rank-position').textContent = `#${rank}`;
    document.getElementById('rank-total').textContent = totalTitles;
    
    const percentileEl = document.getElementById('rank-percentile');
    percentileEl.textContent = percentileText;
    percentileEl.className = 'rank-percentile ' + percentileClass;
    
    // Context: how many titles you beat and how many beat you
    const betterCount = rank - 1;
    const worseCount = totalTitles - rank + 1;
    const contextEl = document.getElementById('rank-context');
    
    if (rank === 1) {
      contextEl.innerHTML = '🏆 <strong>Best title!</strong> Outscores all ' + totalTitles + ' trending titles';
    } else if (betterCount <= 3) {
      contextEl.innerHTML = `<span class="worse-than">${betterCount} trending title${betterCount !== 1 ? 's' : ''} scored higher</span> • <span class="better-than">beats ${worseCount - 1} titles</span>`;
    } else if (percentile >= 50) {
      contextEl.innerHTML = `<span class="better-than">Beats ${worseCount - 1} of ${totalTitles} trending titles</span>`;
    } else {
      contextEl.innerHTML = `<span class="worse-than">${betterCount} trending titles scored higher</span> — try the suggestions above!`;
    }
    
    preview.classList.remove('hidden');
  }

  renderFreshness(freshness) {
    const section = document.getElementById('freshness-section');
    if (!freshness || !section) return;
    
    section.classList.remove('hidden');
    section.setAttribute('data-category', freshness.category);
    
    // Score and icon
    const iconEl = document.getElementById('freshness-icon');
    const scoreEl = document.getElementById('freshness-score');
    const categoryEl = document.getElementById('freshness-category');
    const shelfEl = document.getElementById('freshness-shelf');
    
    iconEl.textContent = freshness.icon;
    scoreEl.textContent = freshness.score;
    categoryEl.textContent = freshness.category.replace('-', ' ');
    shelfEl.textContent = `Shelf life: ${freshness.shelfLife}`;
    
    // Urgency
    const urgencyEl = document.getElementById('freshness-urgency');
    const urgencyIcon = freshness.category === 'breaking' || freshness.category === 'time-sensitive' ? '⚡' : '📅';
    urgencyEl.innerHTML = `
      <span class="urgency-icon">${urgencyIcon}</span>
      <span class="urgency-text">${freshness.postingUrgency}</span>
    `;
    
    // Breakdown
    document.getElementById('fresh-time-penalty').textContent = freshness.freshnessPenalty > 0 ? `-${freshness.freshnessPenalty}` : '0';
    document.getElementById('fresh-evergreen-bonus').textContent = freshness.evergreenBonus > 0 ? `+${freshness.evergreenBonus}` : '0';
    
    // Bar fill
    const barFill = document.getElementById('freshness-bar-fill');
    if (barFill) {
      barFill.style.width = `${freshness.score}%`;
    }
    
    // Detected elements
    const elementsSection = document.getElementById('freshness-elements');
    const elementsList = document.getElementById('fresh-elements-list');
    
    const hasElements = 
      freshness.detectedElements.timeSensitive.length > 0 ||
      freshness.detectedElements.yearRefs.length > 0 ||
      freshness.detectedElements.events.length > 0 ||
      freshness.detectedElements.evergreen.length > 0;
    
    if (hasElements) {
      elementsSection.classList.remove('hidden');
      
      let badges = '';
      
      freshness.detectedElements.timeSensitive.forEach(t => {
        badges += `<span class="element-badge time-sensitive">⏰ "${t.word}"</span>`;
      });
      
      freshness.detectedElements.yearRefs.forEach(y => {
        const label = y.type === 'current' ? 'Current year' : y.type === 'lastYear' ? 'Last year' : y.type === 'outdated' ? 'Outdated' : 'Future';
        badges += `<span class="element-badge year-ref">📅 ${y.year} (${label})</span>`;
      });
      
      freshness.detectedElements.events.forEach(e => {
        badges += `<span class="element-badge event">🎉 ${e}</span>`;
      });
      
      freshness.detectedElements.evergreen.forEach(e => {
        badges += `<span class="element-badge evergreen">🌲 "${e.word}"</span>`;
      });
      
      elementsList.innerHTML = badges;
    } else {
      elementsSection.classList.add('hidden');
    }
    
    // Alternatives
    const altSection = document.getElementById('freshness-alternatives');
    const altList = document.getElementById('fresh-alternatives-list');
    
    if (freshness.alternatives && freshness.alternatives.length > 0) {
      altSection.classList.remove('hidden');
      altList.innerHTML = freshness.alternatives.map(alt => `
        <div class="alternative-item" data-title="${this.escapeHtml(alt.title)}">
          <span class="alt-type">${alt.type}</span>
          <span class="alt-title">${this.escapeHtml(alt.title)}</span>
          <span class="alt-benefit">✓ ${alt.benefit}</span>
        </div>
      `).join('');
      
      // Click to use alternative
      altList.querySelectorAll('.alternative-item').forEach(item => {
        item.addEventListener('click', () => {
          const titleInput = document.getElementById('title-input');
          titleInput.value = item.dataset.title;
          this.updateCharCount();
          this.updateYouTubePreview();
          this.scoreTitle();
          this.toast('Applied evergreen alternative!', 'success');
        });
      });
    } else {
      altSection.classList.add('hidden');
    }
    
    // Advice
    const adviceEl = document.getElementById('freshness-advice');
    adviceEl.textContent = freshness.advice;
  }

  renderReadability(readability) {
    const section = document.getElementById('readability-section');
    if (!readability || !section) return;
    
    section.classList.remove('hidden');
    
    // Score indicator
    const scoreEl = document.getElementById('readability-score');
    const gradeEl = document.getElementById('readability-grade');
    const scanEl = document.getElementById('scanability-indicator');
    const adviceEl = document.getElementById('readability-advice');
    
    // Update score (0-100 Flesch scale)
    scoreEl.textContent = readability.fleschScore;
    
    // Grade level
    gradeEl.textContent = `Grade ${readability.gradeLevel}`;
    
    // Scanability indicator with color
    const scanColors = {
      'excellent': { bg: '#22c55e', text: 'Excellent' },
      'good': { bg: '#84cc16', text: 'Good' },
      'fair': { bg: '#eab308', text: 'Fair' },
      'poor': { bg: '#f97316', text: 'Poor' },
      'very-poor': { bg: '#ef4444', text: 'Very Poor' }
    };
    const scanData = scanColors[readability.scanability] || scanColors['fair'];
    scanEl.textContent = scanData.text;
    scanEl.style.background = scanData.bg;
    scanEl.className = `scanability-badge ${readability.scanability}`;
    
    // Advice
    adviceEl.textContent = readability.advice;
    
    // Metrics
    document.getElementById('avg-word-length').textContent = `${readability.avgWordLength} chars`;
    document.getElementById('avg-syllables').textContent = readability.avgSyllables.toFixed(1);
    document.getElementById('complex-words').textContent = readability.complexWordCount || 0;
    
    // Long words warning
    const longWordsEl = document.getElementById('long-words-list');
    if (readability.longWords && readability.longWords.length > 0) {
      longWordsEl.innerHTML = `<span class="long-words-label">Long words:</span> ${readability.longWords.map(w => `<code>${w}</code>`).join(', ')}`;
      longWordsEl.classList.remove('hidden');
    } else {
      longWordsEl.classList.add('hidden');
    }
    
    // Update the readability bar
    const barFill = document.getElementById('readability-bar-fill');
    if (barFill) {
      const pct = Math.min(100, readability.fleschScore);
      barFill.style.width = `${pct}%`;
      
      // Color based on score
      if (pct >= 60) {
        barFill.style.background = 'linear-gradient(90deg, #22c55e, #84cc16)';
      } else if (pct >= 40) {
        barFill.style.background = 'linear-gradient(90deg, #eab308, #f59e0b)';
      } else {
        barFill.style.background = 'linear-gradient(90deg, #f97316, #ef4444)';
      }
    }
  }

  // Score Story - Plain-English Explanation
  async fetchScoreStory(title, scoreData) {
    const storyTextEl = document.getElementById('score-story-text');
    if (!storyTextEl || !title || !scoreData) return;
    
    // Show loading state
    storyTextEl.textContent = 'Analyzing your title...';
    storyTextEl.classList.add('loading');
    
    try {
      const res = await fetch('/api/score-story', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, scoreData })
      });
      
      const data = await res.json();
      
      if (data.error) {
        storyTextEl.textContent = 'Unable to generate story analysis.';
        storyTextEl.classList.remove('loading');
        return;
      }
      
      // Apply the story with some formatting
      const story = data.story || 'Unable to generate story.';
      
      // Highlight certain elements in the story
      const formattedStory = story
        // Highlight numbers and scores
        .replace(/(\d{1,3})(?:\s*(?:characters?|chars?|points?|%))/gi, '<strong>$&</strong>')
        // Highlight grade mentions
        .replace(/(A\+?|B\+?|C\+?|D)(?=\s|\.)/g, '<strong>$1</strong>')
        // Highlight key positive words
        .replace(/\b(excellent|great|strong|perfect|ideal|optimal|outstanding)\b/gi, '<em>$1</em>')
        // Highlight key negative words
        .replace(/\b(short|long|truncated|truncate|spammy|improve|improvement)\b/gi, '<em>$1</em>')
        // Highlight action suggestions
        .replace(/\b(consider|try|add|adding|could|should)\b/gi, '<em>$1</em>');
      
      storyTextEl.innerHTML = formattedStory;
      storyTextEl.classList.remove('loading');
      
    } catch (e) {
      console.error('Score story error:', e);
      storyTextEl.textContent = 'Unable to generate story analysis.';
      storyTextEl.classList.remove('loading');
    }
  }

  // What If Score Simulator
  async fetchWhatIf(title) {
    const section = document.getElementById('whatif-section');
    const list = document.getElementById('whatif-list');
    const potentialEl = document.getElementById('whatif-potential');
    const gainEl = document.getElementById('whatif-gain');
    
    if (!section || !title) return;
    
    try {
      const niche = document.getElementById('target-niche')?.value || '';
      const weights = this.getCustomWeights();
      
      const res = await fetch('/api/whatif', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, niche, weights })
      });
      
      const data = await res.json();
      
      if (data.error) {
        section.classList.add('hidden');
        return;
      }
      
      // Only show if there are improvements
      if (!data.improvements || data.improvements.length === 0) {
        list.innerHTML = `
          <div class="whatif-empty">
            <div class="whatif-empty-icon">🎉</div>
            Your title is already well-optimized!
          </div>
        `;
        potentialEl.textContent = data.currentScore;
        gainEl.textContent = '';
        section.classList.remove('hidden');
        return;
      }
      
      // Update potential score
      potentialEl.textContent = data.maxPotentialScore;
      gainEl.textContent = data.potentialGain > 0 ? `(+${data.potentialGain})` : '';
      gainEl.style.display = data.potentialGain > 0 ? 'inline' : 'none';
      
      // Render improvements
      list.innerHTML = data.improvements.map((imp, idx) => `
        <div class="whatif-item" data-index="${idx}" data-title="${this.escapeHtml(imp.newTitle)}">
          <div class="whatif-item-left">
            <span class="whatif-icon">${imp.icon}</span>
            <div>
              <span class="whatif-label">${imp.label}</span>
              <div class="whatif-preview">"${this.truncate(imp.newTitle, 50)}"</div>
            </div>
          </div>
          <span class="whatif-gain-badge">${imp.gain}</span>
        </div>
      `).join('');
      
      // Add click handlers
      list.querySelectorAll('.whatif-item').forEach(item => {
        item.addEventListener('click', () => this.applyWhatIfImprovement(item));
      });
      
      section.classList.remove('hidden');
      
    } catch (e) {
      console.error('What-if fetch failed:', e);
      section.classList.add('hidden');
    }
  }
  
  async applyWhatIfImprovement(item) {
    const newTitle = item.dataset.title;
    if (!newTitle) return;
    
    // Add animation
    item.classList.add('applying');
    
    // Update input field
    const input = document.getElementById('title-input');
    input.value = newTitle;
    
    // Update char count
    document.getElementById('char-count').textContent = newTitle.length;
    
    // Re-score the title
    setTimeout(async () => {
      await this.scoreTitle();
      item.classList.remove('applying');
      this.toast('Title updated! Re-scored.', 'success');
    }, 300);
  }

  // Originality Analysis
  async fetchOriginality(title) {
    const section = document.getElementById('originality-section');
    if (!section || !title) return;
    
    try {
      const res = await fetch('/api/originality', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, includeTrending: true })
      });
      
      const data = await res.json();
      
      if (data.error) {
        section.classList.add('hidden');
        return;
      }
      
      this.renderOriginality(data);
      this.storeAnalysisResult('originality', data);
      section.classList.remove('hidden');
      
    } catch (e) {
      console.error('Originality fetch failed:', e);
      section.classList.add('hidden');
    }
  }
  
  renderOriginality(data) {
    const section = document.getElementById('originality-section');
    if (!section || !data) return;
    
    // Set score-based styling
    let scoreLevel = 'medium';
    if (data.score >= 70) scoreLevel = 'high';
    else if (data.score < 45) scoreLevel = 'low';
    section.setAttribute('data-score', scoreLevel);
    
    // Update score circle
    document.getElementById('originality-score').textContent = data.score;
    document.getElementById('originality-grade').textContent = data.grade;
    document.getElementById('originality-verdict').textContent = data.verdict;
    
    // Update bar
    const barFill = document.getElementById('originality-bar-fill');
    if (barFill) {
      barFill.style.width = `${data.score}%`;
    }
    
    // Update breakdown factors
    const breakdown = data.breakdown || {};
    document.getElementById('orig-pattern-penalty').textContent = breakdown.patternPenalty ? `-${breakdown.patternPenalty}` : '-0';
    document.getElementById('orig-overused-penalty').textContent = breakdown.overusedWordsPenalty ? `-${breakdown.overusedWordsPenalty}` : '-0';
    document.getElementById('orig-similarity-penalty').textContent = breakdown.similarityPenalty ? `-${breakdown.similarityPenalty}` : '-0';
    document.getElementById('orig-structure-penalty').textContent = breakdown.structurePenalty ? `-${breakdown.structurePenalty}` : '-0';
    document.getElementById('orig-uniqueness-bonus').textContent = breakdown.uniquenessBonus ? `+${breakdown.uniquenessBonus}` : '+0';
    
    // Update penalty/bonus styling
    document.querySelectorAll('.factor-value.penalty').forEach(el => {
      const val = parseInt(el.textContent.replace('-', '')) || 0;
      el.style.opacity = val > 0 ? '1' : '0.5';
    });
    document.querySelectorAll('.factor-value.bonus').forEach(el => {
      const val = parseInt(el.textContent.replace('+', '')) || 0;
      el.style.opacity = val > 0 ? '1' : '0.5';
    });
    
    // Matched patterns
    const patternsSection = document.getElementById('originality-patterns');
    const patternsList = document.getElementById('orig-patterns-list');
    if (data.matchedPatterns && data.matchedPatterns.length > 0) {
      patternsList.innerHTML = data.matchedPatterns.map(p => 
        `<span class="pattern-badge cliche">${p.name || p}</span>`
      ).join('');
      patternsSection.classList.remove('hidden');
    } else {
      patternsSection.classList.add('hidden');
    }
    
    // Similar trending titles
    const similarSection = document.getElementById('similar-trending');
    const similarList = document.getElementById('similar-trending-list');
    if (data.similarTitles && data.similarTitles.length > 0) {
      similarList.innerHTML = data.similarTitles.map(t => `
        <div class="similar-trending-item">
          <span class="title">${this.escapeHtml(t.title)}</span>
          <span class="similarity">${t.similarity}% similar</span>
        </div>
      `).join('');
      similarSection.classList.remove('hidden');
    } else {
      similarSection.classList.add('hidden');
    }
    
    // Suggestions
    const suggestionsEl = document.getElementById('originality-suggestions');
    if (data.suggestions && data.suggestions.length > 0) {
      suggestionsEl.innerHTML = '<ul>' + data.suggestions.map(s => `<li>${s}</li>`).join('') + '</ul>';
    } else {
      suggestionsEl.innerHTML = '';
    }
  }
  
  escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML.replace(/"/g, '&quot;');
  }
  
  truncate(str, len) {
    return str.length > len ? str.substring(0, len) + '...' : str;
  }

  // Thumbnail Synergy Advisor
  async fetchThumbnailSynergy(title) {
    const section = document.getElementById('thumbnail-synergy-section');
    if (!section || !title) return;
    
    try {
      const res = await fetch('/api/thumbnail-synergy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title })
      });
      
      const data = await res.json();
      
      if (data.error) {
        section.classList.add('hidden');
        return;
      }
      
      this.renderThumbnailSynergy(data);
      section.classList.remove('hidden');
      
    } catch (e) {
      console.error('Thumbnail synergy fetch failed:', e);
      section.classList.add('hidden');
    }
  }
  
  renderThumbnailSynergy(data) {
    const section = document.getElementById('thumbnail-synergy-section');
    if (!section || !data) return;
    
    // Update mood badge
    const moodEl = document.getElementById('synergy-mood');
    if (moodEl && data.summary) {
      moodEl.textContent = data.summary.mood || 'neutral';
      moodEl.className = `mood-badge ${data.summary.mood || 'neutral'}`;
    }
    
    // Update face recommendation
    const faceTextEl = document.getElementById('synergy-face-text');
    if (faceTextEl && data.faceExpression && data.faceExpression.length > 0) {
      faceTextEl.textContent = data.faceExpression[0].suggestion;
    } else if (faceTextEl) {
      faceTextEl.textContent = 'Include your face for +30-40% CTR';
    }
    
    // Render text elements
    const textEl = document.getElementById('synergy-text-elements');
    if (textEl) {
      if (data.textElements && data.textElements.length > 0) {
        textEl.innerHTML = data.textElements.map(item => `
          <div class="synergy-item priority-${item.priority || 'normal'}">
            <div class="item-element">${this.escapeHtml(item.element)}</div>
            <div class="item-suggestion">${this.escapeHtml(item.suggestion)}</div>
            <div class="item-reason">${this.escapeHtml(item.reason)}</div>
          </div>
        `).join('');
      } else {
        textEl.innerHTML = '<div class="synergy-empty">No specific text overlays suggested</div>';
      }
    }
    
    // Render visual elements
    const visualEl = document.getElementById('synergy-visual-elements');
    if (visualEl) {
      if (data.visualElements && data.visualElements.length > 0) {
        visualEl.innerHTML = data.visualElements.map(item => `
          <div class="synergy-item">
            <div class="item-element">${this.escapeHtml(item.element)}</div>
            <div class="item-suggestion">${this.escapeHtml(item.suggestion)}</div>
            <div class="item-reason">${this.escapeHtml(item.reason)}</div>
          </div>
        `).join('');
      } else {
        visualEl.innerHTML = '<div class="synergy-empty">Show the main subject clearly</div>';
      }
    }
    
    // Render face expressions
    const faceEl = document.getElementById('synergy-face-elements');
    if (faceEl) {
      if (data.faceExpression && data.faceExpression.length > 0) {
        faceEl.innerHTML = data.faceExpression.map(item => `
          <div class="synergy-item">
            <div class="item-element">${this.escapeHtml(item.expression)}</div>
            <div class="item-suggestion">${this.escapeHtml(item.suggestion)}</div>
            <div class="item-reason">${this.escapeHtml(item.reason)}</div>
          </div>
        `).join('');
      } else {
        faceEl.innerHTML = '<div class="synergy-empty">Direct eye contact works well</div>';
      }
    }
    
    // Render color suggestions
    const colorListEl = document.getElementById('synergy-color-list');
    if (colorListEl && data.colorSuggestions) {
      colorListEl.innerHTML = data.colorSuggestions.map(c => {
        let colorClass = '';
        if (c.color.toLowerCase().includes('green') || c.color.toLowerCase().includes('money')) colorClass = 'green';
        else if (c.color.toLowerCase().includes('red') || c.color.toLowerCase().includes('warning')) colorClass = 'red';
        else if (c.color.toLowerCase().includes('yellow') || c.color.toLowerCase().includes('orange')) colorClass = 'yellow';
        return `<span class="color-tag ${colorClass}" title="${this.escapeHtml(c.reason)}">${this.escapeHtml(c.color)}</span>`;
      }).join('');
    }
    
    // Render synergy tips
    const tipsListEl = document.getElementById('synergy-tips-list');
    if (tipsListEl && data.synergyTips) {
      tipsListEl.innerHTML = data.synergyTips.map(tip => `
        <div class="tip-item importance-${tip.importance || 'normal'}">
          <div class="tip-main">${this.escapeHtml(tip.tip)}</div>
          <div class="tip-detail">${this.escapeHtml(tip.detail)}</div>
        </div>
      `).join('');
    }
  }

  // SEO & Searchability Analysis
  async fetchSEO(title) {
    const section = document.getElementById('seo-section');
    if (!section || !title) return;
    
    try {
      const res = await fetch('/api/seo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title })
      });
      
      const data = await res.json();
      
      if (data.error) {
        section.classList.add('hidden');
        return;
      }
      
      this.renderSEO(data);
      this.storeAnalysisResult('seo', data);
      section.classList.remove('hidden');
      
    } catch (e) {
      console.error('SEO fetch failed:', e);
      section.classList.add('hidden');
    }
  }
  
  renderSEO(data) {
    const section = document.getElementById('seo-section');
    if (!section || !data) return;
    
    // Set score-based styling
    let scoreLevel = 'medium';
    if (data.score >= 70) scoreLevel = 'high';
    else if (data.score < 45) scoreLevel = 'low';
    section.setAttribute('data-score', scoreLevel);
    
    // Update score display
    document.getElementById('seo-score').textContent = data.score;
    document.getElementById('seo-grade').textContent = data.grade;
    document.getElementById('seo-verdict').textContent = data.verdict;
    
    // Update bar
    const barFill = document.getElementById('seo-bar-fill');
    if (barFill) {
      barFill.style.width = `${data.score}%`;
    }
    
    // Render factors breakdown
    const factorsEl = document.getElementById('seo-factors');
    if (factorsEl && data.factors) {
      factorsEl.innerHTML = data.factors.map(f => `
        <div class="seo-factor ${f.good ? 'good' : 'bad'}">
          <span class="factor-name">${this.escapeHtml(f.factor)}</span>
          <span class="factor-value">${this.escapeHtml(String(f.value))}</span>
          <span class="factor-impact ${f.good ? 'positive' : 'negative'}">${f.impact}</span>
        </div>
      `).join('');
    }
    
    // Render keyword analysis with highlighting
    const keywordsEl = document.getElementById('seo-keywords');
    if (keywordsEl && data.searchableWords) {
      keywordsEl.innerHTML = data.searchableWords.map(w => {
        let classes = 'keyword-word';
        if (w.isHighValue) classes += ' high-value';
        else if (w.isKeyword) classes += ' searchable';
        return `<span class="${classes}">${this.escapeHtml(w.word)}</span>`;
      }).join(' ');
    }
    
    // Render keyword positions
    const positionsEl = document.getElementById('seo-positions');
    if (positionsEl && data.keywords && data.keywords.positions) {
      positionsEl.innerHTML = data.keywords.positions.map(k => `
        <div class="keyword-position ${k.isHighValue ? 'high-value' : ''} ${k.placement === 'front' ? 'front-loaded' : ''}">
          <span class="kw-word">${this.escapeHtml(k.keyword)}</span>
          <span class="kw-pos">Position ${k.position}</span>
          ${k.isHighValue ? '<span class="kw-badge">🔥 High Value</span>' : ''}
          ${k.placement === 'front' ? '<span class="kw-badge">⬆️ Front-loaded</span>' : ''}
        </div>
      `).join('');
    }
    
    // Render search previews
    const previewsEl = document.getElementById('seo-previews');
    if (previewsEl && data.searchPreviews) {
      previewsEl.innerHTML = `
        <div class="search-preview">
          <span class="preview-label">Desktop:</span>
          <span class="preview-text ${data.truncated?.desktop ? 'truncated' : ''}">${this.escapeHtml(data.searchPreviews.desktop)}</span>
        </div>
        <div class="search-preview">
          <span class="preview-label">Mobile:</span>
          <span class="preview-text ${data.truncated?.mobile ? 'truncated' : ''}">${this.escapeHtml(data.searchPreviews.mobile)}</span>
        </div>
        <div class="search-preview">
          <span class="preview-label">Suggested:</span>
          <span class="preview-text ${data.truncated?.suggested ? 'truncated' : ''}">${this.escapeHtml(data.searchPreviews.suggested)}</span>
        </div>
      `;
    }
    
    // Render keyword stats
    const statsEl = document.getElementById('seo-stats');
    if (statsEl && data.keywords) {
      statsEl.innerHTML = `
        <div class="stat-item">
          <span class="stat-value">${data.keywords.searchable}</span>
          <span class="stat-label">Searchable Keywords</span>
        </div>
        <div class="stat-item">
          <span class="stat-value">${data.keywords.highValue}</span>
          <span class="stat-label">High-Value Terms</span>
        </div>
        <div class="stat-item">
          <span class="stat-value">${data.charCount}</span>
          <span class="stat-label">Characters</span>
        </div>
        <div class="stat-item">
          <span class="stat-value">${data.frontLoadScore}</span>
          <span class="stat-label">Front-load Score</span>
        </div>
      `;
    }
    
    // Render suggestions
    const suggestionsEl = document.getElementById('seo-suggestions');
    if (suggestionsEl) {
      if (data.suggestions && data.suggestions.length > 0) {
        suggestionsEl.innerHTML = '<ul>' + data.suggestions.map(s => `<li>💡 ${this.escapeHtml(s)}</li>`).join('') + '</ul>';
      } else {
        suggestionsEl.innerHTML = '<p class="all-good">✅ Your title is well-optimized for search!</p>';
      }
    }
  }

  // ============================================
  // CTR (CLICK-THROUGH RATE) PREDICTOR
  // ============================================
  async fetchCTR(title) {
    const section = document.getElementById('ctr-section');
    if (!section || !title) return;
    
    try {
      const res = await fetch('/api/ctr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title })
      });
      
      const data = await res.json();
      
      if (data.error) {
        section.classList.add('hidden');
        return;
      }
      
      this.renderCTR(data);
      this.storeAnalysisResult('ctr', data);
      section.classList.remove('hidden');
      
    } catch (e) {
      console.error('CTR fetch failed:', e);
      section.classList.add('hidden');
    }
  }
  
  renderCTR(data) {
    const section = document.getElementById('ctr-section');
    if (!section || !data) return;
    
    // Set rating attribute for styling
    section.setAttribute('data-rating', data.rating);
    
    // Update main CTR display
    document.getElementById('ctr-estimate').textContent = `${data.estimatedCTR}%`;
    document.getElementById('ctr-range').textContent = `${data.ctrRange.low}% - ${data.ctrRange.high}%`;
    document.getElementById('ctr-rating-label').textContent = data.ratingLabel;
    document.getElementById('ctr-verdict').textContent = data.verdict;
    
    // Position benchmark indicator (0-15% CTR maps to 0-100% position)
    const indicator = document.getElementById('ctr-indicator');
    if (indicator) {
      const ctr = parseFloat(data.estimatedCTR);
      // Map CTR to position: 0% = 0%, 4% = 20%, 6% = 40%, 8% = 60%, 10% = 80%, 12%+ = 100%
      let position;
      if (ctr < 4) position = (ctr / 4) * 20;
      else if (ctr < 6) position = 20 + ((ctr - 4) / 2) * 20;
      else if (ctr < 8) position = 40 + ((ctr - 6) / 2) * 20;
      else if (ctr < 10) position = 60 + ((ctr - 8) / 2) * 20;
      else position = Math.min(100, 80 + ((ctr - 10) / 4) * 20);
      indicator.style.left = `${position}%`;
    }
    
    // Render triggers
    const triggersGrid = document.getElementById('ctr-triggers-grid');
    if (triggersGrid && data.triggers) {
      triggersGrid.innerHTML = data.triggers.map(t => {
        let level = 'low';
        if (t.percentage >= 60) level = 'high';
        else if (t.percentage >= 30) level = 'medium';
        
        const icons = {
          'Curiosity Gap': '🔮',
          'Emotional Hook': '❤️',
          'Social Proof': '👥',
          'Specificity': '🎯',
          'Urgency/FOMO': '⏰',
          'Clarity': '💡'
        };
        
        return `
          <div class="trigger-item ${level}">
            <div class="trigger-header">
              <span class="trigger-label">${icons[t.label] || '📊'} ${t.label}</span>
              <span class="trigger-score">${t.score}/${t.max}</span>
            </div>
            <div class="trigger-bar">
              <div class="trigger-bar-fill" style="width: ${t.percentage}%"></div>
            </div>
            ${t.found.length > 0 ? `
              <div class="trigger-found">
                ${t.found.slice(0, 3).map(f => `<span class="trigger-tag">${f}</span>`).join('')}
              </div>
            ` : `
              <div class="trigger-desc">${t.description}</div>
            `}
          </div>
        `;
      }).join('');
    }
    
    // Render contexts
    const contextsGrid = document.getElementById('ctr-contexts-grid');
    if (contextsGrid && data.contexts) {
      contextsGrid.innerHTML = data.contexts.map(ctx => `
        <div class="context-item">
          <span class="context-icon">${ctx.icon}</span>
          <span class="context-name">${ctx.name}</span>
          <span class="context-ctr">${ctx.ctr}%</span>
          ${ctx.notes.length > 0 ? `
            <div class="context-notes">
              ${ctx.notes.map(note => `
                <span class="context-note ${ctx.modifier >= 0 ? 'positive' : 'negative'}">${note}</span>
              `).join('')}
            </div>
          ` : ''}
        </div>
      `).join('');
    }
    
    // Render penalties
    const penaltiesSection = document.getElementById('ctr-penalties');
    const penaltiesList = document.getElementById('ctr-penalties-list');
    if (penaltiesSection && penaltiesList) {
      if (data.penalties && data.penalties.length > 0) {
        penaltiesList.innerHTML = data.penalties.map(p => `
          <div class="penalty-item">
            <span class="penalty-reason">${p.reason}</span>
            <span class="penalty-impact">${p.impact}%</span>
          </div>
        `).join('');
        penaltiesSection.classList.remove('hidden');
      } else {
        penaltiesSection.classList.add('hidden');
      }
    }
    
    // Render suggestions
    const suggestionsEl = document.getElementById('ctr-suggestions');
    if (suggestionsEl && data.suggestions) {
      if (data.suggestions.length > 0) {
        suggestionsEl.innerHTML = data.suggestions.map(s => {
          const impactClass = s.impact === 'high' ? 'high-impact' : 
                              s.impact === 'medium' ? 'medium-impact' : 'low-impact';
          return `
            <div class="ctr-suggestion ${impactClass}">
              <div class="suggestion-content">
                <div class="suggestion-text">${s.text}</div>
                <div class="suggestion-category">${s.category.replace(/([A-Z])/g, ' $1').trim()}</div>
              </div>
              <span class="suggestion-gain">${s.potentialGain}</span>
            </div>
          `;
        }).join('');
      } else {
        suggestionsEl.innerHTML = '<p class="all-good">✅ Your title has excellent CTR potential!</p>';
      }
    }
  }

  // ============================================
  // VIRAL SHAREABILITY ANALYSIS
  // ============================================
  async fetchShareability(title) {
    const section = document.getElementById('shareability-section');
    if (!section || !title) return;
    
    try {
      const res = await fetch('/api/shareability', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title })
      });
      
      const data = await res.json();
      
      if (data.error) {
        section.classList.add('hidden');
        return;
      }
      
      this.renderShareability(data);
      this.storeAnalysisResult('shareability', data);
      section.classList.remove('hidden');
      
    } catch (e) {
      console.error('Shareability fetch failed:', e);
      section.classList.add('hidden');
    }
  }
  
  renderShareability(data) {
    const section = document.getElementById('shareability-section');
    if (!section || !data) return;
    
    // Set score-based styling
    let scoreLevel = 'medium';
    if (data.score >= 70) scoreLevel = 'high';
    else if (data.score < 45) scoreLevel = 'low';
    section.setAttribute('data-score', scoreLevel);
    
    // Update score display
    document.getElementById('shareability-score').textContent = data.score;
    document.getElementById('shareability-verdict').textContent = data.verdict;
    
    // Update bar
    const barFill = document.getElementById('shareability-bar-fill');
    if (barFill) {
      barFill.style.width = `${data.score}%`;
    }
    
    // Render metrics
    const metricsEl = document.getElementById('shareability-metrics');
    if (metricsEl && data.metrics) {
      const metricIcons = {
        quotability: '💬',
        emotional: '❤️',
        discussion: '🗣️',
        viralTriggers: '🔥'
      };
      const metricLabels = {
        quotability: 'Quotability',
        emotional: 'Emotion',
        discussion: 'Discussion',
        viralTriggers: 'Viral Triggers'
      };
      const metricMax = {
        quotability: 100,
        emotional: 25,
        discussion: 20,
        viralTriggers: 8
      };
      
      metricsEl.innerHTML = Object.entries(data.metrics).map(([key, value]) => {
        const max = metricMax[key] || 100;
        const pct = Math.round((value / max) * 100);
        let status = 'good';
        if (pct < 40) status = 'bad';
        else if (pct < 70) status = 'warning';
        
        return `
          <div class="shareability-metric ${status}">
            <span class="metric-icon">${metricIcons[key] || '📊'}</span>
            <span class="metric-value">${value}</span>
            <span class="metric-label">${metricLabels[key] || key}</span>
          </div>
        `;
      }).join('');
    }
    
    // Render platform analysis
    const platformEl = document.getElementById('platform-analysis');
    if (platformEl && data.platforms) {
      const platformIcons = {
        'Twitter': '🐦',
        'Facebook': '📘',
        'Linkedin': '💼',
        'Reddit': '🔶'
      };
      
      platformEl.innerHTML = data.platforms.map(p => `
        <div class="platform-item ${p.fit}">
          <span class="platform-icon">${platformIcons[p.platform] || '📱'}</span>
          <div class="platform-info">
            <span class="platform-name">${p.platform}</span>
            <span class="platform-fit">${p.fit === 'excellent' ? 'Perfect fit!' : p.fit === 'good' ? 'Good fit' : p.fit === 'okay' ? 'Slightly long' : 'Too long'}</span>
          </div>
          <span class="platform-score">${p.score}%</span>
        </div>
      `).join('');
    }
    
    // Render quotability analysis
    const quotabilityEl = document.getElementById('quotability-analysis');
    if (quotabilityEl && data.quotability) {
      quotabilityEl.innerHTML = data.quotability.map(q => `
        <div class="quotability-item ${q.passed ? 'pass' : 'fail'}">
          <span class="quote-check"></span>
          <span class="quote-text">${this.escapeHtml(q.check)}</span>
        </div>
      `).join('');
    }
    
    // Render viral triggers
    const triggersEl = document.getElementById('viral-triggers');
    if (triggersEl && data.viralTriggers) {
      const triggerLabels = {
        controversy: '💥 Controversy',
        curiosity: '🔮 Curiosity',
        emotion: '❤️ Emotion',
        urgency: '⏰ Urgency',
        relatability: '🤝 Relatable',
        numbers: '🔢 Numbers',
        question: '❓ Question',
        brackets: '📦 Brackets'
      };
      
      const found = data.viralTriggers.found || [];
      const missing = data.viralTriggers.missing || [];
      
      triggersEl.innerHTML = 
        found.map(t => `<span class="viral-trigger active">${triggerLabels[t] || t}</span>`).join('') +
        missing.map(t => `<span class="viral-trigger missing">${triggerLabels[t] || t}</span>`).join('');
    }
    
    // Render share previews
    const previewsEl = document.getElementById('share-previews');
    if (previewsEl && data.sharePreviews) {
      previewsEl.innerHTML = Object.entries(data.sharePreviews).map(([key, preview]) => {
        const isOver = preview.charCount > preview.limit;
        return `
          <div class="share-preview-card">
            <div class="preview-header">
              <span class="preview-icon">${preview.icon}</span>
              <span class="preview-platform">${preview.platform}</span>
              <span class="preview-char-count ${isOver ? 'over' : ''}">${preview.charCount}/${preview.limit}</span>
            </div>
            <div class="preview-text">
              ${preview.truncated 
                ? this.escapeHtml(preview.text.slice(0, -3)) + '<span class="ellipsis">...</span>'
                : this.escapeHtml(preview.text)}
            </div>
          </div>
        `;
      }).join('');
    }
    
    // Render suggestions
    const suggestionsEl = document.getElementById('shareability-suggestions');
    if (suggestionsEl) {
      if (data.suggestions && data.suggestions.length > 0) {
        suggestionsEl.innerHTML = data.suggestions.map(s => `
          <div class="shareability-suggestion">
            <span class="suggestion-icon">💡</span>
            <span class="suggestion-text">${this.escapeHtml(s.text)}</span>
            <span class="suggestion-impact ${s.impact}">${s.impact === 'high' ? '+High' : '+Med'}</span>
          </div>
        `).join('');
      } else {
        suggestionsEl.innerHTML = '<p class="all-good">🎉 Your title is highly shareable!</p>';
      }
    }
  }

  // Energy Meter
  async fetchEnergy(title, contentType = null) {
    const section = document.getElementById('energy-section');
    if (!section || !title) return;
    
    const ct = contentType || document.getElementById('energy-content-type')?.value || 'general';
    
    try {
      const res = await fetch('/api/energy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, contentType: ct })
      });
      
      const data = await res.json();
      
      if (data.error) {
        section.classList.add('hidden');
        return;
      }
      
      this.renderEnergy(data);
      this.storeAnalysisResult('energy', data);
      section.classList.remove('hidden');
      
      // Re-fetch on content type change
      const select = document.getElementById('energy-content-type');
      if (select && !select._energyBound) {
        select._energyBound = true;
        select.addEventListener('change', () => {
          const currentTitle = document.getElementById('scoreInput')?.value;
          if (currentTitle) {
            this.fetchEnergy(currentTitle, select.value);
          }
        });
      }
      
    } catch (e) {
      console.error('Energy fetch failed:', e);
      section.classList.add('hidden');
    }
  }
  
  renderEnergy(data) {
    const section = document.getElementById('energy-section');
    if (!section || !data) return;
    
    // Update level display
    document.getElementById('energy-level').textContent = data.level;
    document.getElementById('energy-icon').textContent = data.icon;
    document.getElementById('energy-label').textContent = data.label;
    document.getElementById('energy-label').style.color = data.color;
    document.getElementById('energy-desc').textContent = data.description;
    
    // Update energy bar
    const bar = document.getElementById('energy-bar');
    if (bar && data.barSegments) {
      bar.innerHTML = data.barSegments.map(seg => `
        <div class="energy-bar-segment ${seg.isCurrent ? 'is-current' : ''} ${seg.isIdeal ? 'is-ideal' : ''}" 
             data-level="${seg.level}" 
             style="background: ${seg.color};"
             title="${seg.label}">
          ${seg.isCurrent ? seg.icon : ''}
          <span class="segment-tooltip">${seg.level}: ${seg.label}</span>
        </div>
      `).join('');
    }
    
    // Update match result
    const matchResult = document.getElementById('energy-match-result');
    const matchIcon = document.getElementById('energy-match-icon');
    const matchAdvice = document.getElementById('energy-match-advice');
    
    if (matchResult && data.match) {
      matchResult.className = 'energy-match-result ' + data.match.status;
      matchIcon.textContent = data.match.status === 'perfect' ? '✅' : 
                              data.match.status === 'low' ? '📈' : '📉';
      matchAdvice.textContent = data.match.advice;
    }
    
    // Update factors
    const factorsList = document.getElementById('energy-factors-list');
    if (factorsList && data.factors) {
      if (data.factors.length > 0) {
        factorsList.innerHTML = data.factors.map(f => `
          <div class="energy-factor-item">
            <span class="energy-factor-icon">${f.icon}</span>
            <span class="energy-factor-name">${this.escapeHtml(f.factor)}</span>
            <span class="energy-factor-impact ${f.impact >= 0 ? 'positive' : 'negative'}">
              ${f.impact >= 0 ? '+' : ''}${f.impact}
            </span>
          </div>
        `).join('');
      } else {
        factorsList.innerHTML = `
          <div class="energy-factor-item">
            <span class="energy-factor-icon">📝</span>
            <span class="energy-factor-name">Neutral baseline energy (no special modifiers detected)</span>
            <span class="energy-factor-impact">0</span>
          </div>
        `;
      }
    }
    
    // Update suggestions
    const suggestionsSection = document.getElementById('energy-suggestions');
    const suggestionsList = document.getElementById('energy-suggestions-list');
    
    if (suggestionsSection && suggestionsList && data.suggestions) {
      if (data.suggestions.length > 0) {
        suggestionsSection.classList.remove('hidden');
        suggestionsList.innerHTML = data.suggestions.map(s => `
          <div class="energy-suggestion-item" onclick="document.getElementById('scoreInput').value = '${this.escapeHtml(s.example).replace(/'/g, "\\'")}'; window.app.scoreTitle();">
            <div class="energy-suggestion-action">
              <span class="energy-suggestion-text">${this.escapeHtml(s.action)}</span>
              <span class="energy-suggestion-effect">${this.escapeHtml(s.effect)}</span>
            </div>
            <div class="energy-suggestion-example">"${this.escapeHtml(s.example)}"</div>
          </div>
        `).join('');
      } else {
        suggestionsSection.classList.add('hidden');
      }
    }
  }

  // Psychology Deep Dive
  async fetchPsychology(title) {
    const section = document.getElementById('psychology-section');
    if (!section || !title) return;
    
    try {
      const res = await fetch('/api/psychology', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title })
      });
      
      const data = await res.json();
      
      if (data.error) {
        section.classList.add('hidden');
        return;
      }
      
      this.renderPsychology(data);
      this.storeAnalysisResult('psychology', data);
      section.classList.remove('hidden');
      
    } catch (e) {
      console.error('Psychology fetch failed:', e);
      section.classList.add('hidden');
    }
  }
  
  renderPsychology(data) {
    const section = document.getElementById('psychology-section');
    if (!section || !data) return;
    
    // Update score display
    document.getElementById('psychology-score').textContent = data.score;
    document.getElementById('psychology-grade').textContent = data.grade;
    document.getElementById('psychology-verdict').textContent = data.verdict;
    
    // Update summary stats
    if (data.summary) {
      document.getElementById('psych-biases-count').textContent = data.summary.biasesTriggered;
      document.getElementById('psych-questions-count').textContent = data.summary.questionsRaised;
      document.getElementById('psych-emotions-count').textContent = data.summary.emotionsEvoked;
      document.getElementById('psych-promises-count').textContent = data.summary.promisesMade;
    }
    
    // Render cognitive biases
    const biasesEl = document.getElementById('psychology-biases');
    if (biasesEl && data.biases) {
      if (data.biases.length > 0) {
        biasesEl.innerHTML = data.biases.map(b => `
          <div class="bias-card">
            <div class="bias-header">
              <span class="bias-icon">${b.icon}</span>
              <span class="bias-name">${this.escapeHtml(b.name)}</span>
              <span class="bias-strength ${b.strength}">${b.strength}</span>
            </div>
            <div class="bias-explanation">${this.escapeHtml(b.explanation)}</div>
            <div class="bias-how">${this.escapeHtml(b.howItWorks)}</div>
          </div>
        `).join('');
      } else {
        biasesEl.innerHTML = `
          <div class="psych-empty">
            <p>No strong cognitive biases detected.</p>
            <p style="font-size: 0.8rem; margin-top: 8px;">Try adding elements like curiosity gaps (secrets, questions), social proof (numbers, experts), or urgency (limited time, scarcity).</p>
          </div>
        `;
      }
    }
    
    // Render questions planted
    const questionsEl = document.getElementById('psychology-questions');
    if (questionsEl && data.questionsPlanted) {
      if (data.questionsPlanted.length > 0) {
        questionsEl.innerHTML = data.questionsPlanted.map(q => `
          <div class="question-item">
            <span class="question-icon">🤔</span>
            <div class="question-content">
              <div class="question-text">"${this.escapeHtml(q.question)}"</div>
              <div class="question-trigger">Triggered by: <span>${this.escapeHtml(q.trigger)}</span></div>
            </div>
          </div>
        `).join('');
      } else {
        questionsEl.innerHTML = `
          <div class="psych-empty">
            <p>No questions planted.</p>
            <p style="font-size: 0.8rem; margin-top: 8px;">Add "why," "how," or "what" to spark curiosity.</p>
          </div>
        `;
      }
    }
    
    // Render emotions
    const emotionsEl = document.getElementById('psychology-emotions');
    if (emotionsEl && data.emotions) {
      if (data.emotions.length > 0) {
        emotionsEl.innerHTML = data.emotions.map(e => `
          <div class="emotion-badge${e.inferred ? ' inferred' : ''}">
            <span class="emotion-icon">${e.icon}</span>
            <span class="emotion-name">${this.escapeHtml(e.emotion)}</span>
            <span class="emotion-intensity">${e.intensity}</span>
          </div>
        `).join('');
      } else {
        emotionsEl.innerHTML = `
          <div class="psych-empty">
            <p>No strong emotions detected.</p>
            <p style="font-size: 0.8rem; margin-top: 8px;">Add emotional words like "amazing," "shocking," or "hilarious."</p>
          </div>
        `;
      }
    }
    
    // Render promises
    const promisesEl = document.getElementById('psychology-promises');
    if (promisesEl && data.promises) {
      if (data.promises.length > 0) {
        const promiseIcons = {
          'Education': '📚',
          'Organization': '📋',
          'Validation': '✅',
          'Trust': '🤝',
          'Decision': '⚖️',
          'Completeness': '📦',
          'Accessibility': '🎯',
          'Time': '⏱️',
          'Value': '💰',
          'Clarity': '✨',
          'Proof': '📊',
          'Exclusivity': '🔐',
          'Impact': '💫',
          'Freshness': '🆕',
          'Protection': '🛡️'
        };
        
        promisesEl.innerHTML = data.promises.map(p => `
          <div class="promise-item">
            <span class="promise-icon">${promiseIcons[p.category] || '📌'}</span>
            <span class="promise-text">${this.escapeHtml(p.promise)}</span>
            <span class="promise-category">${this.escapeHtml(p.category)}</span>
          </div>
        `).join('');
      } else {
        promisesEl.innerHTML = `
          <div class="psych-empty">
            <p>No implicit promises detected.</p>
            <p style="font-size: 0.8rem; margin-top: 8px;">Try "how to," "guide," or "results" to promise value.</p>
          </div>
        `;
      }
    }
    
    // Render psychological hooks
    const hooksEl = document.getElementById('psychology-hooks');
    if (hooksEl && data.hooks) {
      if (data.hooks.length > 0) {
        hooksEl.innerHTML = data.hooks.map(h => {
          const pips = Array(10).fill(0).map((_, i) => 
            `<span class="hook-power-pip${i < h.power ? ' filled' : ''}"></span>`
          ).join('');
          
          return `
            <div class="hook-detected">
              <div class="hook-detected-header">
                <span class="hook-detected-name">${this.escapeHtml(h.name)}</span>
                <div class="hook-power">
                  <span class="hook-power-bar">${pips}</span>
                  <span>${h.power}/10</span>
                </div>
              </div>
              <div class="hook-detected-desc">${this.escapeHtml(h.description)}</div>
            </div>
          `;
        }).join('');
      } else {
        hooksEl.innerHTML = `
          <div class="psych-empty">
            <p>No psychological hooks detected.</p>
            <p style="font-size: 0.8rem; margin-top: 8px;">Try question openers, personal stories, or specific numbers.</p>
          </div>
        `;
      }
    }
    
    // Render insights
    const insightsEl = document.getElementById('psychology-insights-list');
    if (insightsEl && data.insights) {
      if (data.insights.length > 0) {
        insightsEl.innerHTML = data.insights.map(i => `
          <div class="insight-item ${i.type}">
            <span class="insight-icon">${i.type === 'strength' ? '✅' : '💡'}</span>
            <span>${this.escapeHtml(i.text)}</span>
          </div>
        `).join('');
        document.getElementById('psychology-insights').classList.remove('hidden');
      } else {
        document.getElementById('psychology-insights').classList.add('hidden');
      }
    }
  }

  // Target Audience Analysis
  async fetchAudience(title) {
    const section = document.getElementById('audience-section');
    if (!section || !title) return;
    
    const niche = document.getElementById('target-niche')?.value || '';
    
    try {
      const res = await fetch('/api/audience', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, niche })
      });
      
      const data = await res.json();
      
      if (data.error) {
        section.classList.add('hidden');
        return;
      }
      
      this.renderAudience(data);
      this.storeAnalysisResult('audience', data);
      section.classList.remove('hidden');
      
    } catch (e) {
      console.error('Audience fetch failed:', e);
      section.classList.add('hidden');
    }
  }
  
  renderAudience(data) {
    const section = document.getElementById('audience-section');
    if (!section || !data) return;
    
    // Update score display
    document.getElementById('audience-match-score').textContent = data.matchScore;
    document.getElementById('audience-verdict').textContent = data.verdict;
    document.getElementById('audience-niche-fit').textContent = data.nicheFit;
    
    // Update demographics bars
    if (data.demographics) {
      const ages = ['teen', 'young', 'adult', 'mid', 'mature'];
      ages.forEach(age => {
        const pct = data.demographics[age] || 0;
        const fill = document.querySelector(`.demo-fill[data-age="${age}"]`);
        const pctEl = document.querySelector(`.demo-pct[data-age="${age}"]`);
        if (fill) fill.style.width = `${pct}%`;
        if (pctEl) pctEl.textContent = `${pct}%`;
      });
      
      // Update primary demographic
      const primaryDemoEl = document.getElementById('primary-demo');
      if (primaryDemoEl && data.primaryDemo) {
        primaryDemoEl.innerHTML = `
          <span class="demo-icon">${data.primaryDemo.icon}</span>
          <span class="demo-text">${this.escapeHtml(data.primaryDemo.text)}</span>
        `;
      }
    }
    
    // Update viewer intent
    if (data.intent) {
      const intents = ['entertainment', 'learning', 'problem', 'inspiration', 'news', 'purchase'];
      let maxIntent = { name: '', score: 0 };
      
      intents.forEach(intent => {
        const score = data.intent[intent] || 0;
        const item = document.querySelector(`.intent-item[data-intent="${intent}"]`);
        const scoreEl = item?.querySelector('.intent-score');
        
        if (scoreEl) scoreEl.textContent = `${score}%`;
        if (item) {
          item.classList.toggle('active', score > 30);
          item.classList.remove('dominant');
        }
        
        if (score > maxIntent.score) {
          maxIntent = { name: intent, score };
        }
      });
      
      // Mark dominant intent
      const dominantItem = document.querySelector(`.intent-item[data-intent="${maxIntent.name}"]`);
      if (dominantItem && maxIntent.score > 40) {
        dominantItem.classList.add('dominant');
      }
      
      // Update primary intent
      const primaryIntentEl = document.getElementById('primary-intent');
      if (primaryIntentEl && data.primaryIntent) {
        primaryIntentEl.innerHTML = `
          <span class="intent-dominant-icon">${data.primaryIntent.icon}</span>
          <span class="intent-dominant-text">${this.escapeHtml(data.primaryIntent.text)}</span>
        `;
      }
    }
    
    // Update content expectations
    const expectationsEl = document.getElementById('expectations-list');
    if (expectationsEl && data.expectations) {
      if (data.expectations.length > 0) {
        expectationsEl.innerHTML = data.expectations.map(e => `
          <div class="expectation-item">
            <span class="expectation-icon">${e.icon}</span>
            <div class="expectation-content">
              <p class="expectation-text">${this.escapeHtml(e.text)}</p>
              <span class="expectation-strength">${this.escapeHtml(e.strength)}</span>
            </div>
          </div>
        `).join('');
      } else {
        expectationsEl.innerHTML = '<div class="expectation-empty">Score a title to see content expectations</div>';
      }
    }
    
    // Update interests cloud
    const interestsEl = document.getElementById('interests-cloud');
    if (interestsEl && data.interests) {
      if (data.interests.length > 0) {
        interestsEl.innerHTML = data.interests.map(i => `
          <span class="interest-tag${i.strong ? ' strong' : ''}">
            <span class="interest-icon">${i.icon}</span>
            ${this.escapeHtml(i.name)}
          </span>
        `).join('');
      } else {
        interestsEl.innerHTML = '<span class="interest-empty">Score a title to see interests</span>';
      }
    }
    
    // Update niche analysis
    const nicheFillEl = document.getElementById('niche-fill');
    if (nicheFillEl) {
      nicheFillEl.style.width = `${data.nicheAlignment || 0}%`;
    }
    
    const nicheSignalsEl = document.getElementById('niche-signals');
    if (nicheSignalsEl && data.nicheSignals) {
      if (data.nicheSignals.length > 0) {
        nicheSignalsEl.innerHTML = data.nicheSignals.map(s => `
          <div class="niche-signal ${s.type}">
            <span>${s.icon}</span>
            <span>${this.escapeHtml(s.text)}</span>
          </div>
        `).join('');
      } else {
        nicheSignalsEl.innerHTML = '<span class="signals-empty">Select a niche to see alignment</span>';
      }
    }
    
    // Update insights
    const insightsEl = document.getElementById('audience-insights-list');
    if (insightsEl && data.insights) {
      if (data.insights.length > 0) {
        insightsEl.innerHTML = data.insights.map(i => `
          <div class="audience-insight ${i.type}">
            <span class="insight-icon">${i.icon}</span>
            <span class="insight-text">${this.escapeHtml(i.text)}</span>
          </div>
        `).join('');
        document.getElementById('audience-insights').classList.remove('hidden');
      } else {
        document.getElementById('audience-insights').classList.add('hidden');
      }
    }
  }

  // ========================================
  // MEMORABILITY ANALYZER
  // ========================================

  async fetchMemorability(title) {
    const section = document.getElementById('memorability-section');
    if (!section) return;

    try {
      const res = await fetch('/api/memorability', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title })
      });

      const data = await res.json();

      if (data.error) {
        section.classList.add('hidden');
        return;
      }

      this.renderMemorability(data);
      this.storeAnalysisResult('memorability', data);
      section.classList.remove('hidden');

    } catch (e) {
      console.error('Memorability fetch failed:', e);
      section.classList.add('hidden');
    }
  }

  renderMemorability(data) {
    const section = document.getElementById('memorability-section');
    if (!section || !data) return;

    // Update score display
    document.getElementById('memorability-score').textContent = data.score;
    document.getElementById('memorability-grade').textContent = data.grade;
    document.getElementById('memorability-grade').style.background = data.color;
    document.getElementById('memorability-verdict').textContent = data.verdict;
    document.getElementById('memorability-bar-fill').style.width = `${data.score}%`;

    // Update summary stats
    document.getElementById('mem-chunk-count').textContent = data.analysis?.chunkCount || '-';
    document.getElementById('mem-hooks-count').textContent = data.hooks?.length || 0;
    document.getElementById('mem-recall-rate').textContent = `${data.recallSimulation?.recallRate || 0}%`;

    // Render memory hooks
    const hooksListEl = document.getElementById('memory-hooks-list');
    if (hooksListEl && data.hooks) {
      if (data.hooks.length > 0) {
        hooksListEl.innerHTML = data.hooks.map(hook => `
          <div class="memory-hook-item">
            <span class="hook-icon">${hook.icon}</span>
            <div>
              <span class="hook-label">${this.escapeHtml(hook.hook)}</span>
              <span class="hook-words">${hook.words?.slice(0, 3).map(w => this.escapeHtml(w)).join(', ')}</span>
            </div>
          </div>
        `).join('');
      } else {
        hooksListEl.innerHTML = '<div class="hook-empty">No strong memory hooks detected</div>';
      }
    }

    // Render memory factors
    const factorsListEl = document.getElementById('memory-factors-list');
    if (factorsListEl && data.factors) {
      factorsListEl.innerHTML = data.factors.slice(0, 8).map(factor => {
        const isPositive = factor.impact > 0;
        return `
          <div class="memory-factor-item">
            <span class="factor-text">
              <span>${factor.icon}</span>
              <span>${this.escapeHtml(factor.factor)}</span>
            </span>
            <span class="factor-impact ${isPositive ? 'positive' : 'negative'}">
              ${isPositive ? '+' : ''}${factor.impact}
            </span>
          </div>
        `;
      }).join('');
    }

    // Render recall simulation
    const recallTitleEl = document.getElementById('recall-title-preview');
    const recallExplainEl = document.getElementById('recall-explanation');
    if (recallTitleEl && data.recallSimulation) {
      const likelyRecalled = data.recallSimulation.likelyRecalled || [];
      const currentTitle = document.getElementById('title-input')?.value || '';
      const words = currentTitle.split(/\s+/);
      
      const highlightedWords = words.map(word => {
        const cleanWord = word.toLowerCase().replace(/[^a-z0-9]/g, '');
        const isRecalled = likelyRecalled.some(r => 
          r.toLowerCase().replace(/[^a-z0-9]/g, '') === cleanWord ||
          word.toLowerCase().includes(r.toLowerCase())
        );
        return isRecalled 
          ? `<span class="recalled-word">${this.escapeHtml(word)}</span>`
          : `<span class="faded-word">${this.escapeHtml(word)}</span>`;
      });
      
      recallTitleEl.innerHTML = `<span class="recalled-text">${highlightedWords.join(' ')}</span>`;
      
      const rate = data.recallSimulation.recallRate || 0;
      let explanation = '';
      if (rate >= 70) explanation = 'Strong recall — viewers will likely remember most of this title';
      else if (rate >= 50) explanation = 'Good recall — key elements will stick with viewers';
      else if (rate >= 30) explanation = 'Average recall — some elements may be forgotten';
      else explanation = 'Weak recall — viewers may forget this title quickly';
      
      recallExplainEl.textContent = explanation;
    }

    // Render suggestions
    const suggestionsSection = document.getElementById('memorability-suggestions');
    const suggestionsListEl = document.getElementById('mem-suggestions-list');
    if (suggestionsSection && suggestionsListEl && data.suggestions) {
      if (data.suggestions.length > 0) {
        suggestionsListEl.innerHTML = data.suggestions.map(s => `
          <div class="mem-suggestion-item ${s.type}">
            <span class="suggestion-icon">${s.type === 'warning' ? '⚠️' : '💡'}</span>
            <span>${this.escapeHtml(s.text)}</span>
          </div>
        `).join('');
        suggestionsSection.classList.remove('hidden');
      } else {
        suggestionsSection.classList.add('hidden');
      }
    }
  }

  // ========================================
  // VOICE & TONE ANALYZER
  // ========================================

  async fetchVoiceTone(title) {
    const section = document.getElementById('voice-tone-section');
    if (!section) return;

    try {
      const res = await fetch('/api/voice-tone', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title })
      });

      const data = await res.json();

      if (data.error) {
        section.classList.add('hidden');
        return;
      }

      this.renderVoiceTone(data);
      this.storeAnalysisResult('voiceTone', data);
      section.classList.remove('hidden');

    } catch (e) {
      console.error('Voice tone fetch failed:', e);
      section.classList.add('hidden');
    }
  }

  renderVoiceTone(data) {
    const section = document.getElementById('voice-tone-section');
    if (!section || !data) return;

    // Render archetype
    const archetypeEmoji = document.getElementById('archetype-emoji');
    const archetypeName = document.getElementById('archetype-name');
    const archetypeDesc = document.getElementById('archetype-desc');
    
    if (data.archetype) {
      archetypeEmoji.textContent = data.archetype.emoji || '⚖️';
      archetypeName.textContent = data.archetype.name || 'Balanced';
      archetypeDesc.textContent = data.archetype.desc || '';
    }

    // Render traits
    const traitsEl = document.getElementById('voice-traits');
    if (traitsEl && data.traits) {
      if (data.traits.length > 0) {
        traitsEl.innerHTML = data.traits.map(t => `
          <span class="voice-trait-badge" title="${this.escapeHtml(t.desc)}">
            ${t.icon} ${this.escapeHtml(t.trait)}
          </span>
        `).join('');
      } else {
        traitsEl.innerHTML = '<span class="traits-placeholder">Neutral voice profile</span>';
      }
    }

    // Render dimension sliders
    if (data.dimensions) {
      const dims = ['formality', 'energy', 'warmth', 'confidence', 'edge', 'creativity'];
      dims.forEach(dim => {
        const d = data.dimensions[dim];
        if (!d) return;
        
        const fill = document.getElementById(`dim-${dim}-fill`);
        const marker = document.getElementById(`dim-${dim}-marker`);
        
        if (fill) fill.style.width = `${d.score}%`;
        if (marker) marker.style.left = `${d.score}%`;
      });
    }

    // Render voice signals
    const signalsEl = document.getElementById('voice-signals-list');
    if (signalsEl && data.signals) {
      if (data.signals.length > 0) {
        signalsEl.innerHTML = data.signals.map(s => {
          const impactClass = s.impact.includes('high') || s.impact.includes('formal') || s.impact.includes('authoritative') || s.impact.includes('edgy') || s.impact.includes('creative') ? 'impact-high' : 
                             s.impact.includes('low') || s.impact.includes('casual') || s.impact.includes('tentative') || s.impact.includes('safe') || s.impact.includes('conventional') ? 'impact-low' : 'impact-neutral';
          const wordsStr = s.words ? `: ${s.words.slice(0, 3).map(w => this.escapeHtml(w)).join(', ')}` : '';
          return `
            <div class="voice-signal-item">
              <span class="signal-text">${this.escapeHtml(s.signal)}${wordsStr}</span>
              <span class="signal-impact ${impactClass}">${this.escapeHtml(s.impact)}</span>
            </div>
          `;
        }).join('');
      } else {
        signalsEl.innerHTML = '<div class="signal-empty">No strong voice signals detected</div>';
      }
    }

    // Render recommendations
    const recsEl = document.getElementById('voice-recommendations');
    if (recsEl && data.recommendations) {
      recsEl.innerHTML = data.recommendations.map(r => {
        const fitClass = r.fit === 'Excellent' ? 'fit-excellent' : r.fit === 'Good' ? 'fit-good' : 'fit-mismatch';
        return `
          <div class="voice-rec-item ${fitClass}">
            <span class="rec-type">${r.icon} ${this.escapeHtml(r.type)}</span>
            <span class="rec-fit">${r.fit}</span>
          </div>
        `;
      }).join('');
    }

    // Render tips
    const tipsSection = document.getElementById('voice-tips');
    const tipsListEl = document.getElementById('voice-tips-list');
    if (tipsSection && tipsListEl && data.tips) {
      if (data.tips.length > 0) {
        tipsListEl.innerHTML = data.tips.map(t => `
          <div class="voice-tip-item">
            <span class="tip-icon">${t.icon}</span>
            <span>${this.escapeHtml(t.tip)}</span>
          </div>
        `).join('');
        tipsSection.classList.remove('hidden');
      } else {
        tipsSection.classList.add('hidden');
      }
    }
  }

  // ========================================
  // SPEAKABILITY ANALYZER
  // ========================================

  async fetchSpeakability(title) {
    const section = document.getElementById('speakability-section');
    if (!section) return;

    try {
      const res = await fetch('/api/speakability', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title })
      });

      const data = await res.json();

      if (data.error) {
        section.classList.add('hidden');
        return;
      }

      this.renderSpeakability(data);
      this.storeAnalysisResult('speakability', data);
      section.classList.remove('hidden');

    } catch (e) {
      console.error('Speakability fetch failed:', e);
      section.classList.add('hidden');
    }
  }

  renderSpeakability(data) {
    const section = document.getElementById('speakability-section');
    if (!section || !data) return;

    // Update score ring
    const scoreEl = document.getElementById('speakability-score');
    const gradeEl = document.getElementById('speakability-grade');
    const verdictEl = document.getElementById('speakability-verdict');
    const ringFill = document.getElementById('speak-ring-fill');

    if (scoreEl) scoreEl.textContent = data.score;
    if (gradeEl) gradeEl.textContent = data.grade;
    if (verdictEl) verdictEl.textContent = data.verdict;
    
    // Animate ring
    if (ringFill) {
      const circumference = 283; // 2 * PI * 45
      const offset = circumference - (data.score / 100) * circumference;
      ringFill.style.strokeDashoffset = offset;
      ringFill.style.stroke = data.color;
    }

    // Update speaking guide stats
    const speakGuide = data.speakingGuide || {};
    const timeEl = document.getElementById('speak-time');
    const syllablesEl = document.getElementById('speak-syllables');
    const wordsEl = document.getElementById('speak-words');
    const rhythmEl = document.getElementById('speak-rhythm');

    if (timeEl) timeEl.textContent = speakGuide.speakingTime || '~0s';
    if (syllablesEl) syllablesEl.textContent = speakGuide.syllables || 0;
    if (wordsEl) wordsEl.textContent = speakGuide.words || 0;
    if (rhythmEl) rhythmEl.textContent = speakGuide.rhythm || '—';

    // Update clean version
    const cleanTextEl = document.getElementById('speak-clean-text');
    if (cleanTextEl) {
      cleanTextEl.textContent = data.cleanVersion || '—';
    }

    // Setup copy button for clean version
    const copyCleanBtn = document.getElementById('copy-speak-clean');
    if (copyCleanBtn && data.cleanVersion) {
      copyCleanBtn.onclick = () => {
        navigator.clipboard.writeText(data.cleanVersion);
        this.showToast('Clean version copied!');
      };
    }

    // Render factors
    const factorsEl = document.getElementById('speakability-factors');
    if (factorsEl && data.factors) {
      if (data.factors.length > 0) {
        factorsEl.innerHTML = data.factors.map(factor => {
          const impactClass = factor.impact > 0 ? 'positive' : factor.impact < 0 ? 'negative' : 'neutral';
          const impactSign = factor.impact > 0 ? '+' : '';
          return `
            <div class="speak-factor-item">
              <span class="speak-factor-icon">${factor.icon}</span>
              <div class="speak-factor-info">
                <span class="speak-factor-name">${this.escapeHtml(factor.factor)}</span>
                <span class="speak-factor-desc">${this.escapeHtml(factor.desc)}</span>
              </div>
              <span class="speak-factor-impact ${impactClass}">${impactSign}${factor.impact}</span>
            </div>
          `;
        }).join('');
      } else {
        factorsEl.innerHTML = '<div class="factor-placeholder">No specific factors detected</div>';
      }
    }

    // Render suggestions
    const suggestionsSection = document.getElementById('speakability-suggestions');
    const suggestionsListEl = document.getElementById('speak-suggestions-list');
    if (suggestionsSection && suggestionsListEl && data.suggestions) {
      if (data.suggestions.length > 0) {
        suggestionsListEl.innerHTML = data.suggestions.map(s => `
          <div class="speak-suggestion-item ${s.type}">
            <span>${s.type === 'warning' ? '⚠️' : s.type === 'tip' ? '💡' : 'ℹ️'}</span>
            <span>${this.escapeHtml(s.text)}</span>
          </div>
        `).join('');
        suggestionsSection.classList.remove('hidden');
      } else {
        suggestionsSection.classList.add('hidden');
      }
    }

    // Render alternatives
    const alternativesSection = document.getElementById('speakability-alternatives');
    const alternativesListEl = document.getElementById('speak-alternatives-list');
    if (alternativesSection && alternativesListEl && data.alternatives) {
      if (data.alternatives.length > 0) {
        alternativesListEl.innerHTML = data.alternatives.map(alt => `
          <div class="speak-alt-item" data-title="${this.escapeHtml(alt.title)}">
            <span class="speak-alt-title">${this.escapeHtml(alt.title)}</span>
            <span class="speak-alt-reason">${this.escapeHtml(alt.reason)}</span>
          </div>
        `).join('');
        
        // Add click handlers to alternatives
        alternativesListEl.querySelectorAll('.speak-alt-item').forEach(item => {
          item.addEventListener('click', () => {
            const title = item.getAttribute('data-title');
            if (title) {
              document.getElementById('title-input').value = title;
              this.scoreTitle();
            }
          });
        });
        
        alternativesSection.classList.remove('hidden');
      } else {
        alternativesSection.classList.add('hidden');
      }
    }
  }

  // ========================================
  // CLICKBAIT / AUTHENTICITY ANALYZER
  // ========================================

  async fetchClickbait(title) {
    const section = document.getElementById('clickbait-section');
    if (!section) return;

    try {
      const res = await fetch('/api/clickbait', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title })
      });

      const data = await res.json();

      if (data.error) {
        section.classList.add('hidden');
        return;
      }

      this.renderClickbait(data);
      this.storeAnalysisResult('clickbait', data);
      section.classList.remove('hidden');

    } catch (e) {
      console.error('Clickbait fetch failed:', e);
      section.classList.add('hidden');
    }
  }

  renderClickbait(data) {
    const section = document.getElementById('clickbait-section');
    if (!section || !data) return;

    // Update score display
    const scoreEl = document.getElementById('clickbait-score');
    const emojiEl = document.getElementById('clickbait-emoji');
    const positionEl = document.getElementById('clickbait-position');
    const verdictEl = document.getElementById('clickbait-verdict');
    
    if (scoreEl) scoreEl.textContent = data.score;
    if (emojiEl) emojiEl.textContent = data.emoji;
    if (positionEl) {
      positionEl.textContent = data.position;
      positionEl.style.color = data.color;
    }
    if (verdictEl) verdictEl.textContent = data.verdict;

    // Update spectrum marker
    const marker = document.getElementById('clickbait-marker');
    if (marker) {
      marker.style.left = `${data.score}%`;
    }

    // Render clickbait indicators
    const clickbaitListEl = document.getElementById('clickbait-indicators-list');
    if (clickbaitListEl && data.clickbaitIndicators) {
      if (data.clickbaitIndicators.length > 0) {
        clickbaitListEl.innerHTML = data.clickbaitIndicators.map(ind => `
          <div class="indicator-item">
            <span class="indicator-icon">${ind.icon}</span>
            <div class="indicator-content">
              <span class="indicator-name">${this.escapeHtml(ind.indicator)}</span>
              <span class="indicator-examples">${ind.examples.slice(0, 3).map(e => this.escapeHtml(e)).join(', ')}</span>
            </div>
            <span class="indicator-weight">+${ind.weight}</span>
          </div>
        `).join('');
      } else {
        clickbaitListEl.innerHTML = '<div class="indicator-empty">No clickbait indicators detected ✅</div>';
      }
    }

    // Render authenticity indicators
    const authListEl = document.getElementById('authenticity-indicators-list');
    if (authListEl && data.authenticityIndicators) {
      if (data.authenticityIndicators.length > 0) {
        authListEl.innerHTML = data.authenticityIndicators.map(ind => `
          <div class="indicator-item">
            <span class="indicator-icon">${ind.icon}</span>
            <div class="indicator-content">
              <span class="indicator-name">${this.escapeHtml(ind.indicator)}</span>
              <span class="indicator-examples">${ind.examples.slice(0, 3).map(e => this.escapeHtml(e)).join(', ')}</span>
            </div>
            <span class="indicator-weight">-${ind.weight}</span>
          </div>
        `).join('');
      } else {
        authListEl.innerHTML = '<div class="indicator-empty">No authenticity indicators detected</div>';
      }
    }

    // Render audience fit
    const audienceFitEl = document.getElementById('clickbait-audience-fit');
    if (audienceFitEl && data.audienceFit) {
      audienceFitEl.innerHTML = data.audienceFit.map(fit => `
        <div class="fit-item">
          <span class="fit-icon">${fit.icon}</span>
          <span class="fit-text">${this.escapeHtml(fit.audience)}</span>
          <span class="fit-badge ${fit.fit}">${fit.fit}</span>
        </div>
      `).join('');
    }

    // Render content recommendations
    const contentRecsEl = document.getElementById('clickbait-content-recs');
    if (contentRecsEl && data.contentRecs) {
      contentRecsEl.innerHTML = data.contentRecs.map(rec => `
        <div class="rec-item">
          <span class="rec-icon">${rec.icon}</span>
          <span class="rec-text">${this.escapeHtml(rec.type)}</span>
          <span class="rec-badge ${rec.match.toLowerCase().replace(/\s+/g, '-')}">${rec.match}</span>
        </div>
      `).join('');
    }

    // Render suggestions
    const suggestionsSection = document.getElementById('clickbait-suggestions');
    const suggestionsListEl = document.getElementById('clickbait-suggestions-list');
    if (suggestionsSection && suggestionsListEl && data.suggestions) {
      if (data.suggestions.length > 0) {
        suggestionsListEl.innerHTML = data.suggestions.map(s => `
          <li class="suggestion-item">
            <span class="suggestion-icon">${s.icon}</span>
            <span class="suggestion-text">${this.escapeHtml(s.action)}</span>
            <span class="suggestion-effect">${this.escapeHtml(s.effect)}</span>
          </li>
        `).join('');
        suggestionsSection.classList.remove('hidden');
      } else {
        suggestionsSection.classList.add('hidden');
      }
    }
  }

  // ============================================
  // SMART EMOJI PICKER
  // ============================================

  async fetchEmojiSuggestions(title) {
    const section = document.getElementById('emoji-picker-section');
    if (!section) return;

    try {
      const res = await fetch('/api/emoji-suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title })
      });

      const data = await res.json();

      if (data.error) {
        section.classList.add('hidden');
        return;
      }

      this.renderEmojiSuggestions(data);
      section.classList.remove('hidden');

    } catch (e) {
      console.error('Emoji suggestions fetch failed:', e);
      section.classList.add('hidden');
    }
  }

  renderEmojiSuggestions(data) {
    const section = document.getElementById('emoji-picker-section');
    if (!section || !data) return;

    // Render main suggestions grid (top recommended emojis)
    const suggestionsGrid = document.getElementById('emoji-suggestions');
    if (suggestionsGrid && data.topPicks) {
      suggestionsGrid.innerHTML = data.topPicks.map((pick, idx) => `
        <div class="emoji-suggestion ${idx === 0 ? 'recommended' : ''}" 
             data-emoji="${pick.emoji}" 
             title="${this.escapeHtml(pick.reason)}">
          <span class="emoji-char">${pick.emoji}</span>
          <span class="emoji-label">${this.escapeHtml(pick.label)}</span>
          ${pick.match ? `<span class="emoji-match">${pick.match}% match</span>` : ''}
        </div>
      `).join('');

      // Add click handlers
      suggestionsGrid.querySelectorAll('.emoji-suggestion').forEach(el => {
        el.addEventListener('click', () => this.insertEmoji(el.dataset.emoji));
      });
    }

    // Render category-specific emojis
    const topicEl = document.getElementById('emoji-topic');
    const toneEl = document.getElementById('emoji-tone');
    const trendingEl = document.getElementById('emoji-trending');

    if (topicEl && data.byCategory?.topic) {
      topicEl.innerHTML = data.byCategory.topic.map(e => 
        `<button class="category-emoji" data-emoji="${e}" title="Add ${e}">${e}</button>`
      ).join('');
      topicEl.querySelectorAll('.category-emoji').forEach(btn => {
        btn.addEventListener('click', () => this.insertEmoji(btn.dataset.emoji));
      });
    }

    if (toneEl && data.byCategory?.tone) {
      toneEl.innerHTML = data.byCategory.tone.map(e => 
        `<button class="category-emoji" data-emoji="${e}" title="Add ${e}">${e}</button>`
      ).join('');
      toneEl.querySelectorAll('.category-emoji').forEach(btn => {
        btn.addEventListener('click', () => this.insertEmoji(btn.dataset.emoji));
      });
    }

    if (trendingEl && data.byCategory?.trending) {
      trendingEl.innerHTML = data.byCategory.trending.map(e => 
        `<button class="category-emoji" data-emoji="${e}" title="Add ${e}">${e}</button>`
      ).join('');
      trendingEl.querySelectorAll('.category-emoji').forEach(btn => {
        btn.addEventListener('click', () => this.insertEmoji(btn.dataset.emoji));
      });
    }

    // Update tip text if provided
    const tipText = document.getElementById('emoji-tip-text');
    if (tipText && data.tip) {
      tipText.textContent = data.tip;
    }

    // Setup insert position buttons
    this.setupEmojiInsertButtons();
  }

  setupEmojiInsertButtons() {
    const buttons = document.querySelectorAll('.emoji-insert-btn');
    buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        buttons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.emojiInsertPosition = btn.dataset.position;
      });
    });
  }

  insertEmoji(emoji) {
    const input = document.getElementById('title-input');
    if (!input) return;

    const position = this.emojiInsertPosition || 'start';
    let currentTitle = input.value.trim();

    // Remove existing emojis at start/end if replacing
    const emojiRegex = /^[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]\s*|\s*[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]$/gu;
    
    if (position === 'start') {
      // Remove leading emoji if exists, then add new one
      currentTitle = currentTitle.replace(/^[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]\s*/u, '');
      input.value = `${emoji} ${currentTitle}`;
    } else if (position === 'end') {
      // Remove trailing emoji if exists, then add new one
      currentTitle = currentTitle.replace(/\s*[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]$/u, '');
      input.value = `${currentTitle} ${emoji}`;
    } else if (position === 'both') {
      // Remove both, then add
      currentTitle = currentTitle.replace(/^[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]\s*/u, '');
      currentTitle = currentTitle.replace(/\s*[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]$/u, '');
      input.value = `${emoji} ${currentTitle} ${emoji}`;
    }

    // Trigger input event to update char count and other reactive elements
    input.dispatchEvent(new Event('input', { bubbles: true }));
    
    this.toast(`Added ${emoji} to title`, 'success');
    
    // Update health indicator
    this.updateTitleHealth?.();
    
    // Update YouTube preview
    this.updateYouTubePreview?.();
  }

  // ============================================
  // YOUTUBE SHORTS OPTIMIZER
  // ============================================

  async fetchShortsOptimize(title) {
    const section = document.getElementById('shorts-section');
    if (!section) return;

    try {
      const res = await fetch('/api/shorts-optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title })
      });

      const data = await res.json();

      if (data.error) {
        section.classList.add('hidden');
        return;
      }

      this.renderShortsOptimize(data);
      this.storeAnalysisResult('shortsOptimize', data);
      section.classList.remove('hidden');

    } catch (e) {
      console.error('Shorts optimize fetch failed:', e);
      section.classList.add('hidden');
    }
  }

  renderShortsOptimize(data) {
    const section = document.getElementById('shorts-section');
    if (!section || !data) return;

    // Update score card
    const gradeEl = document.getElementById('shorts-grade');
    const scoreEl = document.getElementById('shorts-score');
    const verdictEl = document.getElementById('shorts-verdict');

    if (gradeEl) {
      gradeEl.textContent = data.grade;
      gradeEl.style.textShadow = `0 2px 8px ${data.gradeColor}`;
    }
    if (scoreEl) scoreEl.textContent = data.score;
    if (verdictEl) verdictEl.textContent = data.verdict;

    // Update quick stats
    const charCountEl = document.getElementById('shorts-char-count');
    const lengthHintEl = document.getElementById('shorts-length-hint');
    const hashtagCountEl = document.getElementById('shorts-hashtag-count');
    const hookStatusEl = document.getElementById('shorts-hook-status');
    const scrollStopEl = document.getElementById('shorts-scroll-stop');

    if (charCountEl) charCountEl.textContent = data.charCount;
    if (lengthHintEl) {
      if (data.charCount <= 40) {
        lengthHintEl.textContent = '✓ Perfect';
        lengthHintEl.style.color = '#10b981';
      } else if (data.charCount <= 55) {
        lengthHintEl.textContent = '✓ Good';
        lengthHintEl.style.color = '#84cc16';
      } else if (data.charCount <= 70) {
        lengthHintEl.textContent = '⚠ Long';
        lengthHintEl.style.color = '#f59e0b';
      } else {
        lengthHintEl.textContent = '✗ Too long';
        lengthHintEl.style.color = '#ef4444';
      }
    }
    if (hashtagCountEl) hashtagCountEl.textContent = data.hashtags?.found?.length || 0;
    
    // Hook status - check if any factor mentions hook
    const hasHook = data.factors.some(f => f.factor.toLowerCase().includes('hook') && f.impact > 0);
    if (hookStatusEl) {
      hookStatusEl.textContent = hasHook ? '✓ Yes' : '✗ None';
      hookStatusEl.style.color = hasHook ? '#10b981' : '#ef4444';
    }
    
    if (scrollStopEl) {
      const potential = data.comparison?.scrollStopPotential || 'Low';
      scrollStopEl.textContent = potential;
      scrollStopEl.className = 'shorts-stat-value ' + potential.toLowerCase();
    }

    // Render factors
    const factorsEl = document.getElementById('shorts-factors');
    if (factorsEl && data.factors) {
      if (data.factors.length > 0) {
        factorsEl.innerHTML = data.factors.map(f => `
          <div class="shorts-factor ${f.impact > 0 ? 'positive' : 'negative'}">
            <span class="shorts-factor-icon">${f.icon}</span>
            <div class="shorts-factor-content">
              <span class="shorts-factor-name">${this.escapeHtml(f.factor)}</span>
              <span class="shorts-factor-desc">${this.escapeHtml(f.desc)}</span>
            </div>
            <span class="shorts-factor-impact ${f.impact > 0 ? 'positive' : 'negative'}">
              ${f.impact > 0 ? '+' : ''}${f.impact}
            </span>
          </div>
        `).join('');
      } else {
        factorsEl.innerHTML = '<div class="factor-empty">No specific factors detected</div>';
      }
    }

    // Render found hashtags
    const foundHashtagsEl = document.getElementById('shorts-found-hashtags');
    if (foundHashtagsEl && data.hashtags) {
      if (data.hashtags.found && data.hashtags.found.length > 0) {
        foundHashtagsEl.innerHTML = data.hashtags.found.map(h => {
          const isShorts = h.toLowerCase() === '#shorts' || h.toLowerCase() === '#short';
          return `<span class="hashtag-chip found ${isShorts ? 'shorts-tag' : ''}">${this.escapeHtml(h)}</span>`;
        }).join('');
      } else {
        foundHashtagsEl.innerHTML = '<span class="hashtag-chip" style="opacity: 0.5">None found</span>';
      }
    }

    // Render suggested hashtags (clickable)
    const suggestedHashtagsEl = document.getElementById('shorts-suggested-hashtags');
    if (suggestedHashtagsEl && data.hashtags?.suggested) {
      suggestedHashtagsEl.innerHTML = data.hashtags.suggested.map(h => {
        const isShorts = h.toLowerCase() === '#shorts';
        return `<span class="hashtag-chip clickable ${isShorts ? 'shorts-tag' : ''}" data-hashtag="${this.escapeHtml(h)}">${this.escapeHtml(h)}</span>`;
      }).join('');
      
      // Add click handlers for suggested hashtags
      suggestedHashtagsEl.querySelectorAll('.hashtag-chip.clickable').forEach(chip => {
        chip.addEventListener('click', () => {
          const hashtag = chip.dataset.hashtag;
          const input = document.getElementById('title-input');
          if (input && hashtag) {
            const currentValue = input.value.trim();
            if (!currentValue.toLowerCase().includes(hashtag.toLowerCase())) {
              input.value = currentValue + ' ' + hashtag;
              input.dispatchEvent(new Event('input'));
            }
          }
        });
      });
    }

    // Render optimized versions
    const versionsSection = document.getElementById('shorts-optimized-versions');
    const versionsListEl = document.getElementById('shorts-versions-list');
    if (versionsSection && versionsListEl && data.optimizedVersions) {
      if (data.optimizedVersions.length > 0) {
        versionsListEl.innerHTML = data.optimizedVersions.map(v => `
          <div class="shorts-version" data-version="${this.escapeHtml(v.version)}">
            <span class="shorts-version-icon">${v.icon}</span>
            <div class="shorts-version-content">
              <span class="shorts-version-text">${this.escapeHtml(v.version)}</span>
              <span class="shorts-version-change">
                <span class="shorts-version-arrow">→</span> ${this.escapeHtml(v.change)}
              </span>
            </div>
          </div>
        `).join('');
        
        // Add click handlers to use versions
        versionsListEl.querySelectorAll('.shorts-version').forEach(ver => {
          ver.addEventListener('click', () => {
            const input = document.getElementById('title-input');
            if (input) {
              input.value = ver.dataset.version;
              input.dispatchEvent(new Event('input'));
            }
          });
        });
        
        versionsSection.classList.remove('hidden');
      } else {
        versionsSection.classList.add('hidden');
      }
    }

    // Render suggestions
    const suggestionsSection = document.getElementById('shorts-suggestions');
    const suggestionsListEl = document.getElementById('shorts-suggestions-list');
    if (suggestionsSection && suggestionsListEl && data.suggestions) {
      if (data.suggestions.length > 0) {
        suggestionsListEl.innerHTML = data.suggestions.map(s => `
          <li class="suggestion-item ${s.type}">
            <span class="suggestion-icon">${s.icon}</span>
            <span class="suggestion-text">${this.escapeHtml(s.text)}</span>
          </li>
        `).join('');
        suggestionsSection.classList.remove('hidden');
      } else {
        suggestionsSection.classList.add('hidden');
      }
    }

    // Render patterns
    const patternsSection = document.getElementById('shorts-patterns-section');
    const patternsListEl = document.getElementById('shorts-patterns-list');
    if (patternsSection && patternsListEl && data.patterns) {
      if (data.patterns.length > 0) {
        patternsListEl.innerHTML = data.patterns.map(p => 
          `<span class="shorts-pattern-tag">${this.escapeHtml(p)}</span>`
        ).join('');
        patternsSection.classList.remove('hidden');
      } else {
        patternsSection.classList.add('hidden');
      }
    }
  }

  // ============================================
  // SEASONALITY & TIMING ADVISOR
  // ============================================

  async fetchSeasonality(title) {
    const section = document.getElementById('seasonality-section');
    if (!section) return;

    try {
      const res = await fetch('/api/seasonality', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title })
      });

      const data = await res.json();

      if (data.error) {
        section.classList.add('hidden');
        return;
      }

      this.renderSeasonality(data);
      this.storeAnalysisResult('seasonality', data);
      section.classList.remove('hidden');

    } catch (e) {
      console.error('Seasonality fetch failed:', e);
      section.classList.add('hidden');
    }
  }

  renderSeasonality(data) {
    const section = document.getElementById('seasonality-section');
    if (!section || !data) return;

    // Update timing status card
    const statusIcon = document.getElementById('seasonality-status-icon');
    const statusText = document.getElementById('seasonality-status-text');
    const scoreEl = document.getElementById('seasonality-score');
    const seasonEl = document.getElementById('current-season');

    if (statusIcon) statusIcon.textContent = data.timing?.icon || '📅';
    if (statusText) statusText.textContent = data.timing?.message || 'No timing analysis available';
    if (scoreEl) {
      scoreEl.textContent = data.seasonalScore || 50;
      const scoreColor = data.seasonalScore >= 70 ? '#10b981' : data.seasonalScore >= 50 ? '#f59e0b' : '#ef4444';
      scoreEl.style.color = scoreColor;
    }
    if (seasonEl) seasonEl.textContent = `Season: ${data.context?.currentSeason || 'Unknown'}`;

    // Render detected themes
    const themesContainer = document.getElementById('seasonality-themes');
    if (themesContainer) {
      if (data.detectedThemes && data.detectedThemes.length > 0) {
        themesContainer.innerHTML = data.detectedThemes.map(theme => `
          <div class="seasonality-theme ${theme.status.includes('Perfect') ? 'optimal' : theme.status.includes('Early') ? 'early' : 'evergreen'}">
            <div class="theme-header">
              <span class="theme-name">${theme.emojis?.[0] || '📅'} ${this.escapeHtml(theme.theme)}</span>
              <span class="theme-status">${theme.status}</span>
            </div>
            <p class="theme-message">${this.escapeHtml(theme.message)}</p>
            ${theme.keywords?.length > 0 ? `
              <div class="theme-keywords">
                ${theme.keywords.map(kw => `<span class="keyword-chip">${this.escapeHtml(kw)}</span>`).join('')}
              </div>
            ` : ''}
          </div>
        `).join('');
        themesContainer.classList.remove('hidden');
      } else {
        themesContainer.innerHTML = `
          <div class="seasonality-theme neutral">
            <div class="theme-header">
              <span class="theme-name">➖ No seasonal themes detected</span>
            </div>
            <p class="theme-message">This title appears to be evergreen or non-seasonal content.</p>
          </div>
        `;
        themesContainer.classList.remove('hidden');
      }
    }

    // Render warnings
    const warningsContainer = document.getElementById('seasonality-warnings');
    if (warningsContainer) {
      if (data.warnings && data.warnings.length > 0) {
        warningsContainer.innerHTML = `
          <h4 class="warnings-header">⚠️ Timing Warnings</h4>
          ${data.warnings.map(w => `
            <div class="seasonality-warning ${w.type}">
              <span class="warning-icon">${w.icon}</span>
              <div class="warning-content">
                <span class="warning-theme">${this.escapeHtml(w.theme)}</span>
                <span class="warning-message">${this.escapeHtml(w.message)}</span>
                ${w.suggestion ? `<span class="warning-suggestion">💡 ${this.escapeHtml(w.suggestion)}</span>` : ''}
              </div>
            </div>
          `).join('')}
        `;
        warningsContainer.classList.remove('hidden');
      } else {
        warningsContainer.classList.add('hidden');
      }
    }

    // Render opportunities
    const opportunitiesContainer = document.getElementById('seasonality-opportunities');
    if (opportunitiesContainer) {
      if (data.opportunities && data.opportunities.length > 0) {
        opportunitiesContainer.innerHTML = `
          <h4 class="opportunities-header">🎯 Upcoming Opportunities</h4>
          <div class="opportunities-grid">
            ${data.opportunities.map(o => `
              <div class="opportunity-card ${o.urgency}">
                <div class="opportunity-icon">${o.icon}</div>
                <div class="opportunity-info">
                  <span class="opportunity-name">${this.escapeHtml(o.event)}</span>
                  <span class="opportunity-timing">${o.daysUntil} days away</span>
                </div>
                <div class="opportunity-keywords" title="Suggested keywords">
                  ${o.keywords?.slice(0, 3).map(kw => `<span class="opp-keyword">${this.escapeHtml(kw)}</span>`).join('')}
                </div>
              </div>
            `).join('')}
          </div>
        `;
        opportunitiesContainer.classList.remove('hidden');
      } else {
        opportunitiesContainer.classList.add('hidden');
      }
    }

    // Render keyword suggestions
    const keywordsContainer = document.getElementById('seasonality-keywords');
    if (keywordsContainer) {
      if (data.keywords && data.keywords.length > 0) {
        keywordsContainer.innerHTML = `
          <h4 class="keywords-header">🔑 Trending Keywords Now</h4>
          <div class="keywords-cloud">
            ${data.keywords.map(kw => `
              <button class="seasonal-keyword" data-keyword="${this.escapeHtml(kw)}">${this.escapeHtml(kw)}</button>
            `).join('')}
          </div>
        `;
        // Add click handlers to insert keywords
        keywordsContainer.querySelectorAll('.seasonal-keyword').forEach(btn => {
          btn.addEventListener('click', () => {
            const keyword = btn.dataset.keyword;
            const input = document.getElementById('title-input');
            if (input && keyword) {
              const current = input.value.trim();
              if (!current.toLowerCase().includes(keyword.toLowerCase())) {
                input.value = current + ' ' + keyword;
                input.dispatchEvent(new Event('input'));
                this.toast(`Added "${keyword}" to title`, 'success');
              } else {
                this.toast(`"${keyword}" already in title`, 'info');
              }
            }
          });
        });
        keywordsContainer.classList.remove('hidden');
      } else {
        keywordsContainer.classList.add('hidden');
      }
    }

    // Render what's active now
    const activeNowEl = document.getElementById('active-now');
    if (activeNowEl && data.context?.activeNow) {
      if (data.context.activeNow.length > 0) {
        activeNowEl.innerHTML = `
          <span class="active-label">🔥 Hot right now:</span>
          ${data.context.activeNow.map(e => `<span class="active-event">${this.escapeHtml(e)}</span>`).join('')}
        `;
        activeNowEl.classList.remove('hidden');
      } else {
        activeNowEl.classList.add('hidden');
      }
    }
  }

  // ============================================
  // TITLE MARKET SCOUT
  // ============================================

  async scoutMarket() {
    const titleInput = document.getElementById('score-input');
    const title = titleInput?.value?.trim();
    
    if (!title || title.length < 5) {
      this.toast('Enter a title (5+ characters) to scout the market', 'warning');
      if (titleInput) titleInput.focus();
      return;
    }
    
    const section = document.getElementById('market-scout-section');
    const resultsEl = document.getElementById('market-scout-results');
    const loadingEl = document.getElementById('market-scout-loading');
    const errorEl = document.getElementById('market-scout-error');
    
    if (!section) return;
    
    // Show section and loading state
    section.classList.remove('hidden');
    this.scrollToSection('market-scout-section');
    
    if (resultsEl) resultsEl.classList.add('hidden');
    if (errorEl) errorEl.classList.add('hidden');
    if (loadingEl) loadingEl.classList.remove('hidden');
    
    try {
      const res = await fetch(`/api/market-scout?title=${encodeURIComponent(title)}`);
      const data = await res.json();
      
      if (loadingEl) loadingEl.classList.add('hidden');
      
      if (data.error) {
        if (errorEl) {
          document.getElementById('market-scout-error-msg').textContent = data.error;
          errorEl.classList.remove('hidden');
        }
        return;
      }
      
      this.renderMarketScoutResults(data);
      if (resultsEl) resultsEl.classList.remove('hidden');
      
      // Track achievement
      if (window.achievementTracker) {
        window.achievementTracker.trackMarketScout();
      }
      
    } catch (e) {
      console.error('Market scout error:', e);
      if (loadingEl) loadingEl.classList.add('hidden');
      if (errorEl) {
        document.getElementById('market-scout-error-msg').textContent = 'Failed to scout market: ' + e.message;
        errorEl.classList.remove('hidden');
      }
    }
  }
  
  renderMarketScoutResults(data) {
    if (!data) return;
    
    // Update saturation meter
    const fillEl = document.getElementById('saturation-fill');
    const saturationLevel = document.getElementById('saturation-level');
    const opportunityLevel = document.getElementById('opportunity-level');
    
    if (fillEl) {
      const satScore = data.saturationScore || 0;
      fillEl.style.left = `calc(${satScore}% - 2px)`;
    }
    
    if (saturationLevel) {
      saturationLevel.textContent = data.saturation?.replace('-', ' ') || 'Unknown';
      saturationLevel.className = 'saturation-badge ' + (data.saturation || 'medium');
    }
    
    if (opportunityLevel) {
      opportunityLevel.textContent = data.opportunity?.replace('-', ' ') || 'Unknown';
    }
    
    // Update metrics
    const metrics = data.metrics || {};
    document.getElementById('metric-competitors').textContent = metrics.competitorCount || 0;
    document.getElementById('metric-avg-views').textContent = this.formatViews(metrics.avgViews || 0);
    document.getElementById('metric-top-views').textContent = this.formatViews(metrics.maxViews || 0);
    document.getElementById('metric-similar').textContent = metrics.highSimilarityCount || 0;
    
    // Render insights
    const insightsEl = document.getElementById('scout-insights');
    if (insightsEl && data.analysis?.insights) {
      insightsEl.innerHTML = data.analysis.insights.map(insight => `
        <div class="insight-item">${this.escapeHtml(insight)}</div>
      `).join('');
    }
    
    // Render differentiators
    const diffListEl = document.getElementById('differentiator-list');
    if (diffListEl && data.analysis?.differentiators) {
      diffListEl.innerHTML = data.analysis.differentiators.map(diff => `
        <div class="differentiator-item">
          <span class="differentiator-type">${this.escapeHtml(diff.type)}</span>
          <span class="differentiator-text">${this.escapeHtml(diff.text)}</span>
          <span class="differentiator-example" title="${this.escapeHtml(diff.example)}">"${this.escapeHtml(diff.example.substring(0, 40))}${diff.example.length > 40 ? '...' : ''}"</span>
          <button class="btn-small" onclick="window.app.useTitleFromScout('${this.escapeHtml(diff.example.replace(/'/g, "\\'"))}')" title="Use this title">Use</button>
        </div>
      `).join('');
    }
    
    // Render recommendations
    const recsListEl = document.getElementById('recommendations-list');
    if (recsListEl && data.analysis?.recommendations) {
      recsListEl.innerHTML = data.analysis.recommendations.map(rec => `
        <li>${this.escapeHtml(rec)}</li>
      `).join('');
    }
    
    // Render competitors
    const competitorsListEl = document.getElementById('competitors-list');
    const competitorCountEl = document.getElementById('competitor-count');
    
    if (competitorCountEl) {
      competitorCountEl.textContent = `(${data.competitors?.length || 0})`;
    }
    
    if (competitorsListEl && data.competitors) {
      competitorsListEl.innerHTML = data.competitors.map(comp => {
        const similarityClass = comp.similarity >= 60 ? 'high' : comp.similarity >= 40 ? 'medium' : 'low';
        return `
          <div class="competitor-card">
            <img class="competitor-thumb" src="${comp.thumbnail || ''}" alt="" loading="lazy">
            <div class="competitor-info">
              <div class="competitor-title" title="${this.escapeHtml(comp.title)}">${this.escapeHtml(comp.title)}</div>
              <div class="competitor-meta">
                <span class="competitor-channel">${this.escapeHtml(comp.channelTitle)}</span>
                <span class="competitor-views">${this.formatViews(comp.views)} views</span>
              </div>
            </div>
            <div class="competitor-stats">
              <span class="similarity-badge ${similarityClass}" title="Title similarity">${comp.similarity}% similar</span>
            </div>
            <div class="competitor-actions">
              <button class="btn-icon-small" onclick="window.app.useTitleFromScout('${this.escapeHtml(comp.title.replace(/'/g, "\\'"))}')" title="Use this title">✨</button>
              <button class="btn-icon-small" onclick="window.app.copyToClipboard('${this.escapeHtml(comp.title.replace(/'/g, "\\'"))}')" title="Copy title">📋</button>
              <a class="btn-icon-small" href="https://youtube.com/watch?v=${comp.id}" target="_blank" title="Watch video">▶️</a>
            </div>
          </div>
        `;
      }).join('');
    }
  }
  
  useTitleFromScout(title) {
    const input = document.getElementById('score-input');
    if (input) {
      input.value = title;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      this.toast('Title loaded — click Score to analyze', 'success');
      input.focus();
      this.scrollToSection('score-input');
    }
  }

  // ============================================
  // MULTI-PLATFORM TITLE ADAPTOR
  // ============================================

  async fetchPlatformAdapt(title) {
    const section = document.getElementById('platform-adaptor-section');
    if (!section) return;

    try {
      const res = await fetch('/api/platform-adapt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title })
      });

      const data = await res.json();

      if (data.error) {
        section.classList.add('hidden');
        return;
      }

      this.renderPlatformAdapt(data);
      this.storeAnalysisResult('platformAdapt', data);
      section.classList.remove('hidden');

    } catch (e) {
      console.error('Platform adapt fetch failed:', e);
      section.classList.add('hidden');
    }
  }

  renderPlatformAdapt(data) {
    const section = document.getElementById('platform-adaptor-section');
    if (!section || !data || !data.platforms) return;

    // Update best fit
    const bestFitEl = document.getElementById('best-fit-platform');
    if (bestFitEl && data.summary?.bestFit) {
      const bestPlatform = data.platforms[data.summary.bestFit];
      if (bestPlatform) {
        bestFitEl.textContent = `${bestPlatform.icon} ${bestPlatform.platformName} (${bestPlatform.score}/100)`;
      }
    }

    // Render each platform card
    const platforms = ['tiktok', 'instagram', 'twitter', 'linkedin', 'facebook'];
    
    platforms.forEach(platform => {
      const platformData = data.platforms[platform];
      if (!platformData) return;

      // Update score badge
      const scoreEl = document.getElementById(`${platform}-score`);
      if (scoreEl) {
        scoreEl.textContent = `${platformData.score}/100`;
        scoreEl.className = 'platform-score-badge';
        if (platformData.score >= 85) scoreEl.classList.add('excellent');
        else if (platformData.score >= 70) scoreEl.classList.add('good');
        else if (platformData.score >= 55) scoreEl.classList.add('fair');
        else scoreEl.classList.add('needs-work');
      }

      // Update adapted title
      const adaptedEl = document.getElementById(`${platform}-adapted`);
      if (adaptedEl) {
        adaptedEl.textContent = platformData.adapted;
      }

      // Update char count
      const charsEl = document.getElementById(`${platform}-chars`);
      if (charsEl) {
        charsEl.textContent = platformData.charCount;
        const parent = charsEl.parentElement;
        if (parent) {
          parent.style.color = platformData.isWithinOptimal ? 'var(--text-muted)' : '#f59e0b';
        }
      }

      // Render changes
      const changesEl = document.getElementById(`${platform}-changes`);
      if (changesEl && platformData.changes && platformData.changes.length > 0) {
        changesEl.innerHTML = platformData.changes.map(c => `
          <div class="platform-change" data-type="${c.type}">
            <span class="platform-change-icon">${c.type === 'suggestion' ? '💡' : c.type === 'removed' ? '🗑️' : c.type === 'shortened' ? '✂️' : '🔄'}</span>
            <span>${this.escapeHtml(c.detail)}</span>
          </div>
        `).join('');
        changesEl.classList.remove('hidden');
      } else if (changesEl) {
        changesEl.classList.add('hidden');
      }

      // Render variations
      const variationsEl = document.getElementById(`${platform}-variations`);
      if (variationsEl && platformData.variations && platformData.variations.length > 0) {
        const listEl = variationsEl.querySelector('.variations-list');
        if (listEl) {
          listEl.innerHTML = platformData.variations.map(v => `
            <div class="platform-variation" data-text="${this.escapeHtml(v.text)}">
              <div>${this.escapeHtml(v.text)}</div>
              <div class="platform-variation-reason">${this.escapeHtml(v.reason)}</div>
            </div>
          `).join('');

          // Add click handlers for variations
          listEl.querySelectorAll('.platform-variation').forEach(varEl => {
            varEl.addEventListener('click', () => {
              const text = varEl.dataset.text;
              const input = document.getElementById('title-input');
              if (input && text) {
                input.value = text;
                input.dispatchEvent(new Event('input'));
                this.showToast('Applied variation!', 'success');
              }
            });
          });
        }
        variationsEl.classList.remove('hidden');
      } else if (variationsEl) {
        variationsEl.classList.add('hidden');
      }

      // Update hashtags if available
      const hashtagsEl = document.querySelector(`.platform-card[data-platform="${platform}"] .platform-hashtags`);
      if (hashtagsEl && platformData.suggestedHashtags && platformData.suggestedHashtags.length > 0) {
        const chipsHtml = platformData.suggestedHashtags.map(h => 
          `<span class="hashtag-chip small clickable" data-hashtag="${this.escapeHtml(h)}">${this.escapeHtml(h)}</span>`
        ).join('');
        hashtagsEl.innerHTML = `<span class="hashtags-label">Suggested:</span>${chipsHtml}`;
        
        // Add click handlers for hashtags
        hashtagsEl.querySelectorAll('.hashtag-chip.clickable').forEach(chip => {
          chip.addEventListener('click', () => {
            const hashtag = chip.dataset.hashtag;
            navigator.clipboard.writeText(hashtag).then(() => {
              this.showToast(`Copied ${hashtag}!`, 'success');
            });
          });
        });
      }
    });

    // Setup copy buttons
    section.querySelectorAll('.platform-copy-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const platform = btn.dataset.platform;
        const platformData = data.platforms[platform];
        if (platformData) {
          navigator.clipboard.writeText(platformData.adapted).then(() => {
            this.showToast(`Copied ${platformData.platformName} title!`, 'success');
            btn.textContent = '✓ Copied!';
            setTimeout(() => { btn.textContent = '📋 Copy'; }, 1500);
          });
        }
      });
    });
  }

  // ============================================
  // STYLE-AWARE TITLE ADVISOR
  // ============================================
  
  setupStyleAdvisor() {
    // Load channels when section becomes visible
    const loadBtn = document.getElementById('load-style-btn');
    const channelSelect = document.getElementById('style-channel-select');
    
    if (loadBtn) {
      loadBtn.addEventListener('click', () => this.loadSelectedChannelStyle());
    }
    
    // Auto-load style when channel changes
    if (channelSelect) {
      channelSelect.addEventListener('change', () => {
        const channelId = channelSelect.value;
        if (channelId) {
          this.loadSelectedChannelStyle();
        }
      });
    }
    
    // Load available channels
    this.loadStyleChannels();
  }
  
  async loadStyleChannels() {
    try {
      const res = await fetch('/api/style/channels');
      const data = await res.json();
      
      const select = document.getElementById('style-channel-select');
      if (!select) return;
      
      // Clear existing options except first
      select.innerHTML = '<option value="">Select a tracked channel...</option>';
      
      if (!data.channels || data.channels.length === 0) {
        const option = document.createElement('option');
        option.value = '';
        option.textContent = 'No channels tracked yet';
        option.disabled = true;
        select.appendChild(option);
        return;
      }
      
      data.channels.forEach(ch => {
        const option = document.createElement('option');
        option.value = ch.id;
        option.textContent = `${ch.name} (${ch.videoCount} videos)`;
        if (!ch.hasEnoughData) {
          option.textContent += ' - Need more videos';
          option.style.color = 'var(--text-secondary)';
        }
        select.appendChild(option);
      });
      
      // Store channels for later
      this.styleChannels = data.channels;
      
    } catch (e) {
      console.error('Failed to load style channels:', e);
    }
  }
  
  async loadSelectedChannelStyle() {
    const select = document.getElementById('style-channel-select');
    const channelId = select?.value;
    
    if (!channelId) {
      this.showToast('Please select a channel', 'error');
      return;
    }
    
    const btn = document.getElementById('load-style-btn');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Loading...';
    }
    
    try {
      const res = await fetch(`/api/style/${channelId}`);
      const data = await res.json();
      
      if (data.error) {
        throw new Error(data.error);
      }
      
      // Store the style profile
      this.currentStyleProfile = data.profile;
      this.currentStyleChannelId = channelId;
      this.currentStyleChannelName = data.channelName;
      
      // Show the content and hide empty state
      document.getElementById('style-advisor-content')?.classList.remove('hidden');
      document.getElementById('style-advisor-empty')?.classList.add('hidden');
      
      // Render the fingerprint
      this.renderStyleFingerprint(data.profile, data.channelName);
      
      // Update channel name in UI
      const nameEl = document.getElementById('style-channel-name');
      if (nameEl) nameEl.textContent = data.channelName + "'s";
      
      // If there's a title in the input, score it
      const titleInput = document.getElementById('title-input');
      const title = titleInput?.value?.trim();
      if (title) {
        this.fetchStyleMatch(title);
      }
      
      this.showToast(`Loaded style for ${data.channelName}`, 'success');
      
    } catch (e) {
      console.error('Failed to load style:', e);
      this.showToast(e.message || 'Failed to load style', 'error');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Load Style';
      }
    }
  }
  
  renderStyleFingerprint(profile, channelName) {
    // Update fingerprint stats
    document.getElementById('fp-avg-length').textContent = profile.avgLength + ' chars';
    document.getElementById('fp-questions').textContent = profile.patterns.questions + '%';
    document.getElementById('fp-numbers').textContent = profile.patterns.numbers + '%';
    document.getElementById('fp-emojis').textContent = profile.patterns.emojis + '%';
    document.getElementById('fp-brackets').textContent = profile.patterns.brackets + '%';
    document.getElementById('fp-howto').textContent = profile.patterns.howTo + '%';
    
    // Opening words
    const openerTags = Object.entries(profile.openingWords)
      .slice(0, 5)
      .map(([word, pct]) => `<span class="opener-tag">"${word}" <span class="tag-pct">${pct}%</span></span>`)
      .join('');
    document.getElementById('fp-openers').innerHTML = openerTags || '<span class="opener-tag">No clear pattern</span>';
    
    // Favorite words
    const wordTags = profile.favoriteWords
      .slice(0, 8)
      .map(fw => `<span class="word-tag">${fw.word} <span class="tag-pct">${fw.percentage}%</span></span>`)
      .join('');
    document.getElementById('fp-favorite-words').innerHTML = wordTags || '<span class="word-tag">No signature words</span>';
    
    // Tone bars
    document.getElementById('tone-energy-fill').style.width = profile.tone.energy + '%';
    document.getElementById('tone-formality-fill').style.width = profile.tone.formality + '%';
    document.getElementById('tone-clickbait-fill').style.width = profile.tone.clickbait + '%';
    document.getElementById('tone-curiosity-fill').style.width = profile.tone.curiosity + '%';
    
    // Show fingerprint
    document.getElementById('style-fingerprint')?.classList.remove('hidden');
  }
  
  async fetchStyleMatch(title) {
    if (!this.currentStyleChannelId || !title) {
      return;
    }
    
    try {
      const res = await fetch('/api/style/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          channelId: this.currentStyleChannelId
        })
      });
      
      const data = await res.json();
      
      if (!data.available) {
        return;
      }
      
      this.renderStyleMatch(data);
      
    } catch (e) {
      console.error('Style match failed:', e);
    }
  }
  
  renderStyleMatch(data) {
    // Update objective score
    document.getElementById('style-objective-score').textContent = data.objectiveScore;
    document.getElementById('style-objective-grade').textContent = data.objectiveGrade;
    
    // Update style match
    document.getElementById('style-match-emoji').textContent = data.styleMatch.emoji;
    document.getElementById('style-match-score').textContent = data.styleMatch.score;
    document.getElementById('style-match-level').textContent = data.styleMatch.level;
    
    // Update recommendation
    document.getElementById('style-recommendation-text').textContent = data.comparison.recommendation;
    
    // Render matches
    const matchesList = document.getElementById('style-matches-list');
    if (matchesList && data.styleMatch.matches) {
      if (data.styleMatch.matches.length > 0) {
        matchesList.innerHTML = data.styleMatch.matches.map(m => `
          <div class="match-item">
            <span class="match-factor">${this.escapeHtml(m.factor)}</span>
            <span class="match-impact">${m.impact}</span>
          </div>
        `).join('');
      } else {
        matchesList.innerHTML = '<div class="match-empty">No style matches detected</div>';
      }
    }
    
    // Render mismatches
    const mismatchesList = document.getElementById('style-mismatches-list');
    if (mismatchesList && data.styleMatch.mismatches) {
      if (data.styleMatch.mismatches.length > 0) {
        mismatchesList.innerHTML = data.styleMatch.mismatches.map(m => `
          <div class="match-item">
            <span class="match-factor">${this.escapeHtml(m.factor)}</span>
            <span class="match-impact">${m.impact}</span>
          </div>
        `).join('');
      } else {
        mismatchesList.innerHTML = '<div class="match-empty">No style differences</div>';
      }
    }
    
    // Render styled variations
    const variationsList = document.getElementById('styled-variations-list');
    if (variationsList && data.styledVariations) {
      if (data.styledVariations.length > 0) {
        variationsList.innerHTML = data.styledVariations.map(v => `
          <div class="styled-variation" onclick="app.useTitleInScorer('${this.escapeHtml(v.title)}')">
            <span class="variation-title">${this.escapeHtml(v.title)}</span>
            <span class="variation-reason">${this.escapeHtml(v.reason)}</span>
          </div>
        `).join('');
      } else {
        variationsList.innerHTML = '<div class="variation-empty">Title already matches creator style well</div>';
      }
    }
    
    // Show the details sections
    document.getElementById('style-match-details')?.classList.remove('hidden');
    document.getElementById('styled-variations')?.classList.remove('hidden');
  }
  
  useTitleInScorer(title) {
    const input = document.getElementById('title-input');
    if (input) {
      input.value = title;
      input.dispatchEvent(new Event('input'));
      this.scoreTitle();
    }
  }

  // ============================================
  // INTERACTIVE WORD SWAP TOOL
  // ============================================
  
  setupWordSwapTool() {
    // Close popup on click outside
    document.addEventListener('click', (e) => {
      const popup = document.getElementById('word-swap-popup');
      const isPopupClick = popup?.contains(e.target);
      const isWordClick = e.target.classList?.contains('swap-word');
      
      if (!isPopupClick && !isWordClick) {
        this.hideWordSwapPopup();
      }
    });
    
    // Close button
    document.getElementById('popup-close')?.addEventListener('click', () => {
      this.hideWordSwapPopup();
    });
    
    // Escape key to close
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.hideWordSwapPopup();
      }
    });
  }
  
  updateWordSwapDisplay(title) {
    const display = document.getElementById('word-swap-display');
    if (!display) return;
    
    if (!title || !title.trim()) {
      display.innerHTML = '<div class="word-swap-placeholder">Type a title above to enable word swapping</div>';
      return;
    }
    
    // Parse title into words while preserving emojis and punctuation
    const tokens = this.tokenizeTitle(title);
    
    display.innerHTML = tokens.map((token, idx) => {
      // Skip punctuation and very short tokens
      if (token.type === 'punctuation' || token.type === 'emoji') {
        return `<span class="swap-word emoji-word no-suggestions">${this.escapeHtml(token.text)}</span>`;
      }
      
      // Determine word type for styling hint
      const wordType = this.getWordType(token.text.toLowerCase());
      
      return `<span class="swap-word ${token.hasSuggestions ? 'has-suggestions' : ''}" 
                    data-index="${idx}" 
                    data-word="${this.escapeHtml(token.text)}"
                    data-type="${wordType}"
                    data-context="${idx === 0 ? 'start' : idx === tokens.length - 1 ? 'end' : 'middle'}">${this.escapeHtml(token.text)}</span>`;
    }).join(' ');
    
    // Add click handlers
    display.querySelectorAll('.swap-word:not(.no-suggestions)').forEach(el => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        this.showWordSwapPopup(el);
      });
    });
  }
  
  tokenizeTitle(title) {
    const tokens = [];
    const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu;
    
    // Split by spaces first
    const parts = title.split(/(\s+)/);
    
    for (const part of parts) {
      if (!part.trim()) continue;
      
      // Check if it's an emoji
      if (emojiRegex.test(part)) {
        tokens.push({ text: part, type: 'emoji', hasSuggestions: false });
      } 
      // Check if it's punctuation only
      else if (/^[^\w]+$/.test(part)) {
        tokens.push({ text: part, type: 'punctuation', hasSuggestions: false });
      }
      // It's a word (might have attached punctuation)
      else {
        // Extract leading/trailing punctuation
        const match = part.match(/^([^\w]*)(\w+)([^\w]*)$/);
        if (match) {
          if (match[1]) tokens.push({ text: match[1], type: 'punctuation', hasSuggestions: false });
          tokens.push({ text: match[2], type: 'word', hasSuggestions: true });
          if (match[3]) tokens.push({ text: match[3], type: 'punctuation', hasSuggestions: false });
        } else {
          tokens.push({ text: part, type: 'word', hasSuggestions: true });
        }
      }
    }
    
    return tokens;
  }
  
  getWordType(word) {
    const verbs = ['watch', 'learn', 'make', 'get', 'try', 'use', 'find', 'buy', 'start', 'stop', 'need', 'know', 'think', 'show', 'tell', 'help', 'change', 'fix', 'review', 'compare', 'explain', 'react', 'rank', 'see', 'discover', 'build', 'create'];
    const adjectives = ['good', 'bad', 'best', 'worst', 'new', 'old', 'big', 'small', 'fast', 'easy', 'hard', 'free', 'cheap', 'expensive', 'important', 'simple', 'different', 'secret', 'real', 'fake', 'amazing', 'beautiful', 'ugly', 'funny', 'scary', 'interesting', 'boring', 'ultimate', 'incredible', 'insane', 'perfect'];
    
    if (verbs.includes(word)) return 'verb';
    if (adjectives.includes(word)) return 'adjective';
    if (/^\d+$/.test(word)) return 'number';
    return 'noun';
  }
  
  async showWordSwapPopup(wordElement) {
    const popup = document.getElementById('word-swap-popup');
    const loading = document.getElementById('popup-loading');
    const suggestions = document.getElementById('popup-suggestions');
    const originalWordEl = document.getElementById('popup-original-word');
    
    if (!popup) return;
    
    const word = wordElement.dataset.word;
    const context = wordElement.dataset.context;
    const fullTitle = document.getElementById('title-input')?.value || '';
    
    // Update popup header
    originalWordEl.textContent = word;
    
    // Position popup near the word
    const rect = wordElement.getBoundingClientRect();
    const section = document.getElementById('word-swap-section');
    const sectionRect = section?.getBoundingClientRect();
    
    if (sectionRect) {
      popup.style.top = `${rect.bottom - sectionRect.top + 8}px`;
      popup.style.left = `${Math.max(0, rect.left - sectionRect.left - 100)}px`;
    }
    
    // Mark active word
    document.querySelectorAll('.swap-word.active').forEach(el => el.classList.remove('active'));
    wordElement.classList.add('active');
    
    // Show popup with loading state
    loading.classList.remove('hidden');
    suggestions.innerHTML = '';
    popup.classList.add('visible');
    
    try {
      const res = await fetch('/api/word-swap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ word, context, fullTitle })
      });
      
      const data = await res.json();
      loading.classList.add('hidden');
      
      if (data.suggestions && data.suggestions.length > 0) {
        suggestions.innerHTML = data.suggestions.map(s => {
          const previewTitle = this.previewWordSwap(fullTitle, word, s.word === '[remove]' ? '' : s.word);
          
          return `
            <div class="suggestion-item" 
                 data-new-word="${this.escapeHtml(s.word === '[remove]' ? '' : s.word)}"
                 data-old-word="${this.escapeHtml(word)}">
              <span class="suggestion-word">${s.word === '[remove]' ? '🗑️ Remove' : this.escapeHtml(s.word)}</span>
              <div class="suggestion-meta">
                <span class="suggestion-type ${s.type}">${s.type}</span>
              </div>
              <div class="swap-preview">${this.escapeHtml(previewTitle.substring(0, 60))}${previewTitle.length > 60 ? '...' : ''}</div>
            </div>
          `;
        }).join('');
        
        // Add click handlers for suggestions
        suggestions.querySelectorAll('.suggestion-item').forEach(item => {
          item.addEventListener('click', () => {
            this.applyWordSwap(item.dataset.oldWord, item.dataset.newWord);
          });
        });
      } else {
        suggestions.innerHTML = `
          <div class="popup-empty">
            <div class="popup-empty-icon">🤔</div>
            No suggestions for this word
          </div>
        `;
      }
      
    } catch (e) {
      console.error('Word swap error:', e);
      loading.classList.add('hidden');
      suggestions.innerHTML = `
        <div class="popup-empty">
          <div class="popup-empty-icon">⚠️</div>
          Failed to load suggestions
        </div>
      `;
    }
  }
  
  hideWordSwapPopup() {
    const popup = document.getElementById('word-swap-popup');
    popup?.classList.remove('visible');
    document.querySelectorAll('.swap-word.active').forEach(el => el.classList.remove('active'));
  }
  
  previewWordSwap(title, oldWord, newWord) {
    // Create a preview of what the title would look like
    const regex = new RegExp(`\\b${this.escapeRegex(oldWord)}\\b`, 'gi');
    return title.replace(regex, newWord).replace(/\s+/g, ' ').trim();
  }
  
  applyWordSwap(oldWord, newWord) {
    const titleInput = document.getElementById('title-input');
    if (!titleInput) return;
    
    const currentTitle = titleInput.value;
    const regex = new RegExp(`\\b${this.escapeRegex(oldWord)}\\b`, 'gi');
    const newTitle = currentTitle.replace(regex, newWord).replace(/\s+/g, ' ').trim();
    
    // Update the input
    titleInput.value = newTitle;
    titleInput.dispatchEvent(new Event('input'));
    
    // Hide popup
    this.hideWordSwapPopup();
    
    // Show toast
    if (newWord === '') {
      this.toast(`Removed "${oldWord}"`, 'success');
    } else {
      this.toast(`Swapped "${oldWord}" → "${newWord}"`, 'success');
    }
  }
  
  escapeRegex(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // ========================================

  async generateVariations() {
    const input = document.getElementById('title-input');
    const title = input.value.trim();
    
    if (!title) {
      alert('Enter a title or topic first!');
      return;
    }

    const btn = document.getElementById('generate-btn');
    btn.disabled = true;
    btn.textContent = 'Generating...';

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title })
      });
      
      const data = await res.json();
      
      if (data.error) {
        alert('Generation failed: ' + data.error);
        return;
      }

      this.renderVariations(data.variations);
      document.getElementById('variations-results').classList.remove('hidden');

    } catch (e) {
      console.error('Generation failed:', e);
      alert('Generation failed. Check console.');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Generate Variations';
    }
  }

  // Favorites with Folders (localStorage)
  loadFavorites() {
    try {
      const raw = localStorage.getItem('yta_favorites_v2');
      if (raw) {
        const data = JSON.parse(raw);
        this.favorites = data.titles || [];
        this.folders = data.folders || ['Uncategorized'];
      } else {
        // Migrate from old format
        const oldRaw = localStorage.getItem('yta_favorites');
        if (oldRaw) {
          const oldFavs = JSON.parse(oldRaw);
          this.favorites = oldFavs.map(title => ({
            title,
            folder: 'Uncategorized',
            addedAt: new Date().toISOString()
          }));
        } else {
          this.favorites = [];
        }
        this.folders = ['Uncategorized'];
      }
    } catch {
      this.favorites = [];
      this.folders = ['Uncategorized'];
    }
    this.currentSwipeFolder = 'all';
  }

  saveFavorites() {
    const data = {
      titles: this.favorites.slice(0, 100),
      folders: this.folders
    };
    localStorage.setItem('yta_favorites_v2', JSON.stringify(data));
    this.updateStatusBar();
  }

  // Swipe File with Folders
  setupSwipeFile() {
    document.getElementById('add-folder-btn')?.addEventListener('click', () => this.addFolder());
    document.getElementById('swipefile-folder-filter')?.addEventListener('change', (e) => {
      this.currentSwipeFolder = e.target.value;
      this.renderSwipeFile();
    });
    document.getElementById('swipefile-search')?.addEventListener('input', () => this.renderSwipeFile());
    
    // Pattern filter
    this.currentSwipePattern = 'all';
    document.getElementById('swipefile-pattern-filter')?.addEventListener('change', (e) => {
      this.currentSwipePattern = e.target.value;
      this.updatePatternStatsHighlight();
      this.renderSwipeFile();
    });
    
    // Toggle pattern stats panel
    document.getElementById('toggle-pattern-stats')?.addEventListener('click', () => {
      const grid = document.getElementById('pattern-stat-grid');
      const btn = document.getElementById('toggle-pattern-stats');
      if (grid && btn) {
        grid.classList.toggle('collapsed');
        btn.textContent = grid.classList.contains('collapsed') ? '▶' : '▼';
      }
    });
    
    // Bulk selection mode
    document.getElementById('toggle-bulk-select')?.addEventListener('click', () => this.toggleBulkSelectMode());
    document.getElementById('swipefile-select-all')?.addEventListener('change', (e) => this.selectAllSwipeItems(e.target.checked));
    document.getElementById('bulk-copy-btn')?.addEventListener('click', () => this.bulkCopySelected());
    document.getElementById('bulk-move-btn')?.addEventListener('click', () => this.bulkMoveSelected());
    document.getElementById('bulk-export-btn')?.addEventListener('click', () => this.bulkExportSelected());
    document.getElementById('bulk-delete-btn')?.addEventListener('click', () => this.bulkDeleteSelected());
    document.getElementById('bulk-cancel-btn')?.addEventListener('click', () => this.exitBulkSelectMode());
  }
  
  // Toggle bulk selection mode
  toggleBulkSelectMode() {
    this.bulkSelectMode = !this.bulkSelectMode;
    this.selectedSwipeItems.clear();
    
    const toolbar = document.getElementById('swipefile-bulk-toolbar');
    const toggleBtn = document.getElementById('toggle-bulk-select');
    
    if (this.bulkSelectMode) {
      toolbar?.classList.remove('hidden');
      if (toggleBtn) toggleBtn.textContent = '✕ Cancel';
    } else {
      toolbar?.classList.add('hidden');
      if (toggleBtn) toggleBtn.textContent = '☑️ Select';
    }
    
    this.updateBulkCount();
    this.renderSwipeFile();
  }
  
  // Exit bulk select mode
  exitBulkSelectMode() {
    this.bulkSelectMode = false;
    this.selectedSwipeItems.clear();
    
    const toolbar = document.getElementById('swipefile-bulk-toolbar');
    const toggleBtn = document.getElementById('toggle-bulk-select');
    
    toolbar?.classList.add('hidden');
    if (toggleBtn) toggleBtn.textContent = '☑️ Select';
    document.getElementById('swipefile-select-all').checked = false;
    
    this.updateBulkCount();
    this.renderSwipeFile();
  }
  
  // Update bulk selection count
  updateBulkCount() {
    const countEl = document.getElementById('bulk-selected-count');
    if (countEl) {
      countEl.textContent = this.selectedSwipeItems.size;
    }
    
    // Update select all checkbox state
    const selectAllCheckbox = document.getElementById('swipefile-select-all');
    if (selectAllCheckbox && this.favorites.length > 0) {
      selectAllCheckbox.checked = this.selectedSwipeItems.size === this.favorites.length;
      selectAllCheckbox.indeterminate = this.selectedSwipeItems.size > 0 && this.selectedSwipeItems.size < this.favorites.length;
    }
  }
  
  // Toggle individual item selection
  toggleSwipeItemSelection(index) {
    if (this.selectedSwipeItems.has(index)) {
      this.selectedSwipeItems.delete(index);
    } else {
      this.selectedSwipeItems.add(index);
    }
    this.updateBulkCount();
    
    // Update UI for this item
    const item = document.querySelector(`.swipefile-item[data-index="${index}"]`);
    if (item) {
      item.classList.toggle('selected', this.selectedSwipeItems.has(index));
      const checkbox = item.querySelector('.item-checkbox');
      if (checkbox) checkbox.checked = this.selectedSwipeItems.has(index);
    }
  }
  
  // Select/deselect all items
  selectAllSwipeItems(select) {
    this.selectedSwipeItems.clear();
    
    if (select) {
      // Get filtered items if filters are active
      let filtered = this.favorites;
      const searchQuery = document.getElementById('swipefile-search')?.value.toLowerCase() || '';
      
      if (this.currentSwipeFolder !== 'all') {
        filtered = filtered.filter(f => (f.folder || 'Uncategorized') === this.currentSwipeFolder);
      }
      if (searchQuery) {
        filtered = filtered.filter(f => 
          f.title.toLowerCase().includes(searchQuery) ||
          (f.notes && f.notes.toLowerCase().includes(searchQuery))
        );
      }
      if (this.currentSwipePattern && this.currentSwipePattern !== 'all') {
        filtered = filtered.filter(f => {
          const patterns = this.getSwipePatterns(f.title);
          return patterns.some(p => p.type === this.currentSwipePattern);
        });
      }
      
      // Select all filtered items by their original index
      filtered.forEach(item => {
        const idx = this.favorites.indexOf(item);
        if (idx !== -1) this.selectedSwipeItems.add(idx);
      });
    }
    
    this.updateBulkCount();
    this.renderSwipeFile();
  }
  
  // Bulk copy selected titles
  bulkCopySelected() {
    if (this.selectedSwipeItems.size === 0) {
      this.toast('No titles selected', 'error');
      return;
    }
    
    const titles = Array.from(this.selectedSwipeItems)
      .map(idx => this.favorites[idx]?.title)
      .filter(Boolean)
      .join('\n');
    
    navigator.clipboard.writeText(titles).then(() => {
      this.toast(`Copied ${this.selectedSwipeItems.size} titles to clipboard`, 'success');
    }).catch(() => {
      this.toast('Failed to copy', 'error');
    });
  }
  
  // Bulk move selected titles to folder
  bulkMoveSelected() {
    if (this.selectedSwipeItems.size === 0) {
      this.toast('No titles selected', 'error');
      return;
    }
    
    // Create modal
    const overlay = document.createElement('div');
    overlay.className = 'bulk-overlay';
    
    const modal = document.createElement('div');
    modal.className = 'bulk-move-modal';
    modal.innerHTML = `
      <h3>📁 Move ${this.selectedSwipeItems.size} titles to folder</h3>
      <select id="bulk-move-folder">
        ${this.folders.map(f => `<option value="${f}">${f}</option>`).join('')}
      </select>
      <div class="modal-actions">
        <button class="btn secondary" id="bulk-move-cancel">Cancel</button>
        <button class="btn primary" id="bulk-move-confirm">Move</button>
      </div>
    `;
    
    document.body.appendChild(overlay);
    document.body.appendChild(modal);
    
    // Handlers
    const close = () => {
      overlay.remove();
      modal.remove();
    };
    
    overlay.addEventListener('click', close);
    modal.querySelector('#bulk-move-cancel').addEventListener('click', close);
    modal.querySelector('#bulk-move-confirm').addEventListener('click', () => {
      const folder = modal.querySelector('#bulk-move-folder').value;
      
      Array.from(this.selectedSwipeItems).forEach(idx => {
        if (this.favorites[idx]) {
          this.favorites[idx].folder = folder;
        }
      });
      
      this.saveFavorites();
      this.toast(`Moved ${this.selectedSwipeItems.size} titles to ${folder}`, 'success');
      close();
      this.exitBulkSelectMode();
    });
  }
  
  // Bulk export selected titles
  bulkExportSelected() {
    if (this.selectedSwipeItems.size === 0) {
      this.toast('No titles selected', 'error');
      return;
    }
    
    const selectedItems = Array.from(this.selectedSwipeItems)
      .map(idx => this.favorites[idx])
      .filter(Boolean);
    
    // Group by folder
    const byFolder = {};
    selectedItems.forEach(item => {
      const folder = item.folder || 'Uncategorized';
      if (!byFolder[folder]) byFolder[folder] = [];
      byFolder[folder].push(item);
    });
    
    let text = '# Selected Titles Export\n\n';
    text += `*Exported ${new Date().toLocaleDateString()} — ${selectedItems.length} titles*\n\n`;
    
    Object.entries(byFolder).forEach(([folder, items]) => {
      text += `## ${folder}\n\n`;
      items.forEach(item => {
        text += `- ${item.title}`;
        if (item.notes) text += `\n  💭 ${item.notes}`;
        if (item.source) text += `\n  📍 Source: ${item.source}`;
        text += '\n';
      });
      text += '\n';
    });
    
    this.downloadFile(text, `selected-titles-${Date.now()}.md`, 'text/markdown');
    this.toast(`Exported ${selectedItems.length} titles`, 'success');
  }
  
  // Bulk delete selected titles
  bulkDeleteSelected() {
    if (this.selectedSwipeItems.size === 0) {
      this.toast('No titles selected', 'error');
      return;
    }
    
    if (!confirm(`Delete ${this.selectedSwipeItems.size} selected titles? This cannot be undone.`)) {
      return;
    }
    
    // Sort indices in descending order to delete from end first
    const sortedIndices = Array.from(this.selectedSwipeItems).sort((a, b) => b - a);
    
    sortedIndices.forEach(idx => {
      this.favorites.splice(idx, 1);
    });
    
    this.saveFavorites();
    this.toast(`Deleted ${sortedIndices.length} titles`, 'success');
    this.exitBulkSelectMode();
  }
  
  // Get patterns for a title (simplified version of getTitleBadges)
  getSwipePatterns(title) {
    const patterns = [];
    const lowerTitle = title.toLowerCase();
    
    // Check basic patterns
    const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u;
    if (emojiRegex.test(title)) patterns.push({ type: 'emoji', label: '😀 Emoji' });
    if (/\d/.test(title)) patterns.push({ type: 'number', label: '# Number' });
    if (title.includes('?')) patterns.push({ type: 'question', label: '? Question' });
    if (/\b[A-Z]{2,}\b/.test(title)) patterns.push({ type: 'caps', label: 'AA CAPS' });
    
    // Check viral patterns
    if (/^(how\s+to|how\s+i)\b/i.test(title)) patterns.push({ type: 'pattern-howto', label: '📚 How-To' });
    if (/^\d+\s+(things?|ways?|tips?|tricks?|reasons?|hacks?|mistakes?|secrets?)\b/i.test(title)) patterns.push({ type: 'pattern-listicle', label: '📋 Listicle' });
    if (/\bvs\.?\s*\b/i.test(title)) patterns.push({ type: 'pattern-vs', label: '⚔️ Vs' });
    if (/\b(storytime|story\s+time|my\s+story)\b/i.test(title)) patterns.push({ type: 'pattern-story', label: '📖 Story' });
    if (/\b(secret|hidden|unknown|nobody\s+(knows?|talks?))\b/i.test(title)) patterns.push({ type: 'pattern-secret', label: '🔮 Secret' });
    if (/\b(challenge|experiment|test(ed|ing)?)\b/i.test(title)) patterns.push({ type: 'pattern-challenge', label: '🧪 Challenge' });
    if (/\b(tutorial|guide|explained|breakdown)\b/i.test(title)) patterns.push({ type: 'pattern-tutorial', label: '🎓 Tutorial' });
    if (/\b(review|honest\s+(opinion|review)|verdict)\b/i.test(title)) patterns.push({ type: 'pattern-review', label: '⭐ Review' });
    if (/\b(warning|don'?t|stop|never)\b/i.test(title)) patterns.push({ type: 'pattern-warning', label: '⚠️ Warning' });
    if (/\b(truth|revealed|exposed|real\s+reason)\b/i.test(title)) patterns.push({ type: 'pattern-truth', label: '💡 Revealed' });
    
    return patterns;
  }
  
  // Calculate pattern distribution across swipe file
  getSwipePatternDistribution() {
    const distribution = {
      'emoji': { count: 0, label: '😀 Emoji' },
      'number': { count: 0, label: '🔢 Numbers' },
      'question': { count: 0, label: '❓ Question' },
      'caps': { count: 0, label: '🔠 CAPS' },
      'pattern-howto': { count: 0, label: '📚 How-To' },
      'pattern-listicle': { count: 0, label: '📋 Listicle' },
      'pattern-vs': { count: 0, label: '⚔️ Vs' },
      'pattern-story': { count: 0, label: '📖 Story' },
      'pattern-secret': { count: 0, label: '🔮 Secret' },
      'pattern-challenge': { count: 0, label: '🧪 Challenge' }
    };
    
    this.favorites.forEach(item => {
      const patterns = this.getSwipePatterns(item.title);
      patterns.forEach(p => {
        if (distribution[p.type]) {
          distribution[p.type].count++;
        }
      });
    });
    
    return distribution;
  }
  
  // Render pattern distribution stats
  renderPatternStats() {
    const grid = document.getElementById('pattern-stat-grid');
    if (!grid) return;
    
    const distribution = this.getSwipePatternDistribution();
    const total = this.favorites.length;
    
    grid.innerHTML = Object.entries(distribution)
      .filter(([type, data]) => data.count > 0 || type === 'pattern-howto' || type === 'pattern-listicle' || type === 'number' || type === 'question')
      .sort((a, b) => b[1].count - a[1].count)
      .map(([type, data]) => {
        const pct = total > 0 ? Math.round((data.count / total) * 100) : 0;
        const isActive = this.currentSwipePattern === type;
        return `
          <div class="pattern-stat-item ${isActive ? 'active' : ''}" data-pattern="${type}">
            <span class="pattern-stat-count">${data.count}</span>
            <span class="pattern-stat-label">${data.label}</span>
          </div>
        `;
      }).join('');
    
    // Add click handlers for filtering
    grid.querySelectorAll('.pattern-stat-item').forEach(item => {
      item.addEventListener('click', () => {
        const pattern = item.dataset.pattern;
        const select = document.getElementById('swipefile-pattern-filter');
        if (select) {
          select.value = this.currentSwipePattern === pattern ? 'all' : pattern;
          select.dispatchEvent(new Event('change'));
        }
      });
    });
  }
  
  updatePatternStatsHighlight() {
    const grid = document.getElementById('pattern-stat-grid');
    if (!grid) return;
    
    grid.querySelectorAll('.pattern-stat-item').forEach(item => {
      item.classList.toggle('active', item.dataset.pattern === this.currentSwipePattern);
    });
  }
  
  // Programmatic pattern filter setter (for Command Palette)
  setSwipePatternFilter(pattern) {
    this.currentSwipePattern = pattern;
    const select = document.getElementById('swipefile-pattern-filter');
    if (select) {
      select.value = pattern;
    }
    this.updatePatternStatsHighlight();
    this.renderSwipeFile();
    this.toast(pattern === 'all' ? 'Showing all patterns' : `Filtering by ${pattern.replace('pattern-', '')}`, 'info');
  }

  addFolder() {
    const name = prompt('New folder name:');
    if (!name || name.trim() === '') return;
    
    const folderName = name.trim();
    if (this.folders.includes(folderName)) {
      this.toast('Folder already exists', 'error');
      return;
    }
    
    this.folders.push(folderName);
    this.saveFavorites();
    this.renderSwipeFile();
    this.updateFolderDropdown();
    this.toast(`Folder "${folderName}" created`, 'success');
  }

  updateFolderDropdown() {
    const select = document.getElementById('swipefile-folder-filter');
    if (!select) return;
    
    select.innerHTML = `
      <option value="all">All Folders</option>
      ${this.folders.map(f => `<option value="${f}">${f}</option>`).join('')}
    `;
  }

  renderSwipeFile() {
    this.loadFavorites();
    const list = document.getElementById('swipefile-list');
    const foldersDiv = document.getElementById('swipefile-folders');
    const statsDiv = document.getElementById('swipefile-stats');
    const searchQuery = document.getElementById('swipefile-search')?.value.toLowerCase() || '';
    
    // Update folder dropdown
    this.updateFolderDropdown();
    
    // Render folder pills
    if (foldersDiv) {
      const folderCounts = {};
      this.favorites.forEach(f => {
        const folder = f.folder || 'Uncategorized';
        folderCounts[folder] = (folderCounts[folder] || 0) + 1;
      });
      
      foldersDiv.innerHTML = this.folders.map(folder => {
        const count = folderCounts[folder] || 0;
        const isActive = this.currentSwipeFolder === folder;
        return `
          <div class="folder-pill ${isActive ? 'active' : ''}" data-folder="${folder}">
            📁 ${folder}
            <span class="folder-count">${count}</span>
            ${folder !== 'Uncategorized' ? `<span class="delete-folder" data-folder="${folder}">×</span>` : ''}
          </div>
        `;
      }).join('');
      
      // Wire up folder clicks
      foldersDiv.querySelectorAll('.folder-pill').forEach(pill => {
        pill.addEventListener('click', (e) => {
          if (e.target.classList.contains('delete-folder')) return;
          this.currentSwipeFolder = pill.dataset.folder;
          this.renderSwipeFile();
        });
      });
      
      foldersDiv.querySelectorAll('.delete-folder').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const folder = btn.dataset.folder;
          if (!confirm(`Delete folder "${folder}"? Titles will move to Uncategorized.`)) return;
          
          // Move titles to Uncategorized
          this.favorites.forEach(f => {
            if (f.folder === folder) f.folder = 'Uncategorized';
          });
          this.folders = this.folders.filter(f => f !== folder);
          this.currentSwipeFolder = 'all';
          this.saveFavorites();
          this.renderSwipeFile();
          this.toast(`Folder deleted`, 'info');
        });
      });
    }
    
    // Filter titles
    let filtered = this.favorites;
    if (this.currentSwipeFolder !== 'all') {
      filtered = filtered.filter(f => (f.folder || 'Uncategorized') === this.currentSwipeFolder);
    }
    if (searchQuery) {
      filtered = filtered.filter(f => 
        f.title.toLowerCase().includes(searchQuery) ||
        (f.notes && f.notes.toLowerCase().includes(searchQuery)) ||
        (f.source && f.source.toLowerCase().includes(searchQuery))
      );
    }
    
    // Pattern filter
    if (this.currentSwipePattern && this.currentSwipePattern !== 'all') {
      filtered = filtered.filter(f => {
        const patterns = this.getSwipePatterns(f.title);
        return patterns.some(p => p.type === this.currentSwipePattern);
      });
    }
    
    // Update pattern stats
    this.renderPatternStats();
    
    // Update stats
    const filteringActive = this.currentSwipeFolder !== 'all' || searchQuery || (this.currentSwipePattern && this.currentSwipePattern !== 'all');
    if (statsDiv) {
      const filterText = filteringActive ? ` (showing ${filtered.length})` : '';
      statsDiv.innerHTML = `<span id="swipefile-count">${this.favorites.length}</span> titles saved across ${this.folders.length} folders${filterText}`;
    }
    
    if (filtered.length === 0) {
      list.innerHTML = '<div class="empty-state">No titles found. Star (⭐) titles from Trending or Outliers to add them here.</div>';
      return;
    }

    list.innerHTML = filtered.map((item, i) => {
      const actualIndex = this.favorites.indexOf(item);
      const hasNotes = item.notes && item.notes.trim().length > 0;
      const sourceText = item.source ? `<span class="swipe-source" title="Source">${this.escapeHtml(item.source)}</span>` : '';
      
      // Get patterns for this title
      const patterns = this.getSwipePatterns(item.title);
      const patternsHtml = patterns.length > 0 
        ? `<div class="swipe-patterns">${patterns.map(p => `<span class="swipe-pattern-badge ${p.type}">${p.label}</span>`).join('')}</div>`
        : '';
      
      // Bulk selection checkbox
      const isSelected = this.selectedSwipeItems.has(actualIndex);
      const checkboxHtml = this.bulkSelectMode 
        ? `<input type="checkbox" class="item-checkbox" data-index="${actualIndex}" ${isSelected ? 'checked' : ''}>`
        : '';
      const bulkClass = this.bulkSelectMode ? 'bulk-mode' : '';
      const selectedClass = isSelected ? 'selected' : '';
      
      return `
        <div class="swipefile-item ${hasNotes ? 'has-notes' : ''} ${bulkClass} ${selectedClass}" data-index="${actualIndex}">
          <div class="swipe-main">
            ${checkboxHtml}
            <span class="title-text">${this.escapeHtml(item.title)}</span>
            ${sourceText}
            ${patternsHtml}
            <div class="swipe-meta">
              <select class="folder-select" data-index="${actualIndex}">
                ${this.folders.map(f => `<option value="${f}" ${f === (item.folder || 'Uncategorized') ? 'selected' : ''}>${f}</option>`).join('')}
              </select>
            </div>
            <div class="swipe-actions">
              <button class="btn-note ${hasNotes ? 'has-note' : ''}" data-index="${actualIndex}" title="${hasNotes ? 'Edit note' : 'Add note'}">📝</button>
              <button class="btn-copy" data-title="${this.escapeHtml(item.title)}">📋</button>
              <button class="btn-quick-score" data-title="${this.escapeHtml(item.title)}">✨</button>
              <button class="btn-remove" data-index="${actualIndex}">🗑️</button>
            </div>
          </div>
          <div class="swipe-notes-row ${hasNotes ? '' : 'hidden'}" data-index="${actualIndex}">
            <span class="notes-icon">💭</span>
            <span class="notes-text">${hasNotes ? this.escapeHtml(item.notes) : ''}</span>
          </div>
        </div>
      `;
    }).join('');

    // Wire up actions
    list.querySelectorAll('.btn-copy').forEach(btn => {
      btn.addEventListener('click', () => this.copyToClipboard(btn.dataset.title, btn));
    });
    list.querySelectorAll('.btn-quick-score').forEach(btn => {
      btn.addEventListener('click', () => this.quickScore(btn.dataset.title));
    });
    list.querySelectorAll('.btn-remove').forEach(btn => {
      btn.addEventListener('click', () => {
        this.favorites.splice(parseInt(btn.dataset.index), 1);
        this.saveFavorites();
        this.renderSwipeFile();
        this.toast('Removed from swipe file', 'info');
      });
    });
    list.querySelectorAll('.folder-select').forEach(select => {
      select.addEventListener('change', (e) => {
        const idx = parseInt(e.target.dataset.index);
        this.favorites[idx].folder = e.target.value;
        this.saveFavorites();
        this.toast('Moved to ' + e.target.value, 'success');
      });
    });
    // Note button handlers
    list.querySelectorAll('.btn-note').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.index);
        this.showNoteEditor(idx, btn);
      });
    });
    
    // Bulk selection checkbox handlers
    if (this.bulkSelectMode) {
      list.querySelectorAll('.item-checkbox').forEach(checkbox => {
        checkbox.addEventListener('change', (e) => {
          e.stopPropagation();
          const idx = parseInt(checkbox.dataset.index);
          this.toggleSwipeItemSelection(idx);
        });
      });
      
      // Click on item row to toggle (when in bulk mode)
      list.querySelectorAll('.swipefile-item.bulk-mode').forEach(item => {
        item.addEventListener('click', (e) => {
          // Don't toggle if clicking on interactive elements
          if (e.target.closest('button, select, input, a, .note-editor')) return;
          const idx = parseInt(item.dataset.index);
          this.toggleSwipeItemSelection(idx);
        });
      });
    }
  }

  // Show inline note editor
  showNoteEditor(index, triggerBtn) {
    const item = this.favorites[index];
    if (!item) return;
    
    // Find the swipe item container
    const swipeItem = triggerBtn.closest('.swipefile-item');
    if (!swipeItem) return;
    
    // Check if editor already open
    if (swipeItem.querySelector('.note-editor')) {
      return;
    }
    
    // Create note editor
    const editorDiv = document.createElement('div');
    editorDiv.className = 'note-editor';
    editorDiv.innerHTML = `
      <textarea class="note-textarea" placeholder="Add a note... (why you saved this, how to use it, pattern to steal)">${item.notes || ''}</textarea>
      <div class="note-editor-actions">
        <button class="btn-note-save">💾 Save</button>
        <button class="btn-note-cancel">Cancel</button>
      </div>
    `;
    
    // Insert after the swipe-main div
    const mainDiv = swipeItem.querySelector('.swipe-main');
    if (mainDiv) {
      mainDiv.after(editorDiv);
    } else {
      swipeItem.appendChild(editorDiv);
    }
    
    // Focus textarea
    const textarea = editorDiv.querySelector('.note-textarea');
    textarea.focus();
    textarea.selectionStart = textarea.value.length;
    
    // Save handler
    editorDiv.querySelector('.btn-note-save').addEventListener('click', () => {
      const noteText = textarea.value.trim();
      this.updateSwipeNote(index, noteText);
      this.renderSwipeFile();
      this.toast(noteText ? 'Note saved!' : 'Note cleared', 'success');
    });
    
    // Cancel handler
    editorDiv.querySelector('.btn-note-cancel').addEventListener('click', () => {
      editorDiv.remove();
    });
    
    // Ctrl+Enter to save
    textarea.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        editorDiv.querySelector('.btn-note-save').click();
      }
      if (e.key === 'Escape') {
        editorDiv.remove();
      }
    });
  }

  exportSwipeFile() {
    this.loadFavorites();
    if (!this.favorites || this.favorites.length === 0) {
      this.toast('No titles to export', 'error');
      return;
    }
    
    // Group by folder
    const byFolder = {};
    this.favorites.forEach(f => {
      const folder = f.folder || 'Uncategorized';
      if (!byFolder[folder]) byFolder[folder] = [];
      byFolder[folder].push({
        title: f.title,
        notes: f.notes || '',
        source: f.source || ''
      });
    });
    
    let text = '# YouTube Title Swipe File\n\n';
    text += `*Exported ${new Date().toLocaleDateString()} — ${this.favorites.length} titles*\n\n`;
    
    Object.entries(byFolder).forEach(([folder, items]) => {
      text += `## ${folder}\n\n`;
      items.forEach(item => {
        text += `- **${item.title}**`;
        if (item.source) {
          text += ` *(${item.source})*`;
        }
        text += '\n';
        if (item.notes) {
          text += `  - 💭 ${item.notes}\n`;
        }
      });
      text += '\n';
    });
    
    this.downloadFile(text, 'swipe-file.md', 'text/markdown');
    this.toast('Swipe file exported!', 'success');
  }

  // ============================================
  // BACKUP & RESTORE
  // ============================================
  
  showBackupModal() {
    const modal = document.getElementById('backup-modal');
    if (!modal) return;
    
    // Update preview counts
    this.updateBackupPreview();
    
    modal.classList.remove('hidden');
    
    // Setup event listeners if not already done
    if (!this.backupModalInitialized) {
      this.initBackupModal();
      this.backupModalInitialized = true;
    }
  }
  
  hideBackupModal() {
    const modal = document.getElementById('backup-modal');
    if (modal) modal.classList.add('hidden');
    
    // Reset import preview
    const importPreview = document.getElementById('import-preview');
    if (importPreview) importPreview.classList.add('hidden');
    this.pendingImportData = null;
  }
  
  initBackupModal() {
    // Close button
    document.getElementById('close-backup-modal')?.addEventListener('click', () => this.hideBackupModal());
    
    // Export button
    document.getElementById('export-backup')?.addEventListener('click', () => this.exportFullBackup());
    
    // Dropzone
    const dropzone = document.getElementById('backup-dropzone');
    const fileInput = document.getElementById('backup-file-input');
    
    if (dropzone && fileInput) {
      dropzone.addEventListener('click', () => fileInput.click());
      
      dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('dragover');
      });
      
      dropzone.addEventListener('dragleave', () => {
        dropzone.classList.remove('dragover');
      });
      
      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        const file = e.dataTransfer.files[0];
        if (file) this.handleBackupFile(file);
      });
      
      fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) this.handleBackupFile(file);
        fileInput.value = ''; // Reset for next selection
      });
    }
    
    // Import options (radio-like behavior)
    const mergeCheckbox = document.getElementById('import-merge');
    const replaceCheckbox = document.getElementById('import-replace');
    
    if (mergeCheckbox && replaceCheckbox) {
      mergeCheckbox.addEventListener('change', () => {
        if (mergeCheckbox.checked) replaceCheckbox.checked = false;
        else mergeCheckbox.checked = true; // Must have one selected
      });
      
      replaceCheckbox.addEventListener('change', () => {
        if (replaceCheckbox.checked) mergeCheckbox.checked = false;
        else replaceCheckbox.checked = true;
      });
    }
    
    // Confirm/Cancel import
    document.getElementById('confirm-import')?.addEventListener('click', () => this.confirmImport());
    document.getElementById('cancel-import')?.addEventListener('click', () => {
      document.getElementById('import-preview')?.classList.add('hidden');
      this.pendingImportData = null;
    });
    
    // Close on backdrop click
    document.getElementById('backup-modal')?.addEventListener('click', (e) => {
      if (e.target.id === 'backup-modal') this.hideBackupModal();
    });
  }
  
  updateBackupPreview() {
    // Tracked channels (from server)
    document.getElementById('backup-tracked-count').textContent = this.trackedChannels?.length || 0;
    
    // Swipe file
    this.loadFavorites();
    const totalSwipe = (this.favorites || []).length;
    document.getElementById('backup-swipe-count').textContent = totalSwipe;
    
    // Score history
    const history = JSON.parse(localStorage.getItem('yta_score_history') || '[]');
    document.getElementById('backup-history-count').textContent = history.length;
    
    // Presets
    const presets = JSON.parse(localStorage.getItem('yta_region_presets') || '[]');
    document.getElementById('backup-presets-count').textContent = presets.length;
  }
  
  async exportFullBackup() {
    try {
      // Gather all localStorage data
      const localData = {
        theme: localStorage.getItem('yta_theme'),
        scoreHistory: JSON.parse(localStorage.getItem('yta_score_history') || '[]'),
        favorites: JSON.parse(localStorage.getItem('yta_favorites_v2') || 'null'),
        favoritesLegacy: JSON.parse(localStorage.getItem('yta_favorites') || '[]'),
        weights: JSON.parse(localStorage.getItem('yta_weights') || 'null'),
        regionPresets: JSON.parse(localStorage.getItem('yta_region_presets') || '[]'),
        titleEvolution: JSON.parse(localStorage.getItem('yta_title_evolution') || 'null'),
        patternHistory: JSON.parse(localStorage.getItem('yta_pattern_history') || '{}'),
        myTemplates: JSON.parse(localStorage.getItem('yta_my_templates') || '[]'),
        seenActivity: JSON.parse(localStorage.getItem('yta_seen_activity') || '[]'),
        onboarded: localStorage.getItem('yta_onboarded')
      };
      
      // Fetch server data (tracked channels)
      let serverData = { trackedChannels: [], quotaHistory: [] };
      try {
        const res = await fetch('/api/backup/export');
        if (res.ok) {
          serverData = await res.json();
        }
      } catch (e) {
        console.warn('Could not fetch server data:', e);
      }
      
      // Combine into full backup
      const backup = {
        version: '1.0',
        app: 'YouTube Title Analyzer',
        exportedAt: new Date().toISOString(),
        localData,
        serverData
      };
      
      // Generate filename with date
      const date = new Date().toISOString().split('T')[0];
      const filename = `yta-backup-${date}.json`;
      
      this.downloadFile(JSON.stringify(backup, null, 2), filename, 'application/json');
      this.toast('Full backup downloaded!', 'success');
    } catch (error) {
      console.error('Backup export error:', error);
      this.toast('Failed to export backup', 'error');
    }
  }
  
  handleBackupFile(file) {
    if (!file.name.endsWith('.json')) {
      this.toast('Please select a JSON backup file', 'error');
      return;
    }
    
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        this.showImportPreview(data);
      } catch (err) {
        this.toast('Invalid JSON file', 'error');
      }
    };
    reader.readAsText(file);
  }
  
  showImportPreview(data) {
    const previewContent = document.getElementById('import-preview-content');
    const previewContainer = document.getElementById('import-preview');
    
    if (!previewContent || !previewContainer) return;
    
    // Validate backup structure
    if (!data.version || !data.exportedAt) {
      this.toast('Invalid backup file format', 'error');
      return;
    }
    
    // Store for confirmation
    this.pendingImportData = data;
    
    // Build preview
    const local = data.localData || {};
    const server = data.serverData || {};
    
    let html = '';
    html += `<div class="preview-item"><span>📅 Backup Date</span><span>${new Date(data.exportedAt).toLocaleDateString()}</span></div>`;
    
    if (server.trackedChannels?.length) {
      html += `<div class="preview-item"><span>👀 Tracked Channels</span><span>${server.trackedChannels.length}</span></div>`;
    }
    
    if (local.favorites?.folders) {
      const totalTitles = Object.values(local.favorites.folders).reduce((sum, arr) => sum + arr.length, 0);
      html += `<div class="preview-item"><span>⭐ Swipe File Items</span><span>${totalTitles}</span></div>`;
    } else if (local.favoritesLegacy?.length) {
      html += `<div class="preview-item"><span>⭐ Swipe File Items</span><span>${local.favoritesLegacy.length}</span></div>`;
    }
    
    if (local.scoreHistory?.length) {
      html += `<div class="preview-item"><span>📝 Score History</span><span>${local.scoreHistory.length}</span></div>`;
    }
    
    if (local.regionPresets?.length) {
      html += `<div class="preview-item"><span>📌 Region Presets</span><span>${local.regionPresets.length}</span></div>`;
    }
    
    if (local.weights) {
      html += `<div class="preview-item"><span>⚙️ Custom Weights</span><span>Yes</span></div>`;
    }
    
    if (local.patternHistory && Object.keys(local.patternHistory).length) {
      html += `<div class="preview-item"><span>📈 Pattern History</span><span>${Object.keys(local.patternHistory).length} days</span></div>`;
    }
    
    if (local.myTemplates?.length) {
      html += `<div class="preview-item"><span>🗂️ Custom Templates</span><span>${local.myTemplates.length}</span></div>`;
    }
    
    previewContent.innerHTML = html;
    previewContainer.classList.remove('hidden');
  }
  
  async confirmImport() {
    if (!this.pendingImportData) {
      this.toast('No backup data to import', 'error');
      return;
    }
    
    const data = this.pendingImportData;
    const replaceMode = document.getElementById('import-replace')?.checked || false;
    
    try {
      let imported = { local: 0, server: 0 };
      
      // Import local data
      const local = data.localData || {};
      
      if (replaceMode) {
        // Replace mode: overwrite everything
        if (local.theme) localStorage.setItem('yta_theme', local.theme);
        if (local.scoreHistory) localStorage.setItem('yta_score_history', JSON.stringify(local.scoreHistory));
        if (local.favorites) localStorage.setItem('yta_favorites_v2', JSON.stringify(local.favorites));
        if (local.weights) localStorage.setItem('yta_weights', JSON.stringify(local.weights));
        if (local.regionPresets) localStorage.setItem('yta_region_presets', JSON.stringify(local.regionPresets));
        if (local.titleEvolution) localStorage.setItem('yta_title_evolution', JSON.stringify(local.titleEvolution));
        if (local.patternHistory) localStorage.setItem('yta_pattern_history', JSON.stringify(local.patternHistory));
        if (local.myTemplates) localStorage.setItem('yta_my_templates', JSON.stringify(local.myTemplates));
        if (local.seenActivity) localStorage.setItem('yta_seen_activity', JSON.stringify(local.seenActivity));
        imported.local++;
      } else {
        // Merge mode: combine data
        
        // Merge score history (avoid duplicates by timestamp)
        if (local.scoreHistory?.length) {
          const existing = JSON.parse(localStorage.getItem('yta_score_history') || '[]');
          const existingTimes = new Set(existing.map(h => h.at || h.timestamp));
          const newItems = local.scoreHistory.filter(h => !existingTimes.has(h.at || h.timestamp));
          if (newItems.length) {
            localStorage.setItem('yta_score_history', JSON.stringify([...newItems, ...existing].slice(0, 100)));
            imported.local += newItems.length;
          }
        }
        
        // Merge favorites/swipe file
        if (local.favorites?.folders) {
          this.loadFavorites();
          const importFolders = local.favorites.folders || {};
          
          Object.entries(importFolders).forEach(([folder, titles]) => {
            if (!this.folders.includes(folder)) {
              this.folders.push(folder);
            }
            titles.forEach(title => {
              const titleStr = typeof title === 'string' ? title : title.title;
              if (!this.favorites.some(f => f.title === titleStr)) {
                this.favorites.push({
                  title: titleStr,
                  folder,
                  addedAt: new Date().toISOString()
                });
                imported.local++;
              }
            });
          });
          
          this.saveFavorites();
        }
        
        // Merge region presets
        if (local.regionPresets?.length) {
          const existing = JSON.parse(localStorage.getItem('yta_region_presets') || '[]');
          const existingNames = new Set(existing.map(p => p.name));
          const newPresets = local.regionPresets.filter(p => !existingNames.has(p.name));
          if (newPresets.length) {
            localStorage.setItem('yta_region_presets', JSON.stringify([...existing, ...newPresets]));
            imported.local += newPresets.length;
          }
        }
        
        // Copy weights if not set locally
        if (local.weights && !localStorage.getItem('yta_weights')) {
          localStorage.setItem('yta_weights', JSON.stringify(local.weights));
          imported.local++;
        }
        
        // Merge pattern history (combine data from different dates)
        if (local.patternHistory && Object.keys(local.patternHistory).length) {
          const existing = JSON.parse(localStorage.getItem('yta_pattern_history') || '{}');
          let merged = 0;
          Object.entries(local.patternHistory).forEach(([key, value]) => {
            if (!existing[key]) {
              existing[key] = value;
              merged++;
            }
          });
          if (merged > 0) {
            localStorage.setItem('yta_pattern_history', JSON.stringify(existing));
            imported.local += merged;
          }
        }
        
        // Merge custom templates (by name to avoid duplicates)
        if (local.myTemplates?.length) {
          const existing = JSON.parse(localStorage.getItem('yta_my_templates') || '[]');
          const existingNames = new Set(existing.map(t => t.name.toLowerCase()));
          const newTemplates = local.myTemplates.filter(t => !existingNames.has(t.name.toLowerCase()));
          if (newTemplates.length) {
            localStorage.setItem('yta_my_templates', JSON.stringify([...newTemplates, ...existing]));
            imported.local += newTemplates.length;
          }
        }
      }
      
      // Import server data (tracked channels)
      const server = data.serverData || {};
      if (server.trackedChannels?.length) {
        try {
          const res = await fetch('/api/backup/import', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              trackedChannels: server.trackedChannels,
              replaceMode
            })
          });
          
          if (res.ok) {
            const result = await res.json();
            imported.server = result.imported || 0;
            
            // Refresh tracked channels
            await this.loadTrackedChannels();
          }
        } catch (e) {
          console.warn('Failed to import server data:', e);
        }
      }
      
      // Reset pending data
      this.pendingImportData = null;
      document.getElementById('import-preview')?.classList.add('hidden');
      
      // Update UI
      this.updateBackupPreview();
      this.loadFavorites();
      this.renderSwipeFile?.();
      this.loadRegionPresets?.();
      
      // Apply theme if changed
      const savedTheme = localStorage.getItem('yta_theme');
      if (savedTheme) {
        document.documentElement.setAttribute('data-theme', savedTheme);
        this.updateThemeIcon(savedTheme);
      }
      
      const totalImported = imported.local + imported.server;
      if (totalImported > 0) {
        this.toast(`Imported ${totalImported} items successfully!`, 'success');
      } else {
        this.toast('Backup restored (no new items to add)', 'info');
      }
      
      // Close modal after successful import
      setTimeout(() => this.hideBackupModal(), 1500);
      
    } catch (error) {
      console.error('Import error:', error);
      this.toast('Failed to import backup: ' + error.message, 'error');
    }
  }

  clearSwipeFile() {
    if (!confirm('Clear entire swipe file?')) return;
    this.favorites = [];
    this.folders = ['Uncategorized'];
    this.saveFavorites();
    this.renderSwipeFile();
    this.toast('Swipe file cleared', 'info');
  }

  isFavorite(title) {
    return (this.favorites || []).some(f => f.title === title);
  }

  // Check if a channel is in the tracked channels list
  isChannelTracked(channelId) {
    if (!channelId || !this.trackedChannels || this.trackedChannels.length === 0) {
      return false;
    }
    return this.trackedChannels.some(ch => ch.id === channelId);
  }

  toggleFavorite(title, btn) {
    this.loadFavorites();
    
    if (this.isFavorite(title)) {
      this.favorites = this.favorites.filter(f => f.title !== title);
      btn.textContent = '☆';
      btn.classList.remove('active');
      btn.title = 'Add to favorites';
      this.toast('Removed from favorites', 'info');
    } else {
      this.favorites.unshift({
        title,
        folder: 'Uncategorized',
        addedAt: new Date().toISOString()
      });
      btn.textContent = '⭐';
      btn.classList.add('active');
      btn.title = 'Remove from favorites';
      this.toast('Added to favorites!', 'success');
    }
    
    this.saveFavorites();
  }

  // Add to swipe file (unified method)
  addToSwipeFile(titleOrObj) {
    this.loadFavorites();
    
    // Handle both string and object arguments
    const titleStr = typeof titleOrObj === 'string' ? titleOrObj : titleOrObj.title;
    const source = typeof titleOrObj === 'object' ? titleOrObj.source : null;
    const notes = typeof titleOrObj === 'object' ? titleOrObj.notes : '';
    
    // Check if already exists
    if (this.isFavorite(titleStr)) {
      this.toast('Title already in Swipe File', 'info');
      return false;
    }
    
    // Add to favorites
    this.favorites.unshift({
      title: titleStr,
      folder: 'Uncategorized',
      addedAt: new Date().toISOString(),
      source: source || '',
      notes: notes || ''
    });
    
    this.saveFavorites();
    this.updateStatusBar();
    
    // Track achievement
    if (window.achievementTracker) {
      window.achievementTracker.trackSwipeFileSave();
    }
    return true;
  }

  // Update notes for a swipe file item
  updateSwipeNote(index, notes) {
    this.loadFavorites();
    if (index >= 0 && index < this.favorites.length) {
      this.favorites[index].notes = notes;
      this.saveFavorites();
      return true;
    }
    return false;
  }

  // Score history (localStorage)
  loadTemplates() {
    const templates = [
      { cat: 'Hook', text: 'I Tried [X] For 30 Days - Here\'s What Happened' },
      { cat: 'Hook', text: 'The REAL Reason Why [X] Is [Y]' },
      { cat: 'Hook', text: 'What Happens When You [X]?' },
      { cat: 'List', text: '[N] [X] That Will Change Your Life' },
      { cat: 'List', text: 'Top [N] [X] Mistakes (And How To Fix Them)' },
      { cat: 'List', text: '[N] Things I Wish I Knew Before [X]' },
      { cat: 'How-To', text: 'How To [X] In [Time] (Complete Guide)' },
      { cat: 'How-To', text: 'The Ultimate Guide To [X] [Year]' },
      { cat: 'How-To', text: '[X] Tutorial For Beginners' },
      { cat: 'Story', text: 'I [Did X] And This Is What I Learned' },
      { cat: 'Story', text: 'Why I Quit [X] (The Truth)' },
      { cat: 'Story', text: 'My [X] Journey: From [A] to [B]' },
      { cat: 'Reveal', text: 'The Secret To [X] Nobody Tells You' },
      { cat: 'Reveal', text: '[X] Exposed: What They Don\'t Want You To Know' },
      { cat: 'Compare', text: '[X] vs [Y]: Which Is Better?' },
      { cat: 'Review', text: '[X] Review: Honest Opinion After [Time]' }
    ];

    const grid = document.getElementById('templates-grid');
    if (!grid) return;

    grid.innerHTML = templates.map(t => `
      <div class="template-item" data-template="${this.escapeHtml(t.text)}">
        <span class="template-cat">${t.cat}</span>
        ${this.escapeHtml(t.text)}
      </div>
    `).join('');

    grid.querySelectorAll('.template-item').forEach(item => {
      item.addEventListener('click', () => {
        const input = document.getElementById('title-input');
        input.value = item.dataset.template;
        document.getElementById('char-count').textContent = item.dataset.template.length;
        input.focus();
        input.select();
        this.toast('Template loaded! Fill in the [brackets]', 'success');
      });
    });
  }

  // ==========================================
  // Niche Template Packs
  // ==========================================
  
  setupNicheTemplates() {
    // Niche template data - curated for each YouTube category
    this.nicheTemplates = {
      gaming: {
        name: 'Gaming',
        emoji: '🎮',
        templates: [
          { text: 'I Finally Beat [GAME] After [HOURS] Hours', pattern: 'challenge' },
          { text: '[GAME] Is [ADJECTIVE] And Nobody Is Talking About It', pattern: 'reveal' },
          { text: 'I Played [GAME] So You Don\'t Have To', pattern: 'review' },
          { text: '[NUMBER] Things [GAME] Doesn\'t Tell You', pattern: 'listicle' },
          { text: 'Why [GAME] Is The [ADJECTIVE] Game of [YEAR]', pattern: 'comparison' },
          { text: '[GAME] Speedrun In [TIME] — Here\'s How', pattern: 'tutorial' },
          { text: 'I Tried [CHALLENGE] In [GAME] And This Happened', pattern: 'challenge' },
          { text: '[GAME] Tips That Took Me [NUMBER] Hours To Learn', pattern: 'tutorial' },
          { text: 'What Happened to [GAME]? The Rise and Fall', pattern: 'story' },
          { text: '[GAME] vs [GAME]: Which Should You Play in [YEAR]?', pattern: 'comparison' },
          { text: 'I Hit [RANK] In [GAME] Using Only [RESTRICTION]', pattern: 'challenge' },
          { text: 'The [ADJECTIVE] Truth About [GAME] Nobody Mentions', pattern: 'reveal' }
        ],
        tips: 'Gaming titles work best with <strong>specific numbers</strong> (hours played, attempts), <strong>challenge formats</strong>, and <strong>game names front-loaded</strong>. Emotional hooks like "Finally" and "Nobody Talks About" perform well.'
      },
      tech: {
        name: 'Tech',
        emoji: '💻',
        templates: [
          { text: '[PRODUCT] [TIME] Later — Was It Worth It?', pattern: 'review' },
          { text: '[PRODUCT] vs [PRODUCT]: The HONEST Truth', pattern: 'comparison' },
          { text: 'I Switched To [PRODUCT] For [TIME] — My Verdict', pattern: 'review' },
          { text: '[NUMBER] [PRODUCT] Features You\'re Not Using', pattern: 'listicle' },
          { text: 'Why I\'m Leaving [BRAND] After [NUMBER] Years', pattern: 'story' },
          { text: '[PRODUCT] Review: [NUMBER] Months Later (Honest Opinion)', pattern: 'review' },
          { text: 'The REAL Reason [PRODUCT] Is [ADJECTIVE]', pattern: 'reveal' },
          { text: '[PRODUCT] Setup Guide [YEAR] (Complete Tutorial)', pattern: 'tutorial' },
          { text: 'Don\'t Buy [PRODUCT] Until You Watch This', pattern: 'reveal' },
          { text: '[NUMBER] [PRODUCT] Mistakes Everyone Makes', pattern: 'listicle' },
          { text: 'Is [PRODUCT] Worth It In [YEAR]? (Real User Review)', pattern: 'question' },
          { text: '[PRODUCT]: [NUMBER] Things I Wish I Knew Before Buying', pattern: 'listicle' }
        ],
        tips: 'Tech titles perform best with <strong>time periods</strong> (6 months later, 2024), <strong>honest/real language</strong>, and <strong>specific model names</strong>. "Worth it?" questions drive high CTR.'
      },
      finance: {
        name: 'Finance',
        emoji: '💰',
        templates: [
          { text: 'How I Made $[AMOUNT] In [TIME] With [METHOD]', pattern: 'story' },
          { text: 'The [ADJECTIVE] Truth About [TOPIC] Nobody Tells You', pattern: 'reveal' },
          { text: '[NUMBER] [TOPIC] Mistakes That Keep You Poor', pattern: 'listicle' },
          { text: 'How To [GOAL] With Only $[AMOUNT] In [YEAR]', pattern: 'howto' },
          { text: 'I Tried [METHOD] For [TIME] — Here\'s What Happened', pattern: 'challenge' },
          { text: 'Why [TOPIC] Is A Scam (And What To Do Instead)', pattern: 'reveal' },
          { text: '[TOPIC] Explained In [NUMBER] Minutes', pattern: 'tutorial' },
          { text: 'From $[AMOUNT] To $[AMOUNT]: My [TIME] Journey', pattern: 'story' },
          { text: '[NUMBER] [TOPIC] Rules I Follow Religiously', pattern: 'listicle' },
          { text: 'The $[AMOUNT] [TOPIC] Strategy That Changed Everything', pattern: 'story' },
          { text: 'Why [PERCENTAGE]% of People Fail At [TOPIC]', pattern: 'reveal' },
          { text: '[TOPIC] For Beginners: Start With $[AMOUNT]', pattern: 'tutorial' }
        ],
        tips: 'Finance titles need <strong>specific numbers</strong> ($1000, 6 months), <strong>credibility signals</strong> (real results), and <strong>beginner-friendly language</strong>. Avoid clickbait — authenticity wins in this niche.'
      },
      cooking: {
        name: 'Cooking',
        emoji: '🍳',
        templates: [
          { text: 'I Made [DISH] [NUMBER] Ways — Here\'s The Best', pattern: 'comparison' },
          { text: '[TIME] [DISH] That Actually Tastes [ADJECTIVE]', pattern: 'howto' },
          { text: 'The [ADJECTIVE] [DISH] Recipe You\'ll Ever Make', pattern: 'reveal' },
          { text: '[NUMBER] [DISH] Mistakes You\'re Probably Making', pattern: 'listicle' },
          { text: 'Why Your [DISH] Doesn\'t Taste Like Restaurant [DISH]', pattern: 'reveal' },
          { text: '[DISH] In [TIME] — Faster Than [COMPARISON]', pattern: 'howto' },
          { text: 'I Tried [CHEF]\'s [DISH] Recipe — Worth The Hype?', pattern: 'review' },
          { text: '[NUMBER] [DISH] Recipes Using [INGREDIENT]', pattern: 'listicle' },
          { text: 'How To Make [DISH] Like A Pro Chef', pattern: 'tutorial' },
          { text: 'The Secret To [ADJECTIVE] [DISH] (Chef\'s Technique)', pattern: 'reveal' },
          { text: '[BUDGET] [DISH] vs [BUDGET] [DISH]: Taste Test', pattern: 'comparison' },
          { text: 'One-Pan [DISH]: [NUMBER] Ingredients, [TIME]', pattern: 'howto' }
        ],
        tips: 'Cooking titles thrive with <strong>time promises</strong> (15-minute, one-pan), <strong>superlatives</strong> (best, easiest), and <strong>specific dish names</strong>. "Restaurant-style" and "chef secrets" are strong hooks.'
      },
      fitness: {
        name: 'Fitness',
        emoji: '💪',
        templates: [
          { text: 'I Did [EXERCISE] Every Day For [DAYS] Days — Results', pattern: 'challenge' },
          { text: '[NUMBER] [EXERCISE] Mistakes You\'re Making', pattern: 'listicle' },
          { text: 'How I [RESULT] In [TIME] (Full Program)', pattern: 'story' },
          { text: 'The [ADJECTIVE] [EXERCISE] Workout For [GOAL]', pattern: 'tutorial' },
          { text: '[NUMBER] Minute [BODY PART] Workout (No Equipment)', pattern: 'tutorial' },
          { text: 'Why You\'re Not [RESULT] (Fix These [NUMBER] Things)', pattern: 'reveal' },
          { text: 'I Tried [PERSON]\'s Workout For [TIME] — My Results', pattern: 'challenge' },
          { text: 'From [STARTING POINT] To [END POINT]: My [TIME] Transformation', pattern: 'story' },
          { text: '[EXERCISE] vs [EXERCISE]: Which Is Better For [GOAL]?', pattern: 'comparison' },
          { text: 'The Truth About [TOPIC] That No One Tells You', pattern: 'reveal' },
          { text: '[NUMBER] [TOPIC] Tips I Wish I Knew Earlier', pattern: 'listicle' },
          { text: 'How To [EXERCISE] Properly (Common Mistakes)', pattern: 'tutorial' }
        ],
        tips: 'Fitness titles perform best with <strong>transformation timeframes</strong> (30 days, 12 weeks), <strong>body part specifics</strong>, and <strong>no equipment options</strong>. "Results" and "transformation" are high-CTR words.'
      },
      education: {
        name: 'Education',
        emoji: '📚',
        templates: [
          { text: 'How To Learn [TOPIC] Fast (Step-by-Step)', pattern: 'howto' },
          { text: '[TOPIC] Explained In [NUMBER] Minutes', pattern: 'tutorial' },
          { text: '[NUMBER] [TOPIC] Concepts Every [PERSON] Should Know', pattern: 'listicle' },
          { text: 'The Complete [TOPIC] Guide For Beginners [YEAR]', pattern: 'tutorial' },
          { text: 'I Learned [TOPIC] In [TIME] — Here\'s How', pattern: 'story' },
          { text: 'Why [TOPIC] Is [ADJECTIVE] (Simple Explanation)', pattern: 'reveal' },
          { text: '[TOPIC] Tutorial: From Zero To [LEVEL]', pattern: 'tutorial' },
          { text: 'What They Don\'t Teach You About [TOPIC] In School', pattern: 'reveal' },
          { text: '[NUMBER] [TOPIC] Mistakes Beginners Always Make', pattern: 'listicle' },
          { text: 'How I Passed [EXAM/CERTIFICATION] On My First Try', pattern: 'story' },
          { text: '[TOPIC] In [YEAR]: What\'s Changed?', pattern: 'reveal' },
          { text: 'Learn [TOPIC] In [TIME] (Beginner Tutorial)', pattern: 'tutorial' }
        ],
        tips: 'Education titles need <strong>clear skill levels</strong> (beginner, advanced), <strong>time estimates</strong>, and <strong>outcome promises</strong>. "Complete guide" and "step-by-step" signal thorough content.'
      },
      vlog: {
        name: 'Vlogs',
        emoji: '📹',
        templates: [
          { text: 'A Day In My Life As A [OCCUPATION/ROLE]', pattern: 'story' },
          { text: 'I [ACTION] For [TIME] And This Happened', pattern: 'challenge' },
          { text: 'Why I [DECISION] (Life Update)', pattern: 'story' },
          { text: 'Moving To [PLACE]: Everything You Need To Know', pattern: 'story' },
          { text: 'My [ADJECTIVE] Morning/Night Routine [YEAR]', pattern: 'story' },
          { text: 'We [ACTION] For The First Time', pattern: 'story' },
          { text: '[NUMBER] Things That Changed My Life In [YEAR]', pattern: 'listicle' },
          { text: 'I Tried Living Like [PERSON] For [TIME]', pattern: 'challenge' },
          { text: 'The Truth About [TOPIC] (Honest Talk)', pattern: 'reveal' },
          { text: 'Our [ADJECTIVE] [EVENT]: Behind The Scenes', pattern: 'story' },
          { text: '[NUMBER] Hours In [PLACE]: Ultimate Guide', pattern: 'story' },
          { text: 'Life Update: [TOPIC] (Things Got [ADJECTIVE])', pattern: 'story' }
        ],
        tips: 'Vlog titles work best with <strong>personal stakes</strong> ("my," "I"), <strong>authenticity signals</strong> (honest, real, truth), and <strong>life events</strong>. Emotional words and curiosity gaps drive clicks.'
      },
      music: {
        name: 'Music',
        emoji: '🎵',
        templates: [
          { text: '[SONG] — [ARTIST] (Cover by [NAME])', pattern: 'review' },
          { text: 'How To Play [SONG] On [INSTRUMENT] (Easy Tutorial)', pattern: 'tutorial' },
          { text: 'I Learned [SONG] In [TIME] — Here\'s How', pattern: 'challenge' },
          { text: '[ARTIST] Reaction: [SONG] (First Time Hearing)', pattern: 'reaction' },
          { text: '[NUMBER] [INSTRUMENT] Songs Every Beginner Should Learn', pattern: 'listicle' },
          { text: 'Why [SONG/ARTIST] Is [ADJECTIVE] (Music Theory)', pattern: 'reveal' },
          { text: 'Making A Beat In [TIME] ([GENRE] Type Beat)', pattern: 'tutorial' },
          { text: '[SONG] But It\'s [VARIATION]', pattern: 'story' },
          { text: 'My Honest Thoughts On [ALBUM/SONG]', pattern: 'review' },
          { text: 'The Story Behind [SONG] (You Didn\'t Know This)', pattern: 'reveal' },
          { text: '[INSTRUMENT] Practice Routine: [NUMBER] Minutes A Day', pattern: 'tutorial' },
          { text: 'Writing A Song In [TIME] (Full Process)', pattern: 'story' }
        ],
        tips: 'Music titles need <strong>song/artist names</strong> for search, <strong>skill levels</strong> (easy, beginner), and <strong>time promises</strong>. Reactions and tutorials perform well. Include instrument names for discoverability.'
      },
      beauty: {
        name: 'Beauty',
        emoji: '💄',
        templates: [
          { text: '[ADJECTIVE] [LOOK] Tutorial ([NUMBER] Products)', pattern: 'tutorial' },
          { text: 'I Tried [PRODUCT/TREND] For [TIME] — Honest Review', pattern: 'review' },
          { text: '[NUMBER] [CATEGORY] Products Under $[AMOUNT]', pattern: 'listicle' },
          { text: 'My [ADJECTIVE] [ROUTINE] Routine [YEAR]', pattern: 'story' },
          { text: '[BRAND] vs [BRAND]: Which Is Better?', pattern: 'comparison' },
          { text: '[NUMBER] [TOPIC] Mistakes You\'re Probably Making', pattern: 'listicle' },
          { text: 'How I [RESULT] In [TIME] ([CATEGORY] Tips)', pattern: 'story' },
          { text: 'The Truth About [PRODUCT/TREND] (Is It Worth It?)', pattern: 'reveal' },
          { text: 'Testing [ADJECTIVE] [PRODUCT] — Does It Work?', pattern: 'review' },
          { text: 'Drugstore vs High-End: [PRODUCT] Edition', pattern: 'comparison' },
          { text: '[CELEBRITY]\'s [LOOK] Recreation (Step by Step)', pattern: 'tutorial' },
          { text: 'Get Ready With Me: [EVENT/OCCASION]', pattern: 'story' }
        ],
        tips: 'Beauty titles thrive with <strong>specific product names</strong>, <strong>price points</strong> (drugstore, budget), and <strong>time-based reviews</strong>. "Honest" and "worth it?" drive trust and clicks.'
      },
      diy: {
        name: 'DIY/Crafts',
        emoji: '🔨',
        templates: [
          { text: 'How To Build [PROJECT] For Under $[AMOUNT]', pattern: 'howto' },
          { text: 'I Made [PROJECT] From [MATERIAL] — Here\'s How', pattern: 'story' },
          { text: '[NUMBER] [CATEGORY] Projects Anyone Can Do', pattern: 'listicle' },
          { text: 'DIY [PROJECT] In [TIME] (No Experience Needed)', pattern: 'tutorial' },
          { text: 'Transforming [ITEM] Into [RESULT] (Extreme Makeover)', pattern: 'story' },
          { text: 'I Tried [TREND/TECHNIQUE] — Was It Worth It?', pattern: 'review' },
          { text: '[NUMBER] [TOPIC] Mistakes Beginners Always Make', pattern: 'listicle' },
          { text: 'Building [PROJECT] For The First Time', pattern: 'story' },
          { text: '[PROJECT] Tutorial For Absolute Beginners', pattern: 'tutorial' },
          { text: 'Cheap vs Expensive [TOOL/MATERIAL]: Real Difference?', pattern: 'comparison' },
          { text: 'How I [RESULT] On A $[AMOUNT] Budget', pattern: 'story' },
          { text: '[NUMBER] [TOOL/TECHNIQUE] Tips I Learned The Hard Way', pattern: 'listicle' }
        ],
        tips: 'DIY titles work best with <strong>budget mentions</strong> ($50, cheap), <strong>beginner-friendly language</strong>, and <strong>transformation reveals</strong>. "No experience needed" removes barriers to clicking.'
      }
    };
    
    this.selectedNiche = 'gaming';
    
    // Restore collapse state
    const section = document.querySelector('.niche-templates-section');
    const toggle = document.getElementById('niche-templates-toggle');
    
    if (section && toggle) {
      const collapsed = localStorage.getItem('yta_niche_templates_collapsed') === 'true';
      if (collapsed) {
        section.classList.add('collapsed');
      }
      
      toggle.addEventListener('click', () => {
        section.classList.toggle('collapsed');
        localStorage.setItem('yta_niche_templates_collapsed', section.classList.contains('collapsed'));
      });
    }
    
    // Setup niche pill click handlers
    const pills = document.querySelectorAll('.niche-pill');
    pills.forEach(pill => {
      pill.addEventListener('click', () => {
        pills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        this.selectedNiche = pill.dataset.niche;
        this.renderNicheTemplates();
      });
    });
    
    // Random template button
    document.getElementById('random-niche-template')?.addEventListener('click', () => {
      this.loadRandomNicheTemplate();
    });
    
    // Initial render
    this.renderNicheTemplates();
  }
  
  renderNicheTemplates() {
    const grid = document.getElementById('niche-templates-grid');
    const countEl = document.getElementById('niche-template-count');
    const tipsEl = document.getElementById('niche-tips');
    
    if (!grid) return;
    
    const niche = this.nicheTemplates[this.selectedNiche];
    if (!niche) return;
    
    // Update count
    if (countEl) {
      countEl.textContent = `${niche.templates.length} templates`;
    }
    
    // Render templates
    grid.innerHTML = niche.templates.map(t => {
      const patternClass = `pattern-${t.pattern}`;
      const patternLabel = this.getPatternLabel(t.pattern);
      
      // Highlight placeholders
      const highlightedText = t.text.replace(/\[([^\]]+)\]/g, '<span class="placeholder">[$1]</span>');
      
      return `
        <div class="niche-template-item" data-template="${this.escapeHtml(t.text)}">
          <div class="niche-template-text">${highlightedText}</div>
          <div class="niche-template-meta">
            <span class="niche-template-tag ${patternClass}">${patternLabel}</span>
            ${t.text.length >= 40 && t.text.length <= 60 ? '<span class="niche-template-tag length-optimal">✓ Optimal Length</span>' : ''}
          </div>
        </div>
      `;
    }).join('');
    
    // Add click handlers
    grid.querySelectorAll('.niche-template-item').forEach(item => {
      item.addEventListener('click', () => {
        const input = document.getElementById('title-input');
        if (input) {
          input.value = item.dataset.template;
          document.getElementById('char-count').textContent = item.dataset.template.length;
          input.focus();
          // Select the first placeholder
          const match = item.dataset.template.match(/\[([^\]]+)\]/);
          if (match) {
            const start = item.dataset.template.indexOf(match[0]);
            input.setSelectionRange(start, start + match[0].length);
          }
          this.toast(`${niche.emoji} ${niche.name} template loaded! Fill in the [brackets]`, 'success');
          // Track niche exploration for achievements
          this.trackNicheExplored(this.selectedNiche);
        }
      });
    });
    
    // Render niche tips
    if (tipsEl) {
      tipsEl.innerHTML = `
        <div class="niche-tips-title">${niche.emoji} ${niche.name} Title Tips</div>
        <div class="niche-tips-content">${niche.tips}</div>
      `;
    }
  }
  
  getPatternLabel(pattern) {
    const labels = {
      howto: '📚 How-To',
      listicle: '📋 Listicle',
      story: '📖 Story',
      challenge: '🧪 Challenge',
      comparison: '⚖️ Compare',
      reveal: '🔮 Reveal',
      reaction: '😱 Reaction',
      review: '⭐ Review',
      tutorial: '🎓 Tutorial',
      question: '❓ Question'
    };
    return labels[pattern] || pattern;
  }
  
  loadRandomNicheTemplate() {
    const niche = this.nicheTemplates[this.selectedNiche];
    if (!niche || !niche.templates.length) return;
    
    const randomTemplate = niche.templates[Math.floor(Math.random() * niche.templates.length)];
    const input = document.getElementById('title-input');
    
    if (input) {
      input.value = randomTemplate.text;
      document.getElementById('char-count').textContent = randomTemplate.text.length;
      input.focus();
      
      // Select the first placeholder
      const match = randomTemplate.text.match(/\[([^\]]+)\]/);
      if (match) {
        const start = randomTemplate.text.indexOf(match[0]);
        input.setSelectionRange(start, start + match[0].length);
      }
      
      this.toast(`🎲 Random ${niche.name} template loaded!`, 'success');
    }
  }
  
  selectNiche(nicheId) {
    if (!this.nicheTemplates[nicheId]) return;
    
    // Update selection
    this.selectedNiche = nicheId;
    
    // Update UI
    const pills = document.querySelectorAll('.niche-pill');
    pills.forEach(pill => {
      pill.classList.toggle('active', pill.dataset.niche === nicheId);
    });
    
    // Expand section if collapsed
    const section = document.querySelector('.niche-templates-section');
    if (section?.classList.contains('collapsed')) {
      section.classList.remove('collapsed');
      localStorage.setItem('yta_niche_templates_collapsed', 'false');
    }
    
    // Render and scroll
    this.renderNicheTemplates();
    this.scrollToSection('niche-templates-section');
    
    const niche = this.nicheTemplates[nicheId];
    this.toast(`${niche.emoji} ${niche.name} templates loaded`, 'success');
  }
  
  trackNicheExplored(nicheId) {
    // Track which niches have been used for achievements
    const achievementData = JSON.parse(localStorage.getItem('yta_achievement_data') || '{}');
    if (!achievementData.nichesExplored) {
      achievementData.nichesExplored = [];
    }
    
    if (!achievementData.nichesExplored.includes(nicheId)) {
      achievementData.nichesExplored.push(nicheId);
      localStorage.setItem('yta_achievement_data', JSON.stringify(achievementData));
      
      // Check achievements
      this.checkAchievement?.('niche_explorer');
      this.checkAchievement?.('niche_master');
    }
  }

  // ==========================================
  // My Custom Templates
  // ==========================================
  
  setupMyTemplates() {
    // Load saved templates
    this.myTemplates = JSON.parse(localStorage.getItem('yta_my_templates') || '[]');
    this.editingTemplateId = null;
    
    // Render initial state
    this.renderMyTemplates();
    
    // Toggle collapse
    const toggle = document.getElementById('my-templates-toggle');
    const section = document.querySelector('.my-templates-section');
    
    if (toggle && section) {
      // Restore collapse state
      const collapsed = localStorage.getItem('yta_my_templates_collapsed') === 'true';
      if (collapsed) {
        section.classList.add('collapsed');
      }
      
      toggle.addEventListener('click', () => {
        section.classList.toggle('collapsed');
        localStorage.setItem('yta_my_templates_collapsed', section.classList.contains('collapsed'));
      });
    }
    
    // Add new template button
    document.getElementById('add-my-template')?.addEventListener('click', () => {
      this.openMyTemplateModal();
    });
    
    // Modal controls
    document.getElementById('close-my-template-modal')?.addEventListener('click', () => {
      this.closeMyTemplateModal();
    });
    
    document.getElementById('cancel-my-template')?.addEventListener('click', () => {
      this.closeMyTemplateModal();
    });
    
    document.getElementById('save-my-template')?.addEventListener('click', () => {
      this.saveMyTemplate();
    });
    
    // Close modal on backdrop click
    document.getElementById('my-template-modal')?.addEventListener('click', (e) => {
      if (e.target.id === 'my-template-modal') {
        this.closeMyTemplateModal();
      }
    });
    
    // Live preview as user types template
    document.getElementById('my-template-text')?.addEventListener('input', () => {
      this.updateMyTemplatePreview();
    });
    
    // Import/Export
    document.getElementById('import-my-templates')?.addEventListener('click', () => {
      document.getElementById('import-templates-file')?.click();
    });
    
    document.getElementById('import-templates-file')?.addEventListener('change', (e) => {
      this.importMyTemplates(e);
    });
    
    document.getElementById('export-my-templates')?.addEventListener('click', () => {
      this.exportMyTemplates();
    });
    
    // Close modal on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const modal = document.getElementById('my-template-modal');
        if (modal && !modal.classList.contains('hidden')) {
          this.closeMyTemplateModal();
        }
      }
    });
  }
  
  renderMyTemplates() {
    const grid = document.getElementById('my-templates-grid');
    const empty = document.getElementById('my-templates-empty');
    const stats = document.getElementById('my-templates-stats');
    const count = document.getElementById('my-templates-count');
    
    if (!grid) return;
    
    if (this.myTemplates.length === 0) {
      grid.innerHTML = '';
      empty?.classList.remove('hidden');
      stats?.classList.add('hidden');
      return;
    }
    
    empty?.classList.add('hidden');
    stats?.classList.remove('hidden');
    if (count) count.textContent = this.myTemplates.length;
    
    const categoryEmojis = {
      'general': '📌',
      'how-to': '📚',
      'listicle': '📋',
      'question': '❓',
      'story': '📖',
      'curiosity': '🔮',
      'comparison': '⚖️',
      'urgency': '⏰',
      'personal': '👤'
    };
    
    grid.innerHTML = this.myTemplates.map(t => `
      <div class="my-template-card" data-id="${t.id}">
        <div class="my-template-card-header">
          <span class="my-template-card-name">${this.escapeHtml(t.name)}</span>
          <span class="my-template-card-category">${categoryEmojis[t.category] || '📌'} ${t.category}</span>
        </div>
        <div class="my-template-card-text">${this.escapeHtml(t.template)}</div>
        ${t.notes ? `<div class="my-template-card-notes">${this.escapeHtml(t.notes)}</div>` : ''}
        <div class="my-template-card-actions">
          <button class="btn-icon btn-use" data-id="${t.id}" title="Use this template">✨ Use</button>
          <button class="btn-icon btn-edit" data-id="${t.id}" title="Edit template">✏️</button>
          <button class="btn-icon btn-delete" data-id="${t.id}" title="Delete template">🗑️</button>
        </div>
      </div>
    `).join('');
    
    // Add event listeners
    grid.querySelectorAll('.btn-use').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.useMyTemplate(btn.dataset.id);
      });
    });
    
    grid.querySelectorAll('.btn-edit').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.editMyTemplate(btn.dataset.id);
      });
    });
    
    grid.querySelectorAll('.btn-delete').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.deleteMyTemplate(btn.dataset.id);
      });
    });
    
    // Clicking the card also uses the template
    grid.querySelectorAll('.my-template-card').forEach(card => {
      card.addEventListener('click', () => {
        this.useMyTemplate(card.dataset.id);
      });
    });
  }
  
  openMyTemplateModal(template = null) {
    const modal = document.getElementById('my-template-modal');
    const title = document.getElementById('my-template-modal-title');
    const nameInput = document.getElementById('my-template-name');
    const textInput = document.getElementById('my-template-text');
    const categorySelect = document.getElementById('my-template-category');
    const notesInput = document.getElementById('my-template-notes');
    
    if (!modal) return;
    
    // Reset form
    if (template) {
      // Editing existing template
      this.editingTemplateId = template.id;
      title.textContent = 'Edit Template';
      nameInput.value = template.name;
      textInput.value = template.template;
      categorySelect.value = template.category;
      notesInput.value = template.notes || '';
    } else {
      // Creating new template
      this.editingTemplateId = null;
      title.textContent = 'Create Template';
      nameInput.value = '';
      textInput.value = '';
      categorySelect.value = 'general';
      notesInput.value = '';
    }
    
    this.updateMyTemplatePreview();
    modal.classList.remove('hidden');
    nameInput.focus();
  }
  
  closeMyTemplateModal() {
    const modal = document.getElementById('my-template-modal');
    if (modal) {
      modal.classList.add('hidden');
      this.editingTemplateId = null;
    }
  }
  
  updateMyTemplatePreview() {
    const textInput = document.getElementById('my-template-text');
    const preview = document.getElementById('my-template-preview');
    
    if (!preview) return;
    
    const text = textInput?.value || '';
    if (text.trim()) {
      // Highlight placeholders
      const highlighted = this.escapeHtml(text).replace(
        /\[([^\]]+)\]/g, 
        '<span style="color: #60a5fa; background: rgba(96, 165, 250, 0.2); padding: 0 4px; border-radius: 3px;">[$1]</span>'
      );
      preview.innerHTML = highlighted;
    } else {
      preview.textContent = '-';
    }
  }
  
  saveMyTemplate() {
    const nameInput = document.getElementById('my-template-name');
    const textInput = document.getElementById('my-template-text');
    const categorySelect = document.getElementById('my-template-category');
    const notesInput = document.getElementById('my-template-notes');
    
    const name = nameInput?.value?.trim();
    const template = textInput?.value?.trim();
    const category = categorySelect?.value || 'general';
    const notes = notesInput?.value?.trim();
    
    // Validation
    if (!name) {
      this.toast('Please enter a template name', 'error');
      nameInput?.focus();
      return;
    }
    
    if (!template) {
      this.toast('Please enter a template', 'error');
      textInput?.focus();
      return;
    }
    
    if (this.editingTemplateId) {
      // Update existing template
      const index = this.myTemplates.findIndex(t => t.id === this.editingTemplateId);
      if (index !== -1) {
        this.myTemplates[index] = {
          ...this.myTemplates[index],
          name,
          template,
          category,
          notes,
          updatedAt: Date.now()
        };
        this.toast('Template updated!', 'success');
      }
    } else {
      // Create new template
      const newTemplate = {
        id: this.generateUUID(),
        name,
        template,
        category,
        notes,
        createdAt: Date.now()
      };
      this.myTemplates.unshift(newTemplate);
      this.toast('Template created!', 'success');
      
      // Achievement tracking
      if (window.achievementTracker) {
        window.achievementTracker.trackTemplateCreate(this.myTemplates.length);
      }
    }
    
    // Save to localStorage
    localStorage.setItem('yta_my_templates', JSON.stringify(this.myTemplates));
    
    // Refresh UI
    this.renderMyTemplates();
    this.closeMyTemplateModal();
  }
  
  useMyTemplate(id) {
    const template = this.myTemplates.find(t => t.id === id);
    if (!template) return;
    
    const input = document.getElementById('title-input');
    if (!input) return;
    
    input.value = template.template;
    document.getElementById('char-count').textContent = template.template.length;
    input.focus();
    
    // Select the first placeholder for easy editing
    const match = template.template.match(/\[([^\]]+)\]/);
    if (match) {
      const start = template.template.indexOf(match[0]);
      const end = start + match[0].length;
      input.setSelectionRange(start, end);
    } else {
      input.select();
    }
    
    this.toast(`Using template: ${template.name}`, 'success');
    
    // Clear any existing draft since we're using a template
    this.clearTitleDraft();
    
    // Track in undo stack
    this.pushUndoState(template.template);
    
    // Update related UI
    this.updateYouTubePreview();
    this.updateHealthIndicator();
  }
  
  editMyTemplate(id) {
    const template = this.myTemplates.find(t => t.id === id);
    if (!template) return;
    
    this.openMyTemplateModal(template);
  }
  
  deleteMyTemplate(id) {
    const template = this.myTemplates.find(t => t.id === id);
    if (!template) return;
    
    if (!confirm(`Delete template "${template.name}"?`)) return;
    
    this.myTemplates = this.myTemplates.filter(t => t.id !== id);
    localStorage.setItem('yta_my_templates', JSON.stringify(this.myTemplates));
    
    this.renderMyTemplates();
    this.toast('Template deleted', 'info');
  }
  
  exportMyTemplates() {
    if (this.myTemplates.length === 0) {
      this.toast('No templates to export', 'error');
      return;
    }
    
    const data = {
      version: 1,
      exportedAt: new Date().toISOString(),
      templates: this.myTemplates
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-title-templates-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    this.toast(`Exported ${this.myTemplates.length} templates`, 'success');
  }
  
  importMyTemplates(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        
        if (!data.templates || !Array.isArray(data.templates)) {
          throw new Error('Invalid template file format');
        }
        
        // Validate templates
        const validTemplates = data.templates.filter(t => t.name && t.template);
        
        if (validTemplates.length === 0) {
          this.toast('No valid templates found in file', 'error');
          return;
        }
        
        // Ask user how to import
        const choice = confirm(
          `Found ${validTemplates.length} templates.\n\n` +
          `OK = Merge with existing templates\n` +
          `Cancel = Replace all templates`
        );
        
        if (choice) {
          // Merge - add new templates, skip duplicates by name
          const existingNames = new Set(this.myTemplates.map(t => t.name.toLowerCase()));
          let added = 0;
          
          for (const t of validTemplates) {
            if (!existingNames.has(t.name.toLowerCase())) {
              this.myTemplates.push({
                ...t,
                id: t.id || this.generateUUID(),
                createdAt: t.createdAt || Date.now()
              });
              added++;
            }
          }
          
          this.toast(`Added ${added} new templates (${validTemplates.length - added} duplicates skipped)`, 'success');
        } else {
          // Replace all
          this.myTemplates = validTemplates.map(t => ({
            ...t,
            id: t.id || this.generateUUID(),
            createdAt: t.createdAt || Date.now()
          }));
          
          this.toast(`Imported ${validTemplates.length} templates (replaced existing)`, 'success');
        }
        
        localStorage.setItem('yta_my_templates', JSON.stringify(this.myTemplates));
        this.renderMyTemplates();
        
      } catch (err) {
        console.error('Import error:', err);
        this.toast('Failed to import templates: ' + err.message, 'error');
      }
    };
    
    reader.readAsText(file);
    
    // Reset file input
    event.target.value = '';
  }
  
  generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  // Hooks Library
  setupHooksLibrary() {
    const hooks = this.getHooksData();
    this.allHooks = hooks;
    this.renderHooks(hooks);
    
    // Toggle collapse
    const toggle = document.getElementById('hooks-library-toggle');
    const content = document.getElementById('hooks-library-content');
    const icon = toggle?.querySelector('.hooks-toggle-icon');
    
    if (toggle && content) {
      toggle.addEventListener('click', () => {
        content.classList.toggle('collapsed');
        if (icon) {
          icon.textContent = content.classList.contains('collapsed') ? '▶' : '▼';
        }
      });
    }
    
    // Search filter
    const searchInput = document.getElementById('hooks-search');
    const categorySelect = document.getElementById('hooks-category-filter');
    
    const filterHooks = () => {
      const search = (searchInput?.value || '').toLowerCase();
      const category = categorySelect?.value || 'all';
      
      const filtered = this.allHooks.filter(h => {
        const matchesSearch = !search || 
          h.template.toLowerCase().includes(search) || 
          h.example.toLowerCase().includes(search) ||
          h.category.toLowerCase().includes(search) ||
          h.explanation.toLowerCase().includes(search);
        const matchesCat = category === 'all' || h.category === category;
        return matchesSearch && matchesCat;
      });
      
      this.renderHooks(filtered);
    };
    
    searchInput?.addEventListener('input', filterHooks);
    categorySelect?.addEventListener('change', filterHooks);
    
    // Topic input for auto-fill
    const topicInput = document.getElementById('hook-topic');
    topicInput?.addEventListener('input', () => this.updateHookPreviews());
  }

  getHooksData() {
    return [
      // Questions (trigger curiosity)
      { category: 'question', template: 'Why [X] Is Actually [Surprising Fact]?', example: 'Why Coffee Is Actually Making You More Tired?', explanation: 'Challenges assumptions, creates curiosity gap', power: 85 },
      { category: 'question', template: 'What Happens When You [Action] For [Time]?', example: 'What Happens When You Stop Eating Sugar For 30 Days?', explanation: 'Promise of transformation or discovery', power: 90 },
      { category: 'question', template: 'Is [Popular Thing] Actually Worth It?', example: 'Is The New iPhone Actually Worth $1000?', explanation: 'Validates viewer doubts, promises honest answer', power: 82 },
      { category: 'question', template: 'Can [Person] Really [Impressive Feat]?', example: 'Can A Beginner Really Learn Piano In 30 Days?', explanation: 'Challenge format builds anticipation', power: 78 },
      { category: 'question', template: 'What If [Hypothetical Scenario]?', example: 'What If You Only Ate Fast Food For A Year?', explanation: 'Thought experiment that demands watching', power: 84 },
      { category: 'question', template: 'Why Do [People] [Behavior]?', example: 'Why Do Successful People Wake Up at 5AM?', explanation: 'Promises to explain mystery behavior', power: 80 },
      
      // Numbers (specificity + credibility)
      { category: 'number', template: '[N] [X] That Actually Work', example: '7 Productivity Hacks That Actually Work', explanation: 'Promise of curated, proven solutions', power: 88 },
      { category: 'number', template: 'I Tested [N] [X] - Here\'s The Best', example: 'I Tested 15 Budget Laptops - Here\'s The Best', explanation: 'Research done for viewer, comparison value', power: 91 },
      { category: 'number', template: '[N] Mistakes [People] Make With [X]', example: '5 Mistakes Beginners Make With Investing', explanation: 'Help avoid common pitfalls', power: 86 },
      { category: 'number', template: 'How I [Achieved X] in [N] Days', example: 'How I Lost 20 Pounds in 60 Days', explanation: 'Specific timeframe adds credibility', power: 89 },
      { category: 'number', template: '[N] Things I Learned From [Experience]', example: '10 Things I Learned From Living In Japan', explanation: 'Personal insights, curated wisdom', power: 83 },
      { category: 'number', template: '[N] Signs You\'re [State/Condition]', example: '8 Signs You\'re Actually An Introvert', explanation: 'Self-identification hook is powerful', power: 85 },
      
      // Curiosity Gap (open loop)
      { category: 'curiosity', template: 'The [X] Nobody Talks About', example: 'The Side Effects Nobody Talks About', explanation: 'Implies hidden knowledge', power: 92 },
      { category: 'curiosity', template: 'I Found Out Why [Mysterious Thing]', example: 'I Found Out Why This Video Has 500M Views', explanation: 'Promises to reveal discovered secret', power: 88 },
      { category: 'curiosity', template: '[X] Changed Everything (Here\'s Why)', example: 'One Conversation Changed Everything (Here\'s Why)', explanation: 'Transformation hook with explanation promise', power: 87 },
      { category: 'curiosity', template: 'The Truth About [Popular Topic]', example: 'The Truth About Intermittent Fasting', explanation: 'Implies correcting misconceptions', power: 86 },
      { category: 'curiosity', template: 'What [Experts] Won\'t Tell You About [X]', example: 'What Doctors Won\'t Tell You About Sleep', explanation: 'Insider knowledge, challenges authority', power: 90 },
      { category: 'curiosity', template: 'This [X] Trick Changed My Life', example: 'This Simple Morning Trick Changed My Life', explanation: 'Big promise from small action', power: 84 },
      
      // Controversy/Bold Claims
      { category: 'controversy', template: 'Stop [Common Advice]! (Do This Instead)', example: 'Stop Waking Up at 5AM! (Do This Instead)', explanation: 'Challenges popular belief, offers alternative', power: 93 },
      { category: 'controversy', template: 'Why [Popular Thing] Is A Scam', example: 'Why College Is A Scam In 2024', explanation: 'Strong stance generates engagement', power: 89 },
      { category: 'controversy', template: '[X] Is Ruining [Y] (And No One Cares)', example: 'Social Media Is Ruining Your Brain (And No One Cares)', explanation: 'Alarming + accusatory hook', power: 87 },
      { category: 'controversy', template: 'I Was Wrong About [X]', example: 'I Was Wrong About Apple - Here\'s The Truth', explanation: 'Admission + correction builds trust', power: 85 },
      { category: 'controversy', template: 'Why I Quit [Popular Thing]', example: 'Why I Quit My $200K Job', explanation: 'Going against the grain sparks curiosity', power: 88 },
      
      // How-To/Tutorial
      { category: 'howto', template: 'How To [Goal] (Step By Step)', example: 'How To Start A YouTube Channel (Step By Step)', explanation: 'Clear promise of complete guide', power: 86 },
      { category: 'howto', template: 'The Complete Guide To [X] For [Audience]', example: 'The Complete Guide To Investing For Beginners', explanation: 'Comprehensive resource promise', power: 84 },
      { category: 'howto', template: '[X] Tutorial For Absolute Beginners', example: 'Python Tutorial For Absolute Beginners', explanation: 'Low barrier, welcoming to newbies', power: 82 },
      { category: 'howto', template: 'Master [X] In [Time] (Full Course)', example: 'Master Excel In 60 Minutes (Full Course)', explanation: 'Time-bounded mastery promise', power: 88 },
      { category: 'howto', template: 'How To [X] Like A Pro', example: 'How To Edit Videos Like A Pro', explanation: 'Aspirational skill level promise', power: 80 },
      { category: 'howto', template: '[X] Explained In [Short Time]', example: 'Blockchain Explained In 5 Minutes', explanation: 'Complex topic made accessible', power: 85 },
      
      // Story/Personal
      { category: 'story', template: 'I Tried [X] For [Time] - Here\'s What Happened', example: 'I Tried Cold Showers For 30 Days - Here\'s What Happened', explanation: 'Personal experiment, transformation narrative', power: 91 },
      { category: 'story', template: 'How [X] Changed My Life', example: 'How Meditation Changed My Life', explanation: 'Personal transformation story', power: 83 },
      { category: 'story', template: 'My [X] Journey: From [A] to [B]', example: 'My Weight Loss Journey: From 250 to 180 Pounds', explanation: 'Transformation arc with specifics', power: 86 },
      { category: 'story', template: 'I Spent [Time/Money] On [X] - Was It Worth It?', example: 'I Spent $10,000 On Courses - Was It Worth It?', explanation: 'Investment + honest review promise', power: 88 },
      { category: 'story', template: 'A Day In My Life As [Role/Situation]', example: 'A Day In My Life As A Software Engineer', explanation: 'Voyeuristic, relatable content', power: 79 },
      
      // Reveal/Secret
      { category: 'reveal', template: 'The Secret To [Desirable Outcome]', example: 'The Secret To Building Muscle Fast', explanation: 'Implies exclusive knowledge', power: 87 },
      { category: 'reveal', template: '[X] Exposed: What They Don\'t Want You To Know', example: 'The Fitness Industry Exposed: What They Don\'t Want You To Know', explanation: 'Conspiracy angle drives clicks', power: 85 },
      { category: 'reveal', template: 'The Hidden [X] In [Common Thing]', example: 'The Hidden Fees In Your Phone Bill', explanation: 'Reveals what viewer missed', power: 84 },
      { category: 'reveal', template: '[Expert\'s] Secret [X] Method', example: 'Navy SEAL\'s Secret Morning Routine', explanation: 'Authority figure + secret combo', power: 89 },
      { category: 'reveal', template: 'How [Successful People] Actually [Do X]', example: 'How Billionaires Actually Spend Their Money', explanation: 'Behind-the-scenes of success', power: 86 },
      
      // Comparison
      { category: 'comparison', template: '[X] vs [Y]: Which Is Better?', example: 'iPhone vs Android: Which Is Better in 2024?', explanation: 'Comparison for decision-making', power: 85 },
      { category: 'comparison', template: 'I Compared [N] [X] So You Don\'t Have To', example: 'I Compared 10 Standing Desks So You Don\'t Have To', explanation: 'Viewer service + research done', power: 88 },
      { category: 'comparison', template: '[Cheap X] vs [Expensive X]: Can You Tell?', example: '$20 vs $200 Headphones: Can You Tell The Difference?', explanation: 'Value curiosity + blind test', power: 90 },
      { category: 'comparison', template: '[Amateur] vs [Pro]: Who Wins?', example: 'Beginner vs Professional Chef: Who Makes Better Pasta?', explanation: 'Underdog narrative + competition', power: 87 },
      
      // Urgency/Timely
      { category: 'urgency', template: 'Don\'t [Action] Until You Watch This', example: 'Don\'t Buy A Car Until You Watch This', explanation: 'Warning creates urgency', power: 86 },
      { category: 'urgency', template: '[X] In [Year]: Everything Changed', example: 'SEO In 2024: Everything Changed', explanation: 'Timely update, FOMO', power: 84 },
      { category: 'urgency', template: 'Last Chance To [Opportunity]', example: 'Last Chance To Buy Bitcoin Under $50K', explanation: 'Scarcity and FOMO combined', power: 82 },
      { category: 'urgency', template: 'Why You Need To [Action] NOW', example: 'Why You Need To Learn AI NOW', explanation: 'Urgent call to action', power: 81 },
      { category: 'urgency', template: 'The [X] Era Is Over - Here\'s What\'s Next', example: 'The Smartphone Era Is Over - Here\'s What\'s Next', explanation: 'Paradigm shift narrative', power: 88 },
      
      // Social Proof
      { category: 'proof', template: 'How [N] People [Achieved X]', example: 'How 1000 People Became Millionaires', explanation: 'Mass proof = credibility', power: 84 },
      { category: 'proof', template: 'Why [Millions/Experts] Are [Doing X]', example: 'Why Millions Are Switching To Electric Cars', explanation: 'Trend/movement framing', power: 83 },
      { category: 'proof', template: 'The [X] That [Famous Person] Uses', example: 'The Routine That Elon Musk Uses Every Morning', explanation: 'Celebrity association', power: 86 },
      { category: 'proof', template: '[X] That Got Me [Impressive Result]', example: 'The Strategy That Got Me 100K Subscribers', explanation: 'Proven personal success', power: 88 },
      { category: 'proof', template: 'Rated #1 [X] By [Authority]', example: 'Rated #1 Productivity App By Tech Experts', explanation: 'Third-party validation', power: 80 }
    ];
  }

  renderHooks(hooks) {
    const container = document.getElementById('hooks-list');
    const countSpan = document.getElementById('hooks-visible-count');
    if (!container) return;

    const topic = document.getElementById('hook-topic')?.value.trim() || '';
    
    const categoryEmojis = {
      question: '❓',
      number: '🔢',
      curiosity: '🔮',
      controversy: '💥',
      howto: '📚',
      story: '📖',
      reveal: '🔓',
      comparison: '⚖️',
      urgency: '⏰',
      proof: '✅'
    };

    const categoryNames = {
      question: 'Question',
      number: 'Numbers',
      curiosity: 'Curiosity',
      controversy: 'Controversy',
      howto: 'How-To',
      story: 'Story',
      reveal: 'Reveal',
      comparison: 'Comparison',
      urgency: 'Urgency',
      proof: 'Social Proof'
    };

    if (hooks.length === 0) {
      container.innerHTML = '<div class="empty-state">No hooks match your filter</div>';
      if (countSpan) countSpan.textContent = '0';
      return;
    }

    container.innerHTML = hooks.map(h => {
      const preview = topic ? this.applyTopicToHook(h.template, topic) : h.example;
      const powerClass = h.power >= 90 ? 'power-high' : h.power >= 85 ? 'power-medium' : 'power-low';
      
      return `
        <div class="hook-item" data-template="${this.escapeHtml(h.template)}" data-example="${this.escapeHtml(h.example)}">
          <div class="hook-header">
            <span class="hook-category">${categoryEmojis[h.category] || '📌'} ${categoryNames[h.category] || h.category}</span>
            <span class="hook-power ${powerClass}" title="Estimated viral power">${h.power}% power</span>
          </div>
          <div class="hook-template">${this.escapeHtml(h.template)}</div>
          <div class="hook-preview" title="Click to use this title">${this.escapeHtml(preview)}</div>
          <div class="hook-explanation">${this.escapeHtml(h.explanation)}</div>
          <div class="hook-actions">
            <button class="hook-use-btn" title="Use this hook">Use Hook</button>
            <button class="hook-score-btn" title="Score example">Score</button>
          </div>
        </div>
      `;
    }).join('');

    if (countSpan) countSpan.textContent = hooks.length;

    // Event listeners
    container.querySelectorAll('.hook-item').forEach(item => {
      const useBtn = item.querySelector('.hook-use-btn');
      const scoreBtn = item.querySelector('.hook-score-btn');
      const preview = item.querySelector('.hook-preview');
      
      const loadHook = () => {
        const topic = document.getElementById('hook-topic')?.value.trim() || '';
        const template = item.dataset.template;
        const titleToUse = topic ? this.applyTopicToHook(template, topic) : template;
        
        const input = document.getElementById('title-input');
        input.value = titleToUse;
        document.getElementById('char-count').textContent = titleToUse.length;
        input.focus();
        this.updateTitleHealth(titleToUse);
        this.toast('Hook loaded! ' + (topic ? 'Customize as needed' : 'Fill in the [brackets]'), 'success');
        
        // Scroll to input
        input.scrollIntoView({ behavior: 'smooth', block: 'center' });
      };
      
      useBtn?.addEventListener('click', loadHook);
      preview?.addEventListener('click', loadHook);
      
      scoreBtn?.addEventListener('click', async () => {
        const topic = document.getElementById('hook-topic')?.value.trim() || '';
        const template = item.dataset.template;
        const example = item.dataset.example;
        const titleToScore = topic ? this.applyTopicToHook(template, topic) : example;
        
        const input = document.getElementById('title-input');
        input.value = titleToScore;
        document.getElementById('char-count').textContent = titleToScore.length;
        this.updateTitleHealth(titleToScore);
        await this.scoreTitle();
        
        // Scroll to results
        document.getElementById('score-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  applyTopicToHook(template, topic) {
    // Replace common placeholders with the topic
    let result = template;
    
    // Replace [X] with the topic (capitalized properly)
    const capTopic = topic.charAt(0).toUpperCase() + topic.slice(1);
    result = result.replace(/\[X\]/g, capTopic);
    
    // Replace other common placeholders with sensible defaults
    result = result.replace(/\[N\]/g, '7');
    result = result.replace(/\[Time\]/g, '30 Days');
    result = result.replace(/\[Year\]/g, '2024');
    result = result.replace(/\[Y\]/g, 'Wrong');
    result = result.replace(/\[A\]/g, 'Zero');
    result = result.replace(/\[B\]/g, 'Success');
    result = result.replace(/\[Action\]/g, `Use ${capTopic}`);
    result = result.replace(/\[Person\]/g, 'Anyone');
    result = result.replace(/\[People\]/g, 'People');
    result = result.replace(/\[Audience\]/g, 'Beginners');
    result = result.replace(/\[Popular Thing\]/g, capTopic);
    result = result.replace(/\[Common Thing\]/g, capTopic);
    result = result.replace(/\[Desirable Outcome\]/g, `Mastering ${capTopic}`);
    result = result.replace(/\[Impressive Feat\]/g, `Master ${capTopic}`);
    result = result.replace(/\[Goal\]/g, `Learn ${capTopic}`);
    result = result.replace(/\[Experience\]/g, `Working With ${capTopic}`);
    result = result.replace(/\[State\/Condition\]/g, `A ${capTopic} Expert`);
    result = result.replace(/\[Popular Topic\]/g, capTopic);
    result = result.replace(/\[Surprising Fact\]/g, 'A Waste Of Time');
    result = result.replace(/\[Hypothetical Scenario\]/g, `${capTopic} Disappeared Tomorrow`);
    result = result.replace(/\[Behavior\]/g, `Obsess Over ${capTopic}`);
    result = result.replace(/\[Mysterious Thing\]/g, `${capTopic} Went Viral`);
    result = result.replace(/\[Common Advice\]/g, `Focusing On ${capTopic}`);
    result = result.replace(/\[Role\/Situation\]/g, `${capTopic} Expert`);
    result = result.replace(/\[Expert\'s\]/g, "World's Top");
    result = result.replace(/\[Famous Person\]/g, 'Experts');
    result = result.replace(/\[Successful People\]/g, 'Top Performers');
    result = result.replace(/\[Authority\]/g, 'Experts');
    result = result.replace(/\[Impressive Result\]/g, `Success With ${capTopic}`);
    result = result.replace(/\[Time\/Money\]/g, '1000 Hours');
    result = result.replace(/\[Short Time\]/g, '5 Minutes');
    result = result.replace(/\[Cheap X\]/g, `$10 ${capTopic}`);
    result = result.replace(/\[Expensive X\]/g, `$500 ${capTopic}`);
    result = result.replace(/\[Amateur\]/g, 'Beginner');
    result = result.replace(/\[Pro\]/g, 'Expert');
    result = result.replace(/\[Millions\/Experts\]/g, 'Millions');
    result = result.replace(/\[Opportunity\]/g, `Get Into ${capTopic}`);

    return result;
  }

  updateHookPreviews() {
    const topic = document.getElementById('hook-topic')?.value.trim() || '';
    const container = document.getElementById('hooks-list');
    if (!container) return;

    container.querySelectorAll('.hook-item').forEach(item => {
      const template = item.dataset.template;
      const example = item.dataset.example;
      const preview = item.querySelector('.hook-preview');
      if (preview) {
        preview.textContent = topic ? this.applyTopicToHook(template, topic) : example;
      }
    });
  }

  loadScoreHistory() {
    try {
      const raw = localStorage.getItem('yta_score_history');
      this.scoreHistory = raw ? JSON.parse(raw) : [];
    } catch {
      this.scoreHistory = [];
    }
    this.renderScoreHistory();
  }

  saveScoreHistory() {
    localStorage.setItem('yta_score_history', JSON.stringify(this.scoreHistory.slice(0, 30)));
    this.updateStatusBar();
  }

  addToScoreHistory(scoreResult) {
    const entry = {
      title: scoreResult.title,
      score: scoreResult.score,
      grade: scoreResult.grade,
      at: new Date().toISOString()
    };

    // Dedupe by exact title
    this.scoreHistory = [
      entry,
      ...(this.scoreHistory || []).filter(e => e.title.toLowerCase() !== entry.title.toLowerCase())
    ].slice(0, 30);

    this.saveScoreHistory();
    this.renderScoreHistory();
    
    // Track achievement
    if (window.achievementTracker) {
      window.achievementTracker.trackScore(scoreResult.score, scoreResult.title);
    }
  }

  clearScoreHistory() {
    if (!confirm('Clear score history?')) return;
    this.scoreHistory = [];
    this.saveScoreHistory();
    this.renderScoreHistory();
    this.toast('History cleared', 'success');
  }

  // Compare mode
  async compareTitleVsTrending() {
    const input = document.getElementById('title-input');
    const title = input.value.trim();
    
    if (!title) {
      this.toast('Enter a title first!', 'error');
      return;
    }

    if (this.videos.length === 0) {
      this.toast('Load trending videos first (Trending tab)', 'error');
      return;
    }

    // Score user's title
    const userRes = await fetch('/api/score', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title })
    });
    const userData = await userRes.json();

    // Get top 5 trending titles and their scores
    const topTrending = this.videos.slice(0, 5);
    const trendingScores = await Promise.all(
      topTrending.map(async v => {
        const res = await fetch('/api/score', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: v.title })
        });
        const data = await res.json();
        return { title: v.title, score: data.score, grade: data.grade, views: v.viewCount };
      })
    );

    // Calculate average trending score
    const avgTrendingScore = Math.round(trendingScores.reduce((sum, t) => sum + t.score, 0) / trendingScores.length);

    // Show comparison
    this.showTrendingComparison(userData, trendingScores, avgTrendingScore);
  }

  async decodeTitle() {
    const input = document.getElementById('title-input');
    const title = input.value.trim();
    
    if (!title) {
      this.toast('Enter a title first!', 'error');
      return;
    }

    try {
      const res = await fetch('/api/decode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title })
      });
      const data = await res.json();
      this.showDecodeModal(data);
    } catch (e) {
      this.toast('Decode failed', 'error');
    }
  }

  showDecodeModal(data) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    
    const componentColors = {
      hook: '#3498db',
      number: '#9b59b6',
      bracket: '#e67e22',
      emotion: '#e74c3c',
      emphasis: '#f39c12',
      structure: '#1abc9c',
      visual: '#fd79a8',
      pattern: '#00cec9'
    };

    modal.innerHTML = `
      <div class="decode-modal">
        <h3>🔬 Title Decoded</h3>
        
        <div class="decoded-title">"${this.escapeHtml(data.title)}"</div>
        
        <div class="decode-stats">
          <span>${data.length} chars</span>
          <span>${data.wordCount} words</span>
          <span>${data.structure.type}</span>
        </div>

        <div class="components-list">
          <h4>Components Found:</h4>
          ${data.components.length === 0 ? '<p class="empty">No specific components detected</p>' : 
            data.components.map(c => `
              <div class="component-item" style="border-left-color: ${componentColors[c.type] || '#666'}">
                <span class="comp-type">${c.type.toUpperCase()}</span>
                <span class="comp-value">${c.value}</span>
                <span class="comp-desc">${c.desc}</span>
              </div>
            `).join('')}
        </div>

        ${data.structure.segments && data.structure.segments.length > 1 ? `
          <div class="structure-breakdown">
            <h4>Structure:</h4>
            <div class="segments">
              ${data.structure.segments.map((s, i) => `
                <span class="segment">${i + 1}. ${this.escapeHtml(s)}</span>
              `).join('<span class="seg-arrow">→</span>')}
            </div>
            ${data.structure.hint ? `<p class="structure-hint">${data.structure.hint}</p>` : ''}
          </div>
        ` : ''}

        <button class="btn secondary" onclick="this.closest('.modal').remove()">Close</button>
      </div>
    `;

    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
  }

  showBatchScoreModal() {
    // Store bulk scores for filtering/sorting
    let bulkScores = [];
    let currentSort = 'score-desc';
    let currentFilter = 'all';
    
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
      <div class="bulk-import-modal">
        <div class="bulk-header">
          <h3>📋 Bulk Title Import & Analysis</h3>
          <button class="modal-close-btn" onclick="this.closest('.modal').remove()">✕</button>
        </div>
        <p class="section-desc">Import up to 50 titles — paste, upload a file, or try sample titles</p>
        
        <div class="bulk-input-section">
          <div class="bulk-input-tabs">
            <button class="bulk-tab active" data-mode="paste">📝 Paste</button>
            <button class="bulk-tab" data-mode="upload">📁 Upload File</button>
          </div>
          
          <div class="bulk-paste-area" id="bulk-paste-area">
            <textarea id="batch-titles" placeholder="Paste titles here, one per line...

Example:
How I Made $10,000 in One Week
10 Mistakes Every Beginner Makes
Why Nobody Talks About This Secret Trick" rows="8"></textarea>
            <div class="bulk-input-footer">
              <span id="title-count">0 titles</span>
              <button id="load-samples" class="btn-link">Load sample titles</button>
              <button id="clear-input" class="btn-link">Clear</button>
            </div>
          </div>
          
          <div class="bulk-upload-area hidden" id="bulk-upload-area">
            <div class="file-drop-zone" id="file-drop-zone">
              <div class="drop-icon">📄</div>
              <p>Drag & drop a .txt or .csv file here</p>
              <p class="drop-hint">or</p>
              <input type="file" id="file-input" accept=".txt,.csv" hidden>
              <button id="browse-btn" class="btn secondary">Browse Files</button>
            </div>
            <p class="file-hint">Supported: .txt (one title per line) or .csv (first column = titles)</p>
          </div>
        </div>
        
        <div class="bulk-actions">
          <button id="run-batch" class="btn primary">🚀 Score All Titles</button>
          <div class="bulk-progress hidden" id="bulk-progress">
            <div class="progress-bar">
              <div class="progress-fill" id="progress-fill"></div>
            </div>
            <span class="progress-text" id="progress-text">0 / 0</span>
          </div>
        </div>
        
        <div id="bulk-results" class="bulk-results hidden">
          <div class="bulk-stats" id="bulk-stats"></div>
          
          <div class="bulk-controls">
            <div class="bulk-sort">
              <label>Sort:</label>
              <select id="bulk-sort">
                <option value="score-desc">Highest Score</option>
                <option value="score-asc">Lowest Score</option>
                <option value="alpha">Alphabetical</option>
                <option value="length">Length</option>
              </select>
            </div>
            <div class="bulk-filter">
              <label>Filter:</label>
              <select id="bulk-filter">
                <option value="all">All Scores</option>
                <option value="90+">90+ (A+)</option>
                <option value="80+">80+ (A/A+)</option>
                <option value="70+">70+ (B+)</option>
                <option value="below70">Below 70</option>
              </select>
            </div>
            <input type="text" id="bulk-search" placeholder="🔍 Search..." class="bulk-search-input">
          </div>
          
          <div class="bulk-export-bar">
            <span id="filtered-count">0 titles</span>
            <button id="export-bulk-csv" class="btn secondary btn-sm">📥 Export CSV</button>
            <button id="copy-bulk-winners" class="btn secondary btn-sm">📋 Copy Top 5</button>
          </div>
          
          <div class="bulk-table-container">
            <table class="bulk-table" id="bulk-table">
              <thead>
                <tr>
                  <th class="col-rank">#</th>
                  <th class="col-title">Title</th>
                  <th class="col-score">Score</th>
                  <th class="col-grade">Grade</th>
                  <th class="col-actions">Actions</th>
                </tr>
              </thead>
              <tbody id="bulk-table-body"></tbody>
            </table>
          </div>
        </div>
        
        <div class="bulk-footer">
          <button class="btn secondary" onclick="this.closest('.modal').remove()">Close</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });

    const textarea = modal.querySelector('#batch-titles');
    const titleCountEl = modal.querySelector('#title-count');
    const resultsDiv = modal.querySelector('#bulk-results');
    const progressDiv = modal.querySelector('#bulk-progress');
    const progressFill = modal.querySelector('#progress-fill');
    const progressText = modal.querySelector('#progress-text');
    const runBtn = modal.querySelector('#run-batch');

    // Update title count as user types
    const updateTitleCount = () => {
      const titles = textarea.value.split('\n').filter(t => t.trim()).length;
      titleCountEl.textContent = `${titles} title${titles !== 1 ? 's' : ''}${titles > 50 ? ' (max 50 will be scored)' : ''}`;
    };
    textarea.addEventListener('input', updateTitleCount);

    // Tab switching
    modal.querySelectorAll('.bulk-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        modal.querySelectorAll('.bulk-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        const mode = tab.dataset.mode;
        modal.querySelector('#bulk-paste-area').classList.toggle('hidden', mode !== 'paste');
        modal.querySelector('#bulk-upload-area').classList.toggle('hidden', mode !== 'upload');
      });
    });

    // Load sample titles
    modal.querySelector('#load-samples').addEventListener('click', () => {
      const samples = [
        'How I Made $10,000 in One Week Without Working',
        '10 Mistakes Every Beginner Makes (And How to Fix Them)',
        'Why Nobody Talks About This Simple Trick',
        'I Tried the Viral Morning Routine for 30 Days',
        'The Truth About Making Money Online in 2024',
        'STOP Doing This If You Want to Succeed',
        '5 Things Rich People Never Tell You',
        'This Changed Everything for Me',
        'Why 99% of People Will Never Understand This',
        'The SECRET Method Top Creators Use',
        'I Asked a Millionaire How to Get Rich (His Answer Shocked Me)',
        'What Happened When I Quit Social Media for a Month',
        '7 Habits That Will Transform Your Life',
        'This ONE Thing Made Me More Productive Than Ever',
        'The Biggest Lie You\'ve Been Told About Success'
      ];
      textarea.value = samples.join('\n');
      updateTitleCount();
      this.toast('Loaded 15 sample titles', 'success');
    });

    // Clear input
    modal.querySelector('#clear-input').addEventListener('click', () => {
      textarea.value = '';
      updateTitleCount();
    });

    // File upload handling
    const fileInput = modal.querySelector('#file-input');
    const dropZone = modal.querySelector('#file-drop-zone');

    modal.querySelector('#browse-btn').addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', (e) => this.handleBulkFileUpload(e.target.files[0], textarea, updateTitleCount, modal));

    dropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropZone.classList.add('drag-over');
    });

    dropZone.addEventListener('dragleave', () => {
      dropZone.classList.remove('drag-over');
    });

    dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropZone.classList.remove('drag-over');
      const file = e.dataTransfer.files[0];
      if (file) this.handleBulkFileUpload(file, textarea, updateTitleCount, modal);
    });

    // Run batch scoring
    runBtn.addEventListener('click', async () => {
      const titles = textarea.value.split('\n').map(t => t.trim()).filter(t => t).slice(0, 50);
      
      if (titles.length === 0) {
        this.toast('Enter at least one title', 'error');
        return;
      }

      runBtn.disabled = true;
      progressDiv.classList.remove('hidden');
      resultsDiv.classList.add('hidden');
      bulkScores = [];

      try {
        // Score titles with progress
        for (let i = 0; i < titles.length; i++) {
          const res = await fetch('/api/score', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title: titles[i] })
          });
          const score = await res.json();
          bulkScores.push(score);
          
          // Update progress
          const pct = ((i + 1) / titles.length) * 100;
          progressFill.style.width = `${pct}%`;
          progressText.textContent = `${i + 1} / ${titles.length}`;
        }

        // Show results
        this.renderBulkResults(modal, bulkScores, currentSort, currentFilter);
        resultsDiv.classList.remove('hidden');
        this.toast(`Scored ${bulkScores.length} titles!`, 'success');
        
        // Track achievement (only if 10+ titles)
        if (bulkScores.length >= 10 && window.achievementTracker) {
          window.achievementTracker.trackBulkScore();
        }

      } catch (e) {
        console.error('Bulk scoring failed:', e);
        this.toast('Scoring failed', 'error');
      } finally {
        runBtn.disabled = false;
        progressDiv.classList.add('hidden');
        progressFill.style.width = '0%';
      }
    });

    // Sort/filter controls
    modal.querySelector('#bulk-sort').addEventListener('change', (e) => {
      currentSort = e.target.value;
      this.renderBulkResults(modal, bulkScores, currentSort, currentFilter);
    });

    modal.querySelector('#bulk-filter').addEventListener('change', (e) => {
      currentFilter = e.target.value;
      this.renderBulkResults(modal, bulkScores, currentSort, currentFilter);
    });

    modal.querySelector('#bulk-search').addEventListener('input', (e) => {
      this.renderBulkResults(modal, bulkScores, currentSort, currentFilter, e.target.value);
    });

    // Export CSV
    modal.querySelector('#export-bulk-csv').addEventListener('click', () => {
      this.exportBulkCSV(bulkScores, currentSort, currentFilter);
    });

    // Copy top 5
    modal.querySelector('#copy-bulk-winners').addEventListener('click', () => {
      const sorted = [...bulkScores].sort((a, b) => b.score - a.score).slice(0, 5);
      const text = sorted.map((s, i) => `${i + 1}. ${s.title} (${s.score}/100)`).join('\n');
      navigator.clipboard.writeText(text);
      this.toast('Top 5 titles copied!', 'success');
    });
  }

  handleBulkFileUpload(file, textarea, updateTitleCount, modal) {
    if (!file) return;

    const ext = file.name.split('.').pop().toLowerCase();
    if (!['txt', 'csv'].includes(ext)) {
      this.toast('Please upload a .txt or .csv file', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      let lines = e.target.result.split('\n').map(l => l.trim()).filter(l => l);
      
      // For CSV, extract first column (handle quoted values)
      if (ext === 'csv') {
        lines = lines.map(line => {
          // Simple CSV parsing - handle quoted values
          if (line.startsWith('"')) {
            const match = line.match(/^"([^"]*)"/)
            return match ? match[1] : line.split(',')[0];
          }
          return line.split(',')[0];
        });
        // Skip header row if it looks like a header
        if (lines[0] && /^(title|name|headline)/i.test(lines[0])) {
          lines = lines.slice(1);
        }
      }

      textarea.value = lines.slice(0, 50).join('\n');
      updateTitleCount();
      
      // Switch to paste tab to show content
      modal.querySelectorAll('.bulk-tab').forEach(t => t.classList.remove('active'));
      modal.querySelector('.bulk-tab[data-mode="paste"]').classList.add('active');
      modal.querySelector('#bulk-paste-area').classList.remove('hidden');
      modal.querySelector('#bulk-upload-area').classList.add('hidden');
      
      this.toast(`Loaded ${Math.min(lines.length, 50)} titles from ${file.name}`, 'success');
    };
    reader.readAsText(file);
  }

  renderBulkResults(modal, scores, sortBy, filterBy, searchTerm = '') {
    let filtered = [...scores];

    // Apply search
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(s => s.title.toLowerCase().includes(term));
    }

    // Apply filter
    switch (filterBy) {
      case '90+': filtered = filtered.filter(s => s.score >= 90); break;
      case '80+': filtered = filtered.filter(s => s.score >= 80); break;
      case '70+': filtered = filtered.filter(s => s.score >= 70); break;
      case 'below70': filtered = filtered.filter(s => s.score < 70); break;
    }

    // Apply sort
    switch (sortBy) {
      case 'score-desc': filtered.sort((a, b) => b.score - a.score); break;
      case 'score-asc': filtered.sort((a, b) => a.score - b.score); break;
      case 'alpha': filtered.sort((a, b) => a.title.localeCompare(b.title)); break;
      case 'length': filtered.sort((a, b) => a.title.length - b.title.length); break;
    }

    // Update stats
    const statsEl = modal.querySelector('#bulk-stats');
    const avgScore = scores.length > 0 ? Math.round(scores.reduce((sum, s) => sum + s.score, 0) / scores.length) : 0;
    const bestTitle = [...scores].sort((a, b) => b.score - a.score)[0];
    const worstTitle = [...scores].sort((a, b) => a.score - b.score)[0];
    
    const gradeDistribution = { 'A+': 0, 'A': 0, 'B': 0, 'C': 0, 'D': 0, 'F': 0 };
    scores.forEach(s => {
      const grade = s.grade.replace('-', '').replace('+', '+').split('-')[0];
      if (gradeDistribution[grade] !== undefined) gradeDistribution[grade]++;
      else if (s.score >= 90) gradeDistribution['A+']++;
      else if (s.score >= 80) gradeDistribution['A']++;
      else if (s.score >= 70) gradeDistribution['B']++;
      else if (s.score >= 60) gradeDistribution['C']++;
      else if (s.score >= 50) gradeDistribution['D']++;
      else gradeDistribution['F']++;
    });

    statsEl.innerHTML = `
      <div class="bulk-stat">
        <span class="stat-value">${scores.length}</span>
        <span class="stat-label">Titles</span>
      </div>
      <div class="bulk-stat">
        <span class="stat-value">${avgScore}</span>
        <span class="stat-label">Avg Score</span>
      </div>
      <div class="bulk-stat highlight">
        <span class="stat-value">${bestTitle ? bestTitle.score : '-'}</span>
        <span class="stat-label">Best</span>
      </div>
      <div class="bulk-stat">
        <span class="stat-value">${worstTitle ? worstTitle.score : '-'}</span>
        <span class="stat-label">Worst</span>
      </div>
      <div class="grade-dist">
        ${Object.entries(gradeDistribution).filter(([g, c]) => c > 0).map(([grade, count]) => 
          `<span class="grade-chip grade-${grade.toLowerCase().replace('+', 'plus')}">${grade}: ${count}</span>`
        ).join('')}
      </div>
    `;

    // Update filtered count
    modal.querySelector('#filtered-count').textContent = `${filtered.length} of ${scores.length} titles`;

    // Render table
    const tbody = modal.querySelector('#bulk-table-body');
    tbody.innerHTML = filtered.map((s, i) => `
      <tr class="${i === 0 && sortBy === 'score-desc' ? 'winner-row' : ''}" data-title="${this.escapeHtml(s.title)}">
        <td class="col-rank">${i === 0 && sortBy === 'score-desc' ? '🏆' : i + 1}</td>
        <td class="col-title">
          <span class="title-text" title="${this.escapeHtml(s.title)}">${this.escapeHtml(s.title)}</span>
          <span class="title-length">${s.title.length}c</span>
        </td>
        <td class="col-score">
          <span class="score-pill score-${s.grade.toLowerCase().replace('+', 'plus').replace('-', 'minus')}">${s.score}</span>
        </td>
        <td class="col-grade">${s.grade}</td>
        <td class="col-actions">
          <button class="btn-icon btn-use" title="Use in Scorer">✨</button>
          <button class="btn-icon btn-save" title="Save to Swipe File">💾</button>
          <button class="btn-icon btn-copy" title="Copy">📋</button>
        </td>
      </tr>
    `).join('');

    // Add action handlers
    tbody.querySelectorAll('.btn-use').forEach((btn, i) => {
      btn.addEventListener('click', () => {
        document.getElementById('title-input').value = filtered[i].title;
        this.updateHealthIndicator(filtered[i].title);
        this.updateYouTubePreview(filtered[i].title);
        modal.remove();
        this.switchToTab('scorer');
        this.toast('Title loaded in Scorer', 'success');
      });
    });

    tbody.querySelectorAll('.btn-save').forEach((btn, i) => {
      btn.addEventListener('click', () => {
        this.addToSwipeFile(filtered[i].title, 'Bulk Import', filtered[i].score);
        this.toast('Saved to Swipe File!', 'success');
      });
    });

    tbody.querySelectorAll('.btn-copy').forEach((btn, i) => {
      btn.addEventListener('click', () => {
        navigator.clipboard.writeText(filtered[i].title);
        this.toast('Copied!', 'success');
      });
    });
  }

  exportBulkCSV(scores, sortBy, filterBy) {
    let data = [...scores];
    
    // Apply same sorting
    switch (sortBy) {
      case 'score-desc': data.sort((a, b) => b.score - a.score); break;
      case 'score-asc': data.sort((a, b) => a.score - b.score); break;
      case 'alpha': data.sort((a, b) => a.title.localeCompare(b.title)); break;
      case 'length': data.sort((a, b) => a.title.length - b.title.length); break;
    }

    // Apply filter
    switch (filterBy) {
      case '90+': data = data.filter(s => s.score >= 90); break;
      case '80+': data = data.filter(s => s.score >= 80); break;
      case '70+': data = data.filter(s => s.score >= 70); break;
      case 'below70': data = data.filter(s => s.score < 70); break;
    }

    const csvContent = 'Rank,Title,Score,Grade,Length\n' + 
      data.map((s, i) => 
        `${i + 1},"${s.title.replace(/"/g, '""')}",${s.score},${s.grade},${s.title.length}`
      ).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bulk-title-scores-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    this.toast('CSV exported!', 'success');
  }

  showTrendingComparison(userScore, trendingScores, avgScore) {
    const diff = userScore.score - avgScore;
    const isAbove = diff > 0;
    
    const html = `
      <div class="trending-comparison-modal">
        <h3>📊 Your Title vs Trending</h3>
        
        <div class="comparison-summary">
          <div class="your-score">
            <div class="big-num">${userScore.score}</div>
            <div class="label">Your Score</div>
          </div>
          <div class="vs-indicator ${isAbove ? 'above' : 'below'}">
            ${isAbove ? '↑' : '↓'} ${Math.abs(diff)} pts ${isAbove ? 'above' : 'below'} average
          </div>
          <div class="avg-score">
            <div class="big-num">${avgScore}</div>
            <div class="label">Trending Avg</div>
          </div>
        </div>

        <div class="trending-titles-list">
          <h4>Top 5 Trending Titles</h4>
          ${trendingScores.map(t => `
            <div class="trending-compare-item">
              <span class="score-badge">${t.score}</span>
              <span class="title">${this.escapeHtml(t.title.substring(0, 50))}${t.title.length > 50 ? '...' : ''}</span>
              <span class="views">${this.formatNumber(t.views)}</span>
            </div>
          `).join('')}
        </div>

        <button class="btn secondary" onclick="this.parentElement.remove()">Close</button>
      </div>
    `;

    // Create modal overlay
    const overlay = document.createElement('div');
    overlay.className = 'modal';
    overlay.innerHTML = html;
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.remove();
    });
    document.body.appendChild(overlay);
  }

  shareScore() {
    if (!this.lastScoreResult) {
      this.toast('Score a title first!', 'error');
      return;
    }
    
    const r = this.lastScoreResult;
    const text = `📊 YouTube Title Score

"${r.title}"

Score: ${r.score}/100 (${r.grade})

📏 Length: ${r.scores.length}/20
✨ Clarity: ${r.scores.clarity}/20
❤️ Emotion: ${r.scores.emotion}/20
🎯 Curiosity: ${r.scores.curiosity}/20
📍 Specificity: ${r.scores.specificity}/20

Scored with YouTube Title Analyzer`;

    this.copyToClipboard(text);
  }

  async findSimilarTitles() {
    const input = document.getElementById('title-input');
    const userTitle = input.value.trim();
    
    if (!userTitle) {
      this.toast('Enter a title first!', 'error');
      return;
    }
    
    if (!this.videos || this.videos.length === 0) {
      this.toast('Load trending videos first (go to Trending tab)', 'error');
      return;
    }
    
    const btn = document.getElementById('find-similar-btn');
    btn.disabled = true;
    btn.textContent = 'Finding...';
    
    try {
      // Extract keywords from user title
      const userWords = userTitle.toLowerCase()
        .replace(/[^\w\s]/g, '')
        .split(/\s+/)
        .filter(w => w.length > 3);
      
      // Check patterns in user title
      const userHasEmoji = /[\u{1F300}-\u{1F9FF}]/u.test(userTitle);
      const userHasNumber = /\d/.test(userTitle);
      const userHasQuestion = userTitle.includes('?');
      const userHasCaps = /\b[A-Z]{2,}\b/.test(userTitle);
      const userHasBracket = /[\[\(]/.test(userTitle);
      
      // Score each trending title for similarity
      const scored = this.videos.map(video => {
        let matchScore = 0;
        const reasons = [];
        
        const title = video.title.toLowerCase();
        
        // Keyword matches
        const keywordMatches = userWords.filter(w => title.includes(w));
        if (keywordMatches.length > 0) {
          matchScore += keywordMatches.length * 15;
          reasons.push(`Keywords: ${keywordMatches.slice(0, 2).join(', ')}`);
        }
        
        // Pattern matches
        if (userHasNumber && /\d/.test(video.title)) {
          matchScore += 10;
          reasons.push('Numbers');
        }
        if (userHasQuestion && video.title.includes('?')) {
          matchScore += 10;
          reasons.push('Question');
        }
        if (userHasCaps && /\b[A-Z]{2,}\b/.test(video.title)) {
          matchScore += 5;
          reasons.push('CAPS');
        }
        if (userHasBracket && /[\[\(]/.test(video.title)) {
          matchScore += 5;
          reasons.push('Brackets');
        }
        
        // Length similarity (within 15 chars)
        if (Math.abs(video.title.length - userTitle.length) <= 15) {
          matchScore += 5;
        }
        
        return {
          ...video,
          matchScore,
          reasons
        };
      });
      
      // Sort by match score and take top results
      const similar = scored
        .filter(v => v.matchScore > 10)
        .sort((a, b) => b.matchScore - a.matchScore)
        .slice(0, 8);
      
      this.renderSimilarTitles(similar);
      
    } catch (e) {
      console.error('Find similar failed:', e);
      this.toast('Failed to find similar titles', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = '🔍 Similar';
    }
  }
  
  renderSimilarTitles(titles) {
    const container = document.getElementById('similar-titles');
    const list = document.getElementById('similar-list');
    
    if (titles.length === 0) {
      list.innerHTML = '<div class="empty-state">No similar titles found. Try different keywords or patterns.</div>';
      container.classList.remove('hidden');
      return;
    }
    
    list.innerHTML = titles.map(t => `
      <div class="similar-item">
        <div class="similar-title">${this.escapeHtml(t.title)}</div>
        <div class="similar-meta">
          <span class="match-badge">${t.matchScore}% match</span>
          <span>${t.reasons.slice(0, 2).join(', ')}</span>
          <span>${this.formatNumber(t.viewCount)} views</span>
        </div>
        <div class="similar-actions">
          <button class="btn-copy" data-title="${this.escapeHtml(t.title)}">📋</button>
          <button class="btn-use" data-title="${this.escapeHtml(t.title)}">Use</button>
        </div>
      </div>
    `).join('');
    
    // Wire up buttons
    list.querySelectorAll('.btn-copy').forEach(btn => {
      btn.addEventListener('click', () => this.copyToClipboard(btn.dataset.title, btn));
    });
    list.querySelectorAll('.btn-use').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById('title-input').value = btn.dataset.title;
        document.getElementById('title-input').dispatchEvent(new Event('input'));
        container.classList.add('hidden');
        this.toast('Title copied to input!', 'success');
      });
    });
    
    container.classList.remove('hidden');
  }

  // Smart Title Rewriter - Transform titles using proven patterns
  rewriteTitle() {
    const input = document.getElementById('title-input');
    const title = input.value.trim();
    
    if (!title) {
      this.toast('Enter a title first!', 'error');
      return;
    }
    
    // Extract topic from title (remove common patterns, brackets, etc.)
    const topic = this.extractTopic(title);
    
    // Generate rewrites using different patterns
    const rewrites = this.generateRewrites(topic, title);
    
    // Show modal with rewrites
    this.showRewriteModal(title, topic, rewrites);
  }
  
  extractTopic(title) {
    let topic = title;
    
    // Remove common prefixes
    const prefixes = [
      /^(how to|why|what|when|where|the|a|an|my|i|we)\s+/i,
      /^\d+\s*(ways?|tips?|tricks?|reasons?|things?|steps?|secrets?|hacks?|mistakes?|facts?|ideas?)\s*(to|for|about|that|you|why|how)?\s*/i,
      /^(ultimate|complete|best|top|amazing|incredible|insane|crazy|shocking)\s+/i,
      /^(guide|tutorial|review|explained|breakdown|analysis)\s*(to|of|for|:|-|–)?\s*/i,
    ];
    
    for (const prefix of prefixes) {
      topic = topic.replace(prefix, '');
    }
    
    // Remove common suffixes
    const suffixes = [
      /\s*[\[\(].+[\]\)]\s*$/,  // Remove [2024], (Tutorial), etc.
      /\s*[-–|:].+$/,          // Remove "- Here's Why", ": Complete Guide"
      /\s*\?+$/,               // Remove question marks
      /\s*!+$/,                // Remove exclamation marks
      /\s*(explained|tutorial|guide|review|reaction|challenge|\d{4})$/i,
    ];
    
    for (const suffix of suffixes) {
      topic = topic.replace(suffix, '');
    }
    
    // Remove emojis
    topic = topic.replace(/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu, '').trim();
    
    // Clean up ALL CAPS words (convert to title case)
    topic = topic.replace(/\b[A-Z]{2,}\b/g, match => 
      match.charAt(0) + match.slice(1).toLowerCase()
    );
    
    return topic.trim() || title;
  }
  
  generateRewrites(topic, originalTitle) {
    const year = new Date().getFullYear();
    const numbers = [3, 5, 7, 10, 12, 15];
    const randomNum = numbers[Math.floor(Math.random() * numbers.length)];
    const topicCaps = topic.toUpperCase();
    
    // Pattern categories with multiple variations each
    const patterns = [
      // Listicle patterns
      {
        category: '📋 Listicle',
        variants: [
          `${randomNum} Ways to ${topic} That Actually Work`,
          `${randomNum} ${topic} Tips You Need to Know`,
          `${randomNum} Secrets About ${topic} Nobody Tells You`,
          `${randomNum} ${topic} Mistakes to Avoid`,
        ]
      },
      // Question patterns  
      {
        category: '❓ Question',
        variants: [
          `Why Is ${topic} So Popular Right Now?`,
          `Is ${topic} Worth It? The HONEST Truth`,
          `What Happens When You Try ${topic}?`,
          `Does ${topic} Actually Work?`,
        ]
      },
      // How-to patterns
      {
        category: '📖 How-To',
        variants: [
          `How to ${topic} (Complete Beginner Guide)`,
          `How to ${topic} in ${year} [Step by Step]`,
          `The Right Way to ${topic}`,
          `How I ${topic} (And You Can Too)`,
        ]
      },
      // Story/Personal patterns
      {
        category: '📝 Story',
        variants: [
          `I Tried ${topic} for 30 Days - Here's What Happened`,
          `My ${topic} Journey Changed Everything`,
          `I Finally Figured Out ${topic}`,
          `What ${topic} Taught Me About Life`,
        ]
      },
      // Controversy/Opinion patterns
      {
        category: '🔥 Controversy',
        variants: [
          `Why ${topic} Is OVERRATED (Hot Take)`,
          `The TRUTH About ${topic} No One Wants to Hear`,
          `Why Everyone Is WRONG About ${topic}`,
          `${topic}: The Uncomfortable Truth`,
        ]
      },
      // Power/Ultimate patterns
      {
        category: '💪 Power',
        variants: [
          `The ULTIMATE ${topic} Guide [${year}]`,
          `EVERYTHING You Need to Know About ${topic}`,
          `The Only ${topic} Video You'll Ever Need`,
          `Master ${topic} in Just 10 Minutes`,
        ]
      },
      // Curiosity gap patterns
      {
        category: '🤔 Curiosity',
        variants: [
          `The Secret Behind ${topic} They Don't Want You to Know`,
          `What They Don't Tell You About ${topic}`,
          `The Hidden Side of ${topic}`,
          `${topic}: What Nobody Talks About`,
        ]
      },
      // Results/Transformation patterns
      {
        category: '📈 Results',
        variants: [
          `I Did ${topic} Every Day for a Month (RESULTS)`,
          `${topic} Before and After - Real Results`,
          `How ${topic} Changed My Life in 30 Days`,
          `${topic}: My 90 Day Transformation`,
        ]
      },
      // Comparison patterns
      {
        category: '⚖️ Comparison',
        variants: [
          `${topic}: Beginner vs Pro (The Difference)`,
          `${topic} - What $10 vs $1000 Gets You`,
          `${topic} Then vs Now: What Changed`,
          `Testing Every Type of ${topic}`,
        ]
      },
      // Warning/Mistake patterns
      {
        category: '⚠️ Warning',
        variants: [
          `STOP Doing ${topic} Wrong!`,
          `${topic}: The Biggest Mistake Beginners Make`,
          `Why Your ${topic} Isn't Working (Fix This NOW)`,
          `${randomNum} ${topic} Myths That Are Holding You Back`,
        ]
      },
      // News/Trending patterns
      {
        category: '📰 Trending',
        variants: [
          `${topic} in ${year}: Everything You Need to Know`,
          `${topic} Just Changed Forever`,
          `The Future of ${topic} (${year} Update)`,
          `${topic}: Why This Matters Now`,
        ]
      },
      // Emotional patterns
      {
        category: '💫 Emotional',
        variants: [
          `This ${topic} Video Will Change How You Think`,
          `The Most Inspiring ${topic} Story Ever`,
          `Why ${topic} Hits Different`,
          `${topic}: This One's Personal`,
        ]
      },
    ];
    
    return patterns;
  }
  
  showRewriteModal(original, topic, patterns) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    
    modal.innerHTML = `
      <div class="rewrite-modal">
        <div class="rewrite-header">
          <h3>✏️ Smart Title Rewriter</h3>
          <button class="modal-close" onclick="this.closest('.modal').remove()">×</button>
        </div>
        
        <div class="rewrite-original">
          <span class="rewrite-label">Original:</span>
          <span class="rewrite-title">"${this.escapeHtml(original)}"</span>
        </div>
        
        <div class="rewrite-topic">
          <span class="rewrite-label">Extracted Topic:</span>
          <input type="text" class="topic-input" id="rewrite-topic-input" value="${this.escapeHtml(topic)}">
          <button class="btn-small primary" id="regenerate-rewrites">🔄 Regenerate</button>
        </div>
        
        <p class="rewrite-desc">Click any rewrite to use it, or edit the topic above and regenerate.</p>
        
        <div class="rewrite-patterns" id="rewrite-patterns">
          ${patterns.map(cat => `
            <div class="pattern-category">
              <h4>${cat.category}</h4>
              <div class="pattern-variants">
                ${cat.variants.map(v => `
                  <div class="pattern-variant" data-title="${this.escapeHtml(v)}">
                    <span class="variant-text">${this.escapeHtml(v)}</span>
                    <span class="variant-len">${v.length}c</span>
                  </div>
                `).join('')}
              </div>
            </div>
          `).join('')}
        </div>
        
        <div class="rewrite-actions">
          <button class="btn secondary" onclick="this.closest('.modal').remove()">Close</button>
        </div>
      </div>
    `;
    
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
    
    // Wire up pattern clicks
    modal.querySelectorAll('.pattern-variant').forEach(variant => {
      variant.addEventListener('click', () => {
        const newTitle = variant.dataset.title;
        document.getElementById('title-input').value = newTitle;
        document.getElementById('title-input').dispatchEvent(new Event('input'));
        this.toast('Rewritten title applied!', 'success');
        modal.remove();
      });
    });
    
    // Regenerate button
    modal.querySelector('#regenerate-rewrites').addEventListener('click', () => {
      const newTopic = modal.querySelector('#rewrite-topic-input').value.trim();
      if (!newTopic) {
        this.toast('Enter a topic', 'error');
        return;
      }
      const newPatterns = this.generateRewrites(newTopic, original);
      const patternsContainer = modal.querySelector('#rewrite-patterns');
      
      patternsContainer.innerHTML = newPatterns.map(cat => `
        <div class="pattern-category">
          <h4>${cat.category}</h4>
          <div class="pattern-variants">
            ${cat.variants.map(v => `
              <div class="pattern-variant" data-title="${this.escapeHtml(v)}">
                <span class="variant-text">${this.escapeHtml(v)}</span>
                <span class="variant-len">${v.length}c</span>
              </div>
            `).join('')}
          </div>
        </div>
      `).join('');
      
      // Re-wire clicks
      patternsContainer.querySelectorAll('.pattern-variant').forEach(variant => {
        variant.addEventListener('click', () => {
          const newTitle = variant.dataset.title;
          document.getElementById('title-input').value = newTitle;
          document.getElementById('title-input').dispatchEvent(new Event('input'));
          this.toast('Rewritten title applied!', 'success');
          modal.remove();
        });
      });
      
      this.toast('Regenerated with new topic!', 'success');
    });
  }

  insertRandomTitle() {
    const examples = [
      "I Tried This For 30 Days - Here's What Happened",
      "Why Nobody Talks About This Anymore",
      "7 Mistakes You're Making Every Day (And How To Fix Them)",
      "The REAL Reason Behind This Viral Trend",
      "I Built Something INSANE In My Backyard",
      "What Happens When You Do THIS For A Week?",
      "The Ultimate Guide To Mastering Anything [2024]",
      "5 Things I Wish I Knew Before Starting",
      "This Changed My Life (Not Clickbait)",
      "How I Make $5,000/Month With This Simple Method",
      "The Secret Nobody Wants You To Know 🤫",
      "Why This Works Better Than You Think",
      "I Finally Discovered The Truth About This",
      "Stop Doing THIS Right Now (Seriously)"
    ];
    const title = examples[Math.floor(Math.random() * examples.length)];
    const input = document.getElementById('title-input');
    input.value = title;
    document.getElementById('char-count').textContent = title.length;
    input.focus();
    this.toast('Random example loaded!', 'info');
  }

  showCompareMode() {
    document.getElementById('compare-mode').classList.remove('hidden');
    document.getElementById('scorer-input-section')?.classList.add('hidden');
    document.getElementById('score-results').classList.add('hidden');
    document.getElementById('variations-results').classList.add('hidden');
    document.getElementById('compare-a').focus();
  }

  hideCompareMode() {
    document.getElementById('compare-mode').classList.add('hidden');
    document.querySelector('.scorer-input-section')?.classList.remove('hidden');
  }

  async runComparison() {
    const titleA = document.getElementById('compare-a').value.trim();
    const titleB = document.getElementById('compare-b').value.trim();

    if (!titleA || !titleB) {
      this.toast('Enter both titles to compare', 'error');
      return;
    }

    const btn = document.getElementById('run-compare');
    btn.disabled = true;
    btn.textContent = 'Comparing...';

    try {
      const [resA, resB] = await Promise.all([
        fetch('/api/score', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: titleA })
        }).then(r => r.json()),
        fetch('/api/score', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: titleB })
        }).then(r => r.json())
      ]);

      this.renderComparison(resA, resB);
      document.getElementById('compare-results').classList.remove('hidden');
      
      // Track achievement
      if (window.achievementTracker) {
        window.achievementTracker.trackComparison();
      }

    } catch (e) {
      console.error('Comparison failed:', e);
      this.toast('Comparison failed', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Compare';
    }
  }

  renderComparison(a, b) {
    const container = document.getElementById('compare-results');
    const winnerIsA = a.score > b.score;
    const winnerIsB = b.score > a.score;
    const tie = a.score === b.score;
    
    // Calculate detailed analysis
    const scoreDiff = Math.abs(a.score - b.score);
    const categories = ['length', 'clarity', 'emotion', 'curiosity', 'specificity'];
    
    // Determine advantages
    const aAdvantages = [];
    const bAdvantages = [];
    
    categories.forEach(cat => {
      const diff = (a.scores?.[cat] || 0) - (b.scores?.[cat] || 0);
      if (diff > 2) aAdvantages.push(cat);
      else if (diff < -2) bAdvantages.push(cat);
    });
    
    // Pattern matching comparison
    const aPatternsCount = (a.matchedPatterns || []).length;
    const bPatternsCount = (b.matchedPatterns || []).length;
    
    // Generate prediction confidence
    let confidence, prediction;
    if (tie) {
      confidence = 'Even match';
      prediction = 'Could go either way';
    } else if (scoreDiff >= 15) {
      confidence = 'High confidence';
      prediction = `${winnerIsA ? 'Title A' : 'Title B'} should significantly outperform`;
    } else if (scoreDiff >= 8) {
      confidence = 'Moderate confidence';
      prediction = `${winnerIsA ? 'Title A' : 'Title B'} has the edge`;
    } else {
      confidence = 'Low confidence';
      prediction = 'Very close — consider A/B testing';
    }
    
    // Generate recommendation
    let recommendation = '';
    if (winnerIsA && aAdvantages.length > 0) {
      recommendation = `Title A wins on: ${aAdvantages.join(', ')}`;
    } else if (winnerIsB && bAdvantages.length > 0) {
      recommendation = `Title B wins on: ${bAdvantages.join(', ')}`;
    }

    container.innerHTML = `
      <div class="battle-prediction">
        <div class="prediction-header">
          <span class="prediction-icon">${tie ? '🤝' : '⚔️'}</span>
          <span class="prediction-text">${prediction}</span>
          <span class="confidence-badge ${confidence.toLowerCase().replace(' ', '-')}">${confidence}</span>
        </div>
        ${recommendation ? `<p class="prediction-detail">${recommendation}</p>` : ''}
      </div>
      
      <div class="compare-cards">
        <div class="compare-card ${winnerIsA ? 'winner' : ''}">
          <div class="label">Title A</div>
          <div class="title-text">${this.escapeHtml(a.title)}</div>
          <div class="big-score">${a.score}</div>
          <div class="grade-label">${a.grade}</div>
          ${winnerIsA && !tie ? '<div class="winner-badge">🏆 Winner</div>' : ''}
          ${tie ? '<div class="winner-badge tie">🤝 Tie</div>' : ''}
          <div class="card-details">
            ${aPatternsCount > 0 ? `<span class="detail-badge">🎯 ${aPatternsCount} patterns</span>` : ''}
            ${a.meta?.hasEmoji ? '<span class="detail-badge">😀 Emoji</span>' : ''}
            ${a.meta?.hasNumber ? '<span class="detail-badge">#️⃣ Number</span>' : ''}
            ${a.meta?.hasQuestion ? '<span class="detail-badge">❓ Question</span>' : ''}
          </div>
        </div>
        
        <div class="vs-divider">VS</div>
        
        <div class="compare-card ${winnerIsB ? 'winner' : ''}">
          <div class="label">Title B</div>
          <div class="title-text">${this.escapeHtml(b.title)}</div>
          <div class="big-score">${b.score}</div>
          <div class="grade-label">${b.grade}</div>
          ${winnerIsB && !tie ? '<div class="winner-badge">🏆 Winner</div>' : ''}
          <div class="card-details">
            ${bPatternsCount > 0 ? `<span class="detail-badge">🎯 ${bPatternsCount} patterns</span>` : ''}
            ${b.meta?.hasEmoji ? '<span class="detail-badge">😀 Emoji</span>' : ''}
            ${b.meta?.hasNumber ? '<span class="detail-badge">#️⃣ Number</span>' : ''}
            ${b.meta?.hasQuestion ? '<span class="detail-badge">❓ Question</span>' : ''}
          </div>
        </div>
      </div>
      
      <div class="battle-breakdown">
        <h4>Category Breakdown</h4>
        <div class="breakdown-grid">
          ${categories.map(cat => {
            const aVal = a.scores?.[cat] || 0;
            const bVal = b.scores?.[cat] || 0;
            const winner = aVal > bVal ? 'a' : bVal > aVal ? 'b' : 'tie';
            return `
              <div class="breakdown-row">
                <span class="breakdown-label">${cat.charAt(0).toUpperCase() + cat.slice(1)}</span>
                <span class="breakdown-value ${winner === 'a' ? 'winner' : ''}">${aVal}</span>
                <span class="breakdown-vs">vs</span>
                <span class="breakdown-value ${winner === 'b' ? 'winner' : ''}">${bVal}</span>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  renderScoreHistory(filteredHistory = null) {
    const list = document.getElementById('history-list');
    if (!list) return;

    const allHistory = this.scoreHistory || [];
    const history = filteredHistory !== null ? filteredHistory : allHistory;
    const isFiltered = filteredHistory !== null;
    
    // Update filter count
    const countEl = document.getElementById('history-filter-count');
    if (countEl) {
      if (isFiltered) {
        countEl.textContent = `${history.length} of ${allHistory.length}`;
        countEl.classList.remove('hidden');
        countEl.classList.toggle('active', history.length !== allHistory.length);
      } else {
        countEl.classList.add('hidden');
      }
    }
    
    if (allHistory.length === 0) {
      list.innerHTML = '<div class="empty-state">No scores yet. Score a title to start building history.</div>';
      return;
    }
    
    if (history.length === 0 && isFiltered) {
      list.innerHTML = '<div class="empty-filtered">No titles match your filters. Try adjusting your search or filters.</div>';
      return;
    }

    list.innerHTML = history.map(h => {
      const when = new Date(h.at);
      const time = when.toLocaleString(undefined, { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' });
      return `
        <div class="history-item" data-title="${this.escapeHtml(h.title)}">
          <div class="history-score">
            <div class="num">${h.score}</div>
            <div class="grade">${h.grade}</div>
          </div>
          <div class="history-title" title="${this.escapeHtml(h.title)}">${this.escapeHtml(h.title)}</div>
          <div class="history-meta">${time}</div>
        </div>
      `;
    }).join('');

    list.querySelectorAll('.history-item').forEach(item => {
      item.addEventListener('click', () => {
        const title = item.dataset.title;
        const input = document.getElementById('title-input');
        input.value = title;
        document.getElementById('char-count').textContent = title.length;
        this.scoreTitle();
      });
    });
    
    // Update stats panel if visible (only with full history)
    if (!isFiltered) {
      this.updateHistoryStats();
    }
  }
  
  filterScoreHistory() {
    const searchTerm = (document.getElementById('history-search')?.value || '').toLowerCase().trim();
    const scoreFilter = document.getElementById('history-score-filter')?.value || 'all';
    const gradeFilter = document.getElementById('history-grade-filter')?.value || 'all';
    
    const history = this.scoreHistory || [];
    
    // If no filters, show all
    if (!searchTerm && scoreFilter === 'all' && gradeFilter === 'all') {
      this.renderScoreHistory(null);
      return;
    }
    
    const filtered = history.filter(h => {
      // Search filter
      if (searchTerm && !h.title.toLowerCase().includes(searchTerm)) {
        return false;
      }
      
      // Score filter
      if (scoreFilter !== 'all') {
        const score = h.score || 0;
        if (scoreFilter === '90+' && score < 90) return false;
        if (scoreFilter === '80+' && score < 80) return false;
        if (scoreFilter === '70+' && score < 70) return false;
        if (scoreFilter === 'below70' && score >= 70) return false;
      }
      
      // Grade filter
      if (gradeFilter !== 'all') {
        const grade = (h.grade || 'F').toUpperCase();
        const gradeOrder = { 'A+': 6, 'A': 5, 'B': 4, 'C': 3, 'D': 2, 'F': 1 };
        const itemGrade = gradeOrder[grade] || 1;
        const filterGrade = gradeOrder[gradeFilter] || 1;
        
        // "& above" filters
        if (['A', 'B', 'C'].includes(gradeFilter)) {
          if (itemGrade < filterGrade) return false;
        } else {
          // Exact match for A+, D, F
          if (grade !== gradeFilter && !(gradeFilter === 'A+' && grade === 'A+')) {
            if (gradeFilter === 'A+' && grade !== 'A+') return false;
            if (gradeFilter === 'D' && grade !== 'D') return false;
            if (gradeFilter === 'F' && grade !== 'F') return false;
          }
        }
      }
      
      return true;
    });
    
    this.renderScoreHistory(filtered);
  }
  
  exportScoreHistoryCSV() {
    const searchTerm = (document.getElementById('history-search')?.value || '').toLowerCase().trim();
    const scoreFilter = document.getElementById('history-score-filter')?.value || 'all';
    const gradeFilter = document.getElementById('history-grade-filter')?.value || 'all';
    
    let history = this.scoreHistory || [];
    
    // Apply same filters if active
    if (searchTerm || scoreFilter !== 'all' || gradeFilter !== 'all') {
      history = history.filter(h => {
        if (searchTerm && !h.title.toLowerCase().includes(searchTerm)) return false;
        if (scoreFilter !== 'all') {
          const score = h.score || 0;
          if (scoreFilter === '90+' && score < 90) return false;
          if (scoreFilter === '80+' && score < 80) return false;
          if (scoreFilter === '70+' && score < 70) return false;
          if (scoreFilter === 'below70' && score >= 70) return false;
        }
        if (gradeFilter !== 'all') {
          const grade = (h.grade || 'F').toUpperCase();
          const gradeOrder = { 'A+': 6, 'A': 5, 'B': 4, 'C': 3, 'D': 2, 'F': 1 };
          const itemGrade = gradeOrder[grade] || 1;
          const filterGrade = gradeOrder[gradeFilter] || 1;
          if (['A', 'B', 'C'].includes(gradeFilter)) {
            if (itemGrade < filterGrade) return false;
          } else {
            if (gradeFilter === 'A+' && grade !== 'A+') return false;
            if (gradeFilter === 'D' && grade !== 'D') return false;
            if (gradeFilter === 'F' && grade !== 'F') return false;
          }
        }
        return true;
      });
    }
    
    if (history.length === 0) {
      this.toast('No history to export', 'warning');
      return;
    }
    
    // Build CSV
    const headers = ['Title', 'Score', 'Grade', 'Date'];
    const rows = history.map(h => {
      const date = new Date(h.at).toISOString();
      return [
        `"${(h.title || '').replace(/"/g, '""')}"`,
        h.score || 0,
        h.grade || '-',
        date
      ].join(',');
    });
    
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    const filterSuffix = (searchTerm || scoreFilter !== 'all' || gradeFilter !== 'all') ? '-filtered' : '';
    a.download = `score-history${filterSuffix}-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    
    URL.revokeObjectURL(url);
    this.toast(`Exported ${history.length} titles to CSV`, 'success');
  }

  toggleHistoryStats() {
    const panel = document.getElementById('history-stats-panel');
    const btn = document.getElementById('toggle-history-stats');
    
    if (panel.classList.contains('hidden')) {
      panel.classList.remove('hidden');
      btn.textContent = '📊 Hide Stats';
      this.updateHistoryStats();
    } else {
      panel.classList.add('hidden');
      btn.textContent = '📊 Stats';
    }
  }

  updateHistoryStats() {
    const panel = document.getElementById('history-stats-panel');
    if (!panel || panel.classList.contains('hidden')) return;
    
    const history = this.scoreHistory || [];
    
    if (history.length === 0) {
      document.getElementById('hist-avg-score').textContent = '-';
      document.getElementById('hist-best-score').textContent = '-';
      document.getElementById('hist-total-scored').textContent = '0';
      document.getElementById('hist-trend').textContent = '-';
      document.getElementById('hist-best-title').textContent = 'Score some titles first!';
      this.clearGradeBars();
      this.clearSparkline();
      return;
    }

    // Calculate statistics
    const scores = history.map(h => h.score);
    const avgScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    const bestEntry = history.reduce((best, h) => h.score > best.score ? h : best, history[0]);
    
    // Trend: compare first half vs second half average
    let trendText = '-';
    let trendClass = '';
    if (history.length >= 4) {
      const mid = Math.floor(history.length / 2);
      const recentScores = history.slice(0, mid).map(h => h.score);
      const olderScores = history.slice(mid).map(h => h.score);
      const recentAvg = recentScores.reduce((a, b) => a + b, 0) / recentScores.length;
      const olderAvg = olderScores.reduce((a, b) => a + b, 0) / olderScores.length;
      const diff = recentAvg - olderAvg;
      
      if (diff > 3) {
        trendText = `↑ +${Math.round(diff)}`;
        trendClass = 'trend-up';
      } else if (diff < -3) {
        trendText = `↓ ${Math.round(diff)}`;
        trendClass = 'trend-down';
      } else {
        trendText = '→ Steady';
        trendClass = '';
      }
    }

    // Update overview cards
    document.getElementById('hist-avg-score').textContent = avgScore;
    document.getElementById('hist-best-score').textContent = bestEntry.score;
    document.getElementById('hist-total-scored').textContent = history.length;
    
    const trendEl = document.getElementById('hist-trend');
    trendEl.textContent = trendText;
    trendEl.className = `stat-value ${trendClass}`;
    
    // Update best title
    document.getElementById('hist-best-title').textContent = bestEntry.title;
    this.bestTitleFromHistory = bestEntry.title;

    // Grade distribution
    this.renderGradeDistribution(history);
    
    // Pattern analysis
    this.renderPatternInsights(history);
    
    // Sparkline
    this.renderScoreSparkline(history);
  }

  clearGradeBars() {
    ['a', 'b', 'c', 'd'].forEach(g => {
      document.getElementById(`grade-${g}-bar`).style.width = '0%';
      document.getElementById(`grade-${g}-count`).textContent = '0';
    });
  }

  clearSparkline() {
    document.getElementById('sparkline-path').setAttribute('points', '');
    document.getElementById('sparkline-dots').innerHTML = '';
  }

  renderGradeDistribution(history) {
    const grades = { a: 0, b: 0, c: 0, d: 0 };
    
    history.forEach(h => {
      const g = (h.grade || 'D').toLowerCase().charAt(0);
      if (grades.hasOwnProperty(g)) grades[g]++;
    });
    
    const total = history.length;
    const maxCount = Math.max(...Object.values(grades), 1);
    
    ['a', 'b', 'c', 'd'].forEach(g => {
      const pct = (grades[g] / maxCount) * 100;
      document.getElementById(`grade-${g}-bar`).style.width = `${pct}%`;
      document.getElementById(`grade-${g}-count`).textContent = grades[g];
    });
  }

  renderPatternInsights(history) {
    const container = document.getElementById('hist-pattern-tags');
    
    // Analyze patterns in titles
    const patterns = {
      emoji: 0,
      numbers: 0,
      questions: 0,
      caps: 0,
      howTo: 0,
      listicle: 0,
      short: 0,
      long: 0
    };
    
    history.forEach(h => {
      const title = h.title;
      if (/[\u{1F300}-\u{1F9FF}]/u.test(title)) patterns.emoji++;
      if (/\d/.test(title)) patterns.numbers++;
      if (/\?/.test(title)) patterns.questions++;
      if (/[A-Z]{3,}/.test(title)) patterns.caps++;
      if (/^(how to|how i)/i.test(title)) patterns.howTo++;
      if (/^\d+\s/i.test(title)) patterns.listicle++;
      if (title.length < 40) patterns.short++;
      if (title.length > 70) patterns.long++;
    });
    
    const total = history.length;
    const tags = [];
    
    // Show patterns that appear in at least 20% of titles
    const threshold = total * 0.2;
    
    if (patterns.emoji >= threshold) tags.push({ label: '😊 Emoji User', count: patterns.emoji, highlight: patterns.emoji >= total * 0.5 });
    if (patterns.numbers >= threshold) tags.push({ label: '🔢 Numbers Fan', count: patterns.numbers, highlight: patterns.numbers >= total * 0.5 });
    if (patterns.questions >= threshold) tags.push({ label: '❓ Question Asker', count: patterns.questions, highlight: patterns.questions >= total * 0.5 });
    if (patterns.caps >= threshold) tags.push({ label: '🔠 CAPS Lover', count: patterns.caps, highlight: patterns.caps >= total * 0.5 });
    if (patterns.howTo >= threshold) tags.push({ label: '📚 How-To Expert', count: patterns.howTo, highlight: patterns.howTo >= total * 0.5 });
    if (patterns.listicle >= threshold) tags.push({ label: '📋 Listicle Maker', count: patterns.listicle, highlight: patterns.listicle >= total * 0.5 });
    if (patterns.short >= threshold) tags.push({ label: '📐 Keeps It Short', count: patterns.short, highlight: patterns.short >= total * 0.5 });
    if (patterns.long >= threshold) tags.push({ label: '📏 Goes Long', count: patterns.long, highlight: patterns.long >= total * 0.5 });
    
    if (tags.length === 0) {
      container.innerHTML = '<span class="empty-hint">Score more titles to reveal your patterns</span>';
    } else {
      container.innerHTML = tags.map(t => 
        `<span class="pattern-tag ${t.highlight ? 'highlight' : ''}" title="${t.count} titles">${t.label}</span>`
      ).join('');
    }
  }

  renderScoreSparkline(history) {
    const pathEl = document.getElementById('sparkline-path');
    const dotsEl = document.getElementById('sparkline-dots');
    
    // Take last 10 scores (reversed so oldest first for charting)
    const recent = history.slice(0, 10).reverse();
    
    if (recent.length < 2) {
      pathEl.setAttribute('points', '');
      dotsEl.innerHTML = '';
      return;
    }
    
    const width = 200;
    const height = 50;
    const padding = 5;
    
    const scores = recent.map(h => h.score);
    const minScore = Math.min(...scores) - 5;
    const maxScore = Math.max(...scores) + 5;
    const range = maxScore - minScore || 1;
    
    const points = recent.map((h, i) => {
      const x = padding + (i / (recent.length - 1)) * (width - 2 * padding);
      const y = height - padding - ((h.score - minScore) / range) * (height - 2 * padding);
      return `${x},${y}`;
    });
    
    pathEl.setAttribute('points', points.join(' '));
    
    // Add dots
    dotsEl.innerHTML = recent.map((h, i) => {
      const x = padding + (i / (recent.length - 1)) * (width - 2 * padding);
      const y = height - padding - ((h.score - minScore) / range) * (height - 2 * padding);
      return `<circle class="sparkline-dot" cx="${x}" cy="${y}" r="3"><title>${h.score} pts</title></circle>`;
    }).join('');
  }

  useBestTitle() {
    if (this.bestTitleFromHistory) {
      document.getElementById('title-input').value = this.bestTitleFromHistory;
      document.getElementById('char-count').textContent = this.bestTitleFromHistory.length;
      this.scoreTitle();
      this.toast('Best title loaded!', 'success');
    }
  }

  renderVariations(variations) {
    const list = document.getElementById('variations-list');
    
    list.innerHTML = variations.map(v => `
      <div class="variation-item" data-title="${this.escapeHtml(v.title)}">
        <span class="variation-title">${this.escapeHtml(v.title)}</span>
        <div class="variation-meta">
          <span class="variation-type">${v.type}</span>
          <span class="variation-score">${v.score}</span>
        </div>
      </div>
    `).join('');
    
    // Click to use variation
    list.querySelectorAll('.variation-item').forEach(item => {
      item.addEventListener('click', () => {
        const title = item.dataset.title;
        document.getElementById('title-input').value = title;
        document.getElementById('char-count').textContent = title.length;
        this.scoreTitle();
      });
    });
  }

  async batchScoreTitles() {
    if (this.videos.length === 0) {
      this.toast('Load trending videos first!', 'error');
      return;
    }

    const btn = document.getElementById('batch-score');
    const container = document.getElementById('batch-scores');
    btn.disabled = true;
    const prev = btn.textContent;
    btn.textContent = 'Scoring...';
    container.innerHTML = '<div class="loading">Scoring titles...</div>';

    try {
      // Score sequentially to avoid hammering server
      const results = [];
      for (const v of this.videos) {
        const res = await fetch('/api/score', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: v.title })
        });
        const data = await res.json();
        results.push({
          title: v.title,
          score: data.score,
          grade: data.grade
        });
      }

      results.sort((a, b) => b.score - a.score);

      container.innerHTML = results.map(r => {
        const g = (r.grade || 'D').toLowerCase();
        const className = g.startsWith('a') ? 'grade-a' : g.startsWith('b') ? 'grade-b' : g.startsWith('c') ? 'grade-c' : 'grade-d';
        return `
          <div class="batch-score-item" data-title="${this.escapeHtml(r.title)}">
            <div class="batch-score-badge ${className}">${r.score}</div>
            <div class="batch-score-title" title="${this.escapeHtml(r.title)}">${this.escapeHtml(r.title)}</div>
            <button class="btn-copy" data-title="${this.escapeHtml(r.title)}" title="Copy title">📋</button>
            <button class="btn-quick-score" data-title="${this.escapeHtml(r.title)}" title="Score this title">✨</button>
          </div>
        `;
      }).join('');

      // Wire actions
      container.querySelectorAll('.btn-copy').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.copyToClipboard(btn.dataset.title, btn);
        });
      });
      container.querySelectorAll('.btn-quick-score').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.quickScore(btn.dataset.title);
        });
      });
      container.querySelectorAll('.batch-score-item').forEach(item => {
        item.addEventListener('click', () => this.quickScore(item.dataset.title));
      });

      this.toast('Batch scoring complete', 'success');

    } catch (e) {
      console.error('Batch scoring failed:', e);
      container.innerHTML = '<div class="warning">Batch scoring failed</div>';
      this.toast('Batch scoring failed', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = prev;
    }
  }

  renderAnalysis(data) {
    // Update count
    document.getElementById('analysis-count').textContent = data.totalTitles;

    // Length stats
    document.getElementById('len-avg').textContent = data.lengthStats.avg;
    document.getElementById('len-min').textContent = data.lengthStats.min;
    document.getElementById('len-max').textContent = data.lengthStats.max;
    document.getElementById('word-avg').textContent = data.wordCountStats.avg;

    // Pattern bars
    const patternBars = document.getElementById('pattern-bars');
    const patterns = [
      { key: 'numbers', label: 'Numbers', icon: '#' },
      { key: 'emoji', label: 'Emojis', icon: '😀' },
      { key: 'questions', label: 'Questions', icon: '?' },
      { key: 'capsWords', label: 'ALL CAPS', icon: 'AA' },
      { key: 'colons', label: 'Colons', icon: ':' },
      { key: 'brackets', label: 'Brackets', icon: '[]' }
    ];
    
    patternBars.innerHTML = patterns.map(p => {
      const pct = data.patterns[p.key]?.percentage || 0;
      return `
        <div class="pattern-bar">
          <span class="pattern-label">${p.icon} ${p.label}</span>
          <div class="pattern-track">
            <div class="pattern-fill" style="width: ${pct}%"></div>
          </div>
          <span class="pattern-value">${pct}%</span>
        </div>
      `;
    }).join('');

    // Word cloud
    const wordCloud = document.getElementById('word-cloud');
    const maxCount = data.topWords[0]?.count || 1;
    wordCloud.innerHTML = data.topWords.slice(0, 25).map(w => {
      const size = Math.ceil((w.count / maxCount) * 6);
      return `<span class="word-tag size-${size}" title="${w.count} times">${w.word}</span>`;
    }).join('');

    // Power words
    const powerWords = document.getElementById('power-words');
    if (data.powerWords.length > 0) {
      powerWords.innerHTML = data.powerWords.slice(0, 8).map(w => `
        <div class="list-item">
          <span class="list-item-text">${w.word}</span>
          <span class="list-item-count">${w.count}x (${w.percentage}%)</span>
        </div>
      `).join('');
    } else {
      powerWords.innerHTML = '<p style="color: var(--text-secondary)">No power words found</p>';
    }

    // Top phrases (bigrams)
    const phrases = document.getElementById('top-phrases');
    if (data.topBigrams.length > 0) {
      phrases.innerHTML = data.topBigrams.slice(0, 8).map(p => `
        <div class="list-item">
          <span class="list-item-text">"${p.word}"</span>
          <span class="list-item-count">${p.count}x</span>
        </div>
      `).join('');
    } else {
      phrases.innerHTML = '<p style="color: var(--text-secondary)">No repeated phrases</p>';
    }

    // Top emojis
    const emojis = document.getElementById('top-emojis');
    if (data.topEmojis.length > 0) {
      emojis.innerHTML = data.topEmojis.slice(0, 10).map(e => `
        <div class="emoji-item">
          <span class="emoji">${e.word}</span>
          <span>${e.count}</span>
        </div>
      `).join('');
    } else {
      emojis.innerHTML = '<p style="color: var(--text-secondary)">No emojis used</p>';
    }

    // Opening patterns
    const openings = document.getElementById('opening-patterns');
    if (data.openingPatterns.length > 0) {
      openings.innerHTML = data.openingPatterns.slice(0, 12).map(p => `
        <div class="opening-item">
          "${p.word}..."<span class="count">×${p.count}</span>
        </div>
      `).join('');
    } else {
      openings.innerHTML = '<p style="color: var(--text-secondary)">No repeated openings</p>';
    }

    // Length distribution chart
    if (data.lengthDistribution) {
      const chart = document.getElementById('length-chart');
      const buckets = data.lengthDistribution;
      const maxVal = Math.max(...Object.values(buckets), 1);
      
      chart.innerHTML = Object.entries(buckets).map(([label, count]) => {
        const height = (count / maxVal) * 80;
        return `
          <div class="length-bar">
            <div class="length-bar-value">${count}</div>
            <div class="length-bar-fill" style="height: ${height}px"></div>
            <div class="length-bar-label">${label}</div>
          </div>
        `;
      }).join('');
    }

    // Word positions
    const wordsStart = document.getElementById('words-start');
    const wordsEnd = document.getElementById('words-end');
    
    if (data.wordPositions) {
      if (data.wordPositions.start.length > 0) {
        wordsStart.innerHTML = data.wordPositions.start.slice(0, 6).map(w => `
          <div class="list-item">
            <span class="list-item-text">${w.word}</span>
            <span class="list-item-count">${w.count}x</span>
          </div>
        `).join('');
      } else {
        wordsStart.innerHTML = '<p style="color: var(--text-secondary)">Not enough data</p>';
      }

      if (data.wordPositions.end.length > 0) {
        wordsEnd.innerHTML = data.wordPositions.end.slice(0, 6).map(w => `
          <div class="list-item">
            <span class="list-item-text">${w.word}</span>
            <span class="list-item-count">${w.count}x</span>
          </div>
        `).join('');
      } else {
        wordsEnd.innerHTML = '<p style="color: var(--text-secondary)">Not enough data</p>';
      }
    }

    // Generate position heatmap
    this.lastAnalysisData = data;
    this.renderHeatmapGrid(data);

    // Recency/trend analysis
    const recencyCard = document.getElementById('recency-card');
    if (data.recencyAnalysis) {
      recencyCard.style.display = 'block';
      
      const rising = document.getElementById('rising-patterns');
      const fading = document.getElementById('fading-patterns');

      if (data.recencyAnalysis.trendingPatterns.length > 0) {
        rising.innerHTML = data.recencyAnalysis.trendingPatterns.map(t => `
          <div class="trend-item">
            <span class="trend-name">${t.pattern}</span>
            <span class="trend-change up">${t.recentPct}% now vs ${t.olderPct}% before</span>
          </div>
        `).join('');
      } else {
        rising.innerHTML = '<p style="color: var(--text-secondary)">No rising patterns detected</p>';
      }

      if (data.recencyAnalysis.fadingPatterns.length > 0) {
        fading.innerHTML = data.recencyAnalysis.fadingPatterns.map(t => `
          <div class="trend-item">
            <span class="trend-name">${t.pattern}</span>
            <span class="trend-change down">${t.recentPct}% now vs ${t.olderPct}% before</span>
          </div>
        `).join('');
      } else {
        fading.innerHTML = '<p style="color: var(--text-secondary)">No fading patterns detected</p>';
      }
    } else {
      recencyCard.style.display = 'none';
    }

    // Emotion analysis
    this.analyzeEmotions();
    
    // Trending Topics Radar
    this.renderTopicsRadar(data.trendingTopics);
    
    // Peak Publishing Times
    this.renderPublishTimes();
  }

  // ============================================
  // PEAK PUBLISHING TIMES ANALYZER
  // ============================================
  
  renderPublishTimes() {
    const badge = document.getElementById('publish-times-badge');
    const statsGrid = document.getElementById('publish-stats-grid');
    const heatmapGrid = document.getElementById('publish-heatmap-grid');
    const insights = document.getElementById('publish-insights');
    const topSlots = document.getElementById('publish-top-slots');
    
    if (!this.videos || this.videos.length === 0) {
      if (badge) badge.textContent = '0 videos analyzed';
      if (heatmapGrid) heatmapGrid.innerHTML = '<div class="publish-heatmap-placeholder">Run analysis to see publish times</div>';
      return;
    }
    
    // Analyze publish times
    const analysis = this.analyzePublishTimes(this.videos);
    
    // Update badge
    if (badge) badge.textContent = `${analysis.totalVideos} videos analyzed`;
    
    // Update timezone label
    const tzLabel = document.getElementById('publish-timezone-label');
    if (tzLabel) {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      tzLabel.textContent = `Times shown in ${tz}`;
    }
    
    // Update stats
    const bestDayEl = document.getElementById('best-day');
    const bestHourEl = document.getElementById('best-hour');
    const weekendEl = document.getElementById('weekend-pct');
    const primeTimeEl = document.getElementById('prime-time-pct');
    
    if (bestDayEl) bestDayEl.textContent = analysis.bestDay.short;
    if (bestHourEl) bestHourEl.textContent = analysis.bestHour.display;
    if (weekendEl) weekendEl.textContent = analysis.weekendPct + '%';
    if (primeTimeEl) primeTimeEl.textContent = analysis.primeTimePct + '%';
    
    // Render heatmap (7 days x 24 hours)
    if (heatmapGrid) {
      const maxCount = Math.max(...Object.values(analysis.heatmap), 1);
      const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      
      let cells = '';
      for (let day = 0; day < 7; day++) {
        for (let hour = 0; hour < 24; hour++) {
          const key = `${day}-${hour}`;
          const count = analysis.heatmap[key] || 0;
          const intensity = count === 0 ? 0 : Math.min(6, Math.ceil((count / maxCount) * 6));
          const isMax = count === maxCount && count > 0;
          const heatClass = isMax ? 'heat-max' : `heat-${intensity}`;
          const dayName = dayNames[day];
          const hourStr = hour === 0 ? '12am' : hour < 12 ? `${hour}am` : hour === 12 ? '12pm' : `${hour - 12}pm`;
          cells += `<div class="publish-heatmap-cell ${heatClass}" 
                        title="${dayName} ${hourStr}: ${count} video${count !== 1 ? 's' : ''}"
                        data-day="${day}" data-hour="${hour}"></div>`;
        }
      }
      heatmapGrid.innerHTML = cells;
    }
    
    // Render insights
    if (insights) {
      insights.innerHTML = this.renderPublishInsights(analysis);
    }
    
    // Render top slots
    if (topSlots) {
      topSlots.innerHTML = this.renderTopSlots(analysis.topSlots);
    }
  }
  
  analyzePublishTimes(videos) {
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    
    // Initialize counters
    const dayCount = [0, 0, 0, 0, 0, 0, 0]; // Sun=0 to Sat=6
    const hourCount = new Array(24).fill(0);
    const heatmap = {}; // "day-hour" -> count
    
    // Reindex day: Monday=0, Sunday=6 for display
    const toDisplayDay = (jsDay) => jsDay === 0 ? 6 : jsDay - 1; // Sun=0 becomes 6, Mon=1 becomes 0, etc.
    
    let totalVideos = 0;
    let weekendCount = 0;
    let primeTimeCount = 0; // 6pm-10pm
    
    videos.forEach(v => {
      if (!v.publishedAt) return;
      
      const d = new Date(v.publishedAt);
      const jsDay = d.getDay(); // 0=Sun, 6=Sat
      const hour = d.getHours();
      
      dayCount[jsDay]++;
      hourCount[hour]++;
      
      const displayDay = toDisplayDay(jsDay);
      const key = `${displayDay}-${hour}`;
      heatmap[key] = (heatmap[key] || 0) + 1;
      
      totalVideos++;
      
      // Weekend (Sat=6, Sun=0)
      if (jsDay === 0 || jsDay === 6) weekendCount++;
      
      // Prime time (6pm-10pm local)
      if (hour >= 18 && hour <= 22) primeTimeCount++;
    });
    
    // Find best day (by count)
    let bestDayIdx = dayCount.indexOf(Math.max(...dayCount));
    
    // Find best hour
    let bestHourIdx = hourCount.indexOf(Math.max(...hourCount));
    const formatHour = (h) => {
      if (h === 0) return '12am';
      if (h < 12) return `${h}am`;
      if (h === 12) return '12pm';
      return `${h - 12}pm`;
    };
    
    // Top 5 slots by count
    const slotCounts = Object.entries(heatmap)
      .map(([key, count]) => {
        const [day, hour] = key.split('-').map(Number);
        const dayDisplayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        return { 
          day, 
          hour, 
          count, 
          label: `${dayDisplayNames[day]} ${formatHour(hour)}`
        };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
    
    return {
      totalVideos,
      bestDay: {
        full: dayNames[bestDayIdx],
        short: dayShort[bestDayIdx],
        count: dayCount[bestDayIdx]
      },
      bestHour: {
        hour: bestHourIdx,
        display: formatHour(bestHourIdx),
        count: hourCount[bestHourIdx]
      },
      weekendPct: totalVideos > 0 ? Math.round((weekendCount / totalVideos) * 100) : 0,
      primeTimePct: totalVideos > 0 ? Math.round((primeTimeCount / totalVideos) * 100) : 0,
      heatmap,
      dayCount,
      hourCount,
      topSlots: slotCounts
    };
  }
  
  renderPublishInsights(analysis) {
    const insights = [];
    
    // Best day insight
    insights.push({
      type: 'golden',
      icon: '📅',
      title: `${analysis.bestDay.full} is the Top Day`,
      desc: `${analysis.bestDay.count} trending videos were published on ${analysis.bestDay.full}. Consider scheduling your uploads for this day.`
    });
    
    // Best hour insight
    const hourRange = `${analysis.bestHour.display} - ${this.formatHourRange(analysis.bestHour.hour)}`;
    insights.push({
      type: 'golden',
      icon: '🕐',
      title: `Golden Hour: ${analysis.bestHour.display}`,
      desc: `Most trending videos were published around ${hourRange}. This timing may help catch the algorithm at peak activity.`
    });
    
    // Weekend vs weekday
    if (analysis.weekendPct > 40) {
      insights.push({
        type: 'tip',
        icon: '🎉',
        title: 'Weekends Work!',
        desc: `${analysis.weekendPct}% of trending videos were published on weekends. Don't skip Sat/Sun uploads.`
      });
    } else if (analysis.weekendPct < 20) {
      insights.push({
        type: 'warning',
        icon: '📊',
        title: 'Weekdays Dominate',
        desc: `Only ${analysis.weekendPct}% of trending videos came from weekend uploads. Weekday publishing may perform better.`
      });
    }
    
    // Prime time analysis
    if (analysis.primeTimePct > 30) {
      insights.push({
        type: 'tip',
        icon: '🌙',
        title: 'Prime Time Matters',
        desc: `${analysis.primeTimePct}% were published during prime time (6-10pm). Evening uploads catch viewers winding down.`
      });
    }
    
    // Early bird analysis
    const morningPct = Math.round((
      (analysis.hourCount[5] || 0) + 
      (analysis.hourCount[6] || 0) + 
      (analysis.hourCount[7] || 0) + 
      (analysis.hourCount[8] || 0)
    ) / Math.max(analysis.totalVideos, 1) * 100);
    
    if (morningPct > 20) {
      insights.push({
        type: 'tip',
        icon: '🌅',
        title: 'Early Birds Win',
        desc: `${morningPct}% published early morning (5-8am). Early uploads can gain momentum throughout the day.`
      });
    }
    
    return `
      <div class="publish-insights-grid">
        ${insights.map(i => `
          <div class="publish-insight-card ${i.type}">
            <div class="publish-insight-icon">${i.icon}</div>
            <div class="publish-insight-title">${i.title}</div>
            <div class="publish-insight-desc">${i.desc}</div>
          </div>
        `).join('')}
      </div>
    `;
  }
  
  formatHourRange(hour) {
    const nextHour = (hour + 1) % 24;
    if (nextHour === 0) return '12am';
    if (nextHour < 12) return `${nextHour}am`;
    if (nextHour === 12) return '12pm';
    return `${nextHour - 12}pm`;
  }
  
  renderTopSlots(slots) {
    if (!slots || slots.length === 0) return '';
    
    const maxCount = slots[0]?.count || 1;
    
    return `
      <h4>🏆 Top 5 Publishing Slots</h4>
      <div class="top-slots-list">
        ${slots.map((slot, idx) => `
          <div class="top-slot-item">
            <span class="top-slot-rank rank-${idx + 1}">${idx + 1}</span>
            <span class="top-slot-time">${slot.label}</span>
            <span class="top-slot-count">${slot.count} video${slot.count !== 1 ? 's' : ''}</span>
            <div class="top-slot-bar">
              <div class="top-slot-bar-fill" style="width: ${(slot.count / maxCount) * 100}%"></div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  renderTopicsRadar(topics) {
    const grid = document.getElementById('topics-radar-grid');
    const badge = document.getElementById('topics-count-badge');
    const tip = document.getElementById('topics-tip');
    
    if (!topics || topics.length === 0) {
      grid.innerHTML = '<div class="topics-placeholder">No trending topics found. Try loading more videos.</div>';
      badge.textContent = '0 topics';
      tip.classList.add('hidden');
      return;
    }
    
    badge.textContent = `${topics.length} topics`;
    tip.classList.remove('hidden');
    
    // Store topics for filtering
    this.trendingTopics = topics;
    
    // Get filter values
    const minCount = parseInt(document.getElementById('topic-min-count').value) || 3;
    const sortBy = document.getElementById('topic-sort').value;
    
    // Filter and sort
    let filteredTopics = topics.filter(t => t.count >= minCount);
    
    if (sortBy === 'count') {
      filteredTopics.sort((a, b) => b.count - a.count);
    } else if (sortBy === 'avgViews') {
      filteredTopics.sort((a, b) => b.avgViews - a.avgViews);
    } else {
      // Default: total views
      filteredTopics.sort((a, b) => b.totalViews - a.totalViews);
    }
    
    const maxViews = filteredTopics[0]?.totalViews || 1;
    
    grid.innerHTML = filteredTopics.map(topic => {
      const barWidth = (topic.totalViews / maxViews) * 100;
      const formattedViews = this.formatNumber(topic.totalViews);
      const formattedAvg = this.formatNumber(topic.avgViews);
      
      const examplesHtml = topic.examples && topic.examples.length > 0 ? `
        <div class="topic-examples">
          <div class="topic-example-title">Top videos</div>
          ${topic.examples.map(ex => `
            <div class="topic-example-item" title="${ex.title}">${ex.title}</div>
          `).join('')}
        </div>
      ` : '';
      
      return `
        <div class="topic-card ${topic.isHot ? 'hot' : ''}" data-topic="${topic.topic}">
          <div class="topic-name">
            ${topic.topic}
            ${topic.isHot ? '<span class="hot-badge">HOT</span>' : ''}
          </div>
          <div class="topic-stats">
            <div class="topic-stat">
              <span class="topic-stat-label">Videos</span>
              <span class="topic-stat-value">${topic.count}</span>
            </div>
            <div class="topic-stat">
              <span class="topic-stat-label">Total Views</span>
              <span class="topic-stat-value ${topic.isHot ? 'high' : ''}">${formattedViews}</span>
            </div>
            <div class="topic-stat">
              <span class="topic-stat-label">Avg Views</span>
              <span class="topic-stat-value">${formattedAvg}</span>
            </div>
          </div>
          <div class="topic-bar">
            <div class="topic-bar-fill" style="width: ${barWidth}%"></div>
          </div>
          ${examplesHtml}
        </div>
      `;
    }).join('');
    
    // Add click handlers to use topic in scorer
    grid.querySelectorAll('.topic-card').forEach(card => {
      card.addEventListener('click', () => {
        const topic = card.dataset.topic;
        const input = document.getElementById('title-input');
        
        // If input is empty, add topic; otherwise append
        if (input.value.trim() === '') {
          input.value = topic;
        } else {
          input.value = input.value + ' ' + topic;
        }
        
        // Update char count
        document.getElementById('char-count').textContent = input.value.length;
        
        // Switch to scorer tab
        this.switchTab('scorer');
        input.focus();
        
        this.toast(`Added "${topic}" to your title`, 'success');
      });
    });
  }
  
  setupTopicsRadarFilters() {
    const minCountSelect = document.getElementById('topic-min-count');
    const sortSelect = document.getElementById('topic-sort');
    
    if (minCountSelect) {
      minCountSelect.addEventListener('change', () => {
        if (this.trendingTopics) {
          this.renderTopicsRadar(this.trendingTopics);
        }
      });
    }
    
    if (sortSelect) {
      sortSelect.addEventListener('change', () => {
        if (this.trendingTopics) {
          this.renderTopicsRadar(this.trendingTopics);
        }
      });
    }
  }

  // ============================================
  // TITLE BRAINSTORMER
  // ============================================
  
  setupBrainstormer() {
    // Toggle collapse
    const toggle = document.getElementById('brainstormer-toggle');
    const content = document.getElementById('brainstormer-content');
    const icon = toggle?.querySelector('.brainstormer-toggle-icon');
    
    if (toggle && content) {
      toggle.addEventListener('click', () => {
        content.classList.toggle('collapsed');
        if (icon) {
          icon.textContent = content.classList.contains('collapsed') ? '▶' : '▼';
        }
      });
    }
    
    // Generate button
    const brainstormBtn = document.getElementById('brainstorm-btn');
    brainstormBtn?.addEventListener('click', () => this.runBrainstorm());
    
    // Enter key on topic input
    const topicInput = document.getElementById('brainstorm-topic');
    topicInput?.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        this.runBrainstorm();
      }
    });
    
    // Filter buttons
    const filterBtns = document.querySelectorAll('.brainstormer-filters .filter-btn');
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.filterBrainstormIdeas(btn.dataset.filter);
      });
    });
    
    // Sort select
    const sortSelect = document.getElementById('brainstorm-sort');
    sortSelect?.addEventListener('change', () => {
      this.sortBrainstormIdeas(sortSelect.value);
    });
  }
  
  async runBrainstorm() {
    const topicInput = document.getElementById('brainstorm-topic');
    const nicheSelect = document.getElementById('brainstorm-niche');
    const resultsDiv = document.getElementById('brainstormer-results');
    const ideasDiv = document.getElementById('brainstormer-ideas');
    const btn = document.getElementById('brainstorm-btn');
    
    const topic = topicInput?.value?.trim();
    const niche = nicheSelect?.value || 'general';
    
    if (!topic) {
      this.showToast('Please enter a topic', 'error');
      topicInput?.focus();
      return;
    }
    
    // Show loading
    btn.disabled = true;
    btn.innerHTML = '⏳ Generating...';
    
    try {
      const response = await fetch('/api/brainstorm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, niche })
      });
      
      const data = await response.json();
      
      if (data.error) {
        throw new Error(data.error);
      }
      
      this.brainstormIdeas = data.ideas;
      this.brainstormTopic = topic;
      
      // Update summary stats
      document.getElementById('brainstorm-count').textContent = data.count;
      document.getElementById('brainstorm-avg').textContent = data.avgScore;
      document.getElementById('brainstorm-top-score').textContent = data.topIdea?.score || 0;
      
      // Reset filters
      document.querySelectorAll('.brainstormer-filters .filter-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.filter === 'all') btn.classList.add('active');
      });
      document.getElementById('brainstorm-sort').value = 'score';
      
      // Render ideas
      this.renderBrainstormIdeas(data.ideas);
      
      // Show results
      resultsDiv?.classList.remove('hidden');
      
      this.showToast(`Generated ${data.count} title ideas for "${topic}"`, 'success');
      
    } catch (error) {
      console.error('Brainstorm error:', error);
      this.showToast('Failed to generate ideas. Please try again.', 'error');
    } finally {
      btn.disabled = false;
      btn.innerHTML = '🚀 Generate Ideas';
    }
  }
  
  renderBrainstormIdeas(ideas) {
    const container = document.getElementById('brainstormer-ideas');
    if (!container) return;
    
    if (!ideas || ideas.length === 0) {
      container.innerHTML = '<div class="no-ideas">No ideas generated. Try a different topic.</div>';
      return;
    }
    
    const topScore = ideas[0]?.score || 0;
    
    container.innerHTML = ideas.map((idea, index) => {
      const isTopPick = index < 3 && idea.score >= topScore - 5;
      const gradeClass = idea.grade.startsWith('A') ? 'grade-a' : 
                         idea.grade.startsWith('B') ? 'grade-b' : 
                         idea.grade.startsWith('C') ? 'grade-c' : 'grade-d';
      
      return `
        <div class="brainstorm-idea ${isTopPick ? 'top-pick' : ''}" data-category="${idea.category}" data-score="${idea.score}" data-pattern="${idea.pattern}">
          <div class="idea-header">
            <div class="idea-pattern">
              <span class="pattern-emoji">${idea.emoji}</span>
              <span class="pattern-name">${idea.pattern}</span>
            </div>
            <span class="idea-category">${idea.category}</span>
          </div>
          <div class="idea-title" onclick="app.useBrainstormIdea('${this.escapeHtml(idea.title)}')" title="Click to use this title">
            ${this.escapeHtml(idea.title)}
          </div>
          <div class="idea-footer">
            <div class="idea-score">
              <span class="score-value">${idea.score}</span>
              <span class="score-grade ${gradeClass}">${idea.grade}</span>
            </div>
            <div class="idea-actions">
              <button class="idea-use-btn" onclick="app.useBrainstormIdea('${this.escapeHtml(idea.title)}')">Use</button>
              <button class="idea-copy-btn" onclick="app.copyBrainstormIdea('${this.escapeHtml(idea.title)}')" title="Copy to clipboard">📋</button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }
  
  filterBrainstormIdeas(category) {
    if (!this.brainstormIdeas) return;
    
    let filtered = this.brainstormIdeas;
    
    if (category && category !== 'all') {
      filtered = this.brainstormIdeas.filter(idea => idea.category === category);
    }
    
    // Maintain current sort
    const sortSelect = document.getElementById('brainstorm-sort');
    const sortBy = sortSelect?.value || 'score';
    filtered = this.sortIdeasArray(filtered, sortBy);
    
    this.renderBrainstormIdeas(filtered);
  }
  
  sortBrainstormIdeas(sortBy) {
    if (!this.brainstormIdeas) return;
    
    // Get current filter
    const activeFilter = document.querySelector('.brainstormer-filters .filter-btn.active');
    const category = activeFilter?.dataset?.filter || 'all';
    
    let ideas = category === 'all' ? 
      [...this.brainstormIdeas] : 
      this.brainstormIdeas.filter(idea => idea.category === category);
    
    ideas = this.sortIdeasArray(ideas, sortBy);
    this.renderBrainstormIdeas(ideas);
  }
  
  sortIdeasArray(ideas, sortBy) {
    const sorted = [...ideas];
    
    switch (sortBy) {
      case 'score':
        sorted.sort((a, b) => b.score - a.score);
        break;
      case 'pattern':
        sorted.sort((a, b) => a.pattern.localeCompare(b.pattern));
        break;
      case 'length':
        sorted.sort((a, b) => a.title.length - b.title.length);
        break;
    }
    
    return sorted;
  }
  
  useBrainstormIdea(title) {
    const input = document.getElementById('title-input');
    if (input) {
      input.value = title;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      
      // Scroll to scorer input
      input.scrollIntoView({ behavior: 'smooth', block: 'center' });
      input.focus();
      
      this.showToast('Title applied! Click "Score Title" to analyze.', 'success');
    }
  }
  
  copyBrainstormIdea(title) {
    navigator.clipboard.writeText(title).then(() => {
      this.showToast('Title copied to clipboard!', 'success');
    }).catch(() => {
      this.showToast('Failed to copy', 'error');
    });
  }
  
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML.replace(/'/g, "\\'").replace(/"/g, '\\"');
  }

  analyzeEmotions() {
    if (!this.videos || this.videos.length === 0) return;

    // Emotion trigger patterns
    const emotionPatterns = {
      curiosity: {
        icon: '🔮',
        name: 'Curiosity',
        patterns: [
          /\bwhy\b/i, /\bhow\b/i, /\bwhat\b/i, /\bsecret/i, /\btruth/i,
          /\bhidden\b/i, /\bmystery/i, /\brevealed?\b/i, /\bunknown/i,
          /\bexplain/i, /nobody\s+(knows?|told)/i, /\bfinally\b/i,
          /\?/, /\bstrange/i, /\bweird/i, /this\s+is\s+why/i
        ]
      },
      urgency: {
        icon: '⏰',
        name: 'Urgency',
        patterns: [
          /\bnow\b/i, /\btoday\b/i, /\bimmediately/i, /\basap\b/i,
          /\bhurry/i, /\bquick/i, /\bfast\b/i, /before\s+it/i,
          /\blimited/i, /\blast\s+chance/i, /don'?t\s+(miss|wait)/i,
          /\bbreaking\b/i, /\bjust\s+(in|happened)/i, /\b202[4-6]\b/
        ]
      },
      fomo: {
        icon: '😱',
        name: 'FOMO',
        patterns: [
          /\beveryone/i, /\beverybody/i, /you'?re\s+missing/i,
          /need\s+to\s+(know|see|watch)/i, /\bmust\s+(see|watch|know)/i,
          /\bcan'?t\s+miss/i, /\bwent\s+viral/i, /\btrending/i,
          /\bmillion/i, /\beveryone'?s?\s+(talking|watching)/i,
          /you\s+won'?t\s+believe/i, /\binsane\b/i, /\bcrazy\b/i
        ]
      },
      excitement: {
        icon: '🔥',
        name: 'Excitement',
        patterns: [
          /\bamazing/i, /\bincredible/i, /\bawesome/i, /\bepic\b/i,
          /\binsane/i, /\bunbelievable/i, /\bmind[\s-]?blow/i,
          /\bwow\b/i, /\!{2,}/, /[\u{1F525}\u{1F389}\u{1F4A5}\u{1F60D}\u{1F929}]/u,
          /\bhuge\b/i, /\bmassive/i, /\bgame[\s-]?chang/i
        ]
      },
      fear: {
        icon: '😨',
        name: 'Fear/Warning',
        patterns: [
          /\bdanger/i, /\bwarning/i, /\bscary/i, /\bterrif/i,
          /\bmistake/i, /\bavoid/i, /\bnever\s+do/i, /\bstop\s+doing/i,
          /\bwrong\b/i, /\bfail/i, /\bhorri/i, /\bshocking/i,
          /\bdead(ly)?\b/i, /\brisk/i, /\bwatch\s+out/i, /don'?t/i
        ]
      },
      value: {
        icon: '💎',
        name: 'Value/Benefit',
        patterns: [
          /\bfree\b/i, /\bsave\b/i, /\blearn/i, /\bguide\b/i,
          /\btutorial/i, /\bhow\s+to\b/i, /\btips?\b/i, /\btricks?\b/i,
          /\bhacks?\b/i, /\bsecrets?\s+to/i, /\beasy\b/i, /\bsimple/i,
          /\bstep[\s-]?by[\s-]?step/i, /\bultimate/i, /\bbest\b/i,
          /\btop\s+\d+/i, /\d+\s+(ways?|things?|tips?|reasons?)/i
        ]
      },
      controversy: {
        icon: '💥',
        name: 'Controversy',
        patterns: [
          /\btruth\s+about/i, /\bexposed/i, /\blie[sd]?\b/i, /\bscam/i,
          /\bfake\b/i, /\bfraud/i, /\bcontroversy/i, /\bscandal/i,
          /\boverrated/i, /\bdebunked/i, /no\s+one\s+(talks?|mentions?)/i,
          /\breal\s+reason/i, /\bwhat\s+they\b/i, /\bthey\s+don'?t/i
        ]
      },
      surprise: {
        icon: '😲',
        name: 'Surprise',
        patterns: [
          /\bshock/i, /\bunexpected/i, /\bplot\s+twist/i, /\bsurpris/i,
          /never\s+(expected|thought|imagined)/i, /\bturns?\s+out/i,
          /\btwist\b/i, /\bomg\b/i, /\bwtf\b/i, /\bwait\b/i,
          /you'?ll\s+never\s+guess/i, /i\s+(didn'?t|never)\s+(expect|think)/i
        ]
      }
    };

    // Analyze each video
    const results = {};
    const videosByEmotion = {};
    
    Object.keys(emotionPatterns).forEach(emotion => {
      results[emotion] = { count: 0, videos: [] };
      videosByEmotion[emotion] = [];
    });

    this.videos.forEach(video => {
      const title = video.title;
      const matchedEmotions = [];

      Object.entries(emotionPatterns).forEach(([emotion, config]) => {
        for (const pattern of config.patterns) {
          if (pattern.test(title)) {
            if (!matchedEmotions.includes(emotion)) {
              matchedEmotions.push(emotion);
              results[emotion].count++;
              results[emotion].videos.push({
                title: video.title,
                views: video.viewCount,
                trigger: pattern.source.slice(0, 20)
              });
            }
            break;
          }
        }
      });
    });

    // Store for later use
    this.emotionAnalysis = { results, patterns: emotionPatterns };

    // Render emotion grid
    const grid = document.getElementById('emotion-grid');
    const totalVideos = this.videos.length;
    
    const sortedEmotions = Object.entries(results)
      .sort((a, b) => b[1].count - a[1].count);

    grid.innerHTML = sortedEmotions.map(([emotion, data]) => {
      const config = emotionPatterns[emotion];
      const pct = totalVideos > 0 ? Math.round((data.count / totalVideos) * 100) : 0;
      return `
        <div class="emotion-card" data-emotion="${emotion}">
          <div class="emotion-icon">${config.icon}</div>
          <div class="emotion-name">${config.name}</div>
          <div class="emotion-count">${data.count}</div>
          <div class="emotion-percent">${pct}% of titles</div>
        </div>
      `;
    }).join('');

    // Add click handlers
    grid.querySelectorAll('.emotion-card').forEach(card => {
      card.addEventListener('click', () => {
        const emotion = card.dataset.emotion;
        this.showEmotionExamples(emotion);
        
        // Toggle active state
        grid.querySelectorAll('.emotion-card').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
      });
    });
  }

  showEmotionExamples(emotion) {
    if (!this.emotionAnalysis) return;
    
    const data = this.emotionAnalysis.results[emotion];
    const config = this.emotionAnalysis.patterns[emotion];
    const container = document.getElementById('emotion-examples');
    
    if (!data || data.videos.length === 0) {
      container.classList.add('hidden');
      return;
    }

    // Sort by views and take top examples
    const examples = data.videos
      .sort((a, b) => b.views - a.views)
      .slice(0, 5);

    container.innerHTML = `
      <div class="emotion-examples-header">
        <h4>${config.icon} ${config.name} Examples</h4>
        <button class="emotion-examples-close" onclick="document.getElementById('emotion-examples').classList.add('hidden'); document.querySelectorAll('.emotion-card').forEach(c => c.classList.remove('active'));">✕</button>
      </div>
      <div class="emotion-examples-list">
        ${examples.map(v => `
          <div class="emotion-example-item">
            <span class="emotion-example-title">${this.escapeHtml(v.title)}</span>
            <span class="emotion-example-views">${this.formatNumber(v.views)} views</span>
          </div>
        `).join('')}
      </div>
    `;
    
    container.classList.remove('hidden');
  }

  formatNumber(num) {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  }

  formatRelativeDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now - date;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
    if (days < 365) return `${Math.floor(days / 30)} months ago`;
    return `${Math.floor(days / 365)} years ago`;
  }

  calcEngagement(views, likes) {
    if (!views || views === 0) return '0%';
    const rate = (likes / views) * 100;
    return rate.toFixed(1) + '%';
  }

  // Heatmap Grid
  // Renders either a word-position heatmap or a recency heatmap.
  // Supports phrases (bigrams) as well as single words.
  renderHeatmapGrid(data) {
    const grid = document.getElementById('heatmap-grid');
    const mode = document.getElementById('heatmap-mode')?.value || 'position';
    const showPhrases = document.getElementById('heatmap-phrases')?.checked || false;

    if (!data || (!data.topWords && !data.topBigrams)) {
      grid.innerHTML = '<div class="heatmap-placeholder">Not enough data for heatmap</div>';
      return;
    }

    // Choose row labels from server analysis (keeps it stable), but compute the grid values client-side
    // so phrases can be bucketed correctly.
    let items;
    if (showPhrases && Array.isArray(data.topBigrams) && data.topBigrams.length > 0) {
      items = data.topBigrams.slice(0, 15).map(b => ({ text: b.word, count: b.count }));
    } else if (Array.isArray(data.topWords) && data.topWords.length > 0) {
      items = data.topWords.slice(0, 15).map(w => ({ text: w.word, count: w.count }));
    } else {
      items = [];
    }

    if (items.length === 0 || !Array.isArray(this.videos) || this.videos.length === 0) {
      grid.innerHTML = '<div class="heatmap-placeholder">Not enough data for heatmap</div>';
      return;
    }

    const columns = mode === 'position' ? ['Start', 'Middle', 'End'] : ['Last 7d', 'Last 30d', 'Older'];

    // Build heatmap rows
    const rows = items.map(item => {
      const values = mode === 'position'
        ? this.computeHeatmapPositionCounts(item.text, { phrase: showPhrases })
        : this.computeHeatmapRecencyCounts(item.text, { phrase: showPhrases });

      return { label: item.text, values };
    });

    // Heat scaling
    const allValues = rows.flatMap(r => r.values);
    const heatMax = Math.max(...allValues, 1);

    // Build grid
    grid.style.gridTemplateColumns = `minmax(120px, 170px) repeat(${columns.length}, 1fr)`;

    let html = '<div class="heatmap-header-row">';
    html += '<div class="heatmap-cell header"></div>';
    columns.forEach(col => (html += `<div class="heatmap-cell header">${col}</div>`));
    html += '</div>';

    rows.forEach(row => {
      html += '<div class="heatmap-row">';
      html += `<div class="heatmap-cell label" title="${this.escapeHtml(row.label)}">${this.escapeHtml(row.label)}</div>`;

      row.values.forEach((val, idx) => {
        const heatLevel = Math.min(9, Math.floor((val / heatMax) * 10));
        const tooltip = `${row.label} · ${columns[idx]}: ${val}`;
        html += `<div class="heatmap-cell value heat-${heatLevel}" title="${this.escapeHtml(tooltip)}">${val}</div>`;
      });

      html += '</div>';
    });

    grid.innerHTML = html;
  }

  tokenizeForHeatmap(title) {
    // Very lightweight tokenization aligned with server-side analysis:
    // - lowercase
    // - strip emojis and punctuation
    // - remove short tokens and stop-words
    const stopWords = new Set([
      'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
      'of', 'with', 'by', 'from', 'is', 'it', 'as', 'be', 'this', 'that',
      'are', 'was', 'were', 'been', 'being', 'have', 'has', 'had', 'do',
      'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might',
      'must', 'shall', 'can', 'need', 'i', 'you', 'he', 'she', 'we', 'they',
      'me', 'him', 'her', 'us', 'them', 'my', 'your', 'his', 'its', 'our',
      'their', 'what', 'which', 'who', 'whom', 'when', 'where', 'why', 'how',
      'all', 'each', 'every', 'both', 'few', 'more', 'most', 'other', 'some',
      'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too',
      'very', 'just', 'also', 'now', 'here', 'there', 'then', 'once', 'if',
      'about', 'into', 'through', 'during', 'before', 'after', 'above', 'below',
      'between', 'under', 'again', 'further', 'while', 'get', 'got', 'new', 'one',
      'out', 'up'
    ]);

    const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu;

    const clean = (title || '')
      .toLowerCase()
      .replace(emojiRegex, ' ')
      .replace(/[^\w\s'-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    return clean
      .split(' ')
      .map(t => t.trim())
      .filter(t => t.length > 2 && !stopWords.has(t));
  }

  computeHeatmapPositionCounts(target, { phrase }) {
    const counts = [0, 0, 0]; // Start, Middle, End

    for (const v of this.videos) {
      const tokens = this.tokenizeForHeatmap(v.title);
      if (tokens.length < (phrase ? 2 : 1)) continue;

      if (phrase) {
        // Bigram positional bucketing: start (index 0), end (index len-2), else middle
        for (let i = 0; i < tokens.length - 1; i++) {
          const bigram = `${tokens[i]} ${tokens[i + 1]}`;
          if (bigram !== target) continue;
          if (i === 0) counts[0]++;
          else if (i === tokens.length - 2) counts[2]++;
          else counts[1]++;
        }
      } else {
        for (let i = 0; i < tokens.length; i++) {
          const word = tokens[i];
          if (word !== target) continue;
          if (i <= 1) counts[0]++; // first 2 words
          else if (i >= tokens.length - 2) counts[2]++; // last 2 words
          else counts[1]++;
        }
      }
    }

    return counts;
  }

  computeHeatmapRecencyCounts(target, { phrase }) {
    const counts = [0, 0, 0]; // Last 7d, Last 30d, Older
    const now = Date.now();

    const bucketFor = (publishedAt) => {
      const t = publishedAt ? new Date(publishedAt).getTime() : 0;
      const ageDays = t ? (now - t) / (1000 * 60 * 60 * 24) : 999;
      if (ageDays <= 7) return 0;
      if (ageDays <= 30) return 1;
      return 2;
    };

    for (const v of this.videos) {
      const b = bucketFor(v.publishedAt);
      const tokens = this.tokenizeForHeatmap(v.title);
      if (tokens.length < (phrase ? 2 : 1)) continue;

      if (phrase) {
        for (let i = 0; i < tokens.length - 1; i++) {
          const bigram = `${tokens[i]} ${tokens[i + 1]}`;
          if (bigram === target) counts[b]++;
        }
      } else {
        for (const word of tokens) {
          if (word === target) counts[b]++;
        }
      }
    }

    return counts;
  }

  setupHeatmapControls() {
    const modeSelect = document.getElementById('heatmap-mode');
    const phrasesToggle = document.getElementById('heatmap-phrases');
    
    if (modeSelect) {
      modeSelect.addEventListener('change', () => {
        if (this.lastAnalysisData) {
          this.renderHeatmapGrid(this.lastAnalysisData);
        }
      });
    }
    
    if (phrasesToggle) {
      phrasesToggle.addEventListener('change', () => {
        if (this.lastAnalysisData) {
          this.renderHeatmapGrid(this.lastAnalysisData);
        }
      });
    }
  }

  // Power Word Suggestions
  setupPowerWordSuggestions(input) {
    // Create suggestions container
    const container = document.createElement('div');
    container.className = 'power-suggestions hidden';
    container.id = 'power-suggestions';
    input.parentElement.appendChild(container);
    
    // Power words database
    this.powerWords = {
      hooks: ['SHOCKING', 'INSANE', 'CRAZY', 'EPIC', 'ULTIMATE', 'SECRET', 'HIDDEN', 'REVEALED'],
      emotions: ['Amazing', 'Incredible', 'Unbelievable', 'Mind-Blowing', 'Heartbreaking', 'Hilarious'],
      urgency: ['NOW', 'TODAY', 'FINALLY', 'Breaking', 'Just Released', 'Limited'],
      numbers: ['2024', '2025', '7 Ways', '10 Tips', '5 Secrets', '3 Mistakes'],
      questions: ['Why?', 'How?', 'What If?', 'Did You Know?'],
      brackets: ['[Full Guide]', '[Must Watch]', '[Not Clickbait]', '(Official)', '(Reaction)']
    };
    
    // Close on outside click
    document.addEventListener('click', (e) => {
      if (!input.contains(e.target) && !container.contains(e.target)) {
        container.classList.add('hidden');
      }
    });
  }

  showPowerWordSuggestions(input) {
    const container = document.getElementById('power-suggestions');
    if (!container) return;
    
    const text = input.value.toLowerCase();
    const suggestions = [];
    
    // Check what's missing from the title
    const hasEmoji = /[\u{1F300}-\u{1F9FF}]/u.test(text);
    const hasNumber = /\d/.test(text);
    const hasQuestion = text.includes('?');
    const hasBracket = /[\[\(]/.test(text);
    const hasCaps = /[A-Z]{2,}/.test(input.value);
    
    // Only show if title has some content
    if (text.length < 5) {
      container.classList.add('hidden');
      return;
    }
    
    // Suggest based on what's missing
    if (!hasCaps && text.length > 15) {
      suggestions.push({ type: 'hook', items: this.powerWords.hooks.slice(0, 4), label: '💥 Add emphasis' });
    }
    if (!hasNumber) {
      suggestions.push({ type: 'number', items: this.powerWords.numbers.slice(0, 4), label: '🔢 Add number' });
    }
    if (!hasBracket && text.length > 20) {
      suggestions.push({ type: 'bracket', items: this.powerWords.brackets.slice(0, 4), label: '📎 Add context' });
    }
    if (!hasQuestion && text.length > 10) {
      suggestions.push({ type: 'question', items: ['Add "?"', 'Start with "Why"', 'Start with "How"'], label: '❓ Make it a question' });
    }
    
    if (suggestions.length === 0) {
      container.classList.add('hidden');
      return;
    }
    
    container.innerHTML = `
      <div class="suggestions-header">💡 Boost your title:</div>
      ${suggestions.slice(0, 2).map(s => `
        <div class="suggestion-group">
          <span class="suggestion-label">${s.label}</span>
          <div class="suggestion-items">
            ${s.items.map(item => `<button class="suggestion-btn" data-word="${item}">${item}</button>`).join('')}
          </div>
        </div>
      `).join('')}
    `;
    
    // Wire up clicks
    container.querySelectorAll('.suggestion-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const word = btn.dataset.word;
        const currentVal = input.value;
        
        // Smart insertion based on type
        if (word.startsWith('[') || word.startsWith('(')) {
          input.value = currentVal + ' ' + word;
        } else if (word.includes('?')) {
          if (!currentVal.endsWith('?')) {
            input.value = currentVal.replace(/[.!]?$/, '?');
          }
        } else if (word.startsWith('Start with')) {
          // Don't modify, just hint
          this.toast(word, 'info');
          container.classList.add('hidden');
          return;
        } else {
          // Add to title (replace a word or add)
          input.value = currentVal + ' ' + word;
        }
        
        input.focus();
        container.classList.add('hidden');
        
        // Trigger input event to update char count
        input.dispatchEvent(new Event('input'));
      });
    });
    
    container.classList.remove('hidden');
  }

  // Real-time Title Health Indicator
  updateTitleHealth(title) {
    const healthFill = document.getElementById('health-fill');
    const healthBadges = document.getElementById('health-badges');
    
    if (!healthFill || !healthBadges) return;
    
    if (!title || title.length < 3) {
      healthFill.style.width = '0%';
      healthFill.className = 'health-fill';
      healthBadges.innerHTML = '';
      return;
    }
    
    // Quick scoring factors
    const len = title.length;
    const badges = [];
    let score = 0;
    
    // Length (25 pts)
    if (len >= 40 && len <= 60) {
      score += 25;
      badges.push({ text: '📏 Perfect length', type: 'positive' });
    } else if (len >= 30 && len <= 70) {
      score += 15;
    } else if (len < 20) {
      score += 5;
      badges.push({ text: '📏 Too short', type: 'negative' });
    } else {
      score += 10;
      badges.push({ text: '📏 May truncate', type: 'negative' });
    }
    
    // Numbers (15 pts)
    if (/\d/.test(title)) {
      score += 15;
      badges.push({ text: '🔢 Has numbers', type: 'positive' });
    }
    
    // Questions (15 pts)
    if (title.includes('?')) {
      score += 15;
      badges.push({ text: '❓ Question hook', type: 'positive' });
    }
    
    // Power words (15 pts)
    const powerWords = ['amazing', 'incredible', 'secret', 'ultimate', 'best', 'worst', 'insane', 'shocking', 'finally', 'truth'];
    const lowerTitle = title.toLowerCase();
    const hasPower = powerWords.some(w => lowerTitle.includes(w));
    if (hasPower) {
      score += 15;
      badges.push({ text: '⚡ Power word', type: 'positive' });
    }
    
    // Emoji (10 pts)
    const emojiMatch = title.match(/[\u{1F300}-\u{1F9FF}]/gu);
    if (emojiMatch && emojiMatch.length <= 2) {
      score += 10;
      badges.push({ text: '😀 Emoji', type: 'positive' });
    } else if (emojiMatch && emojiMatch.length > 2) {
      score += 3;
      badges.push({ text: '😀 Too many emoji', type: 'negative' });
    }
    
    // Brackets (10 pts)
    if (/[\[\(]/.test(title)) {
      score += 10;
      badges.push({ text: '📎 Context tag', type: 'positive' });
    }
    
    // Caps (10 pts but penalize excess)
    const capsWords = (title.match(/\b[A-Z]{2,}\b/g) || []).length;
    if (capsWords === 1) {
      score += 10;
      badges.push({ text: '🔠 Emphasis', type: 'positive' });
    } else if (capsWords > 2) {
      score -= 5;
      badges.push({ text: '🔠 Too much CAPS', type: 'negative' });
    }
    
    // Normalize to 100
    score = Math.max(0, Math.min(100, score));
    
    // Update UI
    healthFill.style.width = `${score}%`;
    healthFill.className = 'health-fill ' + 
      (score >= 70 ? 'great' : score >= 50 ? 'good' : score >= 30 ? 'fair' : 'poor');
    
    // Show top badges (max 4)
    healthBadges.innerHTML = badges.slice(0, 4).map(b => 
      `<span class="health-badge ${b.type}">${b.text}</span>`
    ).join('');
  }
  
  // Title Evolution Tracker
  trackTitleEvolution(title) {
    // Clear any pending debounce
    if (this.evolutionDebounceTimer) {
      clearTimeout(this.evolutionDebounceTimer);
    }
    
    // Debounce to avoid tracking every keystroke
    this.evolutionDebounceTimer = setTimeout(() => {
      this.addTitleVersion(title);
    }, 800);
  }
  
  addTitleVersion(title) {
    // Skip if title is too short or unchanged
    if (!title || title.length < 5) return;
    if (title === this.lastTrackedTitle) return;
    
    // Skip if very similar to last version (less than 3 character difference)
    if (this.titleEvolution.length > 0) {
      const lastTitle = this.titleEvolution[this.titleEvolution.length - 1].title;
      if (this.levenshteinDistance(title, lastTitle) < 3) return;
    }
    
    this.lastTrackedTitle = title;
    
    // Calculate quick score
    const score = this.calculateQuickScore(title);
    
    // Determine what changed
    let changeType = 'edit';
    if (this.titleEvolution.length > 0) {
      const prev = this.titleEvolution[this.titleEvolution.length - 1];
      changeType = this.detectChangeType(prev.title, title);
    }
    
    // Add to evolution
    this.titleEvolution.push({
      title,
      score,
      time: Date.now(),
      changeType
    });
    
    // Keep only last 10 versions
    if (this.titleEvolution.length > 10) {
      this.titleEvolution.shift();
    }
    
    // Save to storage
    this.saveTitleEvolution();
    
    // Update UI
    this.renderTitleEvolution();
  }
  
  calculateQuickScore(title) {
    if (!title || title.length < 3) return 0;
    
    const len = title.length;
    let score = 0;
    
    // Length (25 pts)
    if (len >= 40 && len <= 60) score += 25;
    else if (len >= 30 && len <= 70) score += 15;
    else if (len < 20) score += 5;
    else score += 10;
    
    // Numbers (15 pts)
    if (/\d/.test(title)) score += 15;
    
    // Questions (15 pts)
    if (title.includes('?')) score += 15;
    
    // Power words (15 pts)
    const powerWords = ['amazing', 'incredible', 'secret', 'ultimate', 'best', 'worst', 'insane', 'shocking', 'finally', 'truth'];
    const lowerTitle = title.toLowerCase();
    if (powerWords.some(w => lowerTitle.includes(w))) score += 15;
    
    // Emoji (10 pts)
    const emojiMatch = title.match(/[\u{1F300}-\u{1F9FF}]/gu);
    if (emojiMatch && emojiMatch.length <= 2) score += 10;
    else if (emojiMatch && emojiMatch.length > 2) score += 3;
    
    // Brackets (10 pts)
    if (/[\[\(]/.test(title)) score += 10;
    
    // Caps (10 pts)
    const capsWords = (title.match(/\b[A-Z]{2,}\b/g) || []).length;
    if (capsWords === 1) score += 10;
    else if (capsWords > 2) score -= 5;
    
    return Math.max(0, Math.min(100, score));
  }
  
  levenshteinDistance(a, b) {
    if (!a || !b) return Math.max((a || '').length, (b || '').length);
    const matrix = [];
    for (let i = 0; i <= b.length; i++) matrix[i] = [i];
    for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
    for (let i = 1; i <= b.length; i++) {
      for (let j = 1; j <= a.length; j++) {
        if (b.charAt(i-1) === a.charAt(j-1)) {
          matrix[i][j] = matrix[i-1][j-1];
        } else {
          matrix[i][j] = Math.min(matrix[i-1][j-1]+1, matrix[i][j-1]+1, matrix[i-1][j]+1);
        }
      }
    }
    return matrix[b.length][a.length];
  }
  
  detectChangeType(oldTitle, newTitle) {
    const oldLower = oldTitle.toLowerCase();
    const newLower = newTitle.toLowerCase();
    
    // Check for specific change types
    if (newTitle.length > oldTitle.length + 5) return '+words';
    if (newTitle.length < oldTitle.length - 5) return '-words';
    if (/\d/.test(newTitle) && !/\d/.test(oldTitle)) return '+number';
    if (newTitle.includes('?') && !oldTitle.includes('?')) return '+question';
    if (/[\[\(]/.test(newTitle) && !/[\[\(]/.test(oldTitle)) return '+bracket';
    if (/[\u{1F300}-\u{1F9FF}]/gu.test(newTitle) && !/[\u{1F300}-\u{1F9FF}]/gu.test(oldTitle)) return '+emoji';
    
    const powerWords = ['amazing', 'incredible', 'secret', 'ultimate', 'best', 'worst', 'insane', 'shocking', 'finally', 'truth'];
    const oldHasPower = powerWords.some(w => oldLower.includes(w));
    const newHasPower = powerWords.some(w => newLower.includes(w));
    if (newHasPower && !oldHasPower) return '+power';
    
    return 'edit';
  }
  
  renderTitleEvolution() {
    const timeline = document.getElementById('evolution-timeline');
    const trendEl = document.getElementById('evolution-trend');
    
    if (!timeline || !trendEl) return;
    
    if (this.titleEvolution.length === 0) {
      timeline.innerHTML = '<div class="evolution-empty">Start typing to track your title evolution</div>';
      trendEl.textContent = '';
      trendEl.className = 'evolution-trend';
      return;
    }
    
    // Calculate trend
    const trend = this.calculateEvolutionTrend();
    trendEl.textContent = trend.text;
    trendEl.className = `evolution-trend ${trend.type}`;
    
    // Render items (most recent first)
    const items = [...this.titleEvolution].reverse();
    timeline.innerHTML = items.map((item, idx) => {
      const versionNum = this.titleEvolution.length - idx;
      const isCurrent = idx === 0;
      const prevScore = idx < items.length - 1 ? items[idx + 1].score : null;
      const scoreDiff = prevScore !== null ? item.score - prevScore : 0;
      
      const scoreClass = item.score >= 70 ? 'great' : item.score >= 50 ? 'good' : item.score >= 30 ? 'fair' : 'poor';
      const diffClass = scoreDiff > 0 ? 'positive' : scoreDiff < 0 ? 'negative' : 'neutral';
      const diffText = scoreDiff > 0 ? `+${scoreDiff}` : scoreDiff < 0 ? `${scoreDiff}` : '±0';
      
      const timeAgo = this.formatTimeAgo(item.time);
      const changeLabel = this.getChangeLabel(item.changeType);
      
      return `
        <div class="evolution-item ${isCurrent ? 'current' : ''}" data-index="${this.titleEvolution.length - idx - 1}">
          <div class="evolution-version">
            <span class="evolution-number">v${versionNum}</span>
            ${prevScore !== null ? `<span class="evolution-diff ${diffClass}">${diffText}</span>` : ''}
          </div>
          <div class="evolution-content">
            <div class="evolution-text" title="${this.escapeHtml(item.title)}">${this.escapeHtml(item.title)}</div>
            <div class="evolution-meta">
              <span class="evolution-time">${timeAgo}</span>
              ${changeLabel ? `<span class="evolution-change">${changeLabel}</span>` : ''}
            </div>
          </div>
          <div class="evolution-score">
            <span class="evolution-score-value ${scoreClass}">${item.score}</span>
            <span class="evolution-score-label">score</span>
          </div>
          ${!isCurrent ? '<span class="evolution-restore">restore</span>' : ''}
        </div>
      `;
    }).join('');
    
    // Add click handlers
    timeline.querySelectorAll('.evolution-item:not(.current)').forEach(item => {
      item.addEventListener('click', () => {
        const idx = parseInt(item.dataset.index);
        this.restoreTitleVersion(idx);
      });
    });
  }
  
  calculateEvolutionTrend() {
    if (this.titleEvolution.length < 2) {
      return { text: '', type: '' };
    }
    
    // Compare first and last scores
    const first = this.titleEvolution[0].score;
    const last = this.titleEvolution[this.titleEvolution.length - 1].score;
    const diff = last - first;
    
    // Also check recent trend (last 3)
    let recentTrend = 0;
    if (this.titleEvolution.length >= 3) {
      const recent = this.titleEvolution.slice(-3);
      recentTrend = recent[2].score - recent[0].score;
    }
    
    if (diff > 10 || recentTrend > 5) {
      return { text: '📈 Improving', type: 'improving' };
    } else if (diff < -10 || recentTrend < -5) {
      return { text: '📉 Declining', type: 'declining' };
    } else {
      return { text: '→ Stable', type: 'stable' };
    }
  }
  
  getChangeLabel(changeType) {
    const labels = {
      '+words': '+ words',
      '-words': '- words',
      '+number': '+ number',
      '+question': '+ question',
      '+bracket': '+ bracket',
      '+emoji': '+ emoji',
      '+power': '+ power word',
      'edit': null
    };
    return labels[changeType] || null;
  }
  
  formatTimeAgo(timestamp) {
    const seconds = Math.floor((Date.now() - timestamp) / 1000);
    if (seconds < 60) return 'just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ago`;
  }
  
  escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
  
  restoreTitleVersion(index) {
    if (index < 0 || index >= this.titleEvolution.length) return;
    
    const version = this.titleEvolution[index];
    const input = document.getElementById('title-input');
    
    if (input && version) {
      input.value = version.title;
      input.dispatchEvent(new Event('input'));
      this.showToast(`Restored v${index + 1}`, 'success');
    }
  }
  
  loadTitleEvolution() {
    try {
      const saved = localStorage.getItem('yta_title_evolution');
      if (saved) {
        const data = JSON.parse(saved);
        // Only load if from today (session-based)
        const today = new Date().toDateString();
        if (data.date === today) {
          this.titleEvolution = data.versions || [];
          this.lastTrackedTitle = this.titleEvolution.length > 0 
            ? this.titleEvolution[this.titleEvolution.length - 1].title 
            : '';
          this.renderTitleEvolution();
        }
      }
    } catch (e) {
      console.error('Failed to load title evolution:', e);
    }
  }
  
  saveTitleEvolution() {
    try {
      const data = {
        date: new Date().toDateString(),
        versions: this.titleEvolution
      };
      localStorage.setItem('yta_title_evolution', JSON.stringify(data));
    } catch (e) {
      console.error('Failed to save title evolution:', e);
    }
  }
  
  clearTitleEvolution() {
    this.titleEvolution = [];
    this.lastTrackedTitle = '';
    localStorage.removeItem('yta_title_evolution');
    this.renderTitleEvolution();
    this.showToast('Edit history cleared', 'success');
  }
  
  updateTruncationPreview(title) {
    const limits = {
      mobile: 45,
      search: 55,
      suggested: 65,
      notification: 40
    };
    
    const truncate = (text, limit) => {
      if (!text || text.length === 0) return { text: '', truncated: false };
      if (text.length <= limit) return { text, truncated: false };
      return { text: text.substring(0, limit) + '...', truncated: true };
    };
    
    const displayTitle = title || 'Your title appears here...';
    const isEmpty = !title || title.length < 3;
    
    // Update visual previews
    const searchTitle = document.getElementById('preview-search-title');
    const suggestedTitle = document.getElementById('preview-suggested-title');
    const mobileTitle = document.getElementById('preview-mobile-title');
    const notifTitle = document.getElementById('preview-notif-title');
    
    if (searchTitle) {
      const result = isEmpty ? { text: 'Your title appears here...', truncated: false } : truncate(title, limits.search);
      searchTitle.textContent = result.text;
      searchTitle.classList.toggle('truncated', result.truncated);
    }
    
    if (suggestedTitle) {
      const result = isEmpty ? { text: 'Your title appears here...', truncated: false } : truncate(title, limits.suggested);
      suggestedTitle.textContent = result.text;
      suggestedTitle.classList.toggle('truncated', result.truncated);
    }
    
    if (mobileTitle) {
      const result = isEmpty ? { text: 'Your title appears here...', truncated: false } : truncate(title, limits.mobile);
      mobileTitle.textContent = result.text;
      mobileTitle.classList.toggle('truncated', result.truncated);
    }
    
    if (notifTitle) {
      const result = isEmpty ? { text: 'Your title...', truncated: false } : truncate(title, limits.notification);
      notifTitle.textContent = result.text;
    }
    
    // Update truncation summary status
    if (!isEmpty) {
      this.updateTruncationStatus('search', title, limits.search);
      this.updateTruncationStatus('suggested', title, limits.suggested);
      this.updateTruncationStatus('mobile', title, limits.mobile);
      this.updateTruncationStatus('notif', title, limits.notification);
    } else {
      // Reset status when empty
      ['search', 'suggested', 'mobile', 'notif'].forEach(surface => {
        const statusEl = document.getElementById(`trunc-${surface}-status`);
        if (statusEl) {
          const statusSpan = statusEl.querySelector('.trunc-status');
          if (statusSpan) {
            statusSpan.textContent = '— Enter a title';
            statusSpan.className = 'trunc-status';
          }
        }
      });
    }
  }
  
  updateTruncationStatus(surface, title, limit) {
    const statusEl = document.getElementById(`trunc-${surface}-status`);
    if (!statusEl) return;
    
    const statusSpan = statusEl.querySelector('.trunc-status');
    if (!statusSpan) return;
    
    const len = title.length;
    const remaining = limit - len;
    
    if (remaining >= 10) {
      statusSpan.textContent = `✓ Full (${remaining} chars left)`;
      statusSpan.className = 'trunc-status good';
    } else if (remaining >= 0) {
      statusSpan.textContent = `✓ Full (${remaining} chars left)`;
      statusSpan.className = 'trunc-status warn';
    } else {
      statusSpan.textContent = `✗ Cut by ${Math.abs(remaining)} chars`;
      statusSpan.className = 'trunc-status bad';
    }
  }
  
  setupYouTubePreview() {
    // Toggle button
    const toggleBtn = document.getElementById('toggle-yt-preview');
    const panel = document.getElementById('yt-preview-panel');
    
    if (toggleBtn && panel) {
      // Check saved preference
      const savedState = localStorage.getItem('yta_preview_open');
      if (savedState === 'true') {
        toggleBtn.classList.add('active');
        panel.classList.add('visible');
      }
      
      toggleBtn.addEventListener('click', () => {
        toggleBtn.classList.toggle('active');
        panel.classList.toggle('visible');
        localStorage.setItem('yta_preview_open', panel.classList.contains('visible'));
      });
    }
    
    // Preview tabs
    const tabs = document.querySelectorAll('.yt-preview-tab');
    const contents = document.querySelectorAll('.yt-preview-content');
    
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.preview;
        
        tabs.forEach(t => t.classList.remove('active'));
        contents.forEach(c => c.classList.remove('active'));
        
        tab.classList.add('active');
        const content = document.querySelector(`.yt-preview-content[data-preview="${target}"]`);
        if (content) content.classList.add('active');
      });
    });
  }

  // ============================================
  // UNDO/REDO FOR TITLE INPUT
  // ============================================
  setupUndoRedo() {
    const input = document.getElementById('title-input');
    if (!input) return;

    // Initialize with current value (empty usually)
    this.lastUndoState = input.value;
    
    // Listen for input changes
    input.addEventListener('input', () => {
      this.trackUndoState(input.value);
    });

    // Handle keyboard shortcuts (Ctrl+Z / Ctrl+Shift+Z)
    input.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        if (e.shiftKey) {
          e.preventDefault();
          this.redoTitleInput();
        } else {
          e.preventDefault();
          this.undoTitleInput();
        }
      }
      // Ctrl+Y for redo (Windows convention)
      if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        e.preventDefault();
        this.redoTitleInput();
      }
    });

    // Setup undo/redo buttons
    const undoBtn = document.getElementById('undo-title-btn');
    const redoBtn = document.getElementById('redo-title-btn');
    
    if (undoBtn) {
      undoBtn.addEventListener('click', () => this.undoTitleInput());
    }
    if (redoBtn) {
      redoBtn.addEventListener('click', () => this.redoTitleInput());
    }
    
    this.updateUndoRedoButtons();
  }

  trackUndoState(newValue) {
    // Clear any pending debounce
    if (this.undoDebounceTimer) {
      clearTimeout(this.undoDebounceTimer);
    }

    // Debounce: only save state after 500ms of no typing
    this.undoDebounceTimer = setTimeout(() => {
      // Don't save if value hasn't changed meaningfully
      if (newValue === this.lastUndoState) return;
      
      // Push current state to undo stack
      this.undoStack.push(this.lastUndoState);
      
      // Keep undo stack reasonable (max 50 states)
      if (this.undoStack.length > 50) {
        this.undoStack.shift();
      }
      
      // Clear redo stack on new input
      this.redoStack = [];
      
      // Update last state
      this.lastUndoState = newValue;
      
      this.updateUndoRedoButtons();
    }, 500);
  }

  undoTitleInput() {
    if (this.undoStack.length === 0) {
      this.toast('Nothing to undo', 'info');
      return;
    }

    const input = document.getElementById('title-input');
    if (!input) return;

    // Save current state to redo stack
    this.redoStack.push(input.value);
    
    // Pop from undo stack
    const previousState = this.undoStack.pop();
    
    // Update input without triggering new undo state
    input.value = previousState;
    this.lastUndoState = previousState;
    
    // Update character count
    const charCount = document.getElementById('char-count');
    if (charCount) charCount.textContent = previousState.length;
    
    // Update health indicator and previews
    this.updateTitleHealth(previousState);
    this.updateYouTubePreview(previousState);
    
    this.updateUndoRedoButtons();
    this.toast('Undo', 'info');
  }

  redoTitleInput() {
    if (this.redoStack.length === 0) {
      this.toast('Nothing to redo', 'info');
      return;
    }

    const input = document.getElementById('title-input');
    if (!input) return;

    // Save current state to undo stack
    this.undoStack.push(input.value);
    
    // Pop from redo stack
    const nextState = this.redoStack.pop();
    
    // Update input without triggering new undo state
    input.value = nextState;
    this.lastUndoState = nextState;
    
    // Update character count
    const charCount = document.getElementById('char-count');
    if (charCount) charCount.textContent = nextState.length;
    
    // Update health indicator and previews
    this.updateTitleHealth(nextState);
    this.updateYouTubePreview(nextState);
    
    this.updateUndoRedoButtons();
    this.toast('Redo', 'info');
  }

  updateUndoRedoButtons() {
    const undoBtn = document.getElementById('undo-title-btn');
    const redoBtn = document.getElementById('redo-title-btn');
    
    if (undoBtn) {
      undoBtn.disabled = this.undoStack.length === 0;
      undoBtn.title = this.undoStack.length > 0 
        ? `Undo (${this.undoStack.length} available)` 
        : 'Nothing to undo';
    }
    if (redoBtn) {
      redoBtn.disabled = this.redoStack.length === 0;
      redoBtn.title = this.redoStack.length > 0 
        ? `Redo (${this.redoStack.length} available)` 
        : 'Nothing to redo';
    }
  }

  // ============================================
  // TITLE DRAFT PERSISTENCE
  // Saves working title to localStorage so it persists
  // across refreshes, tab switches, and sessions
  // ============================================

  saveTitleDraft(title) {
    // Clear any existing debounce timer
    if (this.draftDebounceTimer) {
      clearTimeout(this.draftDebounceTimer);
    }
    
    // Debounce to avoid excessive writes
    this.draftDebounceTimer = setTimeout(() => {
      try {
        if (title && title.trim()) {
          localStorage.setItem('yta_title_draft', JSON.stringify({
            title: title,
            savedAt: Date.now()
          }));
          this.updateDraftIndicator(true);
        } else {
          // Clear draft if title is empty
          localStorage.removeItem('yta_title_draft');
          this.updateDraftIndicator(false);
        }
      } catch (e) {
        console.warn('Failed to save title draft:', e);
      }
    }, 500);
  }

  restoreTitleDraft() {
    try {
      const saved = localStorage.getItem('yta_title_draft');
      if (!saved) return;
      
      const data = JSON.parse(saved);
      if (!data.title) return;
      
      const input = document.getElementById('title-input');
      if (!input) return;
      
      // Check if draft is older than 7 days - if so, clear it
      const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days
      if (Date.now() - data.savedAt > maxAge) {
        localStorage.removeItem('yta_title_draft');
        return;
      }
      
      // Restore the draft
      input.value = data.title;
      
      // Update character count
      const charCount = document.getElementById('char-count');
      if (charCount) charCount.textContent = data.title.length;
      
      // Update visual indicators
      this.updateTitleHealth(data.title);
      this.updateYouTubePreview(data.title);
      this.updateWordSwapDisplay(data.title);
      this.updateDraftIndicator(true);
      
      // Calculate how long ago it was saved
      const savedAgo = this.formatTimeAgo(data.savedAt);
      this.toast(`Draft restored from ${savedAgo}`, 'info');
      
      // Initialize undo state with the restored draft
      this.lastUndoState = data.title;
    } catch (e) {
      console.warn('Failed to restore title draft:', e);
      localStorage.removeItem('yta_title_draft');
    }
  }

  clearTitleDraft() {
    try {
      localStorage.removeItem('yta_title_draft');
      this.updateDraftIndicator(false);
    } catch (e) {
      console.warn('Failed to clear title draft:', e);
    }
  }

  updateDraftIndicator(hasDraft) {
    // Update the draft indicator in the UI
    let indicator = document.getElementById('draft-indicator');
    
    if (!indicator) {
      // Create the indicator if it doesn't exist
      const inputWrapper = document.querySelector('.title-input-wrapper');
      if (!inputWrapper) return;
      
      indicator = document.createElement('div');
      indicator.id = 'draft-indicator';
      indicator.className = 'draft-indicator';
      indicator.innerHTML = `
        <span class="draft-badge">💾 Draft saved</span>
        <button class="draft-clear-btn" title="Clear saved draft">✕</button>
      `;
      inputWrapper.appendChild(indicator);
      
      // Add clear button handler
      indicator.querySelector('.draft-clear-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        const input = document.getElementById('title-input');
        if (input) {
          input.value = '';
          input.dispatchEvent(new Event('input'));
        }
        this.clearTitleDraft();
        this.toast('Draft cleared', 'info');
      });
    }
    
    if (hasDraft) {
      indicator.classList.add('visible');
    } else {
      indicator.classList.remove('visible');
    }
  }

  // ============================================
  // DÉJÀ VU DETECTOR - Find similar titles in history
  // ============================================
  
  setupDejaVuBanner() {
    const useBtn = document.getElementById('deja-vu-use');
    const dismissBtn = document.getElementById('deja-vu-dismiss');
    
    if (useBtn) {
      useBtn.addEventListener('click', () => {
        if (this.dejaVuMatch) {
          const input = document.getElementById('title-input');
          if (input) {
            input.value = this.dejaVuMatch.title;
            input.dispatchEvent(new Event('input'));
            this.toast('Previous title loaded!', 'success');
          }
        }
        this.hideDejaVuBanner();
      });
    }
    
    if (dismissBtn) {
      dismissBtn.addEventListener('click', () => {
        this.hideDejaVuBanner();
        // Remember dismissed for this title
        this.dejaVuDismissed = document.getElementById('title-input')?.value.toLowerCase().trim();
      });
    }
    
    // Track dismissed state
    this.dejaVuDismissed = null;
    this.dejaVuDebounceTimer = null;
    this.dejaVuMatch = null;
  }
  
  // =========================================
  // Title Starter / Inspiration Panel
  // =========================================
  
  setupTitleStarterPanel() {
    const panel = document.getElementById('title-starter-panel');
    const dismissBtn = document.getElementById('dismiss-starter');
    const titleInput = document.getElementById('title-input');
    
    if (!panel) return;
    
    // Track if user dismissed for this session
    this.starterDismissed = sessionStorage.getItem('yta_starter_dismissed') === 'true';
    
    // Dismiss button
    if (dismissBtn) {
      dismissBtn.addEventListener('click', () => {
        this.hideStarterPanel();
        this.starterDismissed = true;
        sessionStorage.setItem('yta_starter_dismissed', 'true');
      });
    }
    
    // Show/hide based on input content
    if (titleInput) {
      titleInput.addEventListener('input', () => {
        this.updateStarterPanelVisibility();
      });
      titleInput.addEventListener('focus', () => {
        this.updateStarterPanelVisibility();
      });
    }
    
    // Setup template click handlers
    document.querySelectorAll('.starter-template').forEach(btn => {
      btn.addEventListener('click', () => {
        const template = btn.dataset.template;
        if (template && titleInput) {
          titleInput.value = template;
          titleInput.dispatchEvent(new Event('input'));
          titleInput.focus();
          // Select the first placeholder (bracketed text)
          const match = template.match(/\[([^\]]+)\]/);
          if (match) {
            const start = template.indexOf(match[0]);
            const end = start + match[0].length;
            titleInput.setSelectionRange(start, end);
          }
          this.toast('Template loaded! Replace the placeholders', 'info');
        }
      });
    });
    
    // Initial visibility check
    this.updateStarterPanelVisibility();
    
    // Initial content population
    this.populateStarterPanel();
  }
  
  updateStarterPanelVisibility() {
    const panel = document.getElementById('title-starter-panel');
    const titleInput = document.getElementById('title-input');
    
    if (!panel || !titleInput) return;
    
    // Show if: input is empty/short, not dismissed, and on scorer tab
    const title = titleInput.value.trim();
    const shouldShow = title.length < 5 && !this.starterDismissed && this.currentTab === 'scorer';
    
    if (shouldShow) {
      panel.classList.remove('hidden');
      this.populateStarterPanel();
    } else {
      panel.classList.add('hidden');
    }
  }
  
  hideStarterPanel() {
    const panel = document.getElementById('title-starter-panel');
    if (panel) {
      panel.classList.add('hidden');
    }
  }
  
  populateStarterPanel() {
    this.populateStarterTrending();
    this.populateStarterWinners();
  }
  
  populateStarterTrending() {
    const container = document.getElementById('starter-trending');
    if (!container) return;
    
    // Extract trending formulas from current videos
    if (!this.videos || this.videos.length === 0) {
      container.innerHTML = '<div class="starter-loading">Load trending to see patterns...</div>';
      return;
    }
    
    // Analyze patterns in current trending
    const patterns = {};
    const patternExamples = {};
    
    this.videos.slice(0, 30).forEach(v => {
      const title = v.title || '';
      
      // Detect patterns
      if (/^how (to|i)/i.test(title)) {
        patterns['How-To'] = (patterns['How-To'] || 0) + 1;
        if (!patternExamples['How-To']) patternExamples['How-To'] = title;
      }
      if (/^\d+/.test(title) || /top \d+/i.test(title)) {
        patterns['Listicle'] = (patterns['Listicle'] || 0) + 1;
        if (!patternExamples['Listicle']) patternExamples['Listicle'] = title;
      }
      if (/\?$/.test(title) || /^(why|what|when|where|who|is|are|do|does|can|will)/i.test(title)) {
        patterns['Question'] = (patterns['Question'] || 0) + 1;
        if (!patternExamples['Question']) patternExamples['Question'] = title;
      }
      if (/vs\.?|versus/i.test(title)) {
        patterns['Versus'] = (patterns['Versus'] || 0) + 1;
        if (!patternExamples['Versus']) patternExamples['Versus'] = title;
      }
      if (/secret|reveal|truth|nobody|don't want you/i.test(title)) {
        patterns['Reveal'] = (patterns['Reveal'] || 0) + 1;
        if (!patternExamples['Reveal']) patternExamples['Reveal'] = title;
      }
      if (/\d+\s*(day|week|month|hour|year)/i.test(title)) {
        patterns['Time Challenge'] = (patterns['Time Challenge'] || 0) + 1;
        if (!patternExamples['Time Challenge']) patternExamples['Time Challenge'] = title;
      }
    });
    
    // Sort by frequency and take top 3
    const sorted = Object.entries(patterns)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
    
    if (sorted.length === 0) {
      container.innerHTML = '<div class="starter-loading">Analyzing patterns...</div>';
      return;
    }
    
    container.innerHTML = sorted.map(([pattern, count]) => {
      const example = patternExamples[pattern] || '';
      const shortExample = example.length > 35 ? example.slice(0, 35) + '...' : example;
      return `
        <div class="starter-item" data-example="${this.escapeHtml(example)}" title="${this.escapeHtml(example)}">
          <span class="starter-formula">${pattern}</span>
          <span class="starter-count">${count}x</span>
        </div>
      `;
    }).join('');
    
    // Add click handlers
    container.querySelectorAll('.starter-item').forEach(item => {
      item.addEventListener('click', () => {
        const example = item.dataset.example;
        if (example) {
          const input = document.getElementById('title-input');
          if (input) {
            input.value = example;
            input.dispatchEvent(new Event('input'));
            input.focus();
            this.toast('Example loaded! Modify it for your topic', 'info');
          }
        }
      });
    });
  }
  
  populateStarterWinners() {
    const container = document.getElementById('starter-winners');
    if (!container) return;
    
    // Get top scoring titles from history
    const history = this.scoreHistory || [];
    if (history.length === 0) {
      container.innerHTML = '<div class="starter-loading">Score some titles to see your best...</div>';
      return;
    }
    
    // Sort by score and take top 3
    const topTitles = [...history]
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
    
    container.innerHTML = topTitles.map(item => {
      const shortTitle = item.title.length > 30 ? item.title.slice(0, 30) + '...' : item.title;
      return `
        <div class="starter-item" data-title="${this.escapeHtml(item.title)}" title="${this.escapeHtml(item.title)}">
          <span class="starter-formula">${this.escapeHtml(shortTitle)}</span>
          <span class="starter-score">${item.score}</span>
        </div>
      `;
    }).join('');
    
    // Add click handlers
    container.querySelectorAll('.starter-item').forEach(item => {
      item.addEventListener('click', () => {
        const title = item.dataset.title;
        if (title) {
          const input = document.getElementById('title-input');
          if (input) {
            input.value = title;
            input.dispatchEvent(new Event('input'));
            input.focus();
            this.toast('Your top title loaded!', 'success');
          }
        }
      });
    });
  }
  
  // Show starter panel (for command palette)
  showStarterPanel() {
    this.starterDismissed = false;
    sessionStorage.removeItem('yta_starter_dismissed');
    const panel = document.getElementById('title-starter-panel');
    if (panel) {
      panel.classList.remove('hidden');
      this.populateStarterPanel();
    }
  }
  
  checkDejaVu(title) {
    // Clear existing debounce timer
    if (this.dejaVuDebounceTimer) {
      clearTimeout(this.dejaVuDebounceTimer);
    }
    
    // Debounce the check (500ms)
    this.dejaVuDebounceTimer = setTimeout(() => {
      this.performDejaVuCheck(title);
    }, 500);
  }
  
  performDejaVuCheck(title) {
    title = (title || '').trim();
    
    // Hide if title is too short
    if (title.length < 10) {
      this.hideDejaVuBanner();
      return;
    }
    
    // Don't check if this title was dismissed
    if (this.dejaVuDismissed && title.toLowerCase() === this.dejaVuDismissed) {
      return;
    }
    
    // Get score history
    const history = JSON.parse(localStorage.getItem('yta_score_history') || '[]');
    if (history.length === 0) {
      this.hideDejaVuBanner();
      return;
    }
    
    // Find most similar title in history
    let bestMatch = null;
    let bestSimilarity = 0;
    const titleLower = title.toLowerCase();
    const titleWords = this.getWords(titleLower);
    
    for (const entry of history) {
      // Skip exact matches (user is editing the same title)
      if (entry.title.toLowerCase() === titleLower) continue;
      
      const entryWords = this.getWords(entry.title.toLowerCase());
      const similarity = this.calculateJaccardSimilarity(titleWords, entryWords);
      
      if (similarity > bestSimilarity) {
        bestSimilarity = similarity;
        bestMatch = entry;
      }
    }
    
    // Show banner if similarity is above threshold (60%)
    if (bestMatch && bestSimilarity >= 0.6) {
      this.showDejaVuBanner(bestMatch, Math.round(bestSimilarity * 100));
    } else {
      this.hideDejaVuBanner();
    }
  }
  
  getWords(text) {
    // Extract meaningful words, filter out very short ones
    return text
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 2)
      .map(w => w.toLowerCase());
  }
  
  calculateJaccardSimilarity(words1, words2) {
    if (words1.length === 0 || words2.length === 0) return 0;
    
    const set1 = new Set(words1);
    const set2 = new Set(words2);
    
    let intersection = 0;
    for (const word of set1) {
      if (set2.has(word)) intersection++;
    }
    
    const union = set1.size + set2.size - intersection;
    return union > 0 ? intersection / union : 0;
  }
  
  showDejaVuBanner(match, similarityPercent) {
    this.dejaVuMatch = match;
    
    const banner = document.getElementById('deja-vu-banner');
    if (!banner) return;
    
    // Update content
    const similarityEl = document.getElementById('deja-vu-similarity');
    const titleEl = document.getElementById('deja-vu-title');
    const scoreEl = document.getElementById('deja-vu-score');
    const timeEl = document.getElementById('deja-vu-time');
    
    if (similarityEl) similarityEl.textContent = `${similarityPercent}% similar`;
    if (titleEl) titleEl.textContent = `"${match.title}"`;
    if (scoreEl) scoreEl.textContent = match.score;
    if (timeEl) timeEl.textContent = this.formatTimeAgo(new Date(match.at).getTime());
    
    banner.classList.remove('hidden');
  }
  
  hideDejaVuBanner() {
    const banner = document.getElementById('deja-vu-banner');
    if (banner) banner.classList.add('hidden');
    this.dejaVuMatch = null;
  }
  
  // ============================================
  // AUTO-SCORE ON PASTE
  // ============================================

  toggleAutoScoreOnPaste() {
    this.autoScoreOnPaste = !this.autoScoreOnPaste;
    localStorage.setItem('yta_auto_score_paste', this.autoScoreOnPaste.toString());
    
    // Update command palette description
    const cmd = this.commands?.find(c => c.id === 'tool-auto-score-paste');
    if (cmd) {
      cmd.desc = this.autoScoreOnPaste ? 'Currently ON - Click to disable' : 'Currently OFF - Click to enable';
    }
    
    // Show visual feedback
    this.toast(
      this.autoScoreOnPaste 
        ? '⚡ Auto-Score on Paste: ON' 
        : '⚡ Auto-Score on Paste: OFF',
      'info'
    );
    
    // Update indicator
    this.updateAutoScoreIndicator();
  }

  showAutoScoreIndicator() {
    // Show a brief flash indicator when auto-scoring
    let indicator = document.getElementById('auto-score-indicator');
    
    if (!indicator) {
      indicator = document.createElement('div');
      indicator.id = 'auto-score-indicator';
      indicator.className = 'auto-score-indicator';
      indicator.innerHTML = '⚡ Auto-scoring...';
      
      const inputWrapper = document.querySelector('.title-input-wrapper');
      if (inputWrapper) {
        inputWrapper.appendChild(indicator);
      }
    }
    
    indicator.classList.add('active');
    setTimeout(() => indicator.classList.remove('active'), 1500);
  }

  updateAutoScoreIndicator() {
    // Update the settings toggle indicator if it exists
    const settingsToggle = document.getElementById('auto-score-toggle');
    if (settingsToggle) {
      settingsToggle.checked = this.autoScoreOnPaste;
    }
  }

  formatTimeAgo(timestamp) {
    const seconds = Math.floor((Date.now() - timestamp) / 1000);
    
    if (seconds < 60) return 'just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`;
    return 'over a week ago';
  }

  // Clear undo history (called when loading a title from elsewhere)
  clearUndoHistory() {
    this.undoStack = [];
    this.redoStack = [];
    this.lastUndoState = document.getElementById('title-input')?.value || '';
    this.updateUndoRedoButtons();
  }

  // ============================================
  // QUICK VIDEO LOOKUP
  // ============================================
  
  setupVideoLookup() {
    const toggleBtn = document.getElementById('toggle-video-lookup');
    const panel = document.getElementById('video-lookup-panel');
    const fetchBtn = document.getElementById('fetch-video-btn');
    const urlInput = document.getElementById('video-url-input');
    
    if (!toggleBtn || !panel) return;
    
    // Toggle panel
    toggleBtn.addEventListener('click', () => {
      panel.classList.toggle('hidden');
      toggleBtn.classList.toggle('active');
    });
    
    // Fetch button
    if (fetchBtn && urlInput) {
      fetchBtn.addEventListener('click', () => this.fetchVideoFromUrl());
      
      // Also fetch on Enter key
      urlInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          this.fetchVideoFromUrl();
        }
      });
    }
    
    // Action buttons
    document.getElementById('use-lookup-title')?.addEventListener('click', () => {
      this.useLookupTitle();
    });
    
    document.getElementById('save-lookup-title')?.addEventListener('click', () => {
      this.saveLookupTitle();
    });
    
    document.getElementById('copy-lookup-title')?.addEventListener('click', () => {
      this.copyLookupTitle();
    });
    
    // Beat This Title button
    document.getElementById('beat-title-btn')?.addEventListener('click', () => {
      this.beatThisTitle();
    });
  }
  
  extractVideoId(url) {
    // Handle various YouTube URL formats
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/)([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
      /^([a-zA-Z0-9_-]{11})$/ // Just the video ID
    ];
    
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) return match[1];
    }
    
    return null;
  }
  
  async fetchVideoFromUrl() {
    const urlInput = document.getElementById('video-url-input');
    const fetchBtn = document.getElementById('fetch-video-btn');
    const resultDiv = document.getElementById('video-lookup-result');
    const errorDiv = document.getElementById('video-lookup-error');
    
    const url = urlInput.value.trim();
    
    if (!url) {
      this.showLookupError('Please enter a YouTube URL');
      return;
    }
    
    const videoId = this.extractVideoId(url);
    
    if (!videoId) {
      this.showLookupError('Invalid YouTube URL. Please use a valid youtube.com or youtu.be link.');
      return;
    }
    
    // Show loading state
    fetchBtn.disabled = true;
    fetchBtn.querySelector('.btn-text').textContent = 'Fetching...';
    fetchBtn.querySelector('.spinner').classList.remove('hidden');
    resultDiv.classList.add('hidden');
    errorDiv.classList.add('hidden');
    
    try {
      const res = await fetch(`/api/video/${videoId}`);
      const data = await res.json();
      
      if (data.error) {
        this.showLookupError(data.error);
        return;
      }
      
      // Store the fetched video data
      this.lookupVideoData = data;
      
      // Populate the result UI
      this.displayLookupResult(data);
      
    } catch (error) {
      console.error('Video lookup failed:', error);
      this.showLookupError('Failed to fetch video. Please try again.');
    } finally {
      fetchBtn.disabled = false;
      fetchBtn.querySelector('.btn-text').textContent = 'Fetch';
      fetchBtn.querySelector('.spinner').classList.add('hidden');
    }
  }
  
  displayLookupResult(video) {
    const resultDiv = document.getElementById('video-lookup-result');
    
    // Thumbnail
    document.getElementById('lookup-thumb-img').src = video.thumbnail || '';
    
    // Video info
    document.getElementById('lookup-video-title').textContent = video.title;
    document.getElementById('lookup-channel-name').textContent = video.channelTitle;
    
    // Format publish date
    const publishDate = new Date(video.publishedAt);
    const now = new Date();
    const diffDays = Math.floor((now - publishDate) / (1000 * 60 * 60 * 24));
    let dateText;
    if (diffDays === 0) dateText = 'Published today';
    else if (diffDays === 1) dateText = 'Published yesterday';
    else if (diffDays < 30) dateText = `Published ${diffDays} days ago`;
    else if (diffDays < 365) dateText = `Published ${Math.floor(diffDays / 30)} months ago`;
    else dateText = `Published ${Math.floor(diffDays / 365)} years ago`;
    document.getElementById('lookup-publish-date').textContent = dateText;
    
    // Stats
    document.getElementById('lookup-views').textContent = this.formatNumber(video.viewCount);
    document.getElementById('lookup-likes').textContent = this.formatNumber(video.likeCount);
    document.getElementById('lookup-comments').textContent = this.formatNumber(video.commentCount);
    
    // Engagement rate
    const engagement = video.viewCount > 0 
      ? ((video.likeCount + video.commentCount) / video.viewCount * 100).toFixed(2)
      : 0;
    document.getElementById('lookup-engagement').textContent = engagement + '%';
    
    // Performance badge
    const perfBadge = document.getElementById('lookup-perf-badge');
    const perfContext = document.getElementById('lookup-perf-context');
    
    let perfClass, perfText, contextText;
    
    if (video.viewCount >= 10000000) {
      perfClass = 'viral';
      perfText = '🔥 Viral (10M+ views)';
      contextText = 'This video went mega-viral — study this title carefully';
    } else if (video.viewCount >= 1000000) {
      perfClass = 'excellent';
      perfText = '🚀 Excellent (1M+ views)';
      contextText = 'High-performing video — title is clearly working';
    } else if (video.viewCount >= 100000) {
      perfClass = 'good';
      perfText = '✓ Good (100K+ views)';
      contextText = 'Solid performance — title has good appeal';
    } else if (video.viewCount >= 10000) {
      perfClass = 'average';
      perfText = '◐ Average (10K+ views)';
      contextText = 'Moderate views — title may have room for improvement';
    } else {
      perfClass = 'low';
      perfText = '○ Low (<10K views)';
      contextText = 'Lower views — could be niche, new, or title could improve';
    }
    
    // Adjust context based on engagement
    if (parseFloat(engagement) > 8) {
      contextText += ' | Very high engagement!';
    } else if (parseFloat(engagement) > 5) {
      contextText += ' | Good engagement rate';
    }
    
    perfBadge.className = 'perf-badge ' + perfClass;
    perfBadge.textContent = perfText;
    perfContext.textContent = contextText;
    
    // Show the result
    resultDiv.classList.remove('hidden');
  }
  
  showLookupError(message) {
    const errorDiv = document.getElementById('video-lookup-error');
    const resultDiv = document.getElementById('video-lookup-result');
    
    document.getElementById('lookup-error-text').textContent = message;
    errorDiv.classList.remove('hidden');
    resultDiv.classList.add('hidden');
  }
  
  useLookupTitle() {
    if (!this.lookupVideoData) return;
    
    const title = this.lookupVideoData.title;
    const input = document.getElementById('title-input');
    
    if (input) {
      input.value = title;
      document.getElementById('char-count').textContent = title.length;
      
      // Update health indicator
      this.updateTitleHealth(title);
      
      // Update YouTube preview
      this.updateYouTubePreview(title);
      
      // Clear undo history since we're loading a new title
      this.clearUndoHistory();
      
      // Scroll to scorer and auto-score
      input.focus();
      this.toast('Title loaded — ready to score!', 'success');
      
      // Auto-trigger scoring
      setTimeout(() => {
        document.getElementById('score-btn')?.click();
      }, 300);
    }
  }
  
  saveLookupTitle() {
    if (!this.lookupVideoData) return;
    
    const video = this.lookupVideoData;
    const title = {
      id: Date.now(),
      title: video.title,
      source: `${video.channelTitle} (${this.formatNumber(video.viewCount)} views)`,
      savedAt: Date.now(),
      folder: 'default',
      videoUrl: `https://youtube.com/watch?v=${video.id}`,
      viewCount: video.viewCount
    };
    
    // Get existing swipe file
    let swipeFile = JSON.parse(localStorage.getItem('yta_swipe_file') || '{"folders":{},"titles":[]}');
    
    // Check if already saved
    const exists = swipeFile.titles.some(t => t.title === video.title);
    if (exists) {
      this.toast('Title already in Swipe File', 'info');
      return;
    }
    
    swipeFile.titles.push(title);
    localStorage.setItem('yta_swipe_file', JSON.stringify(swipeFile));
    
    this.toast('Saved to Swipe File!', 'success');
    
    // Update status bar if it exists
    this.updateStatusBar();
  }
  
  copyLookupTitle() {
    if (!this.lookupVideoData) return;
    
    navigator.clipboard.writeText(this.lookupVideoData.title).then(() => {
      this.toast('Title copied!', 'success');
    }).catch(() => {
      this.toast('Copy failed', 'error');
    });
  }
  
  // ============================================
  // BEAT THIS TITLE - COMPETITOR ANALYSIS
  // ============================================
  
  async beatThisTitle() {
    if (!this.lookupVideoData) {
      this.toast('Fetch a video first', 'error');
      return;
    }
    
    const title = this.lookupVideoData.title;
    const resultsDiv = document.getElementById('beat-title-results');
    const beatBtn = document.getElementById('beat-title-btn');
    
    // Get selected niche
    const niche = document.getElementById('target-niche')?.value || null;
    
    // Show loading
    beatBtn.disabled = true;
    beatBtn.textContent = '⏳ Analyzing...';
    resultsDiv.classList.remove('hidden');
    resultsDiv.classList.add('loading');
    resultsDiv.innerHTML = '';
    
    try {
      const res = await fetch('/api/beat-title', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, niche })
      });
      
      const data = await res.json();
      
      if (data.error) {
        this.toast(data.error, 'error');
        resultsDiv.classList.add('hidden');
        return;
      }
      
      // Display results
      this.displayBeatTitleResults(data);
      
      // Track achievement (they "beat" a competitor if any variation scores higher)
      if (window.achievementTracker && data.variations) {
        const bestVariation = Math.max(...data.variations.map(v => v.score || 0));
        if (bestVariation > (data.original?.score || 0)) {
          window.achievementTracker.trackCompetitorBeaten();
        }
      }
      
    } catch (error) {
      console.error('Beat title error:', error);
      this.toast('Failed to analyze competitor', 'error');
      resultsDiv.classList.add('hidden');
    } finally {
      beatBtn.disabled = false;
      beatBtn.textContent = '⚔️ Beat This Title';
      resultsDiv.classList.remove('loading');
    }
  }
  
  displayBeatTitleResults(data) {
    const resultsDiv = document.getElementById('beat-title-results');
    const { original, weaknesses, variations } = data;
    
    let html = `
      <div class="beat-title-header">
        <h4>⚔️ Competitor Beater Titles</h4>
        <span class="beat-score-badge" id="beat-original-score">Original: ${original.score}/100</span>
      </div>
    `;
    
    // Weaknesses section
    if (weaknesses && weaknesses.length > 0) {
      html += `
        <div class="beat-analysis">
          <div class="beat-weaknesses">
            <h5>🎯 Competitor Weaknesses to Exploit</h5>
            <ul id="beat-weaknesses-list">
              ${weaknesses.map(w => `<li>${w}</li>`).join('')}
            </ul>
          </div>
        </div>
      `;
    }
    
    // Variations section
    if (variations && variations.length > 0) {
      html += `
        <div class="beat-variations">
          <h5>✨ Higher-Scoring Alternatives (${variations.length})</h5>
          <div id="beat-variations-list" class="beat-variations-list">
            ${variations.map((v, i) => this.renderBeatVariation(v, i)).join('')}
          </div>
        </div>
      `;
    } else {
      html += `
        <div class="beat-variations">
          <h5>✨ Alternatives</h5>
          <p style="color: var(--text-muted); font-size: 0.9rem; padding: 1rem;">
            This title is already well-optimized! Try manual improvements using the suggestions above.
          </p>
        </div>
      `;
    }
    
    // Tip
    html += `
      <div class="beat-tip">
        <span class="tip-icon">💡</span>
        <span>Click any title to use it in the scorer, or customize it to match your content.</span>
      </div>
    `;
    
    resultsDiv.innerHTML = html;
    
    // Add event listeners
    this.setupBeatVariationListeners();
  }
  
  renderBeatVariation(variation, index) {
    const scoreClass = variation.score >= 85 ? 'excellent' : (variation.score >= 70 ? 'good' : '');
    
    return `
      <div class="beat-variation-card" data-title="${this.escapeHtml(variation.title)}">
        <div class="beat-variation-score ${scoreClass}">
          <span class="score-num">${variation.score}</span>
          <span class="score-diff">${variation.improvement}</span>
        </div>
        <div class="beat-variation-content">
          <div class="beat-variation-title">${this.escapeHtml(variation.title)}</div>
          <div class="beat-variation-reason">${variation.reason}</div>
        </div>
        <div class="beat-variation-actions">
          <button class="beat-use-btn" title="Use this title">✨</button>
          <button class="beat-copy-btn" title="Copy to clipboard">📋</button>
          <button class="beat-save-btn" title="Save to Swipe File">💾</button>
        </div>
      </div>
    `;
  }
  
  setupBeatVariationListeners() {
    // Click on card to use title
    document.querySelectorAll('.beat-variation-card').forEach(card => {
      card.addEventListener('click', (e) => {
        // Don't trigger if clicking a button
        if (e.target.tagName === 'BUTTON') return;
        
        const title = card.dataset.title;
        this.useBeatTitle(title);
      });
    });
    
    // Use button
    document.querySelectorAll('.beat-use-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const card = btn.closest('.beat-variation-card');
        const title = card.dataset.title;
        this.useBeatTitle(title);
      });
    });
    
    // Copy button
    document.querySelectorAll('.beat-copy-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const card = btn.closest('.beat-variation-card');
        const title = card.dataset.title;
        navigator.clipboard.writeText(title).then(() => {
          this.toast('Title copied!', 'success');
        });
      });
    });
    
    // Save button
    document.querySelectorAll('.beat-save-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const card = btn.closest('.beat-variation-card');
        const title = card.dataset.title;
        this.saveBeatTitle(title);
      });
    });
  }
  
  useBeatTitle(title) {
    // Set the title in the scorer input
    const titleInput = document.getElementById('title-input');
    if (titleInput) {
      titleInput.value = title;
      titleInput.dispatchEvent(new Event('input', { bubbles: true }));
    }
    
    // Close the beat results panel (optional - user might want to see it still)
    // document.getElementById('beat-title-results')?.classList.add('hidden');
    
    this.toast('Title loaded! Click "Score Title" to analyze', 'success');
    
    // Scroll to scorer input
    titleInput?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  
  saveBeatTitle(title) {
    const swipeFile = JSON.parse(localStorage.getItem('yta_swipe_file') || '{"titles":[],"folders":[]}');
    
    // Check if already saved
    const exists = swipeFile.titles?.some(t => 
      (typeof t === 'string' ? t : t.title) === title
    );
    
    if (exists) {
      this.toast('Already in Swipe File', 'info');
      return;
    }
    
    // Add with metadata
    const titleObj = {
      title: title,
      source: 'Beat Title Generator',
      savedAt: new Date().toISOString()
    };
    
    swipeFile.titles = swipeFile.titles || [];
    swipeFile.titles.push(titleObj);
    localStorage.setItem('yta_swipe_file', JSON.stringify(swipeFile));
    
    this.toast('Saved to Swipe File!', 'success');
    this.updateStatusBar();
  }
  
  escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
  
  openVideoLookup() {
    const panel = document.getElementById('video-lookup-panel');
    const toggleBtn = document.getElementById('toggle-video-lookup');
    const urlInput = document.getElementById('video-url-input');
    
    // Open the panel if closed
    if (panel && panel.classList.contains('hidden')) {
      panel.classList.remove('hidden');
      toggleBtn?.classList.add('active');
    }
    
    // Focus the URL input
    setTimeout(() => {
      urlInput?.focus();
    }, 100);
  }

  // ============================================
  // YOUTUBE SEARCH AUTOCOMPLETE
  // ============================================
  
  setupAutocomplete() {
    const toggleBtn = document.getElementById('toggle-autocomplete');
    const panel = document.getElementById('autocomplete-panel');
    const searchBtn = document.getElementById('autocomplete-search-btn');
    const input = document.getElementById('autocomplete-input');
    const copyAllBtn = document.getElementById('autocomplete-copy-all');
    const expandBtn = document.getElementById('autocomplete-expand');
    
    if (!toggleBtn || !panel) return;
    
    // Store last suggestions for expand functionality
    this.lastAutocompleteSuggestions = [];
    this.autocompleteQuery = '';
    
    // Toggle panel
    toggleBtn.addEventListener('click', () => {
      panel.classList.toggle('hidden');
      toggleBtn.classList.toggle('active');
      
      // Focus input when opening
      if (!panel.classList.contains('hidden')) {
        setTimeout(() => input?.focus(), 100);
      }
    });
    
    // Search button
    if (searchBtn && input) {
      searchBtn.addEventListener('click', () => this.searchAutocomplete());
      
      // Also search on Enter key
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          this.searchAutocomplete();
        }
      });
      
      // Debounced live search as user types (optional)
      let debounceTimer = null;
      input.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          if (input.value.trim().length >= 3) {
            this.searchAutocomplete();
          }
        }, 500);
      });
    }
    
    // Copy all suggestions
    if (copyAllBtn) {
      copyAllBtn.addEventListener('click', () => this.copyAllAutocompleteSuggestions());
    }
    
    // Expand results (search with variations)
    if (expandBtn) {
      expandBtn.addEventListener('click', () => this.expandAutocompleteResults());
    }
  }
  
  async searchAutocomplete() {
    const input = document.getElementById('autocomplete-input');
    const searchBtn = document.getElementById('autocomplete-search-btn');
    const resultsDiv = document.getElementById('autocomplete-results');
    const actionsDiv = document.getElementById('autocomplete-actions');
    
    const query = input?.value.trim();
    
    if (!query || query.length < 2) {
      resultsDiv.innerHTML = '<div class="autocomplete-empty"><span>Please enter at least 2 characters</span></div>';
      return;
    }
    
    // Store for expand functionality
    this.autocompleteQuery = query;
    
    // Show loading
    searchBtn.disabled = true;
    searchBtn.textContent = 'Searching...';
    resultsDiv.innerHTML = '<div class="autocomplete-loading"><span class="spinner-small"></span> Fetching suggestions...</div>';
    
    try {
      const res = await fetch(`/api/autocomplete?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      
      if (data.suggestions && data.suggestions.length > 0) {
        this.lastAutocompleteSuggestions = data.suggestions;
        this.renderAutocompleteSuggestions(data.suggestions, query);
        actionsDiv.classList.remove('hidden');
      } else {
        this.lastAutocompleteSuggestions = [];
        resultsDiv.innerHTML = `
          <div class="autocomplete-empty">
            <span>No suggestions found for "${this.escapeHtml(query)}". Try a different or broader topic.</span>
          </div>
        `;
        actionsDiv.classList.add('hidden');
      }
      
    } catch (error) {
      console.error('Autocomplete error:', error);
      resultsDiv.innerHTML = '<div class="autocomplete-empty"><span>Failed to fetch suggestions. Please try again.</span></div>';
      actionsDiv.classList.add('hidden');
    } finally {
      searchBtn.disabled = false;
      searchBtn.textContent = 'Search';
    }
  }
  
  renderAutocompleteSuggestions(suggestions, query) {
    const resultsDiv = document.getElementById('autocomplete-results');
    
    // Highlight the query in suggestions
    const highlight = (text, q) => {
      const regex = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
      return text.replace(regex, '<mark>$1</mark>');
    };
    
    const html = `
      <div class="autocomplete-list">
        ${suggestions.map((s, i) => `
          <div class="autocomplete-item" data-suggestion="${this.escapeHtml(s)}" style="animation-delay: ${i * 0.03}s">
            <span class="suggestion-text">${highlight(this.escapeHtml(s), query)}</span>
            <div class="suggestion-actions">
              <button class="suggestion-btn use-btn" data-suggestion="${this.escapeHtml(s)}" title="Use in title">✨ Use</button>
              <button class="suggestion-btn copy-btn" data-suggestion="${this.escapeHtml(s)}" title="Copy">📋</button>
            </div>
          </div>
        `).join('')}
      </div>
      
      <div class="autocomplete-related">
        <div class="autocomplete-related-title">
          <span>💡</span>
          <span>Try these variations:</span>
        </div>
        <div class="related-chips">
          ${this.generateRelatedChips(query).map(chip => `
            <button class="related-chip" data-query="${this.escapeHtml(chip)}">${this.escapeHtml(chip)}</button>
          `).join('')}
        </div>
      </div>
    `;
    
    resultsDiv.innerHTML = html;
    
    // Add click handlers for suggestions
    resultsDiv.querySelectorAll('.autocomplete-item').forEach(item => {
      item.addEventListener('click', (e) => {
        if (!e.target.classList.contains('suggestion-btn')) {
          this.useAutocompleteSuggestion(item.dataset.suggestion);
        }
      });
    });
    
    // Use button handlers
    resultsDiv.querySelectorAll('.use-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.useAutocompleteSuggestion(btn.dataset.suggestion);
      });
    });
    
    // Copy button handlers
    resultsDiv.querySelectorAll('.copy-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        navigator.clipboard.writeText(btn.dataset.suggestion).then(() => {
          this.toast('Copied!', 'success');
        });
      });
    });
    
    // Related chip handlers
    resultsDiv.querySelectorAll('.related-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const input = document.getElementById('autocomplete-input');
        input.value = chip.dataset.query;
        this.searchAutocomplete();
      });
    });
  }
  
  generateRelatedChips(query) {
    const chips = [];
    const q = query.toLowerCase();
    
    // Add common YouTube modifiers
    const modifiers = [
      `${query} tutorial`,
      `${query} for beginners`,
      `${query} 2025`,
      `how to ${query}`,
      `best ${query}`,
      `${query} tips`,
      `${query} review`
    ];
    
    // Filter out ones that are too similar to the original or too long
    return modifiers
      .filter(m => m.toLowerCase() !== q && m.length <= 40)
      .slice(0, 5);
  }
  
  useAutocompleteSuggestion(suggestion) {
    const input = document.getElementById('title-input');
    
    if (input) {
      // If there's existing text, offer to append or replace
      if (input.value.trim()) {
        // Smart insertion: add to existing title
        const currentTitle = input.value.trim();
        
        // Check if suggestion is already in the title
        if (currentTitle.toLowerCase().includes(suggestion.toLowerCase())) {
          this.toast('This phrase is already in your title', 'info');
          return;
        }
        
        // Use the suggestion as the title (most common use case)
        input.value = suggestion;
      } else {
        input.value = suggestion;
      }
      
      // Update character count
      document.getElementById('char-count').textContent = input.value.length;
      
      // Update health indicator
      this.updateTitleHealth(input.value);
      
      // Update YouTube preview
      this.updateYouTubePreview(input.value);
      
      // Track in undo history
      this.pushUndoState(input.value);
      
      // Focus the input
      input.focus();
      
      this.toast('Keyword added to title!', 'success');
    }
  }
  
  copyAllAutocompleteSuggestions() {
    if (this.lastAutocompleteSuggestions.length === 0) {
      this.toast('No suggestions to copy', 'error');
      return;
    }
    
    const text = this.lastAutocompleteSuggestions.join('\n');
    navigator.clipboard.writeText(text).then(() => {
      this.toast(`Copied ${this.lastAutocompleteSuggestions.length} suggestions!`, 'success');
    }).catch(() => {
      this.toast('Copy failed', 'error');
    });
  }
  
  async expandAutocompleteResults() {
    if (!this.autocompleteQuery) return;
    
    const query = this.autocompleteQuery;
    const resultsDiv = document.getElementById('autocomplete-results');
    const expandBtn = document.getElementById('autocomplete-expand');
    
    // Show loading
    expandBtn.disabled = true;
    expandBtn.textContent = '🔄 Expanding...';
    
    try {
      // Search for variations
      const variations = [
        query,
        `${query} how`,
        `${query} why`,
        `${query} best`,
        `${query} top`,
        `${query} vs`
      ];
      
      const allSuggestions = new Set();
      
      for (const v of variations) {
        try {
          const res = await fetch(`/api/autocomplete?q=${encodeURIComponent(v)}`);
          const data = await res.json();
          if (data.suggestions) {
            data.suggestions.forEach(s => allSuggestions.add(s));
          }
        } catch (e) {
          // Continue with other variations
        }
      }
      
      const uniqueSuggestions = Array.from(allSuggestions).slice(0, 30);
      
      if (uniqueSuggestions.length > this.lastAutocompleteSuggestions.length) {
        this.lastAutocompleteSuggestions = uniqueSuggestions;
        this.renderAutocompleteSuggestions(uniqueSuggestions, query);
        this.toast(`Expanded to ${uniqueSuggestions.length} suggestions!`, 'success');
      } else {
        this.toast('No additional suggestions found', 'info');
      }
      
    } catch (error) {
      this.toast('Failed to expand results', 'error');
    } finally {
      expandBtn.disabled = false;
      expandBtn.textContent = '🔄 Expand Results';
    }
  }
  
  openKeywordDiscovery() {
    const panel = document.getElementById('autocomplete-panel');
    const toggleBtn = document.getElementById('toggle-autocomplete');
    const input = document.getElementById('autocomplete-input');
    
    // Switch to scorer tab first
    this.switchTab('scorer');
    
    // Open the panel if closed
    if (panel && panel.classList.contains('hidden')) {
      panel.classList.remove('hidden');
      toggleBtn?.classList.add('active');
    }
    
    // Focus the input
    setTimeout(() => {
      input?.focus();
    }, 200);
  }

  // ============================================
  // TITLE ANATOMY VISUALIZER
  // ============================================
  
  setupTitleAnatomy() {
    const toggleBtn = document.getElementById('toggle-anatomy');
    const panel = document.getElementById('anatomy-panel');
    const titleInput = document.getElementById('title-input');
    
    if (!toggleBtn || !panel) return;
    
    // Toggle panel
    toggleBtn.addEventListener('click', () => {
      panel.classList.toggle('hidden');
      toggleBtn.classList.toggle('active');
      
      // Update anatomy when opening
      if (!panel.classList.contains('hidden') && titleInput?.value) {
        this.updateTitleAnatomy(titleInput.value);
      }
    });
    
    // Update on title input (debounced)
    let anatomyDebounce = null;
    titleInput?.addEventListener('input', () => {
      clearTimeout(anatomyDebounce);
      anatomyDebounce = setTimeout(() => {
        if (!panel.classList.contains('hidden')) {
          this.updateTitleAnatomy(titleInput.value);
        }
      }, 300);
    });
  }
  
  updateTitleAnatomy(title) {
    const display = document.getElementById('anatomy-display');
    const tips = document.getElementById('anatomy-tips');
    
    if (!display) return;
    
    if (!title || title.trim().length === 0) {
      display.innerHTML = '<div class="anatomy-placeholder">Type a title above to see its anatomy</div>';
      this.updateAnatomyStats({ hooks: 0, power: 0, specifics: 0, structure: '-' });
      if (tips) tips.innerHTML = '';
      return;
    }
    
    // Parse title into components
    const analysis = this.analyzeTitleAnatomy(title);
    
    // Render the colored words
    display.innerHTML = analysis.words.map(word => {
      const tooltip = this.getAnatomyTooltip(word.type);
      return `<span class="anatomy-word ${word.type}" title="${tooltip}">${word.text}</span>`;
    }).join('');
    
    // Update stats
    this.updateAnatomyStats(analysis.stats);
    
    // Generate tips
    this.generateAnatomyTips(analysis, tips);
  }
  
  analyzeTitleAnatomy(title) {
    // Hooks - opening patterns
    const hookPatterns = [
      'how to', 'how i', 'how we', 'why', 'what', 'when', 'where', 'who',
      'the truth', 'the secret', 'the real', 'the ultimate', 'the best',
      'i tried', 'i spent', 'i made', 'i built', 'i tested', 'i learned',
      'this is', 'here\'s', 'here is', 'watch', 'don\'t', 'never', 'always',
      'finally', 'breaking', 'revealed', 'exposing', 'inside', 'behind'
    ];
    
    // Power/emotion words
    const emotionWords = [
      'amazing', 'incredible', 'insane', 'shocking', 'unbelievable', 'mind-blowing',
      'epic', 'ultimate', 'best', 'worst', 'perfect', 'complete', 'total',
      'secret', 'hidden', 'revealed', 'exposed', 'truth', 'real', 'actual',
      'easy', 'simple', 'quick', 'fast', 'instant', 'free', 'cheap',
      'expensive', 'luxury', 'premium', 'exclusive', 'rare', 'limited',
      'massive', 'huge', 'tiny', 'biggest', 'smallest', 'first', 'last',
      'only', 'just', 'literally', 'actually', 'seriously', 'honestly',
      'crazy', 'wild', 'insane', 'genius', 'stupid', 'smart', 'dumb',
      'dangerous', 'scary', 'terrifying', 'beautiful', 'ugly', 'weird',
      'wrong', 'right', 'mistake', 'success', 'fail', 'win', 'lose',
      'love', 'hate', 'obsessed', 'addicted', 'avoid', 'stop', 'start',
      'ever', 'never', 'always', 'forever', 'impossible', 'possible'
    ];
    
    // Context words (year, type markers)
    const contextWords = [
      '2024', '2025', '2026', '2027',
      'tutorial', 'guide', 'tips', 'tricks', 'hacks', 'review',
      'explained', 'breakdown', 'reaction', 'commentary', 'analysis',
      'full', 'complete', 'updated', 'new', 'latest', 'official',
      'pro', 'beginner', 'advanced', 'expert', 'noob', 'master'
    ];
    
    // Format markers (brackets, colons, etc.)
    const formatMarkers = ['[', ']', '(', ')', '|', ':', '-', '–', '—', '/'];
    
    // Process title
    const words = [];
    const tokens = this.tokenizeTitleForAnatomy(title);
    const lowerTitle = title.toLowerCase();
    
    let hookFound = false;
    let stats = { hooks: 0, power: 0, specifics: 0, structure: 'Basic' };
    
    // Check for hook patterns at the start
    for (const pattern of hookPatterns) {
      if (lowerTitle.startsWith(pattern)) {
        hookFound = true;
        break;
      }
    }
    
    tokens.forEach((token, idx) => {
      const lowerToken = token.toLowerCase().replace(/[^\w\s]/g, '');
      let type = 'neutral';
      
      // Check for format markers
      if (formatMarkers.some(m => token.includes(m))) {
        type = 'format';
        stats.structure = 'Structured';
      }
      // Check for numbers (specificity)
      else if (/\d+/.test(token)) {
        type = 'specificity';
        stats.specifics++;
      }
      // Check for hook at the beginning
      else if (idx < 3 && hookPatterns.some(h => h.split(' ').includes(lowerToken))) {
        type = 'hook';
        stats.hooks++;
      }
      // Check for emotion/power words
      else if (emotionWords.includes(lowerToken)) {
        type = 'emotion';
        stats.power++;
      }
      // Check for context words
      else if (contextWords.includes(lowerToken)) {
        type = 'context';
      }
      // Remaining words are likely the subject
      else if (lowerToken.length > 3 && idx > 0) {
        // Simple heuristic: longer words in the middle are likely subject matter
        const isCommonWord = ['the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'will', 'your', 'you', 'are', 'was', 'were', 'been', 'being', 'had', 'has', 'does', 'did', 'doing', 'would', 'could', 'should', 'might', 'must', 'can', 'may'].includes(lowerToken);
        if (!isCommonWord && lowerToken.length > 2) {
          type = 'subject';
        }
      }
      
      words.push({ text: token, type });
    });
    
    // Evaluate structure score
    if (stats.hooks > 0 && stats.power > 0 && stats.specifics > 0) {
      stats.structure = 'Strong';
    } else if (stats.hooks > 0 || stats.power > 0 || stats.specifics > 0) {
      stats.structure = 'Good';
    }
    
    return { words, stats };
  }
  
  tokenizeTitleForAnatomy(title) {
    // Split while preserving punctuation and brackets as separate tokens
    const tokens = [];
    let current = '';
    
    for (const char of title) {
      if (/[\[\]\(\)\|:\-–—\/]/.test(char)) {
        if (current.trim()) tokens.push(current.trim());
        tokens.push(char);
        current = '';
      } else if (char === ' ') {
        if (current.trim()) tokens.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    if (current.trim()) tokens.push(current.trim());
    
    return tokens;
  }
  
  getAnatomyTooltip(type) {
    const tooltips = {
      hook: 'Hook: Opening pattern that grabs attention',
      subject: 'Subject: Main topic of the video',
      specificity: 'Specificity: Numbers or concrete details that add credibility',
      emotion: 'Emotion: Power word that triggers emotional response',
      format: 'Format: Structural element that organizes the title',
      context: 'Context: Type marker or year that adds relevance',
      neutral: 'Neutral: Common word that connects other elements'
    };
    return tooltips[type] || '';
  }
  
  updateAnatomyStats(stats) {
    const hookEl = document.getElementById('anatomy-hook-count');
    const powerEl = document.getElementById('anatomy-power-count');
    const specificEl = document.getElementById('anatomy-specific-count');
    const structureEl = document.getElementById('anatomy-structure-score');
    
    if (hookEl) hookEl.textContent = stats.hooks;
    if (powerEl) powerEl.textContent = stats.power;
    if (specificEl) specificEl.textContent = stats.specifics;
    if (structureEl) structureEl.textContent = stats.structure;
  }
  
  generateAnatomyTips(analysis, tipsContainer) {
    if (!tipsContainer) return;
    
    const tips = [];
    const { stats } = analysis;
    
    // Tips based on missing elements
    if (stats.hooks === 0) {
      tips.push({
        icon: '💡',
        text: '<strong>Add a hook opener</strong> like "How to", "Why", or "The Secret" to grab attention immediately.',
        type: 'warning'
      });
    }
    
    if (stats.power === 0) {
      tips.push({
        icon: '⚡',
        text: '<strong>Add power words</strong> like "Amazing", "Secret", or "Easy" to trigger emotional response.',
        type: 'warning'
      });
    }
    
    if (stats.specifics === 0) {
      tips.push({
        icon: '🔢',
        text: '<strong>Add specific numbers</strong> like timeframes ("in 5 minutes") or quantities ("7 tips") for credibility.',
        type: 'warning'
      });
    }
    
    if (stats.structure === 'Basic') {
      tips.push({
        icon: '📐',
        text: '<strong>Add structure</strong> with brackets [Tutorial], colons, or year (2025) to organize your title.',
        type: 'warning'
      });
    }
    
    // Positive feedback
    if (stats.hooks > 0 && stats.power > 0 && stats.specifics > 0) {
      tips.push({
        icon: '🎯',
        text: '<strong>Great structure!</strong> Your title has a hook, power words, and specific details — key elements for high CTR.',
        type: 'success'
      });
    }
    
    if (stats.power >= 2) {
      tips.push({
        icon: '⚠️',
        text: '<strong>Multiple power words detected.</strong> Be careful not to sound clickbaity — one or two is usually enough.',
        type: 'warning'
      });
    }
    
    tipsContainer.innerHTML = tips.map(tip => `
      <div class="anatomy-tip ${tip.type || ''}">
        <span class="tip-icon">${tip.icon}</span>
        <span class="tip-text">${tip.text}</span>
      </div>
    `).join('');
  }
  
  openTitleAnatomy() {
    const panel = document.getElementById('anatomy-panel');
    const toggleBtn = document.getElementById('toggle-anatomy');
    const titleInput = document.getElementById('title-input');
    
    // Switch to scorer tab first
    this.switchTab('scorer');
    
    // Open the panel
    if (panel && panel.classList.contains('hidden')) {
      panel.classList.remove('hidden');
      toggleBtn?.classList.add('active');
    }
    
    // Update anatomy if title exists
    if (titleInput?.value) {
      this.updateTitleAnatomy(titleInput.value);
    }
    
    // Scroll to panel
    setTimeout(() => {
      document.getElementById('anatomy-visualizer')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 200);
  }

  // ===========================================
  // Focus Mode - Zen Writing Mode
  // ===========================================
  
  setupFocusMode() {
    this.focusModeOpen = false;
    this.focusTimer = null;
    this.focusTimerSeconds = 0;
    this.focusScoreDebounce = null;
    
    const overlay = document.getElementById('focus-mode-overlay');
    const input = document.getElementById('focus-title-input');
    const exitBtn = document.getElementById('exit-focus-mode');
    const saveBtn = document.getElementById('focus-save-swipe');
    const copyBtn = document.getElementById('focus-copy');
    const fullBtn = document.getElementById('focus-full-analysis');
    
    if (!overlay || !input) return;
    
    // Exit button
    exitBtn?.addEventListener('click', () => this.closeFocusMode());
    
    // Escape key to close
    overlay.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.closeFocusMode();
      }
      // Ctrl+Enter to save
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        this.focusSaveToSwipe();
      }
      // Ctrl+Shift+C to copy
      if (e.key === 'c' && (e.ctrlKey || e.metaKey) && e.shiftKey) {
        e.preventDefault();
        this.focusCopyTitle();
      }
    });
    
    // Input events
    input.addEventListener('input', () => {
      this.updateFocusCharCount();
      this.scheduleFocusScore();
    });
    
    // Footer buttons
    saveBtn?.addEventListener('click', () => this.focusSaveToSwipe());
    copyBtn?.addEventListener('click', () => this.focusCopyTitle());
    fullBtn?.addEventListener('click', () => this.focusFullAnalysis());
  }
  
  openFocusMode() {
    const overlay = document.getElementById('focus-mode-overlay');
    const input = document.getElementById('focus-title-input');
    
    if (!overlay) return;
    
    // Transfer title from main scorer if present
    const mainInput = document.getElementById('title-input');
    if (mainInput?.value) {
      input.value = mainInput.value;
    } else {
      input.value = '';
    }
    
    // Reset state
    this.focusModeOpen = true;
    this.focusTimerSeconds = 0;
    
    // Show overlay
    overlay.classList.remove('hidden');
    
    // Start timer
    this.startFocusTimer();
    
    // Update initial state
    this.updateFocusCharCount();
    if (input.value) {
      this.scoreFocusTitle();
    } else {
      this.resetFocusScore();
    }
    
    // Focus the input
    setTimeout(() => input.focus(), 100);
    
    // Achievement tracking
    this.checkAchievement?.('focus_mode_used');
  }
  
  closeFocusMode() {
    const overlay = document.getElementById('focus-mode-overlay');
    
    if (!overlay) return;
    
    this.focusModeOpen = false;
    overlay.classList.add('hidden');
    
    // Stop timer
    this.stopFocusTimer();
    
    // Clear debounce
    clearTimeout(this.focusScoreDebounce);
  }
  
  startFocusTimer() {
    this.stopFocusTimer();
    this.focusTimerSeconds = 0;
    this.updateFocusTimerDisplay();
    
    this.focusTimer = setInterval(() => {
      this.focusTimerSeconds++;
      this.updateFocusTimerDisplay();
    }, 1000);
  }
  
  stopFocusTimer() {
    if (this.focusTimer) {
      clearInterval(this.focusTimer);
      this.focusTimer = null;
    }
  }
  
  updateFocusTimerDisplay() {
    const display = document.getElementById('focus-timer');
    if (!display) return;
    
    const minutes = Math.floor(this.focusTimerSeconds / 60);
    const seconds = this.focusTimerSeconds % 60;
    display.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }
  
  updateFocusCharCount() {
    const input = document.getElementById('focus-title-input');
    const fill = document.getElementById('focus-char-fill');
    const current = document.getElementById('focus-char-current');
    
    if (!input || !fill) return;
    
    const len = input.value.length;
    const maxDisplay = 100; // max for the bar
    const optimalMax = 60;
    
    current.textContent = len;
    
    // Calculate fill percentage (capped at 100%)
    const fillPercent = Math.min((len / optimalMax) * 60, 100);
    fill.style.width = `${fillPercent}%`;
    
    // Color based on length
    fill.classList.remove('warning', 'danger');
    if (len > 70) {
      fill.classList.add('danger');
    } else if (len > 60) {
      fill.classList.add('warning');
    }
  }
  
  scheduleFocusScore() {
    clearTimeout(this.focusScoreDebounce);
    this.focusScoreDebounce = setTimeout(() => {
      this.scoreFocusTitle();
    }, 400);
  }
  
  async scoreFocusTitle() {
    const input = document.getElementById('focus-title-input');
    const title = input?.value?.trim();
    
    if (!title || title.length < 3) {
      this.resetFocusScore();
      return;
    }
    
    try {
      const res = await fetch('/api/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title })
      });
      const result = await res.json();
      
      if (result.error) {
        this.updateFocusTip('⚠️ Scoring error');
        return;
      }
      
      this.updateFocusScore(result);
    } catch (e) {
      console.error('Focus score error:', e);
    }
  }
  
  resetFocusScore() {
    const scoreNum = document.getElementById('focus-score-number');
    const scoreGrade = document.getElementById('focus-score-grade');
    const ringFill = document.getElementById('focus-ring-fill');
    
    if (scoreNum) scoreNum.textContent = '—';
    if (scoreGrade) {
      scoreGrade.textContent = '';
      scoreGrade.className = 'focus-score-grade';
    }
    if (ringFill) ringFill.style.strokeDashoffset = 283;
    
    // Reset breakdown bars
    ['length', 'hooks', 'clarity', 'power'].forEach(key => {
      const bar = document.getElementById(`focus-${key}-bar`);
      if (bar) {
        bar.style.width = '0%';
        bar.className = 'breakdown-fill';
      }
    });
    
    this.updateFocusTip('Start typing to see your score...');
  }
  
  updateFocusScore(result) {
    const score = result.total || 0;
    const scoreNum = document.getElementById('focus-score-number');
    const scoreGrade = document.getElementById('focus-score-grade');
    const ringFill = document.getElementById('focus-ring-fill');
    
    // Update number
    if (scoreNum) scoreNum.textContent = score;
    
    // Update grade
    const grade = this.getGrade(score);
    if (scoreGrade) {
      scoreGrade.textContent = grade;
      scoreGrade.className = 'focus-score-grade grade-' + grade.toLowerCase().replace('+', '-plus');
    }
    
    // Update ring (283 is circumference)
    if (ringFill) {
      const offset = 283 - (283 * score / 100);
      ringFill.style.strokeDashoffset = offset;
      
      // Color based on score
      if (score >= 80) {
        ringFill.style.stroke = '#22c55e';
      } else if (score >= 60) {
        ringFill.style.stroke = '#3b82f6';
      } else if (score >= 40) {
        ringFill.style.stroke = '#f59e0b';
      } else {
        ringFill.style.stroke = '#ef4444';
      }
    }
    
    // Update breakdown bars
    const factors = result.factors || {};
    this.updateFocusBar('length', factors.length || 0, 15);
    this.updateFocusBar('hooks', (factors.hooks || 0) + (factors.structure || 0), 20);
    this.updateFocusBar('clarity', factors.clarity || 0, 15);
    this.updateFocusBar('power', factors.power || 0, 15);
    
    // Update tip based on score
    this.updateFocusTipFromScore(result);
  }
  
  updateFocusBar(key, value, max) {
    const bar = document.getElementById(`focus-${key}-bar`);
    if (!bar) return;
    
    const percent = Math.min((value / max) * 100, 100);
    bar.style.width = `${percent}%`;
    
    bar.classList.remove('good', 'medium', 'low');
    if (percent >= 70) {
      bar.classList.add('good');
    } else if (percent >= 40) {
      bar.classList.add('medium');
    } else {
      bar.classList.add('low');
    }
  }
  
  updateFocusTip(text) {
    const tipText = document.getElementById('focus-tip-text');
    if (tipText) tipText.textContent = text;
  }
  
  updateFocusTipFromScore(result) {
    const score = result.total || 0;
    const factors = result.factors || {};
    const warnings = result.warnings || [];
    const suggestions = result.suggestions || [];
    
    // Priority: warnings first, then suggestions
    if (warnings.length > 0) {
      this.updateFocusTip('⚠️ ' + warnings[0]);
      return;
    }
    
    if (score >= 90) {
      this.updateFocusTip('🎯 Excellent! This title has strong viral potential.');
    } else if (score >= 80) {
      this.updateFocusTip('✨ Great title! Small tweaks could make it even better.');
    } else if (score >= 70) {
      this.updateFocusTip('👍 Good foundation. ' + (suggestions[0] || 'Try adding a power word or number.'));
    } else if (score >= 50) {
      this.updateFocusTip('💡 ' + (suggestions[0] || 'Add a hook, number, or power word to boost appeal.'));
    } else {
      this.updateFocusTip('🔧 ' + (suggestions[0] || 'Try a hook opener like "How to" or add specific numbers.'));
    }
  }
  
  getGrade(score) {
    if (score >= 95) return 'A+';
    if (score >= 90) return 'A';
    if (score >= 80) return 'B';
    if (score >= 70) return 'C';
    if (score >= 60) return 'D';
    return 'F';
  }
  
  focusSaveToSwipe() {
    const input = document.getElementById('focus-title-input');
    const title = input?.value?.trim();
    
    if (!title) {
      this.toast('Enter a title first', 'error');
      return;
    }
    
    this.addToSwipeFile(title, 'Focus Mode');
    this.toast('Saved to Swipe File! ⭐', 'success');
  }
  
  focusCopyTitle() {
    const input = document.getElementById('focus-title-input');
    const title = input?.value?.trim();
    
    if (!title) {
      this.toast('Enter a title first', 'error');
      return;
    }
    
    navigator.clipboard.writeText(title);
    this.toast('Copied to clipboard! 📋', 'success');
  }
  
  focusFullAnalysis() {
    const input = document.getElementById('focus-title-input');
    const title = input?.value?.trim();
    
    // Close focus mode
    this.closeFocusMode();
    
    // Switch to scorer tab
    this.switchTab('scorer');
    
    // Set the title and score
    const mainInput = document.getElementById('title-input');
    if (mainInput && title) {
      mainInput.value = title;
      mainInput.dispatchEvent(new Event('input'));
      
      // Trigger score
      setTimeout(() => {
        document.getElementById('score-btn')?.click();
      }, 100);
    }
  }

  // Tracker methods
  async searchChannels() {
    const input = document.getElementById('channel-search');
    const query = input.value.trim();
    
    if (!query) return;

    const btn = document.getElementById('search-channels-btn');
    btn.disabled = true;
    btn.textContent = 'Searching...';

    try {
      const res = await fetch(`/api/channels/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      
      if (data.error) {
        alert('Search failed: ' + data.error);
        return;
      }

      this.renderChannelSearchResults(data.channels);
      document.getElementById('channel-search-results').classList.remove('hidden');

    } catch (e) {
      console.error('Channel search failed:', e);
      alert('Search failed. Check console.');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Search';
    }
  }

  renderChannelSearchResults(channels) {
    const container = document.getElementById('channel-search-results');
    
    if (channels.length === 0) {
      container.innerHTML = '<div class="empty-state">No channels found</div>';
      return;
    }

    container.innerHTML = channels.map(ch => `
      <div class="channel-result">
        <img class="channel-thumb" src="${ch.thumbnail}" alt="${this.escapeHtml(ch.title)}">
        <div class="channel-info">
          <div class="channel-name">${this.escapeHtml(ch.title)}</div>
          <div class="channel-desc">${this.escapeHtml(ch.description)}</div>
        </div>
        <button class="btn-track ${ch.isTracked ? 'tracked' : ''}" 
                data-channel-id="${ch.id}"
                ${ch.isTracked ? 'disabled' : ''}>
          ${ch.isTracked ? '✓ Tracked' : '+ Track'}
        </button>
      </div>
    `).join('');

    // Track button handlers
    container.querySelectorAll('.btn-track:not(.tracked)').forEach(btn => {
      btn.addEventListener('click', () => this.trackChannel(btn.dataset.channelId, btn));
    });
  }

  async trackChannel(channelId, btn) {
    btn.disabled = true;
    btn.textContent = 'Adding...';

    try {
      const res = await fetch('/api/channels/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channelId })
      });
      
      const data = await res.json();
      
      if (data.error) {
        alert('Failed to track: ' + data.error);
        btn.disabled = false;
        btn.textContent = '+ Track';
        return;
      }

      btn.textContent = '✓ Tracked';
      btn.classList.add('tracked');
      this.loadTrackedChannels();
      
      // Track achievement
      if (window.achievementTracker) {
        window.achievementTracker.trackChannelTrack();
      }

    } catch (e) {
      console.error('Track channel failed:', e);
      btn.disabled = false;
      btn.textContent = '+ Track';
    }
  }

  async untrackChannel(channelId) {
    if (!confirm('Untrack this channel?')) return;

    try {
      const res = await fetch(`/api/channels/track/${channelId}`, {
        method: 'DELETE'
      });
      
      const data = await res.json();
      
      if (data.error) {
        alert('Failed to untrack: ' + data.error);
        return;
      }

      this.loadTrackedChannels();
      
      // Update search results if visible
      const searchBtn = document.querySelector(`.btn-track[data-channel-id="${channelId}"]`);
      if (searchBtn) {
        searchBtn.classList.remove('tracked');
        searchBtn.disabled = false;
        searchBtn.textContent = '+ Track';
      }

    } catch (e) {
      console.error('Untrack channel failed:', e);
    }
  }

  async loadTitleChanges() {
    try {
      const res = await fetch('/api/channels/title-changes');
      const data = await res.json();
      
      const countEl = document.getElementById('changes-count');
      const listEl = document.getElementById('title-changes-list');
      const learningsPanel = document.getElementById('ab-learnings-panel');
      
      if (!data.changes || data.changes.length === 0) {
        countEl.textContent = '0';
        listEl.innerHTML = '<div class="empty-state">No title changes detected yet. Track channels and check regularly.</div>';
        learningsPanel?.classList.add('hidden');
        return;
      }

      countEl.textContent = data.changes.length;
      
      // Render enhanced title change items
      listEl.innerHTML = data.changes.map(c => this.renderAbTestItem(c)).join('');
      
      // Load learnings if we have changes with stats
      const changesWithStats = data.changes.filter(c => c.viewsGainedSinceChange !== undefined);
      if (changesWithStats.length > 0) {
        this.loadAbTestLearnings();
      }

    } catch (e) {
      console.error('Failed to load title changes:', e);
    }
  }
  
  renderAbTestItem(c) {
    const hasStats = c.viewsAtChange !== undefined || c.currentViews !== undefined;
    const viewsGained = c.viewsGainedSinceChange || 0;
    const viewsGainedFormatted = viewsGained >= 0 ? `+${this.formatNumber(viewsGained)}` : this.formatNumber(viewsGained);
    const viewsClass = viewsGained >= 0 ? 'positive' : 'negative';
    
    // Status badge
    const statusMap = {
      'active': { label: 'Active', class: 'active' },
      'reverted': { label: 'Reverted', class: 'reverted' },
      'changed-again': { label: 'Changed Again', class: 'changed-again' }
    };
    const status = statusMap[c.status] || { label: 'Unknown', class: '' };
    
    // Analysis tags
    let analysisTags = '';
    if (c.analysis && c.analysis.changes && c.analysis.changes.length > 0) {
      analysisTags = c.analysis.changes.map(change => {
        const tagClass = change.detail === 'added' ? 'added' : change.detail === 'removed' ? 'removed' : '';
        const emoji = this.getChangeEmoji(change.type);
        const label = change.type === 'format' ? change.detail : `${change.detail} ${change.type}`;
        return `<span class="analysis-change-tag ${tagClass}">${emoji} ${label}</span>`;
      }).join('');
    }
    
    // Calculate hours since detection
    const hoursSinceChange = c.detectedAt 
      ? Math.round((new Date() - new Date(c.detectedAt)) / (1000 * 60 * 60))
      : 0;
    const timeLabel = hoursSinceChange < 24 
      ? `${hoursSinceChange}h ago` 
      : `${Math.round(hoursSinceChange / 24)}d ago`;
    
    return `
      <div class="title-change-item ab-enhanced">
        <div class="title-change-header">
          <div class="title-change-channel">${this.escapeHtml(c.channelTitle || 'Unknown')}</div>
          ${c.status ? `<span class="title-change-status ${status.class}">${status.label}</span>` : ''}
        </div>
        
        <div class="title-change-titles">
          <div class="old-title">❌ ${this.escapeHtml(c.oldTitle)}</div>
          <div class="new-title">✅ ${this.escapeHtml(c.newTitle)}</div>
        </div>
        
        ${hasStats ? `
          <div class="title-change-stats">
            <div class="ab-stat">
              <span class="ab-stat-value">${this.formatNumber(c.viewsAtChange || 0)}</span>
              <span class="ab-stat-label">Views at Change</span>
            </div>
            <div class="ab-stat">
              <span class="ab-stat-value">${this.formatNumber(c.currentViews || 0)}</span>
              <span class="ab-stat-label">Current Views</span>
            </div>
            <div class="ab-stat">
              <span class="ab-stat-value ${viewsClass}">${viewsGainedFormatted}</span>
              <span class="ab-stat-label">Views Gained</span>
            </div>
          </div>
        ` : ''}
        
        ${analysisTags ? `
          <div class="title-change-analysis">
            ${analysisTags}
          </div>
        ` : ''}
        
        <div class="title-change-footer">
          <span class="title-change-date">Detected ${timeLabel}</span>
          <a href="https://youtube.com/watch?v=${c.videoId}" target="_blank" class="btn-small secondary">Watch ↗</a>
        </div>
      </div>
    `;
  }
  
  getChangeEmoji(type) {
    const emojiMap = {
      'emoji': '😀',
      'number': '🔢',
      'question': '❓',
      'brackets': '[ ]',
      'caps': '🔠',
      'powerWord': '💥',
      'curiosity': '🔮',
      'format': '📝',
      'length': '📏',
      'urgency': '⚡'
    };
    return emojiMap[type] || '•';
  }
  
  async refreshAbTestStats() {
    const btn = document.getElementById('refresh-ab-stats');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> Updating...';
    }
    
    try {
      const res = await fetch('/api/ab-tests/refresh', { method: 'POST' });
      const data = await res.json();
      
      if (data.error) {
        this.showToast(`Error: ${data.error}`, 'error');
        return;
      }
      
      this.showToast(`Updated stats for ${data.updated} A/B tests`, 'success');
      
      // Reload the list with new data
      const countEl = document.getElementById('changes-count');
      const listEl = document.getElementById('title-changes-list');
      
      if (data.changes && data.changes.length > 0) {
        countEl.textContent = data.changes.length;
        listEl.innerHTML = data.changes.map(c => this.renderAbTestItem(c)).join('');
        
        // Load learnings
        this.loadAbTestLearnings();
      }
      
    } catch (e) {
      console.error('Failed to refresh A/B test stats:', e);
      this.showToast('Failed to update stats', 'error');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '📊 Update Stats';
      }
    }
  }
  
  async loadAbTestLearnings() {
    try {
      const res = await fetch('/api/ab-tests/learnings');
      const data = await res.json();
      
      const panel = document.getElementById('ab-learnings-panel');
      if (!panel) return;
      
      if (data.totalTests === 0 || data.performanceByChange.length === 0) {
        panel.classList.add('hidden');
        return;
      }
      
      panel.classList.remove('hidden');
      document.getElementById('learnings-test-count').textContent = data.totalTests;
      
      // Render insights
      const insightsEl = document.getElementById('learnings-insights');
      if (data.insights && data.insights.length > 0) {
        insightsEl.innerHTML = data.insights.map(insight => {
          const icon = insight.type === 'winner' ? '🏆' : insight.type === 'warning' ? '⚠️' : 'ℹ️';
          return `
            <div class="learning-insight ${insight.type}">
              <span class="learning-insight-icon">${icon}</span>
              <span>${insight.text}</span>
            </div>
          `;
        }).join('');
      } else {
        insightsEl.innerHTML = '<div class="learning-insight info"><span class="learning-insight-icon">ℹ️</span><span>Keep tracking to discover patterns</span></div>';
      }
      
      // Render change type performance
      const changeTypesEl = document.getElementById('learnings-change-types');
      if (data.performanceByChange.length > 0) {
        changeTypesEl.innerHTML = data.performanceByChange.slice(0, 8).map(ct => {
          const emoji = this.getChangeEmoji(ct.type);
          const viewsFormatted = ct.avgViewsGained >= 0 ? `+${this.formatNumber(ct.avgViewsGained)}` : this.formatNumber(ct.avgViewsGained);
          const cardClass = ct.avgViewsGained > 0 ? 'positive' : ct.avgViewsGained < 0 ? 'negative' : 'neutral';
          const viewsClass = ct.avgViewsGained >= 0 ? 'positive' : 'negative';
          
          return `
            <div class="change-type-card ${cardClass}">
              <div class="change-type-label">
                <span class="emoji">${emoji}</span>
                ${ct.detail} ${ct.type}
              </div>
              <div class="change-type-stats">
                <span class="change-type-views ${viewsClass}">${viewsFormatted}</span>
                <span class="change-type-count">${ct.count} test${ct.count > 1 ? 's' : ''}</span>
              </div>
            </div>
          `;
        }).join('');
      }
      
      // Render top performers
      const topPerformersEl = document.getElementById('top-performers-list');
      const topPerformersSection = document.getElementById('learnings-top-performers');
      
      if (data.topPerformers && data.topPerformers.length > 0) {
        topPerformersSection.classList.remove('hidden');
        topPerformersEl.innerHTML = data.topPerformers.map(tp => `
          <div class="top-performer-item">
            <div class="top-performer-titles">
              <div class="top-performer-old">${this.escapeHtml(tp.oldTitle)}</div>
              <div class="top-performer-new">${this.escapeHtml(tp.newTitle)}</div>
            </div>
            <div class="top-performer-meta">
              <span class="top-performer-views">+${this.formatNumber(tp.viewsGained)} views</span>
              <span class="top-performer-channel">${this.escapeHtml(tp.channelTitle)}</span>
            </div>
            ${tp.changes && tp.changes.length > 0 ? `
              <div class="top-performer-changes">
                ${tp.changes.map(ch => `<span class="change-tag">${this.getChangeEmoji(ch.type)} ${ch.detail}</span>`).join('')}
              </div>
            ` : ''}
          </div>
        `).join('');
      } else {
        topPerformersSection.classList.add('hidden');
      }
      
    } catch (e) {
      console.error('Failed to load A/B test learnings:', e);
    }
  }

  // ============================================
  // NICHE PATTERN GAP ANALYZER
  // ============================================
  
  async analyzeNicheGaps() {
    const btn = document.getElementById('analyze-niche-gaps');
    const loadingEl = document.getElementById('niche-gaps-loading');
    const resultsEl = document.getElementById('niche-gaps-results');
    const errorEl = document.getElementById('niche-gaps-error');
    const emptyEl = document.getElementById('niche-gaps-empty');
    const listEl = document.getElementById('niche-gaps-list');
    
    // Show loading
    btn.disabled = true;
    btn.textContent = 'Analyzing...';
    loadingEl.classList.remove('hidden');
    resultsEl.classList.add('hidden');
    errorEl.classList.add('hidden');
    
    try {
      const res = await fetch('/api/niche-gaps');
      const data = await res.json();
      
      loadingEl.classList.add('hidden');
      
      if (data.error) {
        errorEl.classList.remove('hidden');
        document.getElementById('niche-gaps-error-msg').textContent = data.error;
        return;
      }
      
      // Update summary stats
      document.getElementById('gaps-competitors-count').textContent = data.summary?.competitorTitlesAnalyzed || 0;
      document.getElementById('gaps-trending-count').textContent = data.summary?.trendingVideosAnalyzed || 0;
      document.getElementById('gaps-found-count').textContent = data.summary?.gapsFound || 0;
      document.getElementById('gaps-high-opp-count').textContent = data.summary?.highOpportunityGaps || 0;
      
      resultsEl.classList.remove('hidden');
      
      if (!data.gaps || data.gaps.length === 0) {
        emptyEl.classList.remove('hidden');
        listEl.innerHTML = '';
        return;
      }
      
      emptyEl.classList.add('hidden');
      
      // Render gap cards
      listEl.innerHTML = data.gaps.map(gap => this.renderNicheGapCard(gap)).join('');
      
      // Add event listeners for gap card buttons
      this.setupNicheGapActions(listEl);
      
      // Track achievement
      if (window.achievementTracker) {
        window.achievementTracker.trackFeatureUse('niche-gaps');
      }
      
      this.showToast(`Found ${data.gaps.length} untapped patterns in your niche!`, 'success');
      
    } catch (e) {
      console.error('Failed to analyze niche gaps:', e);
      loadingEl.classList.add('hidden');
      errorEl.classList.remove('hidden');
      document.getElementById('niche-gaps-error-msg').textContent = 'Failed to analyze. Please try again.';
    } finally {
      btn.disabled = false;
      btn.textContent = 'Analyze Gaps';
    }
  }
  
  renderNicheGapCard(gap) {
    const opportunityLabels = {
      high: '🔥 High Opportunity',
      medium: '⚡ Medium Opportunity',
      low: '💡 Low Opportunity'
    };
    
    const examplesHtml = gap.trendingExamples.slice(0, 3).map(ex => `
      <div class="niche-gap-example" data-title="${this.escapeHtml(ex.title)}" data-video-id="${ex.videoId || ''}">
        <span class="niche-gap-example-title">${this.escapeHtml(ex.title)}</span>
        <span class="niche-gap-example-views">${this.formatNumber(ex.views)} views</span>
        <div class="niche-gap-example-actions">
          <button class="niche-gap-example-btn use-title" title="Use in Scorer">✨</button>
          <button class="niche-gap-example-btn save-title" title="Save to Swipe File">💾</button>
          <button class="niche-gap-example-btn copy-title" title="Copy">📋</button>
        </div>
      </div>
    `).join('');
    
    return `
      <div class="niche-gap-card opportunity-${gap.opportunity}">
        <div class="niche-gap-header">
          <div class="niche-gap-title">
            <span class="niche-gap-label">${gap.label}</span>
            <span class="niche-gap-type">${gap.type}</span>
          </div>
          <span class="niche-gap-opportunity ${gap.opportunity}">${opportunityLabels[gap.opportunity]}</span>
        </div>
        
        <p class="niche-gap-description">${gap.description}</p>
        
        <div class="niche-gap-stats">
          <div class="niche-gap-stat">
            <span class="niche-gap-stat-value trending">${gap.trendingPct}%</span>
            <span class="niche-gap-stat-label">in Trending</span>
          </div>
          <div class="niche-gap-stat">
            <span class="niche-gap-stat-value competitor">${gap.competitorPct}%</span>
            <span class="niche-gap-stat-label">in Competitors</span>
          </div>
          <div class="niche-gap-stat">
            <span class="niche-gap-stat-value gap">+${gap.gapScore}%</span>
            <span class="niche-gap-stat-label">Gap Score</span>
          </div>
        </div>
        
        ${examplesHtml ? `
          <div class="niche-gap-examples">
            <div class="niche-gap-examples-title">🎯 Trending examples using this pattern:</div>
            ${examplesHtml}
          </div>
        ` : ''}
        
        ${gap.template ? `
          <div class="niche-gap-template">
            <div class="niche-gap-template-label">💡 Template to try:</div>
            <div class="niche-gap-template-text">${this.escapeHtml(gap.template)}</div>
            <div class="niche-gap-template-actions">
              <button class="niche-gap-template-btn use-template" data-template="${this.escapeHtml(gap.template)}">Use in Scorer</button>
              <button class="niche-gap-template-btn secondary copy-template" data-template="${this.escapeHtml(gap.template)}">Copy Template</button>
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }
  
  setupNicheGapActions(container) {
    // Use title in scorer
    container.querySelectorAll('.use-title').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const example = btn.closest('.niche-gap-example');
        const title = example.dataset.title;
        this.switchToTab('scorer');
        const input = document.getElementById('title-input');
        if (input) {
          input.value = title;
          input.dispatchEvent(new Event('input'));
        }
        this.showToast('Title loaded in Scorer', 'success');
      });
    });
    
    // Save to swipe file
    container.querySelectorAll('.save-title').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const example = btn.closest('.niche-gap-example');
        const title = example.dataset.title;
        this.addToSwipeFile(title, 'Niche Gap Analyzer');
      });
    });
    
    // Copy title
    container.querySelectorAll('.copy-title').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const example = btn.closest('.niche-gap-example');
        const title = example.dataset.title;
        navigator.clipboard.writeText(title);
        this.showToast('Title copied!', 'success');
      });
    });
    
    // Use template in scorer
    container.querySelectorAll('.use-template').forEach(btn => {
      btn.addEventListener('click', () => {
        const template = btn.dataset.template;
        this.switchToTab('scorer');
        const input = document.getElementById('title-input');
        if (input) {
          input.value = template;
          input.dispatchEvent(new Event('input'));
        }
        this.showToast('Template loaded in Scorer - fill in the [PLACEHOLDERS]', 'info');
      });
    });
    
    // Copy template
    container.querySelectorAll('.copy-template').forEach(btn => {
      btn.addEventListener('click', () => {
        const template = btn.dataset.template;
        navigator.clipboard.writeText(template);
        this.showToast('Template copied!', 'success');
      });
    });
    
    // Click on example row to view video
    container.querySelectorAll('.niche-gap-example').forEach(el => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('.niche-gap-example-actions')) return;
        const videoId = el.dataset.videoId;
        if (videoId) {
          window.open(`https://youtube.com/watch?v=${videoId}`, '_blank');
        }
      });
    });
  }

  // ============================================
  // COMPETITOR ACTIVITY MONITOR
  // ============================================

  setupActivityMonitor() {
    const toggle = document.getElementById('activity-monitor-toggle');
    const refreshBtn = document.getElementById('refresh-activity');
    const markAllSeenBtn = document.getElementById('mark-all-seen');
    const monitor = document.getElementById('activity-monitor');

    // Toggle expand/collapse
    toggle?.addEventListener('click', (e) => {
      if (e.target.closest('.activity-refresh')) return;
      monitor.classList.toggle('collapsed');
      
      // Auto-load activity when first expanded
      if (!monitor.classList.contains('collapsed') && !this.activityLoaded) {
        this.checkCompetitorActivity();
      }
    });

    // Refresh button
    refreshBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.checkCompetitorActivity();
    });

    // Mark all seen
    markAllSeenBtn?.addEventListener('click', () => {
      this.markAllActivitySeen();
    });

    // Also check when switching to Tracker tab
    document.querySelector('[data-tab="tracker"]')?.addEventListener('click', () => {
      if (!this.activityLoaded && this.trackedChannels?.length > 0) {
        setTimeout(() => this.checkCompetitorActivity(), 500);
      }
    });
  }

  async checkCompetitorActivity() {
    const loading = document.getElementById('activity-loading');
    const empty = document.getElementById('activity-empty');
    const noChannels = document.getElementById('activity-no-channels');
    const list = document.getElementById('activity-list');
    const footer = document.getElementById('activity-footer');
    const status = document.getElementById('activity-status');
    const refreshBtn = document.getElementById('refresh-activity');
    const monitor = document.getElementById('activity-monitor');
    const badge = document.getElementById('activity-badge');

    // Check if we have tracked channels
    if (!this.trackedChannels || this.trackedChannels.length === 0) {
      loading?.classList.add('hidden');
      empty?.classList.add('hidden');
      noChannels?.classList.remove('hidden');
      list.innerHTML = '';
      footer?.classList.add('hidden');
      status.textContent = 'No channels tracked';
      return;
    }

    // Show loading
    loading?.classList.remove('hidden');
    empty?.classList.add('hidden');
    noChannels?.classList.add('hidden');
    list.innerHTML = '';
    footer?.classList.add('hidden');
    refreshBtn?.classList.add('loading');
    status.textContent = 'Checking...';

    try {
      const res = await fetch('/api/channels/recent-activity?hours=48');
      const data = await res.json();

      this.activityLoaded = true;
      loading?.classList.add('hidden');
      refreshBtn?.classList.remove('loading');

      if (data.error) {
        status.textContent = 'Error checking';
        this.toast('Failed to check activity: ' + data.error, 'error');
        return;
      }

      const videos = data.recentVideos || [];
      
      if (videos.length === 0) {
        empty?.classList.remove('hidden');
        status.textContent = 'No new videos';
        badge?.classList.add('hidden');
        monitor?.classList.remove('has-new');
        return;
      }

      // Count unseen videos
      const unseenCount = videos.filter(v => !this.seenActivityVideos.includes(v.id)).length;
      
      // Update badge
      if (unseenCount > 0) {
        badge.textContent = unseenCount;
        badge?.classList.remove('hidden');
        monitor?.classList.add('has-new');
      } else {
        badge?.classList.add('hidden');
        monitor?.classList.remove('has-new');
      }

      // Update status
      status.textContent = `${videos.length} video${videos.length !== 1 ? 's' : ''} found`;

      // Render activity list
      this.renderActivityList(videos);

      // Show footer
      const checkedInfo = document.getElementById('activity-checked-info');
      checkedInfo.textContent = `Checked ${data.channelsChecked} of ${data.totalTracked} channels`;
      footer?.classList.remove('hidden');

    } catch (e) {
      console.error('Activity check failed:', e);
      loading?.classList.add('hidden');
      refreshBtn?.classList.remove('loading');
      status.textContent = 'Error';
      this.toast('Failed to check competitor activity', 'error');
    }
  }

  renderActivityList(videos) {
    const list = document.getElementById('activity-list');
    
    list.innerHTML = videos.map(v => {
      const isSeen = this.seenActivityVideos.includes(v.id);
      const publishedAgo = this.timeAgo(new Date(v.publishedAt));
      const isNew = !isSeen && (Date.now() - new Date(v.publishedAt)) < 24 * 60 * 60 * 1000;
      
      return `
        <div class="activity-item ${isSeen ? 'seen' : ''}" data-video-id="${v.id}">
          <img class="activity-thumbnail" src="${v.thumbnail}" alt="" loading="lazy">
          <div class="activity-info">
            <div class="activity-channel">
              <img class="activity-channel-thumb" src="${v.channelThumbnail}" alt="">
              <span class="activity-channel-name">${this.escapeHtml(v.channelTitle)}</span>
            </div>
            <div class="activity-title">${this.escapeHtml(v.title)}</div>
            <div class="activity-meta">
              ${isNew ? '<span class="activity-new-badge">New</span>' : ''}
              <span>📅 ${publishedAgo}</span>
              <span>👁️ ${this.formatNumber(v.viewCount)}</span>
              ${v.likeCount ? `<span>👍 ${this.formatNumber(v.likeCount)}</span>` : ''}
            </div>
          </div>
          <div class="activity-actions">
            <button class="btn-activity-score" data-title="${this.escapeHtml(v.title)}" title="Score this title">✨</button>
            <button class="btn-activity-save" data-title="${this.escapeHtml(v.title)}" data-channel="${this.escapeHtml(v.channelTitle)}" title="Save to Swipe File">💾</button>
            <button class="btn-activity-watch" data-video-id="${v.id}" title="Watch on YouTube">▶️</button>
          </div>
        </div>
      `;
    }).join('');

    // Wire up action buttons
    list.querySelectorAll('.btn-activity-score').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const title = btn.dataset.title;
        const videoId = btn.closest('.activity-item').dataset.videoId;
        this.markActivitySeen(videoId);
        this.switchTab('scorer');
        document.getElementById('title-input').value = title;
        this.scoreTitle();
      });
    });

    list.querySelectorAll('.btn-activity-save').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const title = btn.dataset.title;
        const channel = btn.dataset.channel;
        const videoId = btn.closest('.activity-item').dataset.videoId;
        this.markActivitySeen(videoId);
        this.addToSwipeFile(title, `Competitor: ${channel}`);
        this.toast('Saved to Swipe File', 'success');
      });
    });

    list.querySelectorAll('.btn-activity-watch').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const videoId = btn.dataset.videoId;
        this.markActivitySeen(videoId);
        window.open(`https://youtube.com/watch?v=${videoId}`, '_blank');
      });
    });

    // Click on item to mark as seen and watch
    list.querySelectorAll('.activity-item').forEach(item => {
      item.addEventListener('click', () => {
        const videoId = item.dataset.videoId;
        this.markActivitySeen(videoId);
        window.open(`https://youtube.com/watch?v=${videoId}`, '_blank');
      });
    });
  }

  markActivitySeen(videoId) {
    if (!this.seenActivityVideos.includes(videoId)) {
      this.seenActivityVideos.push(videoId);
      // Keep last 200 seen videos
      if (this.seenActivityVideos.length > 200) {
        this.seenActivityVideos = this.seenActivityVideos.slice(-200);
      }
      localStorage.setItem('yta_seen_activity', JSON.stringify(this.seenActivityVideos));
      
      // Update UI
      const item = document.querySelector(`.activity-item[data-video-id="${videoId}"]`);
      item?.classList.add('seen');
      
      this.updateActivityBadge();
    }
  }

  markAllActivitySeen() {
    const items = document.querySelectorAll('.activity-item:not(.seen)');
    items.forEach(item => {
      const videoId = item.dataset.videoId;
      if (!this.seenActivityVideos.includes(videoId)) {
        this.seenActivityVideos.push(videoId);
      }
      item.classList.add('seen');
    });
    
    // Keep last 200 seen videos
    if (this.seenActivityVideos.length > 200) {
      this.seenActivityVideos = this.seenActivityVideos.slice(-200);
    }
    localStorage.setItem('yta_seen_activity', JSON.stringify(this.seenActivityVideos));
    
    this.updateActivityBadge();
    this.toast('All marked as seen', 'success');
  }

  updateActivityBadge() {
    const badge = document.getElementById('activity-badge');
    const monitor = document.getElementById('activity-monitor');
    const items = document.querySelectorAll('.activity-item:not(.seen)');
    const unseenCount = items.length;
    
    if (unseenCount > 0) {
      badge.textContent = unseenCount;
      badge?.classList.remove('hidden');
      monitor?.classList.add('has-new');
    } else {
      badge?.classList.add('hidden');
      monitor?.classList.remove('has-new');
    }
  }

  async loadTrackedChannels() {
    try {
      const res = await fetch('/api/channels/tracked');
      const data = await res.json();
      
      this.trackedChannels = data.channels || [];
      this.renderTrackedChannels();
      
      // Also refresh style channels for the Style Advisor
      this.loadStyleChannels();
      
      // Update status bar
      this.updateStatusBar();

    } catch (e) {
      console.error('Failed to load tracked channels:', e);
    }
  }

  renderTrackedChannels() {
    const container = document.getElementById('tracked-channels');
    document.getElementById('tracked-count').textContent = this.trackedChannels.length;
    
    if (this.trackedChannels.length === 0) {
      container.innerHTML = '<div class="empty-state">No channels tracked yet. Search and add channels above.</div>';
      return;
    }

    container.innerHTML = this.trackedChannels.map(ch => `
      <div class="tracked-channel" data-channel-id="${ch.id}">
        <div class="tracked-channel-header">
          <img class="channel-thumb" src="${ch.thumbnail}" alt="${this.escapeHtml(ch.title)}">
          <div class="channel-name">${this.escapeHtml(ch.title)}</div>
          <button class="btn-untrack" data-channel-id="${ch.id}" title="Untrack">×</button>
        </div>
        <div class="tracked-channel-stats">
          <span>${this.formatNumber(ch.subscriberCount)} subs</span>
          <span>${ch.videoCount} videos</span>
        </div>
        <div class="tracked-channel-videos">
          ${(ch.videos || []).slice(0, 3).map(v => `
            <div class="mini-video" title="${this.escapeHtml(v.title)}">${this.escapeHtml(v.title)}</div>
          `).join('') || '<div class="mini-video">Click to load videos</div>'}
        </div>
      </div>
    `).join('');

    // Click handlers
    container.querySelectorAll('.tracked-channel').forEach(el => {
      el.addEventListener('click', (e) => {
        if (!e.target.classList.contains('btn-untrack')) {
          this.viewChannelVideos(el.dataset.channelId);
        }
      });
    });

    container.querySelectorAll('.btn-untrack').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.untrackChannel(btn.dataset.channelId);
      });
    });
  }

  // ============================================
  // OUTLIER DETECTION
  // ============================================

  async findOutliers() {
    if (!this.currentViewingChannel) {
      this.toast('No channel loaded', 'error');
      return;
    }

    const btn = document.getElementById('find-outliers');
    btn.disabled = true;
    btn.textContent = 'Finding...';

    try {
      const res = await fetch(`/api/channels/${this.currentViewingChannel}/outliers?threshold=3`);
      const data = await res.json();

      if (data.error) {
        this.toast('Failed: ' + data.error, 'error');
        return;
      }

      this.renderOutliers(data);

    } catch (e) {
      console.error('Outlier detection failed:', e);
      this.toast('Failed to find outliers', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = '🎯 Find Outliers';
    }
  }

  renderOutliers(data) {
    const panel = document.getElementById('outliers-panel');
    const list = document.getElementById('outliers-list');

    if (data.outliers.length === 0) {
      list.innerHTML = `<p style="color: var(--text-secondary)">No outliers found (nothing 3x+ above ${this.formatNumber(data.avgViews)} avg views). Try tracking a channel with more varied performance.</p>`;
    } else {
      list.innerHTML = data.outliers.map(o => `
        <div class="outlier-item" data-title="${this.escapeHtml(o.title)}">
          <div class="outlier-multiplier">${o.multiplier}x</div>
          <div class="outlier-info">
            <div class="outlier-title">${this.escapeHtml(o.title)}</div>
            <div class="outlier-stats">
              <strong>${this.formatNumber(o.viewCount)}</strong> views vs 
              ${this.formatNumber(data.avgViews)} channel avg
            </div>
          </div>
          <button class="btn-copy" data-title="${this.escapeHtml(o.title)}">📋</button>
          <button class="btn-quick-score" data-title="${this.escapeHtml(o.title)}">✨</button>
        </div>
      `).join('');

      // Wire up buttons
      list.querySelectorAll('.btn-copy').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.copyToClipboard(btn.dataset.title, btn);
        });
      });
      list.querySelectorAll('.btn-quick-score').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.quickScore(btn.dataset.title);
        });
      });
      list.querySelectorAll('.outlier-item').forEach(item => {
        item.addEventListener('click', () => this.quickScore(item.dataset.title));
      });
    }

    panel.classList.remove('hidden');
    this.toast(`Found ${data.outliers.length} outlier titles`, 'success');
  }

  // ============================================
  // TRENDING CHANNEL OUTLIER SCANNER
  // ============================================
  // Scan trending videos to find which are outperforming their channel's average
  // This reveals truly viral titles vs just big channel videos

  async scanTrendingOutliers() {
    if (this.videos.length === 0) {
      this.toast('No videos to scan. Load trending first.', 'error');
      return;
    }

    const btn = document.getElementById('scan-outliers');
    btn.classList.add('scanning');
    btn.innerHTML = '🔄 Scanning...';

    try {
      const res = await fetch('/api/trending/scan-outliers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videos: this.videos.map(v => ({
            id: v.id,
            channelId: v.channelId,
            viewCount: v.viewCount
          }))
        })
      });

      const data = await res.json();
      
      if (data.error) {
        this.toast('Scan failed: ' + data.error, 'error');
        return;
      }

      // Store outlier data on videos
      this.outlierData = {};
      data.outlierData.forEach(od => {
        this.outlierData[od.videoId] = od;
      });

      // Update stats banner
      this.showOutlierStatsBanner(data.stats);

      // Show the outlier filter dropdown
      document.getElementById('outlier-filter').classList.remove('hidden');

      // Re-render videos with outlier badges
      this.filterVideos();

      // Toast summary
      const totalOutliers = data.stats.mega + data.stats.super + data.stats.strong + data.stats.normal;
      this.toast(`🚀 Found ${totalOutliers} videos outperforming their channel avg!`, 'success');

      // Track achievement
      if (window.AchievementSystem) {
        window.AchievementSystem.trackOutlierScan();
      }

    } catch (e) {
      console.error('Outlier scan failed:', e);
      this.toast('Failed to scan for outliers', 'error');
    } finally {
      btn.classList.remove('scanning');
      btn.innerHTML = '🚀 Scan Outliers';
    }
  }

  showOutlierStatsBanner(stats) {
    const banner = document.getElementById('outlier-stats-banner');
    document.getElementById('outlier-scanned').textContent = stats.scanned;
    document.getElementById('outlier-mega').textContent = stats.mega;
    document.getElementById('outlier-super').textContent = stats.super;
    document.getElementById('outlier-strong').textContent = stats.strong;
    document.getElementById('outlier-normal').textContent = stats.normal;
    banner.classList.remove('hidden');
  }

  clearOutlierScan() {
    this.outlierData = null;
    document.getElementById('outlier-stats-banner').classList.add('hidden');
    document.getElementById('outlier-filter').classList.add('hidden');
    document.getElementById('outlier-filter').value = '';
    this.filterVideos();
    this.toast('Outlier scan cleared', 'info');
  }

  // Get outlier badge HTML for a video
  getOutlierBadge(videoId) {
    if (!this.outlierData || !this.outlierData[videoId]) {
      return { html: '', class: '' };
    }

    const od = this.outlierData[videoId];
    if (!od.isOutlier || od.multiplier === null) {
      return { html: '', class: '' };
    }

    const tierEmoji = {
      mega: '🚀',
      super: '💎',
      strong: '⚡',
      normal: '🔥'
    };

    const tooltip = `${od.videoViews.toLocaleString()} views vs ${od.channelAvgViews.toLocaleString()} channel avg`;

    return {
      html: `<span class="outlier-badge ${od.tier}" data-tooltip="${tooltip}" title="${tooltip}">${tierEmoji[od.tier]} ${od.multiplier}x</span>`,
      class: `outlier-${od.tier}`
    };
  }

  // Calculate velocity (views per hour) for a video
  calculateVelocity(video) {
    if (!video.viewCount || !video.publishedAt) return null;
    
    const publishTime = new Date(video.publishedAt).getTime();
    const now = Date.now();
    const hoursOld = (now - publishTime) / (1000 * 60 * 60);
    
    // Minimum 1 hour old to avoid division issues
    if (hoursOld < 1) return video.viewCount; // Treat as views/hour
    
    return Math.round(video.viewCount / hoursOld);
  }

  // Get velocity tier for a video
  getVelocityTier(velocity) {
    if (velocity === null) return null;
    if (velocity >= 100000) return 'rocket';     // 100K+ views/hr
    if (velocity >= 50000) return 'fast';        // 50K+ views/hr
    if (velocity >= 10000) return 'growing';     // 10K+ views/hr
    return 'steady';                              // Below 10K/hr
  }

  // Get velocity badge HTML for a video
  getVelocityBadge(video) {
    const velocity = this.calculateVelocity(video);
    if (velocity === null) return { html: '', class: '' };
    
    const tier = this.getVelocityTier(velocity);
    if (tier === 'steady') return { html: '', class: '' }; // Don't show badge for steady
    
    const tierEmoji = {
      rocket: '🚀',
      fast: '⚡',
      growing: '📈'
    };

    const tierLabel = {
      rocket: 'Rocket',
      fast: 'Fast',
      growing: 'Growing'
    };

    const hoursOld = video.publishedAt ? Math.round((Date.now() - new Date(video.publishedAt).getTime()) / (1000 * 60 * 60)) : null;
    const tooltip = `${this.formatNumber(velocity)} views/hr • ${hoursOld ? hoursOld + 'h old' : 'Unknown age'}`;

    return {
      html: `<span class="velocity-badge ${tier}" data-tooltip="${tooltip}" title="${tooltip}">${tierEmoji[tier]} ${this.formatNumber(velocity)}/hr</span>`,
      class: `velocity-${tier}`
    };
  }

  // Set velocity filter programmatically (from Command Palette)
  setVelocityFilter(velocityValue) {
    const select = document.getElementById('velocity-filter');
    if (select) {
      select.value = velocityValue;
      this.filterVideos();
      if (velocityValue) {
        const labels = { 
          'rocket': 'Rockets (100K+/hr)', 
          'fast': 'Fast (50K+/hr)', 
          'growing': 'Growing (10K+/hr)',
          'fresh': 'Fresh (<24h old)'
        };
        this.toast(`Showing ${labels[velocityValue] || velocityValue} videos`, 'info');
      } else {
        this.toast('Velocity filter cleared', 'info');
      }
    }
  }

  // Set tracked channel filter programmatically (from Command Palette)
  setTrackedFilter(filterValue) {
    const select = document.getElementById('tracked-filter');
    if (select) {
      select.value = filterValue;
      this.filterVideos();
      if (filterValue) {
        const labels = { 
          'tracked': 'tracked channels only',
          'not-tracked': 'new (untracked) channels only'
        };
        this.toast(`Showing ${labels[filterValue] || filterValue}`, 'info');
      } else {
        this.toast('Tracked filter cleared', 'info');
      }
    }
  }

  async analyzeChannelTitles() {
    const container = document.getElementById('channel-videos');
    const analysisDiv = document.getElementById('channel-analysis');
    
    // Get titles from currently displayed channel videos
    const titles = [];
    container.querySelectorAll('.video-title a').forEach(a => {
      titles.push(a.textContent.trim());
    });

    if (titles.length === 0) {
      this.toast('No videos to analyze', 'error');
      return;
    }

    const btn = document.getElementById('analyze-channel');
    btn.disabled = true;
    btn.textContent = 'Analyzing...';

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ titles })
      });
      const data = await res.json();

      // Quick summary
      analysisDiv.innerHTML = `
        <h4 style="margin-bottom: 12px;">📊 Channel Title Patterns</h4>
        <div class="channel-analysis-grid">
          <div class="insight">
            <span class="insight-value">${data.lengthStats.avg}</span>
            <span class="insight-label">Avg Length</span>
          </div>
          <div class="insight">
            <span class="insight-value">${data.patterns.emoji.percentage}%</span>
            <span class="insight-label">Emojis</span>
          </div>
          <div class="insight">
            <span class="insight-value">${data.patterns.numbers.percentage}%</span>
            <span class="insight-label">Numbers</span>
          </div>
          <div class="insight">
            <span class="insight-value">${data.patterns.questions.percentage}%</span>
            <span class="insight-label">Questions</span>
          </div>
          <div class="insight">
            <span class="insight-value">${data.patterns.capsWords.percentage}%</span>
            <span class="insight-label">CAPS</span>
          </div>
        </div>
        <p style="margin-top: 12px; font-size: 0.85rem; color: var(--text-secondary);">
          Top words: ${data.topWords.slice(0, 5).map(w => w.word).join(', ') || 'N/A'}
        </p>
      `;
      analysisDiv.classList.remove('hidden');

      // Generate strategic insights
      this.generateCompetitorInsights(data);

      this.toast('Channel analysis complete', 'success');

    } catch (e) {
      console.error('Channel analysis failed:', e);
      this.toast('Analysis failed', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = '📊 Analyze Titles';
    }
  }

  generateCompetitorInsights(analysisData) {
    const insightsDiv = document.getElementById('competitor-insights');
    const contentDiv = document.getElementById('competitor-insights-content');
    
    const insights = [];
    const p = analysisData.patterns;

    // Compare to trending averages (rough estimates based on general data)
    const trendingAvg = { emoji: 15, numbers: 40, questions: 20, caps: 30, length: 50 };

    // Length insight
    if (analysisData.lengthStats.avg < 35) {
      insights.push({ type: 'negative', icon: '📏', text: `Titles are short (avg ${analysisData.lengthStats.avg} chars). Consider longer, more descriptive titles.` });
    } else if (analysisData.lengthStats.avg > 65) {
      insights.push({ type: 'negative', icon: '📏', text: `Titles may be too long (avg ${analysisData.lengthStats.avg} chars). Risk of truncation in search.` });
    } else {
      insights.push({ type: 'positive', icon: '📏', text: `Good title length (avg ${analysisData.lengthStats.avg} chars).` });
    }

    // Number usage
    if (p.numbers.percentage < 20) {
      insights.push({ type: 'neutral', icon: '🔢', text: `Low number usage (${p.numbers.percentage}%). Numbers boost CTR — consider "5 ways", "2024", etc.` });
    } else if (p.numbers.percentage > 50) {
      insights.push({ type: 'positive', icon: '🔢', text: `Strong number usage (${p.numbers.percentage}%). Numbers are proven CTR boosters.` });
    }

    // Question usage
    if (p.questions.percentage < 10) {
      insights.push({ type: 'neutral', icon: '❓', text: `Few question titles (${p.questions.percentage}%). Questions create curiosity.` });
    } else if (p.questions.percentage > 25) {
      insights.push({ type: 'positive', icon: '❓', text: `Good use of questions (${p.questions.percentage}%). Creates curiosity loops.` });
    }

    // CAPS usage
    if (p.capsWords.percentage > 50) {
      insights.push({ type: 'negative', icon: '🔠', text: `Heavy CAPS usage (${p.capsWords.percentage}%). Trending shows this pattern is fading.` });
    }

    // Emoji usage
    if (p.emoji.percentage === 0) {
      insights.push({ type: 'neutral', icon: '😀', text: `No emojis used. 1-2 emojis can increase visibility in browse.` });
    } else if (p.emoji.percentage > 40) {
      insights.push({ type: 'negative', icon: '😀', text: `Heavy emoji usage (${p.emoji.percentage}%). May look spammy.` });
    }

    contentDiv.innerHTML = insights.map(i => `
      <div class="insight-item ${i.type}">
        <span class="insight-icon">${i.icon}</span>
        <span>${i.text}</span>
      </div>
    `).join('');

    insightsDiv.classList.remove('hidden');
  }

  async viewChannelVideos(channelId) {
    const section = document.getElementById('channel-videos-section');
    const container = document.getElementById('channel-videos');
    const channelName = document.getElementById('viewing-channel');
    
    // Track current channel for outlier detection
    this.currentViewingChannel = channelId;
    
    // Hide outliers panel when switching channels
    document.getElementById('outliers-panel').classList.add('hidden');
    document.getElementById('channel-analysis').classList.add('hidden');
    
    const channel = this.trackedChannels.find(c => c.id === channelId);
    if (channel) {
      channelName.textContent = channel.title;
    }

    section.classList.remove('hidden');
    container.innerHTML = '<div class="loading">Loading videos...</div>';

    try {
      const res = await fetch(`/api/channels/${channelId}/videos?limit=15`);
      const data = await res.json();
      
      if (data.error) {
        container.innerHTML = `<div class="warning">${data.error}</div>`;
        return;
      }

      container.innerHTML = data.videos.map(video => {
        const viewCount = this.formatNumber(video.viewCount);
        const badges = this.getTitleBadges(video.title);
        
        return `
          <div class="video-card">
            <img class="video-thumbnail" src="${video.thumbnail}" alt="${this.escapeHtml(video.title)}" loading="lazy">
            <div class="video-info">
              <div>
                <h3 class="video-title">
                  <a href="https://youtube.com/watch?v=${video.id}" target="_blank" rel="noopener">
                    ${this.escapeHtml(video.title)}
                  </a>
                </h3>
                <div class="title-meta">
                  ${badges.map(b => `<span class="title-badge ${b.type}">${b.label}</span>`).join('')}
                </div>
              </div>
              <div class="video-stats">
                <span class="video-stat"><strong>${viewCount}</strong> views</span>
                <span class="video-stat"><strong>${video.title.length}</strong> chars</span>
                <span class="video-stat">${new Date(video.publishedAt).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        `;
      }).join('');

      // Refresh tracked channels to show latest videos
      this.loadTrackedChannels();

    } catch (e) {
      console.error('Failed to load channel videos:', e);
      container.innerHTML = '<div class="warning">Failed to load videos</div>';
    }
  }

  async compareToTrending() {
    const container = document.getElementById('channel-videos');
    const comparisonDiv = document.getElementById('trending-comparison');
    
    // Get channel titles
    const channelTitles = [];
    container.querySelectorAll('.video-title a').forEach(a => {
      channelTitles.push(a.textContent.trim());
    });

    if (channelTitles.length === 0) {
      this.toast('No channel videos to compare', 'error');
      return;
    }

    // Check if we have trending data
    if (!this.videos || this.videos.length === 0) {
      this.toast('Load trending videos first (go to Trending tab)', 'error');
      return;
    }

    const btn = document.getElementById('compare-to-trending');
    btn.disabled = true;
    btn.textContent = 'Comparing...';

    try {
      // Analyze channel titles
      const channelRes = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ titles: channelTitles })
      });
      const channelAnalysis = await channelRes.json();

      // Analyze trending titles
      const trendingTitles = this.videos.map(v => v.title);
      const trendingRes = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ titles: trendingTitles })
      });
      const trendingAnalysis = await trendingRes.json();

      // Display comparison
      this.renderTrendingComparison(channelAnalysis, trendingAnalysis);
      comparisonDiv.classList.remove('hidden');

      this.toast('Comparison complete!', 'success');

    } catch (e) {
      console.error('Comparison failed:', e);
      this.toast('Comparison failed', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = '⚡ vs Trending';
    }
  }

  renderTrendingComparison(channel, trending) {
    // Length
    document.getElementById('cmp-channel-length').textContent = `${channel.lengthStats.avg} chars`;
    document.getElementById('cmp-trending-length').textContent = `${trending.lengthStats.avg} chars`;
    this.setComparisonVerdict('cmp-length-verdict', channel.lengthStats.avg, trending.lengthStats.avg, 
      (c, t) => Math.abs(c - t) <= 5 ? 'match' : c >= 40 && c <= 60 ? 'ahead' : 'behind',
      (c, t) => Math.abs(c - t) <= 5 ? '✓ Similar' : c >= 40 && c <= 60 ? '✓ Optimal range' : '↑ Adjust length'
    );

    // Emojis
    document.getElementById('cmp-channel-emoji').textContent = `${channel.patterns.emoji.percentage}%`;
    document.getElementById('cmp-trending-emoji').textContent = `${trending.patterns.emoji.percentage}%`;
    this.setComparisonVerdict('cmp-emoji-verdict', channel.patterns.emoji.percentage, trending.patterns.emoji.percentage,
      (c, t) => Math.abs(c - t) <= 10 ? 'match' : c > t ? 'ahead' : 'behind',
      (c, t) => Math.abs(c - t) <= 10 ? '✓ Aligned' : c > t ? '↑ More than trending' : '↓ Less than trending'
    );

    // Numbers
    document.getElementById('cmp-channel-numbers').textContent = `${channel.patterns.numbers.percentage}%`;
    document.getElementById('cmp-trending-numbers').textContent = `${trending.patterns.numbers.percentage}%`;
    this.setComparisonVerdict('cmp-numbers-verdict', channel.patterns.numbers.percentage, trending.patterns.numbers.percentage,
      (c, t) => Math.abs(c - t) <= 10 ? 'match' : c > t ? 'ahead' : 'behind',
      (c, t) => Math.abs(c - t) <= 10 ? '✓ Aligned' : c > t ? '↑ Strong number use' : '↓ Try more numbers'
    );

    // Questions
    document.getElementById('cmp-channel-questions').textContent = `${channel.patterns.questions.percentage}%`;
    document.getElementById('cmp-trending-questions').textContent = `${trending.patterns.questions.percentage}%`;
    this.setComparisonVerdict('cmp-questions-verdict', channel.patterns.questions.percentage, trending.patterns.questions.percentage,
      (c, t) => Math.abs(c - t) <= 10 ? 'match' : c > t ? 'ahead' : 'behind',
      (c, t) => Math.abs(c - t) <= 10 ? '✓ Aligned' : c > t ? '↑ Good curiosity' : '↓ Try more questions'
    );

    // Generate recommendations
    this.generateComparisonRecommendations(channel, trending);
  }

  setComparisonVerdict(elementId, channelVal, trendingVal, statusFn, textFn) {
    const el = document.getElementById(elementId);
    const status = statusFn(channelVal, trendingVal);
    const text = textFn(channelVal, trendingVal);
    el.className = `comparison-verdict ${status}`;
    el.textContent = text;
  }

  generateComparisonRecommendations(channel, trending) {
    const div = document.getElementById('comparison-recommendations');
    const recs = [];

    // Length recommendations
    const lenDiff = channel.lengthStats.avg - trending.lengthStats.avg;
    if (lenDiff < -10) {
      recs.push({ icon: '📏', text: `Titles are ${Math.abs(Math.round(lenDiff))} chars shorter than trending. Consider more descriptive titles.` });
    } else if (lenDiff > 15) {
      recs.push({ icon: '📏', text: `Titles are ${Math.round(lenDiff)} chars longer than trending. Risk of truncation.` });
    }

    // Number recommendations
    const numDiff = channel.patterns.numbers.percentage - trending.patterns.numbers.percentage;
    if (numDiff < -15) {
      recs.push({ icon: '🔢', text: `Trending uses numbers ${Math.abs(Math.round(numDiff))}% more. Try "5 Ways to...", "2024", or specific stats.` });
    }

    // Question recommendations
    const quesDiff = channel.patterns.questions.percentage - trending.patterns.questions.percentage;
    if (quesDiff < -10 && trending.patterns.questions.percentage > 15) {
      recs.push({ icon: '❓', text: `Questions are hot in trending (${trending.patterns.questions.percentage}%). Consider "Why/What/How" hooks.` });
    }

    // Emoji recommendations
    const emojiDiff = channel.patterns.emoji.percentage - trending.patterns.emoji.percentage;
    if (channel.patterns.emoji.percentage === 0 && trending.patterns.emoji.percentage > 10) {
      recs.push({ icon: '😀', text: `Trending uses emojis ${trending.patterns.emoji.percentage}% of the time. 1-2 relevant emojis can boost visibility.` });
    }

    // Power words from trending
    if (trending.powerWords && trending.powerWords.length > 0) {
      const topPowerWords = trending.powerWords.slice(0, 3).map(w => w.word).join(', ');
      recs.push({ icon: '💪', text: `Trending power words: ${topPowerWords}. Consider using these.` });
    }

    // If channel is doing well
    if (recs.length === 0) {
      recs.push({ icon: '🎯', text: 'Your titles align well with current trending patterns. Keep it up!' });
    }

    div.innerHTML = `
      <h5>💡 Recommendations</h5>
      ${recs.map(r => `<div class="comparison-rec"><span>${r.icon}</span><span>${r.text}</span></div>`).join('')}
    `;
  }

  async exportChannelReport() {
    const container = document.getElementById('channel-videos');
    const channelName = document.getElementById('viewing-channel').textContent;
    
    // Get titles from currently displayed videos
    const videos = [];
    container.querySelectorAll('.video-card').forEach(card => {
      const title = card.querySelector('.video-title a')?.textContent?.trim();
      const viewsText = card.querySelector('.video-stat strong')?.textContent;
      if (title) {
        videos.push({ title, views: viewsText });
      }
    });

    if (videos.length === 0) {
      this.toast('No videos to analyze', 'error');
      return;
    }

    const btn = document.getElementById('export-channel-report');
    btn.disabled = true;
    btn.textContent = 'Generating...';

    try {
      // Get analysis data
      const titles = videos.map(v => v.title);
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ titles })
      });
      const analysis = await res.json();

      // Score all titles
      const scores = await Promise.all(titles.slice(0, 10).map(async title => {
        const scoreRes = await fetch('/api/score', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title })
        });
        return scoreRes.json();
      }));

      // Generate report
      const report = this.generateChannelReport(channelName, videos, analysis, scores);
      
      // Download as markdown
      this.downloadFile(report, `${channelName.replace(/[^a-z0-9]/gi, '-')}-title-report.md`, 'text/markdown');
      this.toast('Report exported!', 'success');
      
    } catch (e) {
      console.error('Export failed:', e);
      this.toast('Export failed', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = '📄 Export';
    }
  }

  generateChannelReport(channelName, videos, analysis, scores) {
    const avgScore = Math.round(scores.reduce((sum, s) => sum + s.score, 0) / scores.length);
    const topScore = Math.max(...scores.map(s => s.score));
    const lowScore = Math.min(...scores.map(s => s.score));
    
    const now = new Date().toLocaleDateString('en-US', { 
      year: 'numeric', month: 'long', day: 'numeric' 
    });

    let report = `# Title Strategy Report: ${channelName}

**Generated:** ${now}
**Videos Analyzed:** ${videos.length}

---

## 📊 Overview

| Metric | Value |
|--------|-------|
| Average Title Score | ${avgScore}/100 |
| Best Title Score | ${topScore}/100 |
| Lowest Title Score | ${lowScore}/100 |
| Average Title Length | ${analysis.lengthStats.avg} chars |
| Average Word Count | ${analysis.wordCountStats.avg} words |

---

## 🎯 Pattern Usage

| Pattern | Usage |
|---------|-------|
| Numbers | ${analysis.patterns.numbers.percentage}% |
| Questions | ${analysis.patterns.questions.percentage}% |
| Emojis | ${analysis.patterns.emoji.percentage}% |
| ALL CAPS | ${analysis.patterns.capsWords.percentage}% |
| Brackets | ${analysis.patterns.brackets.percentage}% |

---

## ⚡ Top Words Used

${analysis.topWords.slice(0, 10).map((w, i) => `${i + 1}. **${w.word}** (${w.count}x)`).join('\n')}

---

## 📝 Title Scores

| Title | Score | Grade |
|-------|-------|-------|
${scores.map(s => `| ${s.title.substring(0, 50)}${s.title.length > 50 ? '...' : ''} | ${s.score} | ${s.grade} |`).join('\n')}

---

## 💡 Recommendations

`;

    // Add recommendations based on analysis
    if (analysis.patterns.numbers.percentage < 30) {
      report += `- **Use more numbers:** Only ${analysis.patterns.numbers.percentage}% of titles have numbers. Try "7 Ways", "2024", or specific stats.\n`;
    }
    if (analysis.patterns.questions.percentage < 15) {
      report += `- **Try question hooks:** Only ${analysis.patterns.questions.percentage}% use questions. Questions create curiosity.\n`;
    }
    if (analysis.lengthStats.avg < 35) {
      report += `- **Longer titles:** Average ${analysis.lengthStats.avg} chars is short. Aim for 40-60 chars.\n`;
    }
    if (analysis.lengthStats.avg > 65) {
      report += `- **Shorter titles:** Average ${analysis.lengthStats.avg} chars may truncate. Aim for 40-60 chars.\n`;
    }
    if (avgScore < 50) {
      report += `- **Improve overall score:** Average score is ${avgScore}/100. Focus on power words, numbers, and questions.\n`;
    }

    report += `
---

*Report generated by YouTube Title Analyzer*
`;

    return report;
  }

  // Grade Report Card
  setupGradeReport() {
    document.getElementById('copy-grade-report')?.addEventListener('click', () => this.copyGradeReport());
    document.getElementById('export-grade-image')?.addEventListener('click', () => this.exportGradeImage());
    
    // Store analysis results for Grade Report
    this.analysisResults = {
      ctr: null,
      seo: null,
      shareability: null,
      originality: null,
      freshness: null,
      readability: null,
      psychology: null,
      audience: null
    };
  }

  // Store analysis result when each analyzer completes
  storeAnalysisResult(type, data) {
    if (this.analysisResults) {
      this.analysisResults[type] = data;
    }
    // Check if we have enough data to show Grade Report
    this.maybeShowGradeReport();
  }

  maybeShowGradeReport() {
    // Show Grade Report once we have main score + at least CTR
    if (this.lastScoreResult && this.analysisResults?.ctr) {
      this.renderGradeReport();
    }
  }

  renderGradeReport() {
    const section = document.getElementById('grade-report-section');
    if (!section || !this.lastScoreResult) return;

    const score = this.lastScoreResult;
    const r = this.analysisResults;
    const title = document.getElementById('title-input')?.value || '—';

    // Show the section
    section.classList.remove('hidden');

    // Title
    document.getElementById('report-title').textContent = title;

    // Letter grade and score
    const letterGrade = this.getLetterGrade(score.score);
    const letterEl = document.getElementById('report-letter-grade');
    letterEl.textContent = letterGrade;
    letterEl.className = 'letter-grade grade-' + letterGrade.charAt(0).toLowerCase();

    // Score ring animation
    const ringFill = document.getElementById('ring-fill');
    const circumference = 2 * Math.PI * 45;
    const offset = circumference - (score.score / 100) * circumference;
    setTimeout(() => {
      ringFill.style.strokeDashoffset = offset;
    }, 100);
    document.getElementById('report-ring-score').textContent = score.score;

    // Dimension bars
    const dimensions = [
      { label: 'Core Score', value: score.score, max: 100 },
      { label: 'CTR Potential', value: r.ctr ? parseFloat(r.ctr.estimatedCTR) * 7 : 0, max: 100 },
      { label: 'Shareability', value: r.shareability?.score || 0, max: 100 },
      { label: 'SEO', value: r.seo?.score || 0, max: 100 },
      { label: 'Originality', value: r.originality?.score || 0, max: 100 },
      { label: 'Shelf Life', value: score.freshness?.longevityScore || 50, max: 100 }
    ];

    const barsEl = document.getElementById('dimension-bars');
    barsEl.innerHTML = dimensions.map(d => {
      const pct = Math.min(100, Math.round((d.value / d.max) * 100));
      const level = pct >= 70 ? 'high' : pct >= 40 ? 'medium' : 'low';
      return `
        <div class="dimension-row">
          <span class="dimension-label">${d.label}</span>
          <div class="dimension-bar">
            <div class="dimension-fill ${level}" style="width: ${pct}%"></div>
          </div>
          <span class="dimension-value">${pct}%</span>
        </div>
      `;
    }).join('');

    // Collect strengths and weaknesses
    const strengths = [];
    const weaknesses = [];

    // From main score
    if (score.score >= 70) strengths.push('Strong overall title score');
    if (score.scores?.emotion >= 15) strengths.push('Good emotional appeal');
    if (score.scores?.curiosity >= 15) strengths.push('Creates curiosity');
    if (score.scores?.clarity >= 15) strengths.push('Clear messaging');
    if (score.meta?.hasNumber) strengths.push('Uses numbers effectively');
    if (score.meta?.hasEmoji) strengths.push('Emoji increases visibility');

    if (score.score < 50) weaknesses.push('Score needs improvement');
    if (score.scores?.emotion < 10) weaknesses.push('Add emotional triggers');
    if (score.scores?.curiosity < 10) weaknesses.push('Increase curiosity gap');
    if (score.meta?.charCount > 70) weaknesses.push('Title may truncate');

    // From CTR
    if (r.ctr) {
      const ctr = parseFloat(r.ctr.estimatedCTR);
      if (ctr >= 8) strengths.push(`High CTR potential (${ctr}%)`);
      if (ctr < 4) weaknesses.push('Low CTR estimate');
    }

    // From Shareability
    if (r.shareability) {
      if (r.shareability.score >= 70) strengths.push('Highly shareable');
      if (r.shareability.score < 40) weaknesses.push('Low shareability');
    }

    // From SEO
    if (r.seo) {
      if (r.seo.score >= 70) strengths.push('SEO optimized');
      if (r.seo.score < 40) weaknesses.push('Improve SEO/searchability');
    }

    // From Originality
    if (r.originality) {
      if (r.originality.score >= 70) strengths.push('Unique and original');
      if (r.originality.score < 40) weaknesses.push('Too similar to common patterns');
    }

    // From Freshness
    if (score.freshness) {
      if (score.freshness.longevityScore >= 70) strengths.push('Evergreen content');
      if (score.freshness.longevityScore < 30) weaknesses.push('Time-sensitive (short shelf life)');
    }

    // Render strengths/weaknesses (top 3 each)
    const strengthsEl = document.getElementById('report-strengths');
    const weaknessesEl = document.getElementById('report-weaknesses');

    strengthsEl.innerHTML = strengths.length > 0
      ? strengths.slice(0, 3).map(s => `<li>${s}</li>`).join('')
      : '<li>Analyze more for insights</li>';

    weaknessesEl.innerHTML = weaknesses.length > 0
      ? weaknesses.slice(0, 3).map(w => `<li>${w}</li>`).join('')
      : '<li>Looking good!</li>';

    // Quick stats
    document.getElementById('report-ctr').textContent = r.ctr ? `${r.ctr.estimatedCTR}%` : '—';
    document.getElementById('report-shelf').textContent = score.freshness?.category || '—';
    document.getElementById('report-share').textContent = r.shareability ? `${r.shareability.score}%` : '—';
    document.getElementById('report-seo').textContent = r.seo ? `${r.seo.score}%` : '—';

    // Verdict
    const overallAvg = Math.round((
      score.score +
      (r.ctr ? parseFloat(r.ctr.estimatedCTR) * 7 : score.score) +
      (r.shareability?.score || score.score) +
      (r.seo?.score || score.score)
    ) / 4);

    let verdict, verdictIcon;
    if (overallAvg >= 80) { verdict = 'Excellent title! Ready to publish.'; verdictIcon = '🚀'; }
    else if (overallAvg >= 65) { verdict = 'Good title with room for optimization.'; verdictIcon = '👍'; }
    else if (overallAvg >= 50) { verdict = 'Decent title. Consider the suggestions.'; verdictIcon = '🎯'; }
    else { verdict = 'Needs work. Apply improvements above.'; verdictIcon = '🔧'; }

    document.getElementById('report-verdict-icon').textContent = verdictIcon;
    document.getElementById('report-verdict').textContent = verdict;

    // Timestamp
    document.getElementById('report-timestamp').textContent = new Date().toLocaleString();
  }

  getLetterGrade(score) {
    if (score >= 90) return 'A+';
    if (score >= 85) return 'A';
    if (score >= 80) return 'A-';
    if (score >= 75) return 'B+';
    if (score >= 70) return 'B';
    if (score >= 65) return 'B-';
    if (score >= 60) return 'C+';
    if (score >= 55) return 'C';
    if (score >= 50) return 'C-';
    if (score >= 45) return 'D+';
    if (score >= 40) return 'D';
    if (score >= 35) return 'D-';
    return 'F';
  }

  copyGradeReport() {
    const title = document.getElementById('title-input')?.value || '—';
    const score = this.lastScoreResult;
    const r = this.analysisResults;

    if (!score) {
      this.toast('Score a title first!', 'error');
      return;
    }

    const report = `📋 TITLE GRADE REPORT
━━━━━━━━━━━━━━━━━━━━━
📝 "${title}"

📊 Overall: ${score.score}/100 (${this.getLetterGrade(score.score)})

📈 Dimensions:
• Core Score: ${score.score}%
• CTR Potential: ${r.ctr ? r.ctr.estimatedCTR + '%' : '—'}
• Shareability: ${r.shareability?.score || '—'}%
• SEO Score: ${r.seo?.score || '—'}%
• Originality: ${r.originality?.score || '—'}%
• Shelf Life: ${score.freshness?.category || '—'}

🔗 youtube-title-analyzer
📅 ${new Date().toLocaleDateString()}`;

    navigator.clipboard.writeText(report).then(() => {
      this.toast('Report copied to clipboard!', 'success');
    }).catch(() => {
      this.toast('Failed to copy', 'error');
    });
  }

  async exportGradeImage() {
    const card = document.getElementById('grade-report-card');
    if (!card) return;

    this.toast('Preparing image...', 'info');

    // Use html2canvas if available, otherwise fallback to basic screenshot
    if (typeof html2canvas !== 'undefined') {
      try {
        const canvas = await html2canvas(card, {
          backgroundColor: getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#1a1a2e',
          scale: 2
        });
        const link = document.createElement('a');
        link.download = `title-report-${Date.now()}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
        this.toast('Image saved!', 'success');
      } catch (e) {
        console.error('Export failed:', e);
        this.toast('Export failed', 'error');
      }
    } else {
      // Fallback: copy report text
      this.copyGradeReport();
      this.toast('Image export requires html2canvas. Copied text instead.', 'info');
    }
  }

  // ============================================
  // TITLE TOURNAMENT
  // ============================================
  
  setupTournament() {
    this.tournamentState = {
      titles: [],
      bracket: [],
      currentRound: 0,
      currentBattle: 0,
      results: [],
      scores: new Map()
    };
    
    // Button to open tournament
    document.getElementById('tournament-btn')?.addEventListener('click', () => this.showTournamentModal());
    
    // Close modal
    document.getElementById('close-tournament')?.addEventListener('click', () => this.closeTournamentModal());
    
    // Input handling
    document.getElementById('tournament-titles-input')?.addEventListener('input', () => this.updateTournamentPreview());
    
    // Load buttons
    document.getElementById('load-from-swipe')?.addEventListener('click', () => this.loadTournamentFromSwipe());
    document.getElementById('load-from-history')?.addEventListener('click', () => this.loadTournamentFromHistory());
    document.getElementById('add-sample-titles')?.addEventListener('click', () => this.addSampleTournamentTitles());
    
    // Start tournament
    document.getElementById('start-tournament')?.addEventListener('click', () => this.startTournament());
    
    // Battle actions
    document.getElementById('battle-fight')?.addEventListener('click', () => this.runBattle());
    document.getElementById('battle-next')?.addEventListener('click', () => this.nextBattle());
    
    // Result actions
    document.getElementById('use-champion')?.addEventListener('click', () => this.useChampion());
    document.getElementById('save-champion')?.addEventListener('click', () => this.saveChampion());
    document.getElementById('copy-champion')?.addEventListener('click', () => this.copyChampion());
    document.getElementById('restart-tournament')?.addEventListener('click', () => this.restartTournament());
    
    // Close on overlay click
    document.getElementById('tournament-modal')?.addEventListener('click', (e) => {
      if (e.target.id === 'tournament-modal') this.closeTournamentModal();
    });
  }
  
  showTournamentModal() {
    const modal = document.getElementById('tournament-modal');
    if (!modal) return;
    
    // Reset to setup phase
    this.resetTournament();
    modal.classList.remove('hidden');
    document.getElementById('tournament-titles-input')?.focus();
  }
  
  closeTournamentModal() {
    document.getElementById('tournament-modal')?.classList.add('hidden');
  }
  
  resetTournament() {
    this.tournamentState = {
      titles: [],
      bracket: [],
      currentRound: 0,
      currentBattle: 0,
      results: [],
      scores: new Map()
    };
    
    // Show setup, hide others
    document.getElementById('tournament-setup')?.classList.remove('hidden');
    document.getElementById('tournament-battle')?.classList.add('hidden');
    document.getElementById('tournament-results')?.classList.add('hidden');
    
    // Clear input
    const input = document.getElementById('tournament-titles-input');
    if (input) input.value = '';
    
    this.updateTournamentPreview();
  }
  
  updateTournamentPreview() {
    const input = document.getElementById('tournament-titles-input');
    const container = document.getElementById('tournament-contestants');
    const countEl = document.getElementById('tournament-count');
    const startBtn = document.getElementById('start-tournament');
    
    if (!input || !container) return;
    
    const titles = input.value
      .split('\n')
      .map(t => t.trim())
      .filter(t => t.length > 0);
    
    this.tournamentState.titles = titles;
    
    if (countEl) countEl.textContent = titles.length;
    
    if (titles.length === 0) {
      container.innerHTML = '<div class="empty-state">Add at least 2 titles to start</div>';
      if (startBtn) startBtn.disabled = true;
      return;
    }
    
    container.innerHTML = titles.map((t, i) => `
      <div class="contestant-item">
        <span class="contestant-num">#${i + 1}</span>
        <span class="contestant-text">${this.escapeHtml(t)}</span>
        <button class="remove-contestant" data-index="${i}" title="Remove">×</button>
      </div>
    `).join('');
    
    // Add remove handlers
    container.querySelectorAll('.remove-contestant').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = parseInt(e.target.dataset.index);
        const lines = input.value.split('\n').filter(l => l.trim());
        lines.splice(idx, 1);
        input.value = lines.join('\n');
        this.updateTournamentPreview();
      });
    });
    
    if (startBtn) startBtn.disabled = titles.length < 2;
  }
  
  loadTournamentFromSwipe() {
    // Get swipe file titles
    let titles = [];
    const swipeDataV2 = localStorage.getItem('yta_favorites_v2');
    if (swipeDataV2) {
      const parsed = JSON.parse(swipeDataV2);
      titles = (parsed.titles || []).map(t => t.title || t);
    } else {
      const oldSwipe = JSON.parse(localStorage.getItem('yta_swipefile') || '[]');
      titles = oldSwipe.map(t => typeof t === 'string' ? t : t.title);
    }
    
    if (titles.length === 0) {
      this.toast('No titles in Swipe File', 'info');
      return;
    }
    
    const input = document.getElementById('tournament-titles-input');
    if (input) {
      const existing = input.value.trim();
      input.value = existing ? existing + '\n' + titles.join('\n') : titles.join('\n');
      this.updateTournamentPreview();
      this.toast(`Loaded ${titles.length} titles from Swipe File`, 'success');
    }
  }
  
  loadTournamentFromHistory() {
    const history = JSON.parse(localStorage.getItem('yta_score_history') || '[]');
    const titles = history.slice(0, 20).map(h => h.title);
    
    if (titles.length === 0) {
      this.toast('No titles in score history', 'info');
      return;
    }
    
    const input = document.getElementById('tournament-titles-input');
    if (input) {
      const existing = input.value.trim();
      input.value = existing ? existing + '\n' + titles.join('\n') : titles.join('\n');
      this.updateTournamentPreview();
      this.toast(`Loaded ${titles.length} titles from history`, 'success');
    }
  }
  
  addSampleTournamentTitles() {
    const samples = [
      "I Tried Living Like a Billionaire for 30 Days",
      "The Secret Morning Routine That Changed My Life",
      "Why 99% of People Will Never Be Successful",
      "I Asked 100 Millionaires for Their Best Advice",
      "5 Things Rich People Never Tell You About Money",
      "This Simple Trick Doubled My Productivity",
      "What Happens When You Wake Up at 4AM for a Month",
      "The Truth About Making Money Online in 2024"
    ];
    
    const input = document.getElementById('tournament-titles-input');
    if (input) {
      const existing = input.value.trim();
      input.value = existing ? existing + '\n' + samples.join('\n') : samples.join('\n');
      this.updateTournamentPreview();
      this.toast('Added sample titles', 'success');
    }
  }
  
  startTournament() {
    let titles = [...this.tournamentState.titles];
    
    if (titles.length < 2) {
      this.toast('Need at least 2 titles', 'error');
      return;
    }
    
    // Shuffle if checked
    const shuffle = document.getElementById('tournament-shuffle')?.checked;
    if (shuffle) {
      titles = this.shuffleArray(titles);
    }
    
    // Pad to power of 2 for clean brackets (or handle byes)
    // For simplicity, we'll just do single elimination with potential byes
    this.tournamentState.titles = titles;
    this.tournamentState.currentRound = 1;
    this.tournamentState.currentBattle = 0;
    this.tournamentState.results = [];
    this.tournamentState.scores = new Map();
    
    // Create initial bracket
    this.createBracket();
    
    // Show battle phase
    document.getElementById('tournament-setup')?.classList.add('hidden');
    document.getElementById('tournament-battle')?.classList.remove('hidden');
    
    this.showCurrentBattle();
  }
  
  shuffleArray(arr) {
    const shuffled = [...arr];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }
  
  createBracket() {
    const titles = this.tournamentState.titles;
    
    // Create pairs for first round
    const battles = [];
    for (let i = 0; i < titles.length; i += 2) {
      if (i + 1 < titles.length) {
        battles.push({ left: titles[i], right: titles[i + 1], winner: null, leftScore: null, rightScore: null });
      } else {
        // Bye - auto-advance
        battles.push({ left: titles[i], right: null, winner: titles[i], leftScore: null, rightScore: null, bye: true });
      }
    }
    
    this.tournamentState.bracket = [battles];
    this.tournamentState.currentBattle = 0;
    
    // Count total battles (excluding byes)
    const totalBattles = battles.filter(b => !b.bye).length;
    document.getElementById('tournament-battles-total').textContent = totalBattles || 1;
  }
  
  showCurrentBattle() {
    const round = this.tournamentState.bracket[this.tournamentState.currentRound - 1];
    if (!round) return;
    
    // Find next non-bye, non-completed battle
    let battle = null;
    let battleIdx = this.tournamentState.currentBattle;
    
    while (battleIdx < round.length) {
      if (!round[battleIdx].bye && !round[battleIdx].winner) {
        battle = round[battleIdx];
        break;
      }
      battleIdx++;
    }
    
    if (!battle) {
      // Round complete - advance or finish
      this.advanceRound();
      return;
    }
    
    this.tournamentState.currentBattle = battleIdx;
    
    // Update UI
    document.getElementById('tournament-round').textContent = this.tournamentState.currentRound;
    
    // Count which battle this is (excluding byes)
    const completedBattles = round.slice(0, battleIdx).filter(b => !b.bye).length;
    document.getElementById('tournament-battle-num').textContent = completedBattles + 1;
    
    // Reset contestant displays
    const leftEl = document.getElementById('battle-left');
    const rightEl = document.getElementById('battle-right');
    
    leftEl?.classList.remove('winner', 'loser');
    rightEl?.classList.remove('winner', 'loser');
    
    document.getElementById('battle-title-left').textContent = battle.left;
    document.getElementById('battle-title-right').textContent = battle.right;
    
    document.getElementById('battle-score-left')?.classList.add('hidden');
    document.getElementById('battle-score-right')?.classList.add('hidden');
    document.getElementById('battle-factors-left')?.classList.add('hidden');
    document.getElementById('battle-factors-right')?.classList.add('hidden');
    
    document.getElementById('battle-winner')?.classList.add('hidden');
    document.getElementById('battle-fight')?.classList.remove('hidden');
    document.getElementById('battle-next')?.classList.add('hidden');
  }
  
  async runBattle() {
    const round = this.tournamentState.bracket[this.tournamentState.currentRound - 1];
    const battle = round[this.tournamentState.currentBattle];
    
    if (!battle || battle.winner) return;
    
    const btn = document.getElementById('battle-fight');
    btn.disabled = true;
    btn.textContent = '⚔️ Fighting...';
    
    try {
      // Score both titles
      const [scoreLeft, scoreRight] = await Promise.all([
        this.fetchScore(battle.left),
        this.fetchScore(battle.right)
      ]);
      
      battle.leftScore = scoreLeft.score;
      battle.rightScore = scoreRight.score;
      
      // Store scores
      this.tournamentState.scores.set(battle.left, scoreLeft);
      this.tournamentState.scores.set(battle.right, scoreRight);
      
      // Determine winner
      battle.winner = scoreLeft.score >= scoreRight.score ? battle.left : battle.right;
      const leftWins = battle.winner === battle.left;
      
      // Animate results
      this.showBattleScores(scoreLeft, scoreRight, leftWins);
      
      // Record result
      this.tournamentState.results.push({
        round: this.tournamentState.currentRound,
        left: battle.left,
        right: battle.right,
        leftScore: scoreLeft.score,
        rightScore: scoreRight.score,
        winner: battle.winner
      });
      
    } catch (e) {
      console.error('Battle error:', e);
      this.toast('Error scoring titles', 'error');
      btn.disabled = false;
      btn.textContent = '⚔️ Fight!';
    }
  }
  
  async fetchScore(title) {
    // Check cache first
    if (this.tournamentState.scores.has(title)) {
      return this.tournamentState.scores.get(title);
    }
    
    const res = await fetch('/api/score', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title })
    });
    
    if (!res.ok) throw new Error('Score failed');
    return res.json();
  }
  
  showBattleScores(scoreLeft, scoreRight, leftWins) {
    // Show scores
    const scoreLeftEl = document.getElementById('battle-score-left');
    const scoreRightEl = document.getElementById('battle-score-right');
    
    scoreLeftEl?.classList.remove('hidden');
    scoreRightEl?.classList.remove('hidden');
    
    scoreLeftEl.querySelector('.score-num').textContent = scoreLeft.score;
    scoreLeftEl.querySelector('.score-grade').textContent = this.getLetterGrade(scoreLeft.score);
    
    scoreRightEl.querySelector('.score-num').textContent = scoreRight.score;
    scoreRightEl.querySelector('.score-grade').textContent = this.getLetterGrade(scoreRight.score);
    
    // Show key factors
    const factorsLeftEl = document.getElementById('battle-factors-left');
    const factorsRightEl = document.getElementById('battle-factors-right');
    
    factorsLeftEl?.classList.remove('hidden');
    factorsRightEl?.classList.remove('hidden');
    
    factorsLeftEl.innerHTML = this.renderBattleFactors(scoreLeft);
    factorsRightEl.innerHTML = this.renderBattleFactors(scoreRight);
    
    // Mark winner/loser
    const leftEl = document.getElementById('battle-left');
    const rightEl = document.getElementById('battle-right');
    
    if (leftWins) {
      leftEl?.classList.add('winner');
      rightEl?.classList.add('loser');
    } else {
      leftEl?.classList.add('loser');
      rightEl?.classList.add('winner');
    }
    
    // Show winner banner
    const winnerEl = document.getElementById('battle-winner');
    const winnerText = document.getElementById('winner-text');
    winnerEl?.classList.remove('hidden');
    winnerText.textContent = `${leftWins ? 'Left' : 'Right'} wins with ${leftWins ? scoreLeft.score : scoreRight.score} points!`;
    
    // Update buttons
    document.getElementById('battle-fight')?.classList.add('hidden');
    document.getElementById('battle-next')?.classList.remove('hidden');
  }
  
  renderBattleFactors(score) {
    const factors = [];
    if (score.length?.points) factors.push(`Length: +${score.length.points}`);
    if (score.hasNumbers) factors.push('Numbers ✓');
    if (score.hasQuestion) factors.push('Question ✓');
    if (score.hasEmoji) factors.push('Emoji ✓');
    if (score.powerWords?.length) factors.push(`Power words: ${score.powerWords.length}`);
    
    return factors.slice(0, 4).map(f => `<span class="factor">${f}</span>`).join('');
  }
  
  nextBattle() {
    this.tournamentState.currentBattle++;
    this.showCurrentBattle();
  }
  
  advanceRound() {
    const currentRound = this.tournamentState.bracket[this.tournamentState.currentRound - 1];
    const winners = currentRound.map(b => b.winner).filter(w => w);
    
    if (winners.length === 1) {
      // Tournament complete!
      this.showTournamentResults(winners[0]);
      return;
    }
    
    // Create next round
    const nextBattles = [];
    for (let i = 0; i < winners.length; i += 2) {
      if (i + 1 < winners.length) {
        nextBattles.push({ left: winners[i], right: winners[i + 1], winner: null, leftScore: null, rightScore: null });
      } else {
        // Bye
        nextBattles.push({ left: winners[i], right: null, winner: winners[i], leftScore: null, rightScore: null, bye: true });
      }
    }
    
    this.tournamentState.bracket.push(nextBattles);
    this.tournamentState.currentRound++;
    this.tournamentState.currentBattle = 0;
    
    // Update total battles
    const totalBattles = nextBattles.filter(b => !b.bye).length;
    document.getElementById('tournament-battles-total').textContent = totalBattles || 1;
    
    this.showCurrentBattle();
  }
  
  showTournamentResults(champion) {
    const championScore = this.tournamentState.scores.get(champion);
    
    // Switch to results phase
    document.getElementById('tournament-battle')?.classList.add('hidden');
    document.getElementById('tournament-results')?.classList.remove('hidden');
    
    // Show champion
    document.getElementById('champion-title').textContent = champion;
    document.getElementById('champion-score').textContent = championScore?.score || '?';
    document.getElementById('champion-grade').textContent = championScore ? this.getLetterGrade(championScore.score) : '?';
    
    // Render bracket history
    this.renderFinalBracket();
    
    // Stats
    const allScores = Array.from(this.tournamentState.scores.values()).map(s => s.score);
    const avgScore = allScores.length ? Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length) : 0;
    
    document.getElementById('stats-contestants').textContent = this.tournamentState.titles.length;
    document.getElementById('stats-battles').textContent = this.tournamentState.results.length;
    document.getElementById('stats-avg').textContent = avgScore;
    
    // Track achievement
    if (window.achievementTracker) {
      window.achievementTracker.trackTournament(this.tournamentState.titles.length);
    }
  }
  
  renderFinalBracket() {
    const container = document.getElementById('tournament-final-bracket');
    if (!container) return;
    
    let html = '';
    
    this.tournamentState.bracket.forEach((round, roundIdx) => {
      const roundLabel = roundIdx === this.tournamentState.bracket.length - 1 ? 'Final' : 
                        roundIdx === this.tournamentState.bracket.length - 2 ? 'Semi-Final' : 
                        `Round ${roundIdx + 1}`;
      
      html += `<div class="bracket-round">
        <div class="bracket-round-label">${roundLabel}</div>`;
      
      round.forEach(battle => {
        if (battle.bye) {
          html += `<div class="bracket-battle">
            <span class="bracket-title winner">${this.escapeHtml(battle.left)}</span>
            <span class="bracket-vs">BYE</span>
          </div>`;
        } else {
          const leftWins = battle.winner === battle.left;
          html += `<div class="bracket-battle">
            <span class="bracket-title ${leftWins ? 'winner' : 'loser'}">${this.escapeHtml(battle.left)}</span>
            <span class="bracket-score ${leftWins ? 'winner' : 'loser'}">${battle.leftScore || '?'}</span>
            <span class="bracket-vs">vs</span>
            <span class="bracket-score ${!leftWins ? 'winner' : 'loser'}">${battle.rightScore || '?'}</span>
            <span class="bracket-title ${!leftWins ? 'winner' : 'loser'}">${this.escapeHtml(battle.right)}</span>
          </div>`;
        }
      });
      
      html += '</div>';
    });
    
    container.innerHTML = html;
  }
  
  useChampion() {
    const champion = document.getElementById('champion-title')?.textContent;
    if (!champion) return;
    
    this.closeTournamentModal();
    this.switchTab('scorer');
    
    const input = document.getElementById('title-input');
    if (input) {
      input.value = champion;
      input.dispatchEvent(new Event('input'));
      this.toast('Champion loaded into scorer', 'success');
    }
  }
  
  saveChampion() {
    const champion = document.getElementById('champion-title')?.textContent;
    const score = parseInt(document.getElementById('champion-score')?.textContent) || null;
    
    if (!champion) return;
    
    this.addToSwipeFile(champion, 'Tournament Champion 🏆', score);
    this.toast('Champion saved to Swipe File!', 'success');
  }
  
  copyChampion() {
    const champion = document.getElementById('champion-title')?.textContent;
    if (!champion) return;
    
    navigator.clipboard.writeText(champion).then(() => {
      this.toast('Champion copied!', 'success');
    });
  }
  
  restartTournament() {
    this.resetTournament();
  }

  // ============================================
  // PRE-FLIGHT CHECKLIST
  // ============================================
  
  setupPreflightChecklist() {
    this.preflightState = {
      title: '',
      score: null,
      autoChecks: {
        length: { pass: false, detail: '—' },
        score: { pass: false, detail: '—' },
        truncation: { pass: false, detail: '—' },
        hook: { pass: false, detail: '—' },
        frontload: { pass: false, detail: '—' },
        readability: { pass: false, detail: '—' },
        clickbait: { pass: false, detail: '—' }
      },
      manualChecks: {
        thumbnail: false,
        competitors: false,
        search: false,
        description: false,
        promise: false
      }
    };
    
    // Load saved manual checks
    const saved = localStorage.getItem('yta_preflight_manual');
    if (saved) {
      try {
        this.preflightState.manualChecks = JSON.parse(saved);
      } catch (e) {}
    }
    
    // Toggle panel
    const headerToggle = document.getElementById('preflight-header-toggle');
    const content = document.getElementById('preflight-content');
    const checklist = document.getElementById('preflight-checklist');
    
    // Load collapsed state
    const isCollapsed = localStorage.getItem('yta_preflight_collapsed') === 'true';
    if (!isCollapsed) {
      content.classList.remove('hidden');
      checklist.classList.add('expanded');
    }
    
    headerToggle?.addEventListener('click', () => {
      content.classList.toggle('hidden');
      checklist.classList.toggle('expanded');
      localStorage.setItem('yta_preflight_collapsed', content.classList.contains('hidden'));
    });
    
    // Manual check handlers
    document.querySelectorAll('.preflight-manual-check').forEach(checkbox => {
      const key = checkbox.id.replace('manual-', '');
      checkbox.checked = this.preflightState.manualChecks[key] || false;
      
      // Update visual state
      const item = checkbox.closest('.preflight-item');
      if (checkbox.checked) item?.classList.add('checked');
      
      checkbox.addEventListener('change', () => {
        this.preflightState.manualChecks[key] = checkbox.checked;
        const item = checkbox.closest('.preflight-item');
        item?.classList.toggle('checked', checkbox.checked);
        localStorage.setItem('yta_preflight_manual', JSON.stringify(this.preflightState.manualChecks));
        this.updatePreflightSummary();
      });
    });
    
    // Reset button
    document.getElementById('preflight-reset')?.addEventListener('click', () => {
      // Reset manual checks
      Object.keys(this.preflightState.manualChecks).forEach(key => {
        this.preflightState.manualChecks[key] = false;
        const checkbox = document.getElementById(`manual-${key}`);
        if (checkbox) checkbox.checked = false;
        checkbox?.closest('.preflight-item')?.classList.remove('checked');
      });
      
      // Clear notes
      const notes = document.getElementById('preflight-notes');
      if (notes) notes.value = '';
      
      localStorage.setItem('yta_preflight_manual', JSON.stringify(this.preflightState.manualChecks));
      this.updatePreflightSummary();
      this.toast('Pre-flight checks reset', 'info');
    });
    
    // Copy report button
    document.getElementById('preflight-copy-report')?.addEventListener('click', () => {
      this.copyPreflightReport();
    });
    
    // Update initial state
    this.updatePreflightSummary();
    
    // Add to command palette
    this.addPreflightToCommandPalette();
  }
  
  updatePreflightChecklist(title, scoreResult) {
    if (!title || title.trim().length === 0) {
      // Reset to default state
      this.preflightState.title = '';
      this.preflightState.score = null;
      Object.keys(this.preflightState.autoChecks).forEach(key => {
        this.preflightState.autoChecks[key] = { pass: false, detail: '—' };
      });
      this.renderPreflightAutoChecks();
      this.updatePreflightSummary();
      return;
    }
    
    this.preflightState.title = title;
    this.preflightState.score = scoreResult?.score || null;
    
    const len = title.length;
    const score = scoreResult?.score || 0;
    
    // Check 1: Length (40-60 optimal)
    if (len >= 40 && len <= 60) {
      this.preflightState.autoChecks.length = { pass: true, detail: `${len} chars ✓` };
    } else if (len >= 30 && len <= 70) {
      this.preflightState.autoChecks.length = { pass: 'warn', detail: `${len} chars (aim for 40-60)` };
    } else {
      this.preflightState.autoChecks.length = { pass: false, detail: `${len} chars (too ${len < 30 ? 'short' : 'long'})` };
    }
    
    // Check 2: Score (70+ recommended)
    if (score >= 70) {
      this.preflightState.autoChecks.score = { pass: true, detail: `${score}/100 ✓` };
    } else if (score >= 50) {
      this.preflightState.autoChecks.score = { pass: 'warn', detail: `${score}/100 (aim for 70+)` };
    } else {
      this.preflightState.autoChecks.score = { pass: false, detail: `${score}/100 (needs work)` };
    }
    
    // Check 3: Truncation (search ~60, mobile ~45)
    const searchTrunc = len <= 60;
    const mobileTrunc = len <= 45;
    if (searchTrunc && mobileTrunc) {
      this.preflightState.autoChecks.truncation = { pass: true, detail: 'Full visibility ✓' };
    } else if (searchTrunc) {
      this.preflightState.autoChecks.truncation = { pass: 'warn', detail: 'Truncated on mobile' };
    } else {
      this.preflightState.autoChecks.truncation = { pass: false, detail: 'Truncated in search' };
    }
    
    // Check 4: Hook element (question, number, power word, emoji)
    const hasQuestion = title.includes('?');
    const hasNumber = /\d/.test(title);
    const hasPowerWord = ['ultimate', 'secret', 'amazing', 'incredible', 'shocking', 'revealed', 
      'proven', 'best', 'worst', 'top', 'insane', 'crazy', 'epic', 'hidden', 'truth', 
      'finally', 'urgent', 'warning', 'breaking'].some(w => title.toLowerCase().includes(w));
    const hasEmoji = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(title);
    const hasCuriosity = /why|how|what|who|when|where/i.test(title);
    
    const hooks = [];
    if (hasQuestion) hooks.push('❓');
    if (hasNumber) hooks.push('🔢');
    if (hasPowerWord) hooks.push('⚡');
    if (hasEmoji) hooks.push('😀');
    if (hasCuriosity) hooks.push('🤔');
    
    if (hooks.length >= 2) {
      this.preflightState.autoChecks.hook = { pass: true, detail: hooks.join(' ') + ' ✓' };
    } else if (hooks.length === 1) {
      this.preflightState.autoChecks.hook = { pass: 'warn', detail: hooks.join(' ') + ' (add more)' };
    } else {
      this.preflightState.autoChecks.hook = { pass: false, detail: 'No hooks detected' };
    }
    
    // Check 5: Front-loading (important words in first 40 chars)
    const first40 = title.substring(0, 40).toLowerCase();
    const words = title.toLowerCase().split(/\s+/).filter(w => w.length > 3);
    const importantInFront = words.slice(0, 3).some(w => 
      first40.includes(w) && !['this', 'that', 'with', 'from', 'your', 'will', 'have', 'into'].includes(w)
    );
    const startsStrong = /^(how|why|what|the|\d+|top|best|worst|new|my|i\s)/i.test(title);
    
    if (startsStrong || importantInFront) {
      this.preflightState.autoChecks.frontload = { pass: true, detail: 'Strong opener ✓' };
    } else {
      this.preflightState.autoChecks.frontload = { pass: 'warn', detail: 'Consider front-loading' };
    }
    
    // Check 6: Readability
    const wordCount = title.split(/\s+/).length;
    const avgWordLen = title.replace(/\s+/g, '').length / wordCount;
    const hasComplexPunct = /[;:].*[;:]|\.{3,}/.test(title);
    
    if (avgWordLen <= 6 && wordCount >= 3 && wordCount <= 12 && !hasComplexPunct) {
      this.preflightState.autoChecks.readability = { pass: true, detail: 'Easy to scan ✓' };
    } else if (avgWordLen > 8 || wordCount > 15) {
      this.preflightState.autoChecks.readability = { pass: false, detail: 'Too complex' };
    } else {
      this.preflightState.autoChecks.readability = { pass: 'warn', detail: 'Could be simpler' };
    }
    
    // Check 7: Clickbait level (should be authentic)
    const clickbaitSignals = [
      /\bAMAZING\b/i, /\bSHOCKING\b/i, /\bUNBELIEVABLE\b/i, /\bINSANE\b/i,
      /you won't believe/i, /what happens next/i, /gone wrong/i, /went viral/i,
      /!!!/, /\?{2,}/, /😱{2,}/, /🔥{2,}/
    ];
    const clickbaitCount = clickbaitSignals.filter(p => p.test(title)).length;
    const capsWords = (title.match(/\b[A-Z]{3,}\b/g) || []).length;
    
    if (clickbaitCount === 0 && capsWords <= 1) {
      this.preflightState.autoChecks.clickbait = { pass: true, detail: 'Authentic ✓' };
    } else if (clickbaitCount <= 1 && capsWords <= 2) {
      this.preflightState.autoChecks.clickbait = { pass: 'warn', detail: 'Slightly clickbait-y' };
    } else {
      this.preflightState.autoChecks.clickbait = { pass: false, detail: 'Too clickbait-y' };
    }
    
    this.renderPreflightAutoChecks();
    this.updatePreflightSummary();
  }
  
  renderPreflightAutoChecks() {
    const checks = this.preflightState.autoChecks;
    
    Object.keys(checks).forEach(key => {
      const item = document.querySelector(`.preflight-item[data-check="${key}"]`);
      const checkbox = document.getElementById(`check-${key}`);
      const detail = document.getElementById(`detail-${key}`);
      
      if (!item || !checkbox || !detail) return;
      
      // Remove all states
      item.classList.remove('pass', 'fail', 'warn');
      
      const check = checks[key];
      if (check.pass === true) {
        item.classList.add('pass');
        checkbox.textContent = '✓';
      } else if (check.pass === 'warn') {
        item.classList.add('warn');
        checkbox.textContent = '⚠';
      } else {
        item.classList.add('fail');
        checkbox.textContent = '✗';
      }
      
      detail.textContent = check.detail;
    });
  }
  
  updatePreflightSummary() {
    const checks = this.preflightState.autoChecks;
    const manual = this.preflightState.manualChecks;
    
    // Count passes
    const autoTotal = Object.keys(checks).length;
    const autoPasses = Object.values(checks).filter(c => c.pass === true).length;
    const autoWarns = Object.values(checks).filter(c => c.pass === 'warn').length;
    
    const manualTotal = Object.keys(manual).length;
    const manualPasses = Object.values(manual).filter(v => v).length;
    
    const totalChecks = autoTotal + manualTotal;
    const totalPasses = autoPasses + manualPasses;
    
    // Update status badge
    const status = document.getElementById('preflight-status');
    if (status) {
      status.textContent = `${totalPasses}/${totalChecks} ✓`;
      status.classList.remove('ready', 'warning');
      if (totalPasses === totalChecks) {
        status.classList.add('ready');
      } else if (totalPasses >= totalChecks * 0.7) {
        status.classList.add('warning');
      }
    }
    
    // Update summary
    const summary = document.getElementById('preflight-summary');
    const summaryIcon = document.getElementById('summary-icon');
    const summaryText = document.getElementById('summary-text');
    
    if (!this.preflightState.title) {
      summary?.classList.remove('ready', 'warning', 'error');
      if (summaryIcon) summaryIcon.textContent = '⏳';
      if (summaryText) summaryText.textContent = 'Score a title to run pre-flight checks';
    } else if (totalPasses === totalChecks) {
      summary?.classList.remove('warning', 'error');
      summary?.classList.add('ready');
      if (summaryIcon) summaryIcon.textContent = '✅';
      if (summaryText) summaryText.textContent = 'All clear! Ready to publish';
    } else if (autoPasses === autoTotal && manualPasses < manualTotal) {
      summary?.classList.remove('ready', 'error');
      summary?.classList.add('warning');
      if (summaryIcon) summaryIcon.textContent = '📋';
      if (summaryText) summaryText.textContent = `Auto-checks pass! ${manualTotal - manualPasses} manual check(s) remaining`;
    } else if (autoPasses >= autoTotal * 0.7) {
      summary?.classList.remove('ready', 'error');
      summary?.classList.add('warning');
      if (summaryIcon) summaryIcon.textContent = '⚠️';
      if (summaryText) summaryText.textContent = `${autoTotal - autoPasses} auto-check(s) need attention`;
    } else {
      summary?.classList.remove('ready', 'warning');
      summary?.classList.add('error');
      if (summaryIcon) summaryIcon.textContent = '🚨';
      if (summaryText) summaryText.textContent = 'Multiple issues detected — review before publishing';
    }
  }
  
  copyPreflightReport() {
    const title = this.preflightState.title;
    const score = this.preflightState.score;
    const checks = this.preflightState.autoChecks;
    const manual = this.preflightState.manualChecks;
    const notes = document.getElementById('preflight-notes')?.value || '';
    
    if (!title) {
      this.toast('No title to report', 'error');
      return;
    }
    
    let report = `✈️ PRE-FLIGHT CHECKLIST REPORT\n`;
    report += `═══════════════════════════════\n\n`;
    report += `📝 Title: ${title}\n`;
    report += `⭐ Score: ${score || 'N/A'}/100\n\n`;
    
    report += `🤖 AUTO-CHECKS\n`;
    report += `───────────────\n`;
    Object.entries(checks).forEach(([key, val]) => {
      const icon = val.pass === true ? '✓' : val.pass === 'warn' ? '⚠' : '✗';
      const labels = {
        length: 'Title Length',
        score: 'Score Threshold',
        truncation: 'Truncation',
        hook: 'Hook Elements',
        frontload: 'Keywords Front-loaded',
        readability: 'Readability',
        clickbait: 'Authenticity'
      };
      report += `${icon} ${labels[key]}: ${val.detail}\n`;
    });
    
    report += `\n✋ MANUAL CHECKS\n`;
    report += `───────────────\n`;
    const manualLabels = {
      thumbnail: 'Thumbnail synergy',
      competitors: 'Competitor titles checked',
      search: 'Search keywords verified',
      description: 'Description & tags ready',
      promise: 'Title matches content'
    };
    Object.entries(manual).forEach(([key, val]) => {
      report += `${val ? '✓' : '○'} ${manualLabels[key]}\n`;
    });
    
    if (notes.trim()) {
      report += `\n📝 NOTES\n`;
      report += `───────────────\n`;
      report += notes + '\n';
    }
    
    report += `\n───────────────\n`;
    report += `Generated by YouTube Title Analyzer`;
    
    navigator.clipboard.writeText(report).then(() => {
      this.toast('Pre-flight report copied!', 'success');
    });
  }
  
  addPreflightToCommandPalette() {
    // Add command palette integration
    if (this.commands) {
      this.commands.push(
        { 
          id: 'preflight-open', 
          name: 'Open Pre-Flight Checklist', 
          desc: 'View pre-publish checklist', 
          icon: '✈️', 
          category: 'Quick Tools', 
          action: () => {
            this.switchTab('scorer');
            const content = document.getElementById('preflight-content');
            const checklist = document.getElementById('preflight-checklist');
            content?.classList.remove('hidden');
            checklist?.classList.add('expanded');
            checklist?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        },
        { 
          id: 'preflight-copy', 
          name: 'Copy Pre-Flight Report', 
          desc: 'Copy checklist report to clipboard', 
          icon: '📋', 
          category: 'Quick Tools', 
          action: () => this.copyPreflightReport()
        },
        { 
          id: 'preflight-reset', 
          name: 'Reset Pre-Flight Checks', 
          desc: 'Clear all manual checks', 
          icon: '🔄', 
          category: 'Quick Tools', 
          action: () => document.getElementById('preflight-reset')?.click()
        }
      );
    }
  }
  
  // ============================================
  // MY PUBLISHED TITLES TRACKER
  // ============================================
  // Track titles you've published to YouTube and compare predicted vs actual performance
  
  setupPublishedTitles() {
    this.publishedTitles = JSON.parse(localStorage.getItem('yta_published_titles') || '[]');
    
    // Setup toggle
    const headerToggle = document.getElementById('published-header-toggle');
    const content = document.getElementById('published-content');
    const panel = document.getElementById('published-titles-panel');
    
    if (headerToggle && content) {
      // Load saved collapse state
      const isExpanded = localStorage.getItem('yta_published_expanded') === 'true';
      if (isExpanded) {
        content.classList.remove('hidden');
        panel?.classList.add('expanded');
      }
      
      headerToggle.addEventListener('click', () => {
        content.classList.toggle('hidden');
        panel?.classList.toggle('expanded');
        localStorage.setItem('yta_published_expanded', !content.classList.contains('hidden'));
      });
    }
    
    // Mark as published button
    const markBtn = document.getElementById('mark-published-btn');
    if (markBtn) {
      markBtn.addEventListener('click', () => this.markCurrentAsPublished());
    }
    
    // Refresh all stats button
    const refreshAllBtn = document.getElementById('refresh-all-stats');
    if (refreshAllBtn) {
      refreshAllBtn.addEventListener('click', () => this.refreshAllPublishedStats());
    }
    
    // Export button
    const exportBtn = document.getElementById('export-published');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => this.exportPublishedTitles());
    }
    
    // Initial render
    this.updatePublishedCount();
    this.renderPublishedTitles();
    this.updatePublishedAccuracy();
    
    // Add to command palette
    this.addPublishedToCommandPalette();
  }
  
  updatePublishedCount() {
    const countEl = document.getElementById('published-count');
    if (countEl) {
      countEl.textContent = `${this.publishedTitles.length} tracked`;
    }
  }
  
  savePublishedTitles() {
    localStorage.setItem('yta_published_titles', JSON.stringify(this.publishedTitles));
    this.updatePublishedCount();
  }
  
  async markCurrentAsPublished() {
    if (!this.lastScoreResult) {
      this.toast('Score a title first before marking as published', 'error');
      return;
    }
    
    const title = this.lastScoreResult.title;
    const predictedScore = this.lastScoreResult.score;
    const predictedCTR = this.lastScoreResult.ctr?.ctr || null;
    const videoUrl = document.getElementById('published-video-url')?.value?.trim() || '';
    
    // Extract video ID from URL
    let videoId = null;
    if (videoUrl) {
      const match = videoUrl.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([^&\s?]+)/);
      if (match) videoId = match[1];
    }
    
    // Check for duplicates
    const existing = this.publishedTitles.find(p => p.title === title || (videoId && p.videoId === videoId));
    if (existing) {
      this.toast('This title is already being tracked', 'warning');
      return;
    }
    
    const entry = {
      id: `pub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      title,
      videoId,
      videoUrl,
      predictedScore,
      predictedCTR,
      publishedAt: new Date().toISOString(),
      trackedAt: new Date().toISOString(),
      notes: '',
      actualStats: null,
      lastFetched: null
    };
    
    this.publishedTitles.unshift(entry);
    this.savePublishedTitles();
    
    // Clear the URL input
    const urlInput = document.getElementById('published-video-url');
    if (urlInput) urlInput.value = '';
    
    // If we have a video ID, fetch stats immediately
    if (videoId) {
      await this.fetchPublishedStats(entry.id);
    }
    
    this.renderPublishedTitles();
    this.updatePublishedAccuracy();
    this.toast(`"${title.substring(0, 30)}..." marked as published`, 'success');
    
    // Unlock achievement
    if (typeof this.unlockAchievement === 'function') {
      this.unlockAchievement('publisher');
    }
  }
  
  async fetchPublishedStats(entryId) {
    const entry = this.publishedTitles.find(p => p.id === entryId);
    if (!entry || !entry.videoId) return;
    
    try {
      const response = await fetch(`/api/published/${entry.videoId}/stats`);
      const data = await response.json();
      
      if (data.success && data.actualStats) {
        entry.actualStats = data.actualStats;
        entry.lastFetched = new Date().toISOString();
        this.savePublishedTitles();
        this.renderPublishedTitles();
        this.updatePublishedAccuracy();
      }
    } catch (error) {
      console.error('Failed to fetch published stats:', error);
    }
  }
  
  async refreshAllPublishedStats() {
    const withVideoIds = this.publishedTitles.filter(p => p.videoId);
    if (withVideoIds.length === 0) {
      this.toast('No videos with IDs to refresh', 'warning');
      return;
    }
    
    this.toast(`Refreshing stats for ${withVideoIds.length} videos...`, 'info');
    
    for (const entry of withVideoIds) {
      await this.fetchPublishedStats(entry.id);
      // Small delay to avoid rate limiting
      await new Promise(r => setTimeout(r, 200));
    }
    
    this.toast('All stats refreshed!', 'success');
  }
  
  renderPublishedTitles() {
    const emptyEl = document.getElementById('published-empty');
    const listEl = document.getElementById('published-list');
    
    if (!listEl) return;
    
    if (this.publishedTitles.length === 0) {
      emptyEl?.classList.remove('hidden');
      listEl.classList.add('hidden');
      return;
    }
    
    emptyEl?.classList.add('hidden');
    listEl.classList.remove('hidden');
    
    listEl.innerHTML = this.publishedTitles.map(entry => this.renderPublishedEntry(entry)).join('');
    
    // Setup event listeners
    listEl.querySelectorAll('.published-entry').forEach(el => {
      const entryId = el.dataset.id;
      
      // Fetch stats button
      el.querySelector('.fetch-stats-btn')?.addEventListener('click', async (e) => {
        e.stopPropagation();
        const entry = this.publishedTitles.find(p => p.id === entryId);
        if (!entry?.videoId) {
          // Prompt for video URL
          const url = prompt('Enter the YouTube video URL:');
          if (url) {
            const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([^&\s?]+)/);
            if (match) {
              entry.videoId = match[1];
              entry.videoUrl = url;
              this.savePublishedTitles();
              await this.fetchPublishedStats(entryId);
            } else {
              this.toast('Invalid YouTube URL', 'error');
            }
          }
          return;
        }
        await this.fetchPublishedStats(entryId);
        this.toast('Stats refreshed!', 'success');
      });
      
      // Delete button
      el.querySelector('.delete-published-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (confirm('Remove this title from tracking?')) {
          this.publishedTitles = this.publishedTitles.filter(p => p.id !== entryId);
          this.savePublishedTitles();
          this.renderPublishedTitles();
          this.updatePublishedAccuracy();
          this.toast('Title removed from tracking', 'success');
        }
      });
      
      // Use in scorer button
      el.querySelector('.use-title-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        const entry = this.publishedTitles.find(p => p.id === entryId);
        if (entry) {
          const input = document.getElementById('title-input');
          if (input) {
            input.value = entry.title;
            this.switchTab('scorer');
            input.focus();
          }
        }
      });
      
      // Watch on YouTube
      el.querySelector('.watch-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        const entry = this.publishedTitles.find(p => p.id === entryId);
        if (entry?.videoId) {
          window.open(`https://youtube.com/watch?v=${entry.videoId}`, '_blank');
        }
      });
    });
  }
  
  renderPublishedEntry(entry) {
    const hasStats = entry.actualStats !== null;
    const hasVideoId = entry.videoId !== null;
    
    // Performance tier
    let performanceTier = '';
    let performanceClass = '';
    if (hasStats) {
      const vpd = entry.actualStats.viewsPerDay || 0;
      if (vpd >= 10000) { performanceTier = '🔥 Viral'; performanceClass = 'tier-viral'; }
      else if (vpd >= 1000) { performanceTier = '⚡ Excellent'; performanceClass = 'tier-excellent'; }
      else if (vpd >= 100) { performanceTier = '✅ Good'; performanceClass = 'tier-good'; }
      else if (vpd >= 10) { performanceTier = '📊 Average'; performanceClass = 'tier-average'; }
      else { performanceTier = '📉 Low'; performanceClass = 'tier-low'; }
    }
    
    // Score comparison
    let scoreComparison = '';
    if (hasStats && entry.predictedScore) {
      const actualTier = this.getPerformanceScore(entry.actualStats.viewsPerDay);
      const predicted = entry.predictedScore;
      if (actualTier >= predicted - 10) {
        scoreComparison = '<span class="score-match positive">✓ Prediction accurate</span>';
      } else if (actualTier < predicted - 20) {
        scoreComparison = '<span class="score-match negative">↓ Underperformed prediction</span>';
      } else {
        scoreComparison = '<span class="score-match neutral">~ Close to prediction</span>';
      }
    }
    
    const timeAgo = this.formatRelativeDate(entry.publishedAt);
    const lastFetched = entry.lastFetched ? `Updated ${this.formatRelativeDate(entry.lastFetched)}` : '';
    
    return `
      <div class="published-entry ${performanceClass}" data-id="${entry.id}">
        <div class="published-entry-main">
          <div class="published-entry-title">${this.escapeHtml(entry.title)}</div>
          <div class="published-entry-meta">
            <span class="predicted-score">Predicted: <strong>${entry.predictedScore}</strong></span>
            ${entry.predictedCTR ? `<span class="predicted-ctr">CTR: <strong>${entry.predictedCTR}%</strong></span>` : ''}
            <span class="published-date">Published ${timeAgo}</span>
          </div>
        </div>
        
        ${hasStats ? `
          <div class="published-entry-stats">
            <div class="actual-stats-grid">
              <div class="actual-stat">
                <span class="actual-stat-value">${this.formatNumber(entry.actualStats.views)}</span>
                <span class="actual-stat-label">Views</span>
              </div>
              <div class="actual-stat">
                <span class="actual-stat-value">${this.formatNumber(entry.actualStats.viewsPerDay)}</span>
                <span class="actual-stat-label">Views/Day</span>
              </div>
              <div class="actual-stat">
                <span class="actual-stat-value">${entry.actualStats.engagementRate}%</span>
                <span class="actual-stat-label">Engagement</span>
              </div>
              <div class="actual-stat">
                <span class="actual-stat-value">${entry.actualStats.ageInDays}d</span>
                <span class="actual-stat-label">Age</span>
              </div>
            </div>
            <div class="performance-tier ${performanceClass}">${performanceTier}</div>
            ${scoreComparison}
            <div class="last-fetched">${lastFetched}</div>
          </div>
        ` : `
          <div class="published-entry-no-stats">
            ${hasVideoId ? '<span class="no-stats-text">Stats not fetched yet</span>' : '<span class="no-stats-text">Add video URL to track performance</span>'}
          </div>
        `}
        
        <div class="published-entry-actions">
          <button class="btn-icon fetch-stats-btn" title="${hasVideoId ? 'Refresh stats' : 'Add video URL'}">
            ${hasVideoId ? '🔄' : '🔗'}
          </button>
          ${hasVideoId ? `<button class="btn-icon watch-btn" title="Watch on YouTube">▶️</button>` : ''}
          <button class="btn-icon use-title-btn" title="Use in Scorer">✨</button>
          <button class="btn-icon delete-published-btn" title="Remove from tracking">🗑️</button>
        </div>
      </div>
    `;
  }
  
  getPerformanceScore(viewsPerDay) {
    // Convert views per day to a rough "score" for comparison
    if (viewsPerDay >= 10000) return 95;
    if (viewsPerDay >= 5000) return 85;
    if (viewsPerDay >= 1000) return 75;
    if (viewsPerDay >= 500) return 65;
    if (viewsPerDay >= 100) return 55;
    if (viewsPerDay >= 50) return 45;
    if (viewsPerDay >= 10) return 35;
    return 25;
  }
  
  async updatePublishedAccuracy() {
    const accuracySection = document.getElementById('published-accuracy');
    const insightsEl = document.getElementById('accuracy-insights');
    const recommendationsEl = document.getElementById('accuracy-recommendations');
    
    if (!accuracySection || this.publishedTitles.length === 0) {
      accuracySection?.classList.add('hidden');
      return;
    }
    
    try {
      const response = await fetch('/api/published/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entries: this.publishedTitles })
      });
      
      const data = await response.json();
      
      if (data.withActualData === 0) {
        accuracySection.classList.add('hidden');
        return;
      }
      
      accuracySection.classList.remove('hidden');
      
      // Update stats
      document.getElementById('accuracy-rate').textContent = `${data.accuracyRate || '--'}%`;
      document.getElementById('accuracy-tracked').textContent = data.totalTracked;
      document.getElementById('accuracy-with-data').textContent = data.withActualData;
      
      // Render insights
      if (insightsEl && data.insights) {
        insightsEl.innerHTML = data.insights.map(insight => 
          `<div class="accuracy-insight">${insight}</div>`
        ).join('');
      }
      
      // Render recommendations
      if (recommendationsEl && data.recommendations) {
        recommendationsEl.innerHTML = data.recommendations.map(rec => 
          `<div class="accuracy-recommendation">💡 ${rec}</div>`
        ).join('');
      }
      
    } catch (error) {
      console.error('Failed to analyze accuracy:', error);
    }
  }
  
  exportPublishedTitles() {
    if (this.publishedTitles.length === 0) {
      this.toast('No published titles to export', 'warning');
      return;
    }
    
    // Create CSV
    const headers = ['Title', 'Predicted Score', 'Predicted CTR', 'Published Date', 'Video ID', 'Views', 'Views/Day', 'Engagement Rate', 'Video Age (days)', 'Last Updated'];
    const rows = this.publishedTitles.map(entry => [
      `"${entry.title.replace(/"/g, '""')}"`,
      entry.predictedScore || '',
      entry.predictedCTR || '',
      entry.publishedAt?.split('T')[0] || '',
      entry.videoId || '',
      entry.actualStats?.views || '',
      entry.actualStats?.viewsPerDay || '',
      entry.actualStats?.engagementRate || '',
      entry.actualStats?.ageInDays || '',
      entry.lastFetched?.split('T')[0] || ''
    ]);
    
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `published-titles-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    
    this.toast('Exported to CSV!', 'success');
  }
  
  addPublishedToCommandPalette() {
    if (this.commands) {
      this.commands.push(
        { 
          id: 'published-open', 
          name: 'My Published Titles', 
          desc: 'Track published titles and compare predictions to actual performance', 
          icon: '📺', 
          category: 'Quick Tools', 
          action: () => {
            this.switchTab('scorer');
            const content = document.getElementById('published-content');
            const panel = document.getElementById('published-titles-panel');
            content?.classList.remove('hidden');
            panel?.classList.add('expanded');
            panel?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        },
        { 
          id: 'published-refresh', 
          name: 'Refresh All Published Stats', 
          desc: 'Fetch latest YouTube stats for all tracked videos', 
          icon: '🔄', 
          category: 'Quick Tools', 
          action: () => this.refreshAllPublishedStats()
        },
        { 
          id: 'published-export', 
          name: 'Export Published Titles', 
          desc: 'Export tracked titles to CSV', 
          icon: '📥', 
          category: 'Quick Tools', 
          action: () => this.exportPublishedTitles()
        }
      );
    }
    
    // Compare Stack commands
    this.commandPaletteCommands.push(
      {
        id: 'compare-stack',
        name: 'Compare Stack',
        desc: 'View and compare collected titles',
        icon: '📊',
        category: 'Quick Tools',
        action: () => this.openCompareStackModal()
      },
      {
        id: 'clear-compare-stack',
        name: 'Clear Compare Stack',
        desc: 'Remove all titles from compare stack',
        icon: '🗑️',
        category: 'Quick Tools',
        action: () => {
          this.clearCompareStack();
          this.toast('Compare stack cleared', 'success');
        }
      }
    );
  }

  // ===========================================
  // Quick Compare Stack - Collect & Compare
  // ===========================================
  
  setupCompareStack() {
    // Load from localStorage
    const saved = localStorage.getItem('yta_compare_stack');
    if (saved) {
      try {
        this.compareStack = JSON.parse(saved);
      } catch (e) {
        this.compareStack = [];
      }
    }
    
    // Create floating widget
    this.createCompareStackWidget();
    
    // Update UI
    this.updateCompareStackWidget();
  }
  
  createCompareStackWidget() {
    // Check if already exists
    if (document.getElementById('compare-stack-widget')) return;
    
    const widget = document.createElement('div');
    widget.id = 'compare-stack-widget';
    widget.className = 'compare-stack-widget hidden';
    widget.innerHTML = `
      <div class="compare-stack-badge">
        <span class="compare-stack-icon">📊</span>
        <span class="compare-stack-count">0</span>
      </div>
      <div class="compare-stack-tooltip">Compare Stack</div>
    `;
    
    widget.addEventListener('click', () => this.openCompareStackModal());
    
    document.body.appendChild(widget);
    
    // Create modal
    this.createCompareStackModal();
  }
  
  createCompareStackModal() {
    if (document.getElementById('compare-stack-modal')) return;
    
    const modal = document.createElement('div');
    modal.id = 'compare-stack-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
      <div class="compare-stack-modal-content">
        <div class="compare-stack-header">
          <h2>📊 Quick Compare Stack</h2>
          <div class="compare-stack-header-actions">
            <button id="compare-stack-score-all" class="btn secondary" title="Score all titles">
              ✨ Score All
            </button>
            <button id="compare-stack-clear" class="btn secondary" title="Clear all">
              🗑️ Clear
            </button>
            <button id="compare-stack-close" class="btn-icon" title="Close">✕</button>
          </div>
        </div>
        
        <div class="compare-stack-empty hidden" id="compare-stack-empty">
          <div class="compare-stack-empty-icon">📭</div>
          <p>No titles in compare stack</p>
          <p class="compare-stack-empty-hint">While browsing Trending or Cross-Niche, click ➕ on any title to add it here for side-by-side comparison.</p>
        </div>
        
        <div class="compare-stack-results" id="compare-stack-results">
          <div class="compare-stack-summary" id="compare-stack-summary"></div>
          <div class="compare-stack-items" id="compare-stack-items"></div>
        </div>
        
        <div class="compare-stack-footer">
          <button id="compare-stack-use-best" class="btn primary" disabled>
            ✨ Use Best Title in Scorer
          </button>
          <button id="compare-stack-save-all" class="btn secondary">
            💾 Save All to Swipe File
          </button>
        </div>
      </div>
    `;
    
    document.body.appendChild(modal);
    
    // Event listeners
    document.getElementById('compare-stack-close').addEventListener('click', () => {
      this.closeCompareStackModal();
    });
    
    document.getElementById('compare-stack-score-all').addEventListener('click', () => {
      this.scoreAllCompareStack();
    });
    
    document.getElementById('compare-stack-clear').addEventListener('click', () => {
      this.clearCompareStack();
    });
    
    document.getElementById('compare-stack-use-best').addEventListener('click', () => {
      this.useCompareStackBest();
    });
    
    document.getElementById('compare-stack-save-all').addEventListener('click', () => {
      this.saveAllCompareStack();
    });
    
    // Close on backdrop click
    modal.addEventListener('click', (e) => {
      if (e.target === modal) this.closeCompareStackModal();
    });
    
    // Close on Escape
    modal.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.closeCompareStackModal();
    });
  }
  
  addToCompareStack(title, metadata = {}) {
    // Check if already in stack
    if (this.compareStack.some(item => item.title === title)) {
      this.toast('Title already in compare stack', 'info');
      return;
    }
    
    // Check max limit
    if (this.compareStack.length >= this.maxCompareItems) {
      this.toast(`Max ${this.maxCompareItems} titles in compare stack`, 'error');
      return;
    }
    
    // Add to stack
    this.compareStack.push({
      title,
      addedAt: Date.now(),
      score: null,
      channel: metadata.channel || '',
      views: metadata.views || 0,
      videoId: metadata.videoId || ''
    });
    
    // Save to localStorage
    this.saveCompareStack();
    
    // Update widget
    this.updateCompareStackWidget();
    
    // Toast
    this.toast(`Added to compare stack (${this.compareStack.length}/${this.maxCompareItems})`, 'success');
    
    // Achievement
    this.checkAchievement?.('compare_stack_used');
    if (this.compareStack.length >= 5) {
      this.checkAchievement?.('compare_stack_5');
    }
  }
  
  removeFromCompareStack(title) {
    this.compareStack = this.compareStack.filter(item => item.title !== title);
    this.saveCompareStack();
    this.updateCompareStackWidget();
    this.renderCompareStackItems();
  }
  
  clearCompareStack() {
    this.compareStack = [];
    this.saveCompareStack();
    this.updateCompareStackWidget();
    this.renderCompareStackItems();
  }
  
  saveCompareStack() {
    localStorage.setItem('yta_compare_stack', JSON.stringify(this.compareStack));
  }
  
  updateCompareStackWidget() {
    const widget = document.getElementById('compare-stack-widget');
    const countEl = widget?.querySelector('.compare-stack-count');
    
    if (!widget) return;
    
    const count = this.compareStack.length;
    
    if (count > 0) {
      widget.classList.remove('hidden');
      if (countEl) countEl.textContent = count;
    } else {
      widget.classList.add('hidden');
    }
  }
  
  isInCompareStack(title) {
    return this.compareStack.some(item => item.title === title);
  }
  
  openCompareStackModal() {
    const modal = document.getElementById('compare-stack-modal');
    if (!modal) return;
    
    modal.classList.remove('hidden');
    this.renderCompareStackItems();
  }
  
  closeCompareStackModal() {
    const modal = document.getElementById('compare-stack-modal');
    if (modal) modal.classList.add('hidden');
  }
  
  renderCompareStackItems() {
    const emptyEl = document.getElementById('compare-stack-empty');
    const resultsEl = document.getElementById('compare-stack-results');
    const itemsEl = document.getElementById('compare-stack-items');
    const summaryEl = document.getElementById('compare-stack-summary');
    const useBestBtn = document.getElementById('compare-stack-use-best');
    
    if (!itemsEl) return;
    
    if (this.compareStack.length === 0) {
      emptyEl?.classList.remove('hidden');
      resultsEl?.classList.add('hidden');
      if (useBestBtn) useBestBtn.disabled = true;
      return;
    }
    
    emptyEl?.classList.add('hidden');
    resultsEl?.classList.remove('hidden');
    
    // Find best score
    const scoredItems = this.compareStack.filter(item => item.score !== null);
    const bestScore = scoredItems.length > 0 ? Math.max(...scoredItems.map(i => i.score)) : null;
    const allScored = scoredItems.length === this.compareStack.length && this.compareStack.length > 0;
    
    // Enable use best button if all scored
    if (useBestBtn) {
      useBestBtn.disabled = !allScored;
    }
    
    // Summary
    if (summaryEl) {
      if (allScored && this.compareStack.length > 1) {
        const avgScore = Math.round(scoredItems.reduce((sum, i) => sum + i.score, 0) / scoredItems.length);
        const winner = this.compareStack.find(i => i.score === bestScore);
        summaryEl.innerHTML = `
          <div class="compare-stack-summary-stats">
            <div class="compare-summary-stat">
              <span class="stat-value">${this.compareStack.length}</span>
              <span class="stat-label">Titles</span>
            </div>
            <div class="compare-summary-stat">
              <span class="stat-value">${avgScore}</span>
              <span class="stat-label">Avg Score</span>
            </div>
            <div class="compare-summary-stat winner">
              <span class="stat-value">${bestScore}</span>
              <span class="stat-label">Best Score</span>
            </div>
          </div>
          ${winner ? `
          <div class="compare-stack-winner">
            <span class="winner-badge">🏆 Winner</span>
            <span class="winner-title">${this.escapeHtml(winner.title)}</span>
          </div>
          ` : ''}
        `;
        summaryEl.classList.remove('hidden');
      } else if (this.compareStack.length > 0 && !allScored) {
        summaryEl.innerHTML = `
          <div class="compare-stack-hint">
            <span class="hint-icon">💡</span>
            Click "Score All" to compare these ${this.compareStack.length} titles
          </div>
        `;
        summaryEl.classList.remove('hidden');
      } else {
        summaryEl.classList.add('hidden');
      }
    }
    
    // Items
    itemsEl.innerHTML = this.compareStack.map((item, index) => {
      const isWinner = item.score !== null && item.score === bestScore && allScored && this.compareStack.length > 1;
      const grade = item.score !== null ? this.getGrade(item.score) : null;
      const patterns = this.detectPatterns(item.title);
      
      return `
        <div class="compare-stack-item ${isWinner ? 'winner' : ''}" data-index="${index}">
          <div class="compare-item-header">
            <span class="compare-item-number">#${index + 1}</span>
            ${isWinner ? '<span class="compare-item-winner-badge">🏆</span>' : ''}
            <button class="btn-remove-compare" data-title="${this.escapeHtml(item.title)}" title="Remove">✕</button>
          </div>
          <div class="compare-item-title">${this.escapeHtml(item.title)}</div>
          ${item.channel ? `<div class="compare-item-channel">${this.escapeHtml(item.channel)}</div>` : ''}
          <div class="compare-item-meta">
            <span class="compare-item-length">${item.title.length} chars</span>
            ${item.views ? `<span class="compare-item-views">${this.formatNumber(item.views)} views</span>` : ''}
          </div>
          <div class="compare-item-patterns">
            ${patterns.map(p => `<span class="pattern-badge ${p.type}">${p.label}</span>`).join('')}
          </div>
          <div class="compare-item-score-section">
            ${item.score !== null ? `
              <div class="compare-item-score">
                <span class="score-number">${item.score}</span>
                <span class="score-grade grade-${grade.toLowerCase().replace('+', '-plus')}">${grade}</span>
              </div>
              <div class="compare-item-score-bar">
                <div class="score-bar-fill ${item.score >= 80 ? 'excellent' : item.score >= 60 ? 'good' : item.score >= 40 ? 'fair' : 'low'}" 
                     style="width: ${item.score}%"></div>
              </div>
            ` : `
              <div class="compare-item-not-scored">Not scored yet</div>
            `}
          </div>
          <div class="compare-item-actions">
            <button class="btn-compare-use" data-title="${this.escapeHtml(item.title)}" title="Use in Scorer">✨ Use</button>
            <button class="btn-compare-save" data-title="${this.escapeHtml(item.title)}" title="Save to Swipe File">💾 Save</button>
            <button class="btn-compare-copy" data-title="${this.escapeHtml(item.title)}" title="Copy">📋</button>
          </div>
        </div>
      `;
    }).join('');
    
    // Add event listeners
    itemsEl.querySelectorAll('.btn-remove-compare').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.removeFromCompareStack(btn.dataset.title);
      });
    });
    
    itemsEl.querySelectorAll('.btn-compare-use').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.useCompareStackTitle(btn.dataset.title);
      });
    });
    
    itemsEl.querySelectorAll('.btn-compare-save').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.addToSwipeFile(btn.dataset.title, 'Compare Stack');
        this.toast('Saved to Swipe File!', 'success');
      });
    });
    
    itemsEl.querySelectorAll('.btn-compare-copy').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        navigator.clipboard.writeText(btn.dataset.title);
        this.toast('Copied!', 'success');
      });
    });
  }
  
  detectPatterns(title) {
    const patterns = [];
    const t = title.toLowerCase();
    
    if (/\d+/.test(title)) patterns.push({ label: '🔢 Numbers', type: 'number' });
    if (/\?/.test(title)) patterns.push({ label: '❓ Question', type: 'question' });
    if (/[\u{1F300}-\u{1F9FF}]/u.test(title)) patterns.push({ label: '😀 Emoji', type: 'emoji' });
    if (/how to|tutorial|guide/i.test(t)) patterns.push({ label: '📚 How-To', type: 'howto' });
    if (/\[.*\]|\(.*\)/.test(title)) patterns.push({ label: '[ ] Brackets', type: 'brackets' });
    if (/[A-Z]{3,}/.test(title)) patterns.push({ label: '🔠 CAPS', type: 'caps' });
    if (/vs\.?|versus/i.test(t)) patterns.push({ label: '⚔️ Vs', type: 'vs' });
    if (/secret|reveal|truth/i.test(t)) patterns.push({ label: '🔮 Secret', type: 'secret' });
    if (/\d+\s*(things?|ways?|tips?|reasons?|steps?)/i.test(t)) patterns.push({ label: '📋 Listicle', type: 'listicle' });
    
    return patterns.slice(0, 4); // Max 4 patterns
  }
  
  async scoreAllCompareStack() {
    if (this.compareStack.length === 0) return;
    
    const btn = document.getElementById('compare-stack-score-all');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> Scoring...';
    }
    
    try {
      // Score each title
      for (let i = 0; i < this.compareStack.length; i++) {
        const item = this.compareStack[i];
        if (item.score === null) {
          const res = await fetch('/api/score', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title: item.title })
          });
          const result = await res.json();
          if (!result.error) {
            this.compareStack[i].score = result.total || 0;
          }
        }
      }
      
      // Save and re-render
      this.saveCompareStack();
      this.renderCompareStackItems();
      
      this.toast('All titles scored!', 'success');
      
      // Achievement
      this.checkAchievement?.('compare_stack_scored');
      
    } catch (e) {
      console.error('Error scoring compare stack:', e);
      this.toast('Error scoring titles', 'error');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '✨ Score All';
      }
    }
  }
  
  useCompareStackTitle(title) {
    this.closeCompareStackModal();
    this.switchTab('scorer');
    
    const input = document.getElementById('title-input');
    if (input) {
      input.value = title;
      input.dispatchEvent(new Event('input'));
      
      setTimeout(() => {
        document.getElementById('score-btn')?.click();
      }, 100);
    }
  }
  
  useCompareStackBest() {
    const scoredItems = this.compareStack.filter(item => item.score !== null);
    if (scoredItems.length === 0) return;
    
    const bestScore = Math.max(...scoredItems.map(i => i.score));
    const winner = this.compareStack.find(i => i.score === bestScore);
    
    if (winner) {
      this.useCompareStackTitle(winner.title);
      this.toast('Using best title!', 'success');
    }
  }
  
  saveAllCompareStack() {
    if (this.compareStack.length === 0) return;
    
    let saved = 0;
    this.compareStack.forEach(item => {
      if (!this.isFavorite(item.title)) {
        this.addToSwipeFile(item.title, 'Compare Stack Batch');
        saved++;
      }
    });
    
    if (saved > 0) {
      this.toast(`Saved ${saved} titles to Swipe File!`, 'success');
    } else {
      this.toast('All titles already in Swipe File', 'info');
    }
  }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  window.analyzer = new TitleAnalyzer();
  
  // Check for first-time user and show onboarding
  if (!localStorage.getItem('yta_onboarded')) {
    initOnboarding();
  }
});

// Onboarding
function initOnboarding() {
  const modal = document.getElementById('onboarding-modal');
  const slides = modal.querySelectorAll('.onboarding-slide');
  const dots = modal.querySelectorAll('.dot');
  const nextBtn = document.getElementById('next-onboarding');
  const skipBtn = document.getElementById('skip-onboarding');
  
  let currentStep = 1;
  const totalSteps = slides.length;
  
  const showStep = (step) => {
    slides.forEach(s => s.classList.remove('active'));
    dots.forEach(d => d.classList.remove('active'));
    
    const currentSlide = modal.querySelector(`[data-step="${step}"]`);
    const currentDot = modal.querySelector(`.dot[data-step="${step}"]`);
    
    if (currentSlide) currentSlide.classList.add('active');
    if (currentDot) currentDot.classList.add('active');
    
    // Update button text
    nextBtn.textContent = step === totalSteps ? 'Get Started' : 'Next';
  };
  
  const closeOnboarding = () => {
    modal.classList.add('hidden');
    localStorage.setItem('yta_onboarded', 'true');
  };
  
  nextBtn.addEventListener('click', () => {
    if (currentStep === totalSteps) {
      closeOnboarding();
    } else {
      currentStep++;
      showStep(currentStep);
    }
  });
  
  skipBtn.addEventListener('click', closeOnboarding);
  
  dots.forEach(dot => {
    dot.addEventListener('click', () => {
      currentStep = parseInt(dot.dataset.step);
      showStep(currentStep);
    });
  });
  
  // Show modal
  modal.classList.remove('hidden');
}

// ============================================
// VIDEO TITLE GENERATOR
// ============================================

(function() {
  const urlInput = document.getElementById('video-url-input');
  const analyzeBtn = document.getElementById('analyze-video-btn');
  const videoInfoCard = document.getElementById('video-info-card');
  const analysisPanel = document.getElementById('content-analysis-panel');
  const titlesSection = document.getElementById('generated-titles-section');
  const emptyState = document.getElementById('generator-empty');
  const errorState = document.getElementById('generator-error');
  const toggleDetailsBtn = document.getElementById('toggle-analysis-details');
  const analysisDetails = document.getElementById('analysis-details');
  const filterPattern = document.getElementById('filter-pattern');
  const regenerateBtn = document.getElementById('regenerate-titles');
  const copyTopBtn = document.getElementById('copy-top-titles');
  const retryBtn = document.getElementById('retry-analysis');

  if (!urlInput || !analyzeBtn) return;

  let currentVideoId = null;
  let currentTranscriptData = null;
  let generatedTitles = [];

  // Extract video ID from URL
  function extractVideoId(url) {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
      /^([a-zA-Z0-9_-]{11})$/
    ];
    
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) return match[1];
    }
    return null;
  }

  // Format view count
  function formatViews(num) {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  }

  // Format date
  function formatDate(dateStr) {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now - date;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
    if (days < 365) return `${Math.floor(days / 30)} months ago`;
    return `${Math.floor(days / 365)} years ago`;
  }

  // Show loading state
  function setLoading(loading) {
    analyzeBtn.disabled = loading;
    const btnText = analyzeBtn.querySelector('.btn-text');
    const spinner = analyzeBtn.querySelector('.spinner');
    
    if (loading) {
      btnText.style.opacity = '0';
      spinner.classList.remove('hidden');
    } else {
      btnText.style.opacity = '1';
      spinner.classList.add('hidden');
    }
  }

  // Show error
  function showError(title, message) {
    emptyState.classList.add('hidden');
    videoInfoCard.classList.add('hidden');
    analysisPanel.classList.add('hidden');
    titlesSection.classList.add('hidden');
    
    document.getElementById('error-title').textContent = title;
    document.getElementById('error-message').textContent = message;
    errorState.classList.remove('hidden');
  }

  // Hide error
  function hideError() {
    errorState.classList.add('hidden');
  }

  // Score a title locally (simple version)
  async function scoreTitle(title) {
    try {
      const response = await fetch('/api/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title })
      });
      
      if (!response.ok) throw new Error('Score failed');
      return await response.json();
    } catch (e) {
      return { score: 50 };
    }
  }

  // Analyze video
  async function analyzeVideo() {
    const url = urlInput.value.trim();
    if (!url) {
      if (window.analyzer) window.analyzer.toast('Please enter a YouTube URL', 'error');
      return;
    }

    const videoId = extractVideoId(url);
    if (!videoId) {
      if (window.analyzer) window.analyzer.toast('Invalid YouTube URL', 'error');
      return;
    }

    currentVideoId = videoId;
    setLoading(true);
    hideError();
    emptyState.classList.add('hidden');

    try {
      // Fetch video info first
      const videoResponse = await fetch(`/api/video/${videoId}`);
      
      if (!videoResponse.ok) {
        throw new Error('Video not found');
      }
      
      const videoData = await videoResponse.json();
      
      // Display video info
      document.getElementById('video-thumbnail').src = videoData.thumbnail;
      document.getElementById('video-current-title').textContent = videoData.title;
      document.getElementById('video-channel').textContent = videoData.channelTitle;
      document.getElementById('video-views').textContent = formatViews(videoData.viewCount) + ' views';
      document.getElementById('video-date').textContent = formatDate(videoData.publishedAt);
      
      // Score current title
      const currentScore = await scoreTitle(videoData.title);
      const scoreEl = document.getElementById('current-title-score');
      scoreEl.textContent = currentScore.score;
      scoreEl.className = 'score-value ' + (currentScore.score >= 70 ? 'good' : currentScore.score >= 50 ? 'ok' : 'bad');
      
      videoInfoCard.classList.remove('hidden');

      // Fetch transcript
      const transcriptResponse = await fetch(`/api/transcript/${videoId}`);
      
      if (!transcriptResponse.ok) {
        const errorData = await transcriptResponse.json();
        throw new Error(errorData.error || 'Failed to fetch transcript');
      }
      
      currentTranscriptData = await transcriptResponse.json();
      const { analysis } = currentTranscriptData;

      // Display analysis summary
      document.getElementById('transcript-words').textContent = analysis.wordCount.toLocaleString();
      document.getElementById('transcript-duration').textContent = analysis.duration + ' min';
      document.getElementById('detected-topics-count').textContent = analysis.detectedTopics.length;
      document.getElementById('keywords-found').textContent = analysis.topKeywords.length;

      // Display detailed analysis
      displayAnalysisDetails(analysis);
      
      analysisPanel.classList.remove('hidden');

      // Generate titles
      await generateTitles(videoData.title, videoData.channelTitle);

    } catch (error) {
      console.error('Analysis error:', error);
      showError('Unable to analyze video', error.message || 'Please check the URL and try again.');
    } finally {
      setLoading(false);
    }
  }

  // Display analysis details
  function displayAnalysisDetails(analysis) {
    // Topics
    const topicsContainer = document.getElementById('detected-topics-list');
    if (analysis.detectedTopics.length > 0) {
      topicsContainer.innerHTML = analysis.detectedTopics.map(t => `
        <span class="topic-tag ${t.confidence > 0.6 ? 'high-confidence' : ''}">
          ${getTopicEmoji(t.topic)} ${t.topic}
          <span class="confidence">${Math.round(t.confidence * 100)}%</span>
        </span>
      `).join('');
    } else {
      topicsContainer.innerHTML = '<span class="topic-tag">General Content</span>';
    }

    // Keywords
    const keywordsContainer = document.getElementById('top-keywords-list');
    keywordsContainer.innerHTML = analysis.topKeywords.slice(0, 15).map(k => `
      <span class="keyword-tag">
        ${k.word}
        <span class="count">×${k.count}</span>
      </span>
    `).join('');

    // Phrases
    const phrasesContainer = document.getElementById('top-phrases-list');
    if (analysis.topPhrases.length > 0) {
      phrasesContainer.innerHTML = analysis.topPhrases.slice(0, 8).map(p => `
        <div class="phrase-item">"${p.phrase}" <span class="count">(×${p.count})</span></div>
      `).join('');
    } else {
      phrasesContainer.innerHTML = '<div class="phrase-item">No recurring phrases found</div>';
    }

    // Hooks
    const hooksSection = document.getElementById('hooks-section');
    const hooksContainer = document.getElementById('potential-hooks-list');
    if (analysis.hooks.length > 0) {
      hooksContainer.innerHTML = analysis.hooks.map(h => `
        <div class="hook-item">"${h}"</div>
      `).join('');
      hooksSection.style.display = 'block';
    } else {
      hooksSection.style.display = 'none';
    }

    // Emotional moments
    const emotionalSection = document.getElementById('emotional-section');
    const momentsContainer = document.getElementById('emotional-moments-list');
    if (analysis.emotionalMoments.length > 0) {
      momentsContainer.innerHTML = analysis.emotionalMoments.slice(0, 5).map(m => `
        <div class="moment-item">${m.trim().substring(0, 150)}${m.length > 150 ? '...' : ''}</div>
      `).join('');
      emotionalSection.style.display = 'block';
    } else {
      emotionalSection.style.display = 'none';
    }
  }

  // Get emoji for topic type
  function getTopicEmoji(topic) {
    const emojis = {
      howTo: '📚',
      story: '📖',
      review: '⭐',
      list: '📝',
      reaction: '😮',
      challenge: '💪',
      news: '📰',
      personal: '💭'
    };
    return emojis[topic] || '🎯';
  }

  // Generate titles from transcript
  async function generateTitles(videoTitle, channelName) {
    if (!currentTranscriptData) return;

    try {
      const response = await fetch('/api/generate-titles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videoId: currentVideoId,
          analysis: currentTranscriptData.analysis,
          videoTitle,
          channelName
        })
      });

      if (!response.ok) throw new Error('Generation failed');

      const data = await response.json();
      generatedTitles = data.suggestions;
      
      displayGeneratedTitles(generatedTitles);
      titlesSection.classList.remove('hidden');
      
      // Track achievement
      if (window.achievementTracker) {
        window.achievementTracker.trackGenerator();
      }

    } catch (error) {
      console.error('Title generation error:', error);
      if (window.analyzer) window.analyzer.toast('Failed to generate titles', 'error');
    }
  }

  // Display generated titles
  function displayGeneratedTitles(titles, filterBy = '') {
    const container = document.getElementById('generated-titles-list');
    
    let filtered = titles;
    if (filterBy) {
      filtered = titles.filter(t => t.pattern === filterBy);
    }

    if (filtered.length === 0) {
      container.innerHTML = '<div class="empty-state">No titles match this filter</div>';
      return;
    }

    container.innerHTML = filtered.map((title, idx) => {
      const isTopPick = idx < 3;
      const scoreClass = title.score >= 70 ? 'good' : title.score >= 50 ? 'ok' : 'bad';
      
      return `
        <div class="generated-title-card ${isTopPick ? 'top-pick' : ''}" data-idx="${idx}">
          <div class="title-rank">${idx + 1}</div>
          <div class="title-content">
            <p class="title-text" title="Click to use in Scorer">${escapeHtml(title.title)}</p>
            <div class="title-meta">
              <span class="title-pattern">${title.pattern}</span>
              <div class="title-keywords">
                ${title.keywords.slice(0, 3).map(k => `<span class="title-keyword">${k}</span>`).join('')}
              </div>
            </div>
          </div>
          <div class="title-score">
            <span class="score-number ${scoreClass}">${title.score}</span>
            <span class="score-label-small">score</span>
          </div>
          <div class="title-actions">
            <button class="title-action-btn save-title-btn" title="Save to Swipe File" data-title="${escapeHtml(title.title)}">⭐</button>
            <button class="title-action-btn copy-title-btn" title="Copy" data-title="${escapeHtml(title.title)}">📋</button>
          </div>
        </div>
      `;
    }).join('');

    // Add click handlers
    container.querySelectorAll('.title-text').forEach(el => {
      el.addEventListener('click', () => {
        const title = el.textContent;
        // Switch to scorer tab and fill in the title
        const titleInput = document.getElementById('title-input');
        if (titleInput) {
          titleInput.value = title;
          titleInput.dispatchEvent(new Event('input'));
        }
        // Switch tab
        document.querySelector('[data-tab="scorer"]').click();
        if (window.analyzer) window.analyzer.toast('Title added to Scorer!', 'success');
      });
    });

    container.querySelectorAll('.copy-title-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const title = btn.dataset.title;
        navigator.clipboard.writeText(title).then(() => {
          if (window.analyzer) window.analyzer.toast('Copied!', 'success');
        });
      });
    });

    container.querySelectorAll('.save-title-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const title = btn.dataset.title;
        // Save to swipe file (reuse existing function if available)
        if (window.analyzer && window.analyzer.addToSwipeFile) {
          window.analyzer.addToSwipeFile({
            title,
            source: 'Generator',
            timestamp: new Date().toISOString()
          });
          btn.classList.add('saved');
          if (window.analyzer) window.analyzer.toast('Saved to Swipe File!', 'success');
        } else {
          // Fallback: save to localStorage directly
          const swipeFile = JSON.parse(localStorage.getItem('yta_swipefile') || '[]');
          swipeFile.unshift({
            title,
            source: 'Generator',
            timestamp: new Date().toISOString()
          });
          localStorage.setItem('yta_swipefile', JSON.stringify(swipeFile));
          btn.classList.add('saved');
          if (window.analyzer) window.analyzer.toast('Saved to Swipe File!', 'success');
        }
      });
    });
  }

  // Escape HTML
  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // Event listeners
  analyzeBtn.addEventListener('click', analyzeVideo);

  urlInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      analyzeVideo();
    }
  });

  if (toggleDetailsBtn) {
    toggleDetailsBtn.addEventListener('click', () => {
      const isHidden = analysisDetails.classList.contains('hidden');
      analysisDetails.classList.toggle('hidden');
      toggleDetailsBtn.textContent = isHidden ? 'Hide Details' : 'Show Details';
    });
  }

  if (filterPattern) {
    filterPattern.addEventListener('change', () => {
      displayGeneratedTitles(generatedTitles, filterPattern.value);
    });
  }

  if (regenerateBtn) {
    regenerateBtn.addEventListener('click', async () => {
      if (currentTranscriptData) {
        regenerateBtn.disabled = true;
        regenerateBtn.textContent = '⏳ Generating...';
        await generateTitles(
          document.getElementById('video-current-title').textContent,
          document.getElementById('video-channel').textContent
        );
        regenerateBtn.disabled = false;
        regenerateBtn.textContent = '🔄 Regenerate';
      }
    });
  }

  if (copyTopBtn) {
    copyTopBtn.addEventListener('click', () => {
      const topTitles = generatedTitles.slice(0, 5).map(t => t.title).join('\n');
      navigator.clipboard.writeText(topTitles).then(() => {
        if (window.analyzer) window.analyzer.toast('Top 5 titles copied!', 'success');
      });
    });
  }

  if (retryBtn) {
    retryBtn.addEventListener('click', () => {
      hideError();
      emptyState.classList.remove('hidden');
      urlInput.focus();
    });
  }
})();

// Register Service Worker for PWA
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then((registration) => {
        console.log('SW registered:', registration.scope);
        
        // Check for updates
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              // New version available
              if (window.analyzer) {
                window.analyzer.toast('App update available! Refresh to update.', 'info');
              }
            }
          });
        });
      })
      .catch((error) => {
        console.log('SW registration failed:', error);
      });
  });
}

// PWA Install Prompt
let deferredPrompt;
const installBtn = document.getElementById('install-btn');

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  
  // Show install button
  if (installBtn) {
    installBtn.classList.remove('hidden');
  }
});

if (installBtn) {
  installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === 'accepted') {
      console.log('PWA installed');
      if (window.analyzer) {
        window.analyzer.toast('App installed! 🎉', 'success');
      }
    }
    
    deferredPrompt = null;
    installBtn.classList.add('hidden');
  });
}

// Hide install button if already installed
window.addEventListener('appinstalled', () => {
  if (installBtn) {
    installBtn.classList.add('hidden');
  }
  deferredPrompt = null;
});

// ============================================
// VIDEO TITLE OPTIMIZER (RESURRECTION ENGINE)
// ============================================

(function() {
  // DOM Elements
  const channelInput = document.getElementById('optimizer-channel-input');
  const searchBtn = document.getElementById('optimizer-search-btn');
  const progressSection = document.getElementById('optimizer-progress');
  const progressFill = document.getElementById('opt-progress-fill');
  const progressStatus = document.getElementById('opt-progress-status');
  const progressDetail = document.getElementById('opt-progress-detail');
  const resultsSection = document.getElementById('optimizer-results');
  const emptyState = document.getElementById('optimizer-empty');
  
  // Summary elements
  const channelThumb = document.getElementById('opt-channel-thumb');
  const channelName = document.getElementById('opt-channel-name');
  const channelStats = document.getElementById('opt-channel-stats');
  const videosScanned = document.getElementById('opt-videos-scanned');
  const underperformersCount = document.getElementById('opt-underperformers');
  const avgScore = document.getElementById('opt-avg-score');
  const potentialLift = document.getElementById('opt-potential-lift');
  
  // List elements
  const priorityList = document.getElementById('opt-priority-list');
  const videoList = document.getElementById('opt-video-list');
  const filteredCount = document.getElementById('opt-filtered-count');
  
  // Filter elements
  const filterScore = document.getElementById('opt-filter-score');
  const sortSelect = document.getElementById('opt-sort');
  const dateRange = document.getElementById('opt-date-range');
  const searchInput = document.getElementById('opt-search');
  
  // State
  let currentData = null;
  let displayedVideos = [];
  let expandedItems = new Set();
  
  // Initialize
  if (!searchBtn) return;
  
  searchBtn.addEventListener('click', scanChannel);
  channelInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') scanChannel();
  });
  
  // Filter/sort listeners
  if (filterScore) filterScore.addEventListener('change', applyFilters);
  if (sortSelect) sortSelect.addEventListener('change', applyFilters);
  if (dateRange) dateRange.addEventListener('change', applyFilters);
  if (searchInput) searchInput.addEventListener('input', debounce(applyFilters, 300));
  
  // Expand all button
  const expandAllBtn = document.getElementById('opt-expand-all');
  if (expandAllBtn) {
    expandAllBtn.addEventListener('click', () => {
      const items = document.querySelectorAll('.opt-priority-item');
      const allExpanded = expandedItems.size === items.length;
      
      if (allExpanded) {
        // Collapse all
        items.forEach(item => item.classList.remove('expanded'));
        expandedItems.clear();
        expandAllBtn.textContent = 'Expand All';
      } else {
        // Expand all
        items.forEach((item, i) => {
          item.classList.add('expanded');
          expandedItems.add(i);
        });
        expandAllBtn.textContent = 'Collapse All';
      }
    });
  }
  
  // Export report button
  const exportBtn = document.getElementById('opt-export-report');
  if (exportBtn) {
    exportBtn.addEventListener('click', exportReport);
  }
  
  // Scan channel function
  async function scanChannel() {
    const input = channelInput.value.trim();
    if (!input) {
      if (window.analyzer) window.analyzer.toast('Please enter a channel URL or name', 'error');
      return;
    }
    
    // Show progress
    emptyState.classList.add('hidden');
    resultsSection.classList.add('hidden');
    progressSection.classList.remove('hidden');
    progressFill.style.width = '0%';
    progressStatus.textContent = 'Resolving channel...';
    progressDetail.textContent = 'Finding channel information';
    
    try {
      // Animate progress
      let progress = 0;
      const progressInterval = setInterval(() => {
        progress = Math.min(progress + Math.random() * 15, 90);
        progressFill.style.width = progress + '%';
        
        if (progress > 30 && progress < 60) {
          progressStatus.textContent = 'Fetching videos...';
          progressDetail.textContent = 'Scanning video library';
        } else if (progress >= 60) {
          progressStatus.textContent = 'Analyzing titles...';
          progressDetail.textContent = 'Scoring and generating suggestions';
        }
      }, 500);
      
      // Fetch data
      const response = await fetch(`/api/optimizer/scan?channel=${encodeURIComponent(input)}&maxVideos=100`);
      
      clearInterval(progressInterval);
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to scan channel');
      }
      
      currentData = await response.json();
      
      // Complete progress
      progressFill.style.width = '100%';
      progressStatus.textContent = 'Complete!';
      progressDetail.textContent = `Found ${currentData.videos.length} videos`;
      
      // Track achievement
      if (window.achievementTracker) {
        window.achievementTracker.trackOptimizer();
      }
      
      // Display results after a brief delay
      setTimeout(() => {
        progressSection.classList.add('hidden');
        displayResults();
      }, 500);
      
    } catch (error) {
      progressSection.classList.add('hidden');
      emptyState.classList.remove('hidden');
      if (window.analyzer) window.analyzer.toast(error.message, 'error');
    }
  }
  
  // Display results
  function displayResults() {
    if (!currentData) return;
    
    const { channel, videos, summary } = currentData;
    
    // Update summary cards
    channelThumb.src = channel.thumbnail;
    channelThumb.alt = channel.title;
    channelName.textContent = channel.title;
    channelStats.textContent = `${formatNumber(channel.subscriberCount)} subscribers • ${formatNumber(channel.totalVideos)} videos`;
    videosScanned.textContent = summary.totalVideos;
    underperformersCount.textContent = summary.underperformers;
    avgScore.textContent = summary.avgScore;
    potentialLift.textContent = `+${summary.potentialLift}%`;
    
    // Show results
    resultsSection.classList.remove('hidden');
    
    // Display priority list (top 10 by potential)
    displayPriorityList(videos.slice(0, 10));
    
    // Apply filters and display full list
    applyFilters();
  }
  
  // Display priority list
  function displayPriorityList(videos) {
    if (!videos.length) {
      priorityList.innerHTML = '<div class="empty-state">All titles are performing well!</div>';
      return;
    }
    
    priorityList.innerHTML = videos.map((video, index) => {
      const scoreClass = getScoreClass(video.score);
      const isExpanded = expandedItems.has(index);
      
      return `
        <div class="opt-priority-item ${isExpanded ? 'expanded' : ''}" data-index="${index}">
          <div class="opt-priority-header">
            <div class="opt-rank ${index < 3 ? 'top-3' : ''}">${index + 1}</div>
            <div class="opt-title-section">
              <h4 class="opt-current-title">${escapeHtml(video.title)}</h4>
              <div class="opt-video-meta">
                <span>${formatNumber(video.viewCount)} views</span>
                <span>${formatDate(video.publishedAt)}</span>
              </div>
            </div>
            <div class="opt-score-badge ${scoreClass}">${video.score}</div>
            <div class="opt-potential">
              <span class="opt-potential-value">+${Math.min(video.suggestions[0]?.improvement || 0, 40)}pts</span>
              <span class="opt-potential-label">potential</span>
            </div>
            <button class="opt-expand-btn">▼</button>
          </div>
          <div class="opt-priority-details">
            <div class="opt-details-grid">
              <div class="opt-detail-section">
                <h4>⚠️ Issues Found</h4>
                <div class="opt-issues-list">
                  ${video.issues.length ? video.issues.map(issue => `
                    <div class="opt-issue">
                      <span class="opt-issue-icon">${issue.type === 'warning' ? '⚠️' : 'ℹ️'}</span>
                      <span>${issue.text}</span>
                    </div>
                  `).join('') : '<div class="opt-issue"><span>No critical issues found</span></div>'}
                </div>
              </div>
              <div class="opt-detail-section">
                <h4>✨ Suggested Improvements</h4>
                <div class="opt-suggestions-list">
                  ${video.suggestions.length ? video.suggestions.map(suggestion => `
                    <div class="opt-suggestion" data-title="${escapeHtml(suggestion.title)}">
                      <span class="opt-suggestion-title">${escapeHtml(suggestion.title)}</span>
                      <span class="opt-suggestion-score">+${suggestion.improvement}pts</span>
                      <div class="opt-suggestion-actions">
                        <button class="copy-suggestion" data-title="${escapeHtml(suggestion.title)}">📋</button>
                        <button class="score-suggestion" data-title="${escapeHtml(suggestion.title)}">✨</button>
                      </div>
                    </div>
                  `).join('') : '<div class="opt-suggestion"><span>Title is already well-optimized</span></div>'}
                </div>
              </div>
            </div>
            <div class="opt-video-actions">
              <a href="https://youtube.com/watch?v=${video.id}" target="_blank" class="btn secondary">▶️ Watch Video</a>
              <button class="btn secondary score-original" data-title="${escapeHtml(video.title)}">✨ Score in Scorer</button>
              <button class="btn secondary copy-original" data-title="${escapeHtml(video.title)}">📋 Copy Title</button>
            </div>
          </div>
        </div>
      `;
    }).join('');
    
    // Add event listeners
    priorityList.querySelectorAll('.opt-priority-header').forEach((header, index) => {
      header.addEventListener('click', (e) => {
        if (e.target.closest('.opt-expand-btn') || e.target.closest('button')) {
          const item = header.closest('.opt-priority-item');
          item.classList.toggle('expanded');
          if (item.classList.contains('expanded')) {
            expandedItems.add(index);
          } else {
            expandedItems.delete(index);
          }
        } else {
          const item = header.closest('.opt-priority-item');
          item.classList.toggle('expanded');
          if (item.classList.contains('expanded')) {
            expandedItems.add(index);
          } else {
            expandedItems.delete(index);
          }
        }
      });
    });
    
    // Copy buttons
    priorityList.querySelectorAll('.copy-suggestion, .copy-original').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const title = btn.dataset.title;
        navigator.clipboard.writeText(title).then(() => {
          if (window.analyzer) window.analyzer.toast('Copied!', 'success');
        });
      });
    });
    
    // Score buttons
    priorityList.querySelectorAll('.score-suggestion, .score-original').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const title = btn.dataset.title;
        const titleInput = document.getElementById('title-input');
        if (titleInput) {
          titleInput.value = title;
          titleInput.dispatchEvent(new Event('input'));
        }
        document.querySelector('[data-tab="scorer"]').click();
        if (window.analyzer) window.analyzer.toast('Title loaded in Scorer!', 'success');
      });
    });
  }
  
  // Apply filters and display video list
  function applyFilters() {
    if (!currentData) return;
    
    let videos = [...currentData.videos];
    
    // Filter by score
    const scoreFilter = filterScore?.value;
    if (scoreFilter) {
      const [min, max] = scoreFilter.split('-').map(Number);
      videos = videos.filter(v => v.score >= min && v.score <= max);
    }
    
    // Filter by date
    const days = parseInt(dateRange?.value);
    if (days) {
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - days);
      videos = videos.filter(v => new Date(v.publishedAt) >= cutoff);
    }
    
    // Filter by search
    const search = searchInput?.value.toLowerCase();
    if (search) {
      videos = videos.filter(v => v.title.toLowerCase().includes(search));
    }
    
    // Sort
    const sort = sortSelect?.value || 'potential';
    switch (sort) {
      case 'potential':
        videos.sort((a, b) => b.potential - a.potential);
        break;
      case 'score-asc':
        videos.sort((a, b) => a.score - b.score);
        break;
      case 'views':
        videos.sort((a, b) => b.viewCount - a.viewCount);
        break;
      case 'views-asc':
        videos.sort((a, b) => a.viewCount - b.viewCount);
        break;
      case 'date':
        videos.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
        break;
      case 'date-asc':
        videos.sort((a, b) => new Date(a.publishedAt) - new Date(b.publishedAt));
        break;
    }
    
    displayedVideos = videos;
    filteredCount.textContent = videos.length;
    displayVideoList(videos.slice(0, 50));
  }
  
  // Display video list
  function displayVideoList(videos) {
    if (!videos.length) {
      videoList.innerHTML = '<div class="empty-state">No videos match your filters</div>';
      return;
    }
    
    videoList.innerHTML = videos.map(video => {
      const scoreClass = getScoreClass(video.score);
      
      return `
        <div class="opt-video-item">
          <img src="${video.thumbnail}" alt="" class="opt-video-thumb">
          <div class="opt-video-info">
            <h4>${escapeHtml(video.title)}</h4>
            <div class="meta">${formatNumber(video.viewCount)} views • ${formatDate(video.publishedAt)}</div>
          </div>
          <div class="opt-video-score">
            <span class="score-value ${scoreClass}">${video.score}</span>
            <span class="score-label">${video.grade}</span>
          </div>
          <div class="opt-video-actions-mini">
            <button class="btn-small secondary score-video" data-title="${escapeHtml(video.title)}">✨</button>
            <button class="btn-small secondary copy-video" data-title="${escapeHtml(video.title)}">📋</button>
          </div>
        </div>
      `;
    }).join('');
    
    // Add event listeners
    videoList.querySelectorAll('.score-video').forEach(btn => {
      btn.addEventListener('click', () => {
        const title = btn.dataset.title;
        const titleInput = document.getElementById('title-input');
        if (titleInput) {
          titleInput.value = title;
          titleInput.dispatchEvent(new Event('input'));
        }
        document.querySelector('[data-tab="scorer"]').click();
      });
    });
    
    videoList.querySelectorAll('.copy-video').forEach(btn => {
      btn.addEventListener('click', () => {
        navigator.clipboard.writeText(btn.dataset.title).then(() => {
          if (window.analyzer) window.analyzer.toast('Copied!', 'success');
        });
      });
    });
  }
  
  // Export report
  function exportReport() {
    if (!currentData) return;
    
    const { channel, videos, summary } = currentData;
    
    let report = `# Title Audit Report: ${channel.title}\n\n`;
    report += `Generated: ${new Date().toLocaleString()}\n\n`;
    report += `## Channel Summary\n`;
    report += `- Subscribers: ${formatNumber(channel.subscriberCount)}\n`;
    report += `- Total Videos: ${formatNumber(channel.totalVideos)}\n`;
    report += `- Videos Scanned: ${summary.totalVideos}\n\n`;
    report += `## Title Analysis\n`;
    report += `- Average Score: ${summary.avgScore}/100\n`;
    report += `- Titles Needing Optimization: ${summary.underperformers}\n`;
    report += `- Estimated CTR Lift Potential: +${summary.potentialLift}%\n\n`;
    report += `### Score Distribution\n`;
    report += `- Critical (0-40): ${summary.scoreDistribution.critical}\n`;
    report += `- Needs Work (41-60): ${summary.scoreDistribution.needsWork}\n`;
    report += `- Okay (61-75): ${summary.scoreDistribution.okay}\n`;
    report += `- Good (76+): ${summary.scoreDistribution.good}\n\n`;
    report += `## Priority Fixes\n\n`;
    
    videos.slice(0, 20).forEach((video, i) => {
      report += `### ${i + 1}. ${video.title}\n`;
      report += `- Score: ${video.score}/100 (${video.grade})\n`;
      report += `- Views: ${formatNumber(video.viewCount)}\n`;
      report += `- Published: ${formatDate(video.publishedAt)}\n`;
      if (video.issues.length) {
        report += `- Issues: ${video.issues.map(i => i.text).join('; ')}\n`;
      }
      if (video.suggestions.length) {
        report += `- Suggested Titles:\n`;
        video.suggestions.forEach(s => {
          report += `  - "${s.title}" (+${s.improvement}pts)\n`;
        });
      }
      report += `\n`;
    });
    
    // Download
    const blob = new Blob([report], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `title-audit-${channel.title.replace(/[^a-z0-9]/gi, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
    
    if (window.analyzer) window.analyzer.toast('Report exported!', 'success');
  }
  
  // Helper functions
  function getScoreClass(score) {
    if (score < 40) return 'critical';
    if (score < 60) return 'warning';
    if (score < 75) return 'okay';
    return 'good';
  }
  
  function formatNumber(num) {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  }
  
  function formatDate(dateStr) {
    const date = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
    return `${Math.floor(diffDays / 365)} years ago`;
  }
  
  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
  
  function debounce(fn, delay) {
    let timeout;
    return (...args) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => fn(...args), delay);
    };
  }
})();

// ============================================
// CONTENT BRIEF GENERATOR
// ============================================

(function() {
  // DOM Elements
  const briefToggle = document.getElementById('brief-toggle');
  const briefContent = document.getElementById('brief-content');
  const briefTitle = document.getElementById('brief-title');
  const briefContentType = document.getElementById('brief-content-type');
  const generateBtn = document.getElementById('generate-brief');
  const briefResults = document.getElementById('brief-results');
  
  // Result elements
  const resultTitle = document.getElementById('brief-result-title');
  const detectedType = document.getElementById('brief-detected-type');
  const promisesList = document.getElementById('brief-promises');
  const hooksList = document.getElementById('brief-hooks');
  const structureCard = document.getElementById('brief-structure');
  const keyPointsList = document.getElementById('brief-key-points');
  const retentionGrid = document.getElementById('brief-retention');
  const lengthCard = document.getElementById('brief-length');
  const thumbnailCard = document.getElementById('brief-thumbnail');
  const audienceCard = document.getElementById('brief-audience');
  const ctaList = document.getElementById('brief-ctas');
  const pitfallsList = document.getElementById('brief-pitfalls');
  
  // Export buttons
  const copyMdBtn = document.getElementById('brief-copy-md');
  const downloadBtn = document.getElementById('brief-download');
  
  // State
  let currentBrief = null;
  
  // Initialize
  if (briefToggle) {
    // Toggle collapse/expand
    briefToggle.addEventListener('click', () => {
      briefToggle.classList.toggle('collapsed');
      if (briefContent) {
        briefContent.classList.toggle('collapsed');
      }
    });
  }
  
  // Generate button
  if (generateBtn) {
    generateBtn.addEventListener('click', generateBrief);
  }
  
  // Copy Markdown
  if (copyMdBtn) {
    copyMdBtn.addEventListener('click', copyBriefAsMarkdown);
  }
  
  // Download
  if (downloadBtn) {
    downloadBtn.addEventListener('click', downloadBrief);
  }
  
  // Allow pressing Enter in the title input
  if (briefTitle) {
    briefTitle.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        generateBrief();
      }
    });
  }
  
  // Listen for scored titles to populate the brief input
  document.addEventListener('titleScored', (e) => {
    if (e.detail && e.detail.title && briefTitle) {
      // Don't auto-fill, but show a "Use in Brief" button
      addUseInBriefButton(e.detail.title);
    }
  });
  
  // Add "Use in Brief" button to score results
  function addUseInBriefButton(title) {
    const scoreActions = document.querySelector('.score-actions') || 
                         document.querySelector('#score-results .grade-actions');
    
    if (scoreActions && !document.getElementById('use-in-brief-btn')) {
      const btn = document.createElement('button');
      btn.id = 'use-in-brief-btn';
      btn.className = 'btn secondary';
      btn.innerHTML = '📋 Use in Brief';
      btn.title = 'Generate a content brief for this title';
      btn.addEventListener('click', () => {
        if (briefTitle) {
          briefTitle.value = title;
          // Scroll to brief section
          const briefSection = document.querySelector('.content-brief-section');
          if (briefSection) {
            briefSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
            // Ensure content is expanded
            if (briefToggle && briefToggle.classList.contains('collapsed')) {
              briefToggle.click();
            }
            // Auto-generate
            setTimeout(() => generateBrief(), 300);
          }
        }
      });
      scoreActions.appendChild(btn);
    }
  }
  
  // Generate content brief
  async function generateBrief() {
    const title = briefTitle?.value?.trim();
    
    if (!title || title.length < 3) {
      if (window.analyzer) window.analyzer.toast('Please enter a title (at least 3 characters)', 'error');
      return;
    }
    
    // Show loading
    if (generateBtn) {
      generateBtn.disabled = true;
      generateBtn.querySelector('.btn-text').textContent = 'Generating...';
      generateBtn.querySelector('.spinner')?.classList.remove('hidden');
    }
    
    try {
      const response = await fetch('/api/content-brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          contentType: briefContentType?.value || 'auto'
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to generate brief');
      }
      
      const brief = await response.json();
      currentBrief = brief;
      
      displayBrief(brief);
      briefResults?.classList.remove('hidden');
      
      if (window.analyzer) window.analyzer.toast('Content brief generated!', 'success');
      
    } catch (error) {
      console.error('Brief generation error:', error);
      if (window.analyzer) window.analyzer.toast('Failed to generate brief', 'error');
    } finally {
      if (generateBtn) {
        generateBtn.disabled = false;
        generateBtn.querySelector('.btn-text').textContent = '📋 Generate Brief';
        generateBtn.querySelector('.spinner')?.classList.add('hidden');
      }
    }
  }
  
  // Display the brief
  function displayBrief(brief) {
    // Header
    if (resultTitle) resultTitle.textContent = `"${brief.title}"`;
    if (detectedType) {
      const typeEmoji = getTypeEmoji(brief.contentType);
      detectedType.textContent = `${typeEmoji} ${formatContentType(brief.contentType)}`;
    }
    
    // Promises
    if (promisesList) {
      if (brief.promises && brief.promises.length > 0) {
        promisesList.innerHTML = brief.promises.map(p => `
          <div class="promise-item ${p.importance}">
            <span class="promise-icon">${getPromiseIcon(p.type)}</span>
            <div class="promise-content">
              <div class="promise-text">${escapeHtml(p.text)}</div>
              <div class="promise-type">${p.importance === 'critical' ? '⚠️ Critical' : '📌 Important'} • ${formatPromiseType(p.type)}</div>
            </div>
          </div>
        `).join('');
      } else {
        promisesList.innerHTML = '<div class="empty-note">No explicit promises detected in title</div>';
      }
    }
    
    // Hooks
    if (hooksList) {
      hooksList.innerHTML = brief.hooks.map(h => `
        <div class="hook-item">
          <span class="hook-timing">${h.timing}</span>
          <span class="hook-text">${escapeHtml(h.text)}</span>
        </div>
      `).join('');
    }
    
    // Structure
    if (structureCard && brief.structure) {
      structureCard.innerHTML = `
        <div class="structure-name">${brief.structure.name}</div>
        <div class="structure-sections">
          ${brief.structure.sections.map((s, i) => `
            <span class="structure-section-item">${escapeHtml(s)}</span>
            ${i < brief.structure.sections.length - 1 ? '<span class="structure-arrow">→</span>' : ''}
          `).join('')}
        </div>
        <div class="structure-pacing"><strong>Pacing:</strong> ${brief.structure.pacing}</div>
      `;
    }
    
    // Key Points
    if (keyPointsList) {
      keyPointsList.innerHTML = brief.keyPoints.map((p, i) => `
        <div class="point-item ${p.priority ? 'priority-' + p.priority : ''}">
          <div class="point-checkbox" data-index="${i}"></div>
          <div class="point-content">
            <div class="point-text">${escapeHtml(p.point)}</div>
            ${p.note ? `<div class="point-note">${escapeHtml(p.note)}</div>` : ''}
          </div>
        </div>
      `).join('');
      
      // Add click handlers for checkboxes
      keyPointsList.querySelectorAll('.point-checkbox').forEach(cb => {
        cb.addEventListener('click', () => {
          cb.classList.toggle('checked');
        });
      });
    }
    
    // Retention Hooks
    if (retentionGrid) {
      retentionGrid.innerHTML = brief.retentionHooks.map(r => `
        <div class="retention-card">
          <div class="retention-type">${r.type.replace(/-/g, ' ')}</div>
          <div class="retention-timing">${r.timing}</div>
          <div class="retention-examples">
            ${r.examples.map(ex => `<div class="retention-example">${escapeHtml(ex)}</div>`).join('')}
          </div>
        </div>
      `).join('');
    }
    
    // Length
    if (lengthCard && brief.suggestedLength) {
      const len = brief.suggestedLength;
      const optimalStart = ((len.min / len.max) * 100);
      const optimalEnd = ((len.optimal / len.max) * 100);
      
      lengthCard.innerHTML = `
        <div class="length-visual">
          <div class="length-bar">
            <div class="length-optimal-zone" style="left: ${optimalStart}%; width: ${optimalEnd - optimalStart + 20}%"></div>
            <span class="length-marker" style="left: ${optimalStart}%">${len.min}m</span>
            <span class="length-marker" style="left: ${optimalEnd}%">${len.optimal}m</span>
            <span class="length-marker" style="left: 95%">${len.max}m</span>
          </div>
        </div>
        <div class="length-numbers">
          <div class="length-number">
            <span class="length-number-label">Min:</span>
            <span class="length-number-value">${len.min} min</span>
          </div>
          <div class="length-number">
            <span class="length-number-label">Optimal:</span>
            <span class="length-number-value">${len.optimal} min</span>
          </div>
          <div class="length-number">
            <span class="length-number-label">Max:</span>
            <span class="length-number-value">${len.max} min</span>
          </div>
        </div>
        <div class="length-note">${len.note}</div>
      `;
    }
    
    // Thumbnail
    if (thumbnailCard && brief.thumbnailDirection) {
      const td = brief.thumbnailDirection;
      thumbnailCard.innerHTML = `
        <div class="thumbnail-elements">
          ${td.elements.map(el => `<span class="thumbnail-element">${escapeHtml(el)}</span>`).join('')}
        </div>
        <div class="thumbnail-tips">
          <div class="thumbnail-tip"><strong>Text:</strong> ${td.textSuggestion}</div>
          <div class="thumbnail-tip"><strong>Colors:</strong> ${td.colorTip}</div>
          <div class="thumbnail-tip"><strong>Face:</strong> ${td.faceTip}</div>
        </div>
      `;
    }
    
    // Audience
    if (audienceCard && brief.audienceExpectation) {
      const ae = brief.audienceExpectation;
      audienceCard.innerHTML = `
        <div class="audience-field">
          <span class="audience-label">Mindset</span>
          <span class="audience-value">${ae.mindset}</span>
        </div>
        <div class="audience-field">
          <span class="audience-label">Patience</span>
          <span class="audience-value">${ae.patience}</span>
        </div>
        <div class="audience-field">
          <span class="audience-label">Expertise Level</span>
          <span class="audience-value">${ae.expertise || 'Mixed'}</span>
        </div>
        <div class="audience-field audience-wants">
          <span class="audience-label">What They Want</span>
          <div class="audience-wants-list">
            ${ae.wants.map(w => `<span class="want-tag">${escapeHtml(w)}</span>`).join('')}
          </div>
        </div>
      `;
    }
    
    // CTAs
    if (ctaList) {
      ctaList.innerHTML = brief.ctaIdeas.map(cta => `
        <div class="cta-item" title="Click to copy">${escapeHtml(cta)}</div>
      `).join('');
      
      // Add click to copy
      ctaList.querySelectorAll('.cta-item').forEach(item => {
        item.addEventListener('click', () => {
          navigator.clipboard.writeText(item.textContent).then(() => {
            if (window.analyzer) window.analyzer.toast('CTA copied!', 'success');
          });
        });
      });
    }
    
    // Pitfalls
    if (pitfallsList) {
      pitfallsList.innerHTML = brief.pitfalls.map(p => `
        <div class="pitfall-item">
          <div class="pitfall-trap">⚠️ ${escapeHtml(p.trap)}</div>
          <div class="pitfall-desc">${escapeHtml(p.description)}</div>
          <div class="pitfall-prevention"><strong>Prevention:</strong> ${escapeHtml(p.prevention)}</div>
        </div>
      `).join('');
    }
  }
  
  // Copy as Markdown
  function copyBriefAsMarkdown() {
    if (!currentBrief) return;
    
    const b = currentBrief;
    let md = `# Content Brief: ${b.title}\n\n`;
    md += `**Content Type:** ${formatContentType(b.contentType)}\n\n`;
    md += `---\n\n`;
    
    // Promises
    if (b.promises.length > 0) {
      md += `## ⚡ Title Promises (Must Deliver!)\n\n`;
      b.promises.forEach(p => {
        md += `- **${p.importance.toUpperCase()}**: ${p.text}\n`;
      });
      md += `\n`;
    }
    
    // Hooks
    md += `## 🎣 Opening Hook Suggestions\n\n`;
    b.hooks.forEach(h => {
      md += `- **[${h.timing}]** ${h.text}\n`;
    });
    md += `\n`;
    
    // Structure
    md += `## 🏗️ Recommended Structure: ${b.structure.name}\n\n`;
    b.structure.sections.forEach((s, i) => {
      md += `${i + 1}. ${s}\n`;
    });
    md += `\n**Pacing:** ${b.structure.pacing}\n\n`;
    
    // Key Points
    md += `## 📝 Key Points to Cover\n\n`;
    b.keyPoints.forEach(p => {
      md += `- [ ] **${p.point}**`;
      if (p.note) md += ` — ${p.note}`;
      md += `\n`;
    });
    md += `\n`;
    
    // Length
    md += `## ⏱️ Suggested Video Length\n\n`;
    md += `- **Minimum:** ${b.suggestedLength.min} min\n`;
    md += `- **Optimal:** ${b.suggestedLength.optimal} min\n`;
    md += `- **Maximum:** ${b.suggestedLength.max} min\n`;
    md += `- **Note:** ${b.suggestedLength.note}\n\n`;
    
    // Thumbnail
    md += `## 🖼️ Thumbnail Direction\n\n`;
    b.thumbnailDirection.elements.forEach(el => {
      md += `- ✓ ${el}\n`;
    });
    md += `\n**Text:** ${b.thumbnailDirection.textSuggestion}\n`;
    md += `**Colors:** ${b.thumbnailDirection.colorTip}\n`;
    md += `**Face:** ${b.thumbnailDirection.faceTip}\n\n`;
    
    // Audience
    md += `## 👥 Audience Expectations\n\n`;
    md += `- **Mindset:** ${b.audienceExpectation.mindset}\n`;
    md += `- **Patience:** ${b.audienceExpectation.patience}\n`;
    md += `- **Expertise:** ${b.audienceExpectation.expertise || 'Mixed'}\n`;
    md += `- **They want:** ${b.audienceExpectation.wants.join(', ')}\n\n`;
    
    // Retention
    md += `## 📈 Retention Hooks\n\n`;
    b.retentionHooks.forEach(r => {
      md += `### ${r.type.replace(/-/g, ' ')} (${r.timing})\n`;
      r.examples.forEach(ex => {
        md += `- ${ex}\n`;
      });
      md += `\n`;
    });
    
    // CTAs
    md += `## 📢 Call-to-Action Ideas\n\n`;
    b.ctaIdeas.forEach(cta => {
      md += `- "${cta}"\n`;
    });
    md += `\n`;
    
    // Pitfalls
    md += `## ⚠️ Pitfalls to Avoid\n\n`;
    b.pitfalls.forEach(p => {
      md += `### ${p.trap}\n`;
      md += `${p.description}\n\n`;
      md += `**Prevention:** ${p.prevention}\n\n`;
    });
    
    md += `---\n*Generated by YouTube Title Analyzer*\n`;
    
    navigator.clipboard.writeText(md).then(() => {
      if (window.analyzer) window.analyzer.toast('Brief copied as Markdown!', 'success');
    });
  }
  
  // Download brief
  function downloadBrief() {
    if (!currentBrief) return;
    
    const b = currentBrief;
    let text = `CONTENT BRIEF: ${b.title}\n`;
    text += `${'='.repeat(50)}\n\n`;
    text += `Content Type: ${formatContentType(b.contentType)}\n\n`;
    
    // Promises
    if (b.promises.length > 0) {
      text += `TITLE PROMISES (MUST DELIVER!)\n${'-'.repeat(30)}\n`;
      b.promises.forEach(p => {
        text += `[${p.importance.toUpperCase()}] ${p.text}\n`;
      });
      text += `\n`;
    }
    
    // Hooks
    text += `OPENING HOOK SUGGESTIONS\n${'-'.repeat(30)}\n`;
    b.hooks.forEach(h => {
      text += `[${h.timing}] ${h.text}\n`;
    });
    text += `\n`;
    
    // Structure
    text += `RECOMMENDED STRUCTURE: ${b.structure.name}\n${'-'.repeat(30)}\n`;
    b.structure.sections.forEach((s, i) => {
      text += `${i + 1}. ${s}\n`;
    });
    text += `\nPacing: ${b.structure.pacing}\n\n`;
    
    // Key Points
    text += `KEY POINTS TO COVER\n${'-'.repeat(30)}\n`;
    b.keyPoints.forEach(p => {
      text += `[ ] ${p.point}`;
      if (p.note) text += ` — ${p.note}`;
      text += `\n`;
    });
    text += `\n`;
    
    // Length
    text += `SUGGESTED VIDEO LENGTH\n${'-'.repeat(30)}\n`;
    text += `Min: ${b.suggestedLength.min} min | Optimal: ${b.suggestedLength.optimal} min | Max: ${b.suggestedLength.max} min\n`;
    text += `Note: ${b.suggestedLength.note}\n\n`;
    
    // Thumbnail
    text += `THUMBNAIL DIRECTION\n${'-'.repeat(30)}\n`;
    b.thumbnailDirection.elements.forEach(el => {
      text += `✓ ${el}\n`;
    });
    text += `\nText: ${b.thumbnailDirection.textSuggestion}\n`;
    text += `Colors: ${b.thumbnailDirection.colorTip}\n`;
    text += `Face: ${b.thumbnailDirection.faceTip}\n\n`;
    
    // Pitfalls
    text += `PITFALLS TO AVOID\n${'-'.repeat(30)}\n`;
    b.pitfalls.forEach(p => {
      text += `! ${p.trap}: ${p.description}\n`;
      text += `  Prevention: ${p.prevention}\n\n`;
    });
    
    // Download
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `content-brief-${b.title.substring(0, 30).replace(/[^a-z0-9]/gi, '-')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    
    if (window.analyzer) window.analyzer.toast('Brief downloaded!', 'success');
  }
  
  // Helper functions
  function getTypeEmoji(type) {
    const emojis = {
      tutorial: '📚', review: '⭐', listicle: '📝', comparison: '⚖️',
      story: '📖', challenge: '🏆', explainer: '💡', news: '📰',
      entertainment: '🎭', gaming: '🎮', reaction: '😱', general: '📺'
    };
    return emojis[type] || '📺';
  }
  
  function formatContentType(type) {
    const names = {
      tutorial: 'Tutorial/How-to', review: 'Review', listicle: 'Listicle',
      comparison: 'Comparison', story: 'Story/Vlog', challenge: 'Challenge',
      explainer: 'Explainer/Essay', news: 'News/Update', entertainment: 'Entertainment',
      gaming: 'Gaming', reaction: 'Reaction', general: 'General'
    };
    return names[type] || type;
  }
  
  function getPromiseIcon(type) {
    const icons = {
      quantity: '🔢', time: '⏱️', transformation: '✨', exclusive: '🤫',
      accessibility: '👶', financial: '💰', comparison: '⚖️', answer: '❓',
      authenticity: '💯', comprehensiveness: '📚'
    };
    return icons[type] || '📌';
  }
  
  function formatPromiseType(type) {
    const names = {
      quantity: 'Quantity Promise', time: 'Time Promise', transformation: 'Transformation',
      exclusive: 'Exclusive Info', accessibility: 'Accessibility', financial: 'Financial Claim',
      comparison: 'Comparison', answer: 'Question Answer', authenticity: 'Authenticity',
      comprehensiveness: 'Comprehensiveness'
    };
    return names[type] || type;
  }
  
  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
  
  // Command Palette integration
  if (window.commandPaletteCommands) {
    window.commandPaletteCommands.push({
      id: 'generate-content-brief',
      name: 'Generate Content Brief',
      shortcut: '',
      category: 'Quick Tools',
      action: () => {
        const briefSection = document.querySelector('.content-brief-section');
        if (briefSection) {
          document.querySelector('[data-tab="scorer"]')?.click();
          setTimeout(() => {
            briefSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
            if (briefToggle && briefToggle.classList.contains('collapsed')) {
              briefToggle.click();
            }
            briefTitle?.focus();
          }, 100);
        }
      }
    });
  }
})();

// ============================================
// FLOATING QUICK SCORE WIDGET
// ============================================
(function() {
  const widget = document.getElementById('quick-score-widget');
  const toggleBtn = document.getElementById('quick-score-toggle');
  const closeBtn = document.getElementById('quick-score-close');
  const input = document.getElementById('quick-score-input');
  const resultDiv = document.getElementById('quick-score-result');
  const scoreValue = document.getElementById('quick-score-value');
  const scoreGrade = document.getElementById('quick-score-grade');
  const scoreBars = document.getElementById('quick-score-bars');
  const scoreVerdict = document.getElementById('quick-score-verdict');
  const fullBtn = document.getElementById('quick-score-full');
  const saveBtn = document.getElementById('quick-score-save');
  const copyBtn = document.getElementById('quick-score-copy');
  
  if (!widget || !toggleBtn) return;
  
  let debounceTimer = null;
  let currentScore = null;
  
  // Toggle widget
  function toggleWidget(expand) {
    if (expand === undefined) {
      expand = widget.classList.contains('collapsed');
    }
    
    widget.classList.toggle('collapsed', !expand);
    widget.classList.toggle('expanded', expand);
    
    if (expand) {
      setTimeout(() => input?.focus(), 100);
    }
  }
  
  toggleBtn.addEventListener('click', () => toggleWidget(true));
  closeBtn.addEventListener('click', () => toggleWidget(false));
  
  // Keyboard shortcut: Cmd+Shift+S or Ctrl+Shift+S
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 's') {
      e.preventDefault();
      toggleWidget();
      if (widget.classList.contains('expanded')) {
        input?.focus();
      }
    }
    
    // Escape to close
    if (e.key === 'Escape' && widget.classList.contains('expanded')) {
      toggleWidget(false);
    }
  });
  
  // Quick scoring function (simplified version of main scorer)
  function quickScoreTitle(title) {
    if (!title || title.trim().length < 3) {
      return null;
    }
    
    title = title.trim();
    const lower = title.toLowerCase();
    let score = 50; // Base score
    const breakdown = {
      length: 0,
      hooks: 0,
      clarity: 0,
      power: 0
    };
    
    // Length scoring (0-25)
    const len = title.length;
    if (len >= 40 && len <= 60) {
      breakdown.length = 25;
    } else if (len >= 30 && len <= 70) {
      breakdown.length = 20;
    } else if (len >= 20 && len <= 80) {
      breakdown.length = 15;
    } else if (len < 20) {
      breakdown.length = 10;
    } else {
      breakdown.length = 8;
    }
    
    // Hooks & patterns (0-25)
    const hookPatterns = [
      /^how to/i, /^why/i, /^what/i, /\d+ (ways|tips|tricks|things|reasons|secrets|steps)/i,
      /\?$/, /^the (truth|secret|real|ultimate)/i, /you (need|must|should|won't believe)/i,
      /\b(revealed|exposed|shocking|amazing|incredible)\b/i, /\b(finally|just|now)\b/i,
      /\b(vs|versus|compared)\b/i, /\b(best|worst|top|most)\b/i
    ];
    let hookMatches = hookPatterns.filter(p => p.test(lower)).length;
    breakdown.hooks = Math.min(25, hookMatches * 6);
    
    // Clarity (0-25)
    const words = title.split(/\s+/).filter(w => w.length > 0);
    const wordCount = words.length;
    const avgWordLen = words.reduce((s, w) => s + w.replace(/[^\w]/g, '').length, 0) / wordCount;
    
    if (wordCount >= 5 && wordCount <= 12 && avgWordLen <= 6) {
      breakdown.clarity = 25;
    } else if (wordCount >= 4 && wordCount <= 15 && avgWordLen <= 7) {
      breakdown.clarity = 20;
    } else if (wordCount >= 3 && wordCount <= 18) {
      breakdown.clarity = 15;
    } else {
      breakdown.clarity = 10;
    }
    
    // Power elements (0-25)
    let powerScore = 0;
    
    // Numbers
    if (/\d/.test(title)) powerScore += 5;
    
    // Emoji
    if (/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(title)) powerScore += 4;
    
    // Brackets
    if (/[\[\(].*[\]\)]/.test(title)) powerScore += 4;
    
    // Power words
    const powerWords = ['free', 'new', 'secret', 'proven', 'easy', 'fast', 'simple', 'instant', 'now', 'ultimate', 'complete', 'essential', 'exclusive', 'limited'];
    if (powerWords.some(w => lower.includes(w))) powerScore += 5;
    
    // Capitalization (some is good)
    const capsWords = title.match(/[A-Z]{2,}/g);
    if (capsWords && capsWords.length >= 1 && capsWords.length <= 2) powerScore += 3;
    
    // Question mark
    if (title.includes('?')) powerScore += 4;
    
    breakdown.power = Math.min(25, powerScore);
    
    // Calculate total
    score = breakdown.length + breakdown.hooks + breakdown.clarity + breakdown.power;
    
    // Determine grade
    let grade, gradeClass, verdict;
    if (score >= 90) {
      grade = 'A+'; gradeClass = 'grade-a-plus'; verdict = '🔥 Excellent! Ready to publish';
    } else if (score >= 80) {
      grade = 'A'; gradeClass = 'grade-a'; verdict = '✨ Great title, strong potential';
    } else if (score >= 70) {
      grade = 'B'; gradeClass = 'grade-b'; verdict = '👍 Good, could use a tweak';
    } else if (score >= 60) {
      grade = 'C'; gradeClass = 'grade-c'; verdict = '⚠️ Needs improvement';
    } else if (score >= 50) {
      grade = 'D'; gradeClass = 'grade-d'; verdict = '🔧 Weak, consider rewriting';
    } else {
      grade = 'F'; gradeClass = 'grade-f'; verdict = '❌ Needs significant work';
    }
    
    return { score, grade, gradeClass, verdict, breakdown };
  }
  
  // Render score result
  function renderQuickScore(result) {
    if (!result) {
      resultDiv?.classList.add('hidden');
      return;
    }
    
    currentScore = result;
    
    // Show result
    resultDiv?.classList.remove('hidden');
    
    // Update score value and grade
    if (scoreValue) scoreValue.textContent = result.score;
    if (scoreGrade) {
      scoreGrade.textContent = result.grade;
      scoreGrade.className = 'quick-score-grade ' + result.gradeClass;
    }
    
    // Render breakdown bars
    if (scoreBars) {
      const bars = [
        { label: 'Length', value: result.breakdown.length, max: 25 },
        { label: 'Hooks', value: result.breakdown.hooks, max: 25 },
        { label: 'Clarity', value: result.breakdown.clarity, max: 25 },
        { label: 'Power', value: result.breakdown.power, max: 25 }
      ];
      
      scoreBars.innerHTML = bars.map(bar => {
        const pct = Math.round((bar.value / bar.max) * 100);
        const barClass = pct >= 70 ? 'bar-good' : pct >= 50 ? 'bar-okay' : 'bar-bad';
        return `
          <div class="quick-bar-row">
            <span class="quick-bar-label">${bar.label}</span>
            <div class="quick-bar-track">
              <div class="quick-bar-fill ${barClass}" style="width: ${pct}%"></div>
            </div>
            <span class="quick-bar-value">${bar.value}</span>
          </div>
        `;
      }).join('');
    }
    
    // Update verdict
    if (scoreVerdict) scoreVerdict.textContent = result.verdict;
  }
  
  // Input handler with debounce
  input?.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      const title = input.value.trim();
      if (title.length >= 3) {
        const result = quickScoreTitle(title);
        renderQuickScore(result);
      } else {
        resultDiv?.classList.add('hidden');
        currentScore = null;
      }
    }, 300);
  });
  
  // Enter to score immediately
  input?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && input.value.trim().length >= 3) {
      clearTimeout(debounceTimer);
      const result = quickScoreTitle(input.value.trim());
      renderQuickScore(result);
    }
  });
  
  // Full analysis button
  fullBtn?.addEventListener('click', () => {
    const title = input?.value.trim();
    if (!title) return;
    
    // Switch to scorer tab and fill in title
    const scorerTab = document.querySelector('[data-tab="scorer"]');
    const scorerInput = document.getElementById('title-input');
    
    if (scorerTab) scorerTab.click();
    
    setTimeout(() => {
      if (scorerInput) {
        scorerInput.value = title;
        scorerInput.dispatchEvent(new Event('input', { bubbles: true }));
        
        // Trigger score
        const scoreBtn = document.getElementById('score-btn');
        scoreBtn?.click();
      }
      
      // Collapse widget
      toggleWidget(false);
    }, 100);
  });
  
  // Save to swipe file
  saveBtn?.addEventListener('click', () => {
    const title = input?.value.trim();
    if (!title) return;
    
    // Use global addToSwipeFile if available
    if (typeof window.addToSwipeFile === 'function') {
      window.addToSwipeFile(title, 'Quick Score', currentScore?.score);
      showQuickToast('⭐ Saved to Swipe File');
    } else {
      // Fallback: save directly to localStorage
      try {
        const swipeFile = JSON.parse(localStorage.getItem('yt-title-swipefile') || '[]');
        const item = {
          id: Date.now().toString(),
          title: title,
          source: 'Quick Score',
          score: currentScore?.score,
          addedAt: new Date().toISOString(),
          folder: 'Uncategorized'
        };
        swipeFile.unshift(item);
        localStorage.setItem('yt-title-swipefile', JSON.stringify(swipeFile));
        showQuickToast('⭐ Saved to Swipe File');
      } catch (e) {
        console.error('Failed to save:', e);
      }
    }
  });
  
  // Copy button
  copyBtn?.addEventListener('click', () => {
    const title = input?.value.trim();
    if (!title) return;
    
    navigator.clipboard.writeText(title).then(() => {
      showQuickToast('📋 Copied!');
    }).catch(() => {
      showQuickToast('❌ Copy failed');
    });
  });
  
  // Mini toast for widget actions
  function showQuickToast(message) {
    const existingToast = document.querySelector('.quick-toast');
    if (existingToast) existingToast.remove();
    
    const toast = document.createElement('div');
    toast.className = 'quick-toast';
    toast.textContent = message;
    toast.style.cssText = `
      position: fixed;
      bottom: 140px;
      right: 20px;
      padding: 0.5rem 1rem;
      background: var(--bg-secondary, #1a1a1a);
      border: 1px solid var(--border, #333);
      border-radius: 8px;
      font-size: 0.85rem;
      color: var(--text-primary, #fff);
      z-index: 1001;
      animation: fadeIn 0.2s ease;
    `;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.2s ease';
      setTimeout(() => toast.remove(), 200);
    }, 2000);
  }
  
  // Add to Command Palette
  if (window.commandPaletteCommands) {
    window.commandPaletteCommands.push({
      id: 'quick-score',
      name: 'Quick Score Title',
      shortcut: '⌘⇧S',
      category: 'Quick Tools',
      action: () => {
        toggleWidget(true);
        setTimeout(() => input?.focus(), 100);
      }
    });
  }
  
  console.log('⚡ Quick Score Widget loaded');
})();

// ============================================
// DESCRIPTION & TAGS GENERATOR
// ============================================
(function() {
  const metadataGenBtn = document.getElementById('metadata-gen-btn');
  const metadataGenerator = document.getElementById('metadata-generator');
  const closeMetadataGen = document.getElementById('close-metadata-gen');
  const generateMetadataBtn = document.getElementById('generate-metadata-btn');
  const metadataResults = document.getElementById('metadata-results');
  const metadataEmpty = document.getElementById('metadata-empty');
  
  // Elements
  const channelNameInput = document.getElementById('metadata-channel-name');
  const timestampsCheckbox = document.getElementById('metadata-timestamps');
  const generatedDescription = document.getElementById('generated-description');
  const generatedTags = document.getElementById('generated-tags');
  const pinnedCommentOptions = document.getElementById('pinned-comment-options');
  const generatedHashtags = document.getElementById('generated-hashtags');
  const tagsCount = document.getElementById('tags-count');
  const tagsChars = document.getElementById('tags-chars');
  const pinnedTipText = document.getElementById('pinned-tip-text');
  
  // Store last generated metadata
  let lastMetadata = null;
  
  // Toggle metadata generator panel
  if (metadataGenBtn) {
    metadataGenBtn.addEventListener('click', () => {
      const titleInput = document.getElementById('title-input');
      const title = titleInput?.value?.trim();
      
      if (!title) {
        showToast('Enter a title first', 'warning');
        return;
      }
      
      if (metadataGenerator) {
        metadataGenerator.classList.toggle('hidden');
        
        // If showing and we have a title, auto-generate
        if (!metadataGenerator.classList.contains('hidden') && title) {
          generateMetadata(title);
        }
      }
    });
  }
  
  // Close button
  if (closeMetadataGen) {
    closeMetadataGen.addEventListener('click', () => {
      metadataGenerator?.classList.add('hidden');
    });
  }
  
  // Generate button
  if (generateMetadataBtn) {
    generateMetadataBtn.addEventListener('click', () => {
      const titleInput = document.getElementById('title-input');
      const title = titleInput?.value?.trim();
      
      if (!title) {
        showToast('Enter a title first', 'warning');
        return;
      }
      
      generateMetadata(title);
    });
  }
  
  async function generateMetadata(title) {
    const channelName = channelNameInput?.value?.trim() || 'My Channel';
    const includeTimestamps = timestampsCheckbox?.checked ?? true;
    const niche = document.getElementById('target-niche')?.value || '';
    
    // Show loading state
    generateMetadataBtn.disabled = true;
    const btnText = generateMetadataBtn.querySelector('.btn-text');
    const spinner = generateMetadataBtn.querySelector('.spinner');
    if (btnText) btnText.textContent = 'Generating...';
    if (spinner) spinner.classList.remove('hidden');
    
    try {
      const response = await fetch('/api/generate-metadata', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, niche, channelName, includeTimestamps })
      });
      
      if (!response.ok) throw new Error('Failed to generate metadata');
      
      const data = await response.json();
      lastMetadata = data;
      
      // Show results
      if (metadataEmpty) metadataEmpty.classList.add('hidden');
      if (metadataResults) metadataResults.classList.remove('hidden');
      
      // Populate description
      if (generatedDescription) {
        generatedDescription.value = data.description;
        generatedDescription.readOnly = false; // Allow editing
      }
      
      // Populate tags
      if (generatedTags && data.tags) {
        const tagsHtml = data.tags.list.map((tag, i) => 
          `<span class="tag-item${i < 5 ? ' priority' : ''}" data-tag="${escapeHtml(tag)}" title="Click to copy">${escapeHtml(tag)}</span>`
        ).join('');
        generatedTags.innerHTML = tagsHtml;
        
        // Update stats
        if (tagsCount) tagsCount.textContent = data.tags.count;
        if (tagsChars) tagsChars.textContent = data.tags.charsUsed;
        
        // Add click handlers to individual tags
        generatedTags.querySelectorAll('.tag-item').forEach(el => {
          el.addEventListener('click', () => {
            navigator.clipboard.writeText(el.dataset.tag);
            showToast(`Copied: ${el.dataset.tag}`, 'success');
          });
        });
      }
      
      // Populate pinned comments
      if (pinnedCommentOptions && data.pinnedComment) {
        const commentsHtml = data.pinnedComment.suggestions.map((comment, i) => `
          <div class="pinned-option${i === 0 ? ' recommended' : ''}">
            <div class="pinned-option-text">${escapeHtml(comment)}</div>
            <div class="pinned-option-actions">
              <button class="copy-pinned-btn" data-comment="${escapeHtml(comment)}">📋 Copy</button>
            </div>
          </div>
        `).join('');
        pinnedCommentOptions.innerHTML = commentsHtml;
        
        // Add click handlers
        pinnedCommentOptions.querySelectorAll('.copy-pinned-btn').forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            navigator.clipboard.writeText(btn.dataset.comment);
            showToast('Pinned comment copied!', 'success');
          });
        });
        
        if (pinnedTipText && data.pinnedComment.tip) {
          pinnedTipText.textContent = data.pinnedComment.tip;
        }
      }
      
      // Populate hashtags
      if (generatedHashtags && data.hashtags) {
        const hashtagsHtml = data.hashtags.map(tag => 
          `<span class="hashtag-item" data-hashtag="${escapeHtml(tag)}" title="Click to copy">${escapeHtml(tag)}</span>`
        ).join('');
        generatedHashtags.innerHTML = hashtagsHtml;
        
        // Add click handlers
        generatedHashtags.querySelectorAll('.hashtag-item').forEach(el => {
          el.addEventListener('click', () => {
            navigator.clipboard.writeText(el.dataset.hashtag);
            showToast(`Copied: ${el.dataset.hashtag}`, 'success');
          });
        });
      }
      
      showToast('Metadata generated!', 'success');
      
    } catch (error) {
      console.error('Metadata generation error:', error);
      showToast('Failed to generate metadata', 'error');
    } finally {
      // Reset button
      generateMetadataBtn.disabled = false;
      if (btnText) btnText.textContent = '🔄 Generate Metadata';
      if (spinner) spinner.classList.add('hidden');
    }
  }
  
  // Copy buttons
  document.querySelector('.copy-desc-btn')?.addEventListener('click', () => {
    if (generatedDescription?.value) {
      navigator.clipboard.writeText(generatedDescription.value);
      showToast('Description copied!', 'success');
    }
  });
  
  document.querySelector('.copy-tags-btn')?.addEventListener('click', () => {
    if (lastMetadata?.tags?.formatted) {
      navigator.clipboard.writeText(lastMetadata.tags.formatted);
      showToast('All tags copied!', 'success');
    }
  });
  
  document.querySelector('.copy-hashtags-btn')?.addEventListener('click', () => {
    if (lastMetadata?.hashtags) {
      navigator.clipboard.writeText(lastMetadata.hashtags.join(' '));
      showToast('Hashtags copied!', 'success');
    }
  });
  
  // Helper function
  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
  
  // Add to Command Palette
  if (window.commandPaletteCommands) {
    window.commandPaletteCommands.push({
      id: 'generate-metadata',
      name: 'Generate Description & Tags',
      shortcut: '',
      category: 'Quick Tools',
      action: () => {
        const titleInput = document.getElementById('title-input');
        if (titleInput?.value?.trim()) {
          if (document.getElementById('scorer')?.classList.contains('active') || 
              !document.getElementById('scorer')?.classList.contains('tab-content')) {
            // Navigate to scorer tab if needed
            document.querySelector('[data-tab="scorer"]')?.click();
          }
          metadataGenBtn?.click();
        } else {
          showToast('Enter a title first in the Scorer tab', 'warning');
        }
      }
    });
  }
  
  console.log('📝 Description & Tags Generator loaded');
})();

// ============================================
// PERSONAL PATTERN COACH
// ============================================
(function() {
  'use strict';
  
  const COACH_STORAGE_KEY = 'yta_pattern_coach';
  const MIN_TITLES_FOR_ANALYSIS = 5;
  
  // Elements
  const coachPanel = document.getElementById('pattern-coach-panel');
  const coachHeader = document.getElementById('coach-header-toggle');
  const coachContent = document.getElementById('coach-content');
  const coachLoading = document.getElementById('coach-loading');
  const coachEmpty = document.getElementById('coach-empty');
  const coachAnalysis = document.getElementById('coach-analysis');
  const coachComparisonGrid = document.getElementById('coach-comparison-grid');
  const coachTipsList = document.getElementById('coach-tips-list');
  const coachBlindspots = document.getElementById('coach-blindspots');
  const coachOverused = document.getElementById('coach-overused');
  const coachTipsCount = document.getElementById('coach-tips-count');
  const refreshCoachBtn = document.getElementById('refresh-coach-btn');
  const applyTipBtn = document.getElementById('coach-apply-tip-btn');
  
  let coachData = loadCoachData();
  let currentAnalysis = null;
  let trendingPatterns = null;
  
  function loadCoachData() {
    try {
      const saved = localStorage.getItem(COACH_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to load coach data:', e);
    }
    return { collapsed: true, lastAnalysis: null };
  }
  
  function saveCoachData() {
    try {
      localStorage.setItem(COACH_STORAGE_KEY, JSON.stringify(coachData));
    } catch (e) {
      console.error('Failed to save coach data:', e);
    }
  }
  
  // Toggle panel
  if (coachHeader) {
    coachHeader.addEventListener('click', () => {
      const isHidden = coachContent.classList.contains('hidden');
      coachContent.classList.toggle('hidden');
      coachPanel.classList.toggle('expanded', isHidden);
      coachData.collapsed = !isHidden;
      saveCoachData();
      
      if (isHidden) {
        analyzePatterns();
      }
    });
  }
  
  // Restore collapse state
  if (coachData.collapsed === false && coachContent) {
    coachContent.classList.remove('hidden');
    coachPanel?.classList.add('expanded');
    setTimeout(() => analyzePatterns(), 500);
  }
  
  // Pattern definitions
  const PATTERNS = {
    questions: {
      label: '❓ Questions',
      detect: (title) => /\?$/.test(title),
      tip: 'Try ending your title with a question to spark curiosity.',
      example: 'Why [Topic] Actually Works?'
    },
    numbers: {
      label: '🔢 Numbers',
      detect: (title) => /\d/.test(title),
      tip: 'Add specific numbers for credibility (e.g., "7 Ways", "in 30 Days").',
      example: '5 [Topic] Tips That Changed Everything'
    },
    emojis: {
      label: '😊 Emojis',
      detect: (title) => /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u.test(title),
      tip: 'Emojis can boost visibility on mobile feeds. Use sparingly.',
      example: '🔥 [Topic] You Need to See'
    },
    howTo: {
      label: '📚 How-To',
      detect: (title) => /^how\s+to/i.test(title),
      tip: 'How-To titles perform well for tutorial content.',
      example: 'How to [Action] (Step by Step)'
    },
    brackets: {
      label: '【】 Brackets',
      detect: (title) => /[\[\]【】\(\)]/.test(title),
      tip: 'Brackets add context quickly: [Tutorial], (2024), [FREE].',
      example: '[Beginner Guide] How to [Topic]'
    },
    caps: {
      label: '🔠 ALL CAPS',
      detect: (title) => /\b[A-Z]{3,}\b/.test(title),
      tip: 'Strategic caps draw attention. Don\'t overuse.',
      example: 'This ACTUALLY Works for [Topic]'
    },
    listicle: {
      label: '📋 Listicle',
      detect: (title) => /^\d+\s/i.test(title),
      tip: 'Start with a number for listicle format.',
      example: '10 Things About [Topic] Nobody Tells You'
    },
    shortTitle: {
      label: '📐 Short (<45)',
      detect: (title) => title.length < 45,
      tip: 'Short titles work well for mobile. Easy to read at a glance.',
      example: 'Keep it punchy and direct'
    },
    longTitle: {
      label: '📏 Long (>60)',
      detect: (title) => title.length > 60,
      tip: 'Longer titles can include more keywords for search.',
      example: 'Add context, keywords, or qualifiers'
    },
    urgency: {
      label: '⏰ Urgency',
      detect: (title) => /\b(now|today|immediately|urgent|breaking|just|finally)\b/i.test(title),
      tip: 'Urgency words can boost CTR but avoid overuse.',
      example: 'You Need to See This NOW'
    },
    power: {
      label: '💥 Power Words',
      detect: (title) => /\b(ultimate|incredible|amazing|insane|shocking|secret|proven|guaranteed)\b/i.test(title),
      tip: 'Power words evoke emotion and grab attention.',
      example: 'The ULTIMATE Guide to [Topic]'
    },
    personal: {
      label: '👤 Personal "I"',
      detect: (title) => /\bI\s/i.test(title) || /^I\b/i.test(title),
      tip: 'Personal titles build connection: "I Tried...", "I Made..."',
      example: 'I Tried [Topic] for 30 Days'
    }
  };
  
  async function analyzePatterns() {
    if (!coachLoading || !coachEmpty || !coachAnalysis) return;
    
    // Get user's score history
    const history = getScoreHistory();
    
    if (history.length < MIN_TITLES_FOR_ANALYSIS) {
      coachLoading.classList.add('hidden');
      coachEmpty.classList.remove('hidden');
      coachAnalysis.classList.add('hidden');
      coachTipsCount.textContent = '0 tips';
      return;
    }
    
    coachLoading.classList.remove('hidden');
    coachEmpty.classList.add('hidden');
    coachAnalysis.classList.add('hidden');
    
    try {
      // Get trending patterns (from cache or fetch)
      await fetchTrendingPatterns();
      
      // Analyze user patterns
      const userPatterns = analyzeUserPatterns(history);
      
      // Generate comparison and tips
      currentAnalysis = generateAnalysis(userPatterns, trendingPatterns);
      
      // Render results
      renderAnalysis(currentAnalysis);
      
      coachLoading.classList.add('hidden');
      coachAnalysis.classList.remove('hidden');
      
    } catch (error) {
      console.error('Coach analysis error:', error);
      coachLoading.classList.add('hidden');
      coachEmpty.classList.remove('hidden');
      coachEmpty.querySelector('p').textContent = 'Unable to analyze patterns. Try again later.';
    }
  }
  
  function getScoreHistory() {
    try {
      const saved = localStorage.getItem('yta_score_history');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [];
  }
  
  async function fetchTrendingPatterns() {
    // Check cache (refresh every 30 minutes)
    const cacheKey = 'yta_trending_patterns_cache';
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      try {
        const data = JSON.parse(cached);
        if (Date.now() - data.timestamp < 30 * 60 * 1000) {
          trendingPatterns = data.patterns;
          return;
        }
      } catch (e) {}
    }
    
    // Try to get from current videos in app
    if (window.app && window.app.videos && window.app.videos.length > 0) {
      trendingPatterns = analyzeUserPatterns(
        window.app.videos.map(v => ({ title: v.title }))
      );
    } else {
      // Fetch from API
      try {
        const res = await fetch('/api/trending?limit=50');
        if (res.ok) {
          const data = await res.json();
          if (data.videos && data.videos.length > 0) {
            trendingPatterns = analyzeUserPatterns(
              data.videos.map(v => ({ title: v.title }))
            );
          }
        }
      } catch (e) {
        console.error('Failed to fetch trending for coach:', e);
      }
    }
    
    // Fallback to reasonable defaults if no data
    if (!trendingPatterns) {
      trendingPatterns = {
        questions: 15,
        numbers: 35,
        emojis: 25,
        howTo: 20,
        brackets: 30,
        caps: 40,
        listicle: 25,
        shortTitle: 30,
        longTitle: 20,
        urgency: 15,
        power: 30,
        personal: 10
      };
    }
    
    // Cache it
    localStorage.setItem(cacheKey, JSON.stringify({
      timestamp: Date.now(),
      patterns: trendingPatterns
    }));
  }
  
  function analyzeUserPatterns(history) {
    const results = {};
    const total = history.length;
    
    for (const [key, pattern] of Object.entries(PATTERNS)) {
      const count = history.filter(h => pattern.detect(h.title)).length;
      results[key] = Math.round((count / total) * 100);
    }
    
    return results;
  }
  
  function generateAnalysis(userPatterns, trendingPatterns) {
    const tips = [];
    const blindspots = [];
    const overused = [];
    const comparison = [];
    
    for (const [key, pattern] of Object.entries(PATTERNS)) {
      const userPct = userPatterns[key] || 0;
      const trendPct = trendingPatterns[key] || 0;
      const diff = userPct - trendPct;
      
      comparison.push({
        key,
        label: pattern.label,
        userPct,
        trendPct,
        diff
      });
      
      // Blind spot: trending uses it significantly more than user
      if (diff < -15 && trendPct > 20) {
        blindspots.push({
          key,
          label: pattern.label,
          diff: Math.abs(diff),
          trendPct
        });
        
        // Generate tip for blind spots
        tips.push({
          icon: '💡',
          text: pattern.tip,
          reason: `Trending videos use this ${Math.abs(diff)}% more than you`,
          action: pattern.example,
          priority: 'high'
        });
      }
      
      // Overused: user uses it significantly more than trending
      if (diff > 20) {
        overused.push({
          key,
          label: pattern.label,
          diff,
          userPct
        });
        
        // Warning tip for overused
        if (diff > 30) {
          tips.push({
            icon: '⚠️',
            text: `You might be overusing ${pattern.label.split(' ')[1] || pattern.label}. Try varying your approach.`,
            reason: `You use this ${diff}% more than trending average`,
            priority: 'medium'
          });
        }
      }
    }
    
    // Add general tips based on analysis
    const avgScore = getAverageScore();
    if (avgScore && avgScore < 70) {
      tips.push({
        icon: '📈',
        text: 'Focus on titles that hit 3+ elements: hook, specificity, and emotion.',
        reason: `Your average score is ${avgScore} — aiming for 75+ will improve CTR`,
        priority: 'high'
      });
    }
    
    // Sort tips by priority
    tips.sort((a, b) => {
      const order = { high: 0, medium: 1, low: 2 };
      return (order[a.priority] || 2) - (order[b.priority] || 2);
    });
    
    return { tips: tips.slice(0, 5), blindspots, overused, comparison };
  }
  
  function getAverageScore() {
    const history = getScoreHistory();
    if (history.length === 0) return null;
    const sum = history.reduce((acc, h) => acc + (h.score || 0), 0);
    return Math.round(sum / history.length);
  }
  
  function renderAnalysis(analysis) {
    // Update tip count
    coachTipsCount.textContent = `${analysis.tips.length} tips`;
    
    // Render comparison grid
    renderComparisonGrid(analysis.comparison);
    
    // Render tips
    renderTips(analysis.tips);
    
    // Render blind spots
    renderBlindspots(analysis.blindspots);
    
    // Render overused
    renderOverused(analysis.overused);
  }
  
  function renderComparisonGrid(comparison) {
    if (!coachComparisonGrid) return;
    
    // Sort by difference
    const sorted = [...comparison].sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff)).slice(0, 6);
    
    let html = sorted.map(c => `
      <div class="coach-comparison-row">
        <span class="coach-pattern-label">${c.label}</span>
        <div class="coach-bar-container">
          <div class="coach-bar-yours" style="width: ${Math.min(c.userPct, 100)}%"></div>
          <div class="coach-bar-trending" style="width: ${Math.min(c.trendPct, 100)}%"></div>
        </div>
        <span class="coach-value yours">${c.userPct}%</span>
        <span class="coach-value trending">${c.trendPct}%</span>
      </div>
    `).join('');
    
    html += `
      <div class="coach-bar-legend">
        <span class="coach-legend-item"><span class="coach-legend-dot yours"></span> Your titles</span>
        <span class="coach-legend-item"><span class="coach-legend-dot trending"></span> Trending avg</span>
      </div>
    `;
    
    coachComparisonGrid.innerHTML = html;
  }
  
  function renderTips(tips) {
    if (!coachTipsList) return;
    
    if (tips.length === 0) {
      coachTipsList.innerHTML = '<div class="coach-empty-section">Your patterns are well-balanced! Keep experimenting.</div>';
      return;
    }
    
    coachTipsList.innerHTML = tips.map((tip, idx) => `
      <div class="coach-tip" data-tip-idx="${idx}">
        <span class="coach-tip-icon">${tip.icon}</span>
        <div class="coach-tip-content">
          <div class="coach-tip-text">${tip.text}</div>
          <div class="coach-tip-reason">${tip.reason}</div>
        </div>
        ${tip.action ? `<button class="coach-tip-action" data-example="${escapeHtml(tip.action)}">Try It</button>` : ''}
      </div>
    `).join('');
    
    // Wire up action buttons
    coachTipsList.querySelectorAll('.coach-tip-action').forEach(btn => {
      btn.addEventListener('click', () => {
        const example = btn.dataset.example;
        if (example) {
          const titleInput = document.getElementById('title-input');
          if (titleInput) {
            titleInput.value = example;
            titleInput.dispatchEvent(new Event('input', { bubbles: true }));
            showToast('Example loaded! Customize it with your topic.', 'success');
          }
        }
      });
    });
  }
  
  function renderBlindspots(blindspots) {
    if (!coachBlindspots) return;
    
    if (blindspots.length === 0) {
      coachBlindspots.innerHTML = '<div class="coach-empty-section">No significant blind spots detected. Nice variety!</div>';
      return;
    }
    
    coachBlindspots.innerHTML = blindspots.slice(0, 4).map(b => `
      <span class="coach-pattern-tag blindspot">
        ${b.label}
        <span class="coach-pattern-diff">−${b.diff}%</span>
      </span>
    `).join('');
  }
  
  function renderOverused(overused) {
    if (!coachOverused) return;
    
    if (overused.length === 0) {
      coachOverused.innerHTML = '<div class="coach-empty-section">No overused patterns. Good balance!</div>';
      return;
    }
    
    coachOverused.innerHTML = overused.slice(0, 4).map(o => `
      <span class="coach-pattern-tag overused">
        ${o.label}
        <span class="coach-pattern-diff">+${o.diff}%</span>
      </span>
    `).join('');
  }
  
  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
  
  function showToast(message, type = 'info') {
    if (window.app && window.app.toast) {
      window.app.toast(message, type);
    } else {
      // Fallback
      const toast = document.createElement('div');
      toast.className = `toast ${type}`;
      toast.textContent = message;
      toast.style.cssText = 'position:fixed;bottom:20px;right:20px;padding:12px 20px;border-radius:8px;background:#333;color:#fff;z-index:9999;';
      document.body.appendChild(toast);
      setTimeout(() => toast.remove(), 3000);
    }
  }
  
  // Refresh button
  if (refreshCoachBtn) {
    refreshCoachBtn.addEventListener('click', () => {
      // Clear cache to force fresh analysis
      localStorage.removeItem('yta_trending_patterns_cache');
      analyzePatterns();
    });
  }
  
  // Apply random tip button
  if (applyTipBtn) {
    applyTipBtn.addEventListener('click', () => {
      if (currentAnalysis && currentAnalysis.tips.length > 0) {
        const tipsWithActions = currentAnalysis.tips.filter(t => t.action);
        if (tipsWithActions.length > 0) {
          const randomTip = tipsWithActions[Math.floor(Math.random() * tipsWithActions.length)];
          const titleInput = document.getElementById('title-input');
          if (titleInput) {
            titleInput.value = randomTip.action;
            titleInput.dispatchEvent(new Event('input', { bubbles: true }));
            showToast('Random tip applied! Customize it with your topic.', 'success');
          }
        } else {
          showToast('No actionable tips available right now.', 'info');
        }
      }
    });
  }
  
  // Register with Command Palette
  if (window.commandPaletteCommands) {
    window.commandPaletteCommands.push({
      id: 'pattern-coach',
      name: 'Personal Pattern Coach',
      category: 'Quick Tools',
      shortcut: '',
      action: () => {
        // Switch to scorer tab and open coach
        const scorerTab = document.querySelector('[data-tab="scorer"]');
        if (scorerTab) scorerTab.click();
        
        setTimeout(() => {
          if (coachContent && coachContent.classList.contains('hidden')) {
            coachHeader?.click();
          }
          coachPanel?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
      }
    });
    
    window.commandPaletteCommands.push({
      id: 'refresh-coach',
      name: 'Refresh Pattern Analysis',
      category: 'Quick Tools',
      shortcut: '',
      action: () => {
        const scorerTab = document.querySelector('[data-tab="scorer"]');
        if (scorerTab) scorerTab.click();
        
        setTimeout(() => {
          if (coachContent && coachContent.classList.contains('hidden')) {
            coachHeader?.click();
          }
          localStorage.removeItem('yta_trending_patterns_cache');
          analyzePatterns();
        }, 100);
      }
    });
  }
  
  console.log('🎓 Personal Pattern Coach loaded');
})();

// ============================================
// DAILY TITLE CHALLENGE
// ============================================
(function() {
  'use strict';
  
  const CHALLENGE_STORAGE_KEY = 'yta_daily_challenge';
  
  // Elements
  const challengePanel = document.getElementById('daily-challenge-panel');
  const challengeHeader = document.getElementById('challenge-header-toggle');
  const challengeContent = document.getElementById('challenge-content');
  const challengeTopicName = document.getElementById('challenge-topic-name');
  const challengeNiche = document.getElementById('challenge-niche');
  const challengeTargetScore = document.getElementById('challenge-target-score');
  const challengeDifficulty = document.getElementById('challenge-difficulty');
  const challengeConstraint = document.getElementById('challenge-constraint');
  const challengeConstraintText = document.getElementById('challenge-constraint-text');
  const challengeHintText = document.getElementById('challenge-hint-text');
  const challengeBonusObjectives = document.getElementById('challenge-bonus-objectives');
  const challengeTitleInput = document.getElementById('challenge-title-input');
  const submitChallengeBtn = document.getElementById('submit-challenge-btn');
  const challengeCharCount = document.getElementById('challenge-char-count');
  const challengeResult = document.getElementById('challenge-result');
  const challengeStreak = document.getElementById('challenge-streak');
  const todayBestScore = document.getElementById('today-best-score');
  const challengesWon = document.getElementById('challenges-won');
  const bestStreak = document.getElementById('best-streak');
  
  let currentChallenge = null;
  let challengeData = loadChallengeData();
  
  function loadChallengeData() {
    try {
      const saved = localStorage.getItem(CHALLENGE_STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to load challenge data:', e);
    }
    return {
      currentStreak: 0,
      bestStreak: 0,
      totalWins: 0,
      history: {} // date -> { passed, bestScore, attempts }
    };
  }
  
  function saveChallengeData() {
    try {
      localStorage.setItem(CHALLENGE_STORAGE_KEY, JSON.stringify(challengeData));
    } catch (e) {
      console.error('Failed to save challenge data:', e);
    }
  }
  
  function updateChallengeStats() {
    const today = new Date().toISOString().split('T')[0];
    const todayData = challengeData.history[today];
    
    if (challengeStreak) {
      challengeStreak.textContent = `🔥 ${challengeData.currentStreak}`;
    }
    if (todayBestScore && todayData?.bestScore) {
      todayBestScore.textContent = todayData.bestScore;
    } else if (todayBestScore) {
      todayBestScore.textContent = '--';
    }
    if (challengesWon) {
      challengesWon.textContent = challengeData.totalWins;
    }
    if (bestStreak) {
      bestStreak.textContent = challengeData.bestStreak;
    }
  }
  
  async function loadDailyChallenge() {
    try {
      const res = await fetch('/api/daily-challenge');
      if (!res.ok) throw new Error('Failed to fetch challenge');
      currentChallenge = await res.json();
      renderChallenge(currentChallenge);
    } catch (error) {
      console.error('Failed to load daily challenge:', error);
      if (challengeTopicName) {
        challengeTopicName.textContent = 'Challenge unavailable';
      }
    }
  }
  
  function renderChallenge(challenge) {
    if (!challenge) return;
    
    // Topic
    if (challengeTopicName) {
      challengeTopicName.textContent = challenge.topic;
    }
    
    // Niche badge
    if (challengeNiche) {
      challengeNiche.textContent = challenge.niche;
    }
    
    // Target score
    if (challengeTargetScore) {
      challengeTargetScore.textContent = challenge.targetScore;
    }
    
    // Difficulty
    if (challengeDifficulty) {
      challengeDifficulty.textContent = challenge.difficulty;
      challengeDifficulty.className = `difficulty-badge ${challenge.difficulty}`;
    }
    
    // Constraint
    if (challengeConstraint && challengeConstraintText) {
      if (challenge.constraint) {
        challengeConstraint.classList.remove('hidden');
        challengeConstraintText.textContent = challenge.constraint.description;
      } else {
        challengeConstraint.classList.add('hidden');
      }
    }
    
    // Hint
    if (challengeHintText) {
      challengeHintText.textContent = challenge.hint;
    }
    
    // Bonus objectives
    if (challengeBonusObjectives && challenge.bonusObjectives) {
      challengeBonusObjectives.innerHTML = challenge.bonusObjectives.map(obj => `
        <div class="bonus-objective" data-id="${obj.id}">
          <span class="bonus-text">${obj.text}</span>
          <span class="bonus-points">+${obj.bonus}</span>
        </div>
      `).join('');
    }
    
    // Check if already completed today
    const today = new Date().toISOString().split('T')[0];
    const todayData = challengeData.history[today];
    if (todayData?.passed) {
      showPreviousResult(todayData);
    }
    
    updateChallengeStats();
  }
  
  function showPreviousResult(todayData) {
    if (!challengeResult) return;
    
    challengeResult.classList.remove('hidden');
    challengeResult.classList.add('passed');
    
    document.getElementById('result-icon').textContent = '✅';
    document.getElementById('result-title').textContent = 'Challenge Complete!';
    document.getElementById('result-score').textContent = todayData.bestScore;
    
    // Stars
    const starsContainer = document.getElementById('result-stars');
    if (starsContainer) {
      const stars = todayData.stars || 1;
      starsContainer.innerHTML = [1, 2, 3].map(i => 
        `<span class="result-star ${i <= stars ? 'earned' : ''}">⭐</span>`
      ).join('');
    }
    
    // Feedback
    const feedbackContainer = document.getElementById('result-feedback');
    if (feedbackContainer) {
      feedbackContainer.innerHTML = `
        <div class="result-feedback-item">🎉 You've already completed today's challenge!</div>
        <div class="result-feedback-item">📊 Best score: ${todayData.bestScore} (${todayData.attempts || 1} attempt${todayData.attempts !== 1 ? 's' : ''})</div>
      `;
    }
  }
  
  async function submitChallenge() {
    if (!challengeTitleInput || !currentChallenge) return;
    
    const title = challengeTitleInput.value.trim();
    if (!title) {
      window.showToast?.('Please enter a title', 'warning');
      return;
    }
    
    // Get score using existing scorer API
    const btnText = submitChallengeBtn?.querySelector('.btn-text');
    const spinner = submitChallengeBtn?.querySelector('.spinner');
    
    if (submitChallengeBtn) submitChallengeBtn.disabled = true;
    if (btnText) btnText.textContent = 'Scoring...';
    if (spinner) spinner.classList.remove('hidden');
    
    try {
      // First, score the title
      const scoreRes = await fetch('/api/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title })
      });
      
      if (!scoreRes.ok) throw new Error('Failed to score title');
      const scoreData = await scoreRes.json();
      const score = scoreData.score;
      
      // Then submit to challenge API
      const challengeRes = await fetch('/api/daily-challenge/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          score,
          date: currentChallenge.date
        })
      });
      
      if (!challengeRes.ok) throw new Error('Failed to submit challenge');
      const result = await challengeRes.json();
      
      // Update local data
      const today = new Date().toISOString().split('T')[0];
      if (!challengeData.history[today]) {
        challengeData.history[today] = {
          passed: false,
          bestScore: 0,
          attempts: 0,
          stars: 0
        };
      }
      
      challengeData.history[today].attempts++;
      
      if (score > (challengeData.history[today].bestScore || 0)) {
        challengeData.history[today].bestScore = score;
      }
      
      if (result.passed && !challengeData.history[today].passed) {
        challengeData.history[today].passed = true;
        challengeData.history[today].stars = result.stars;
        challengeData.totalWins++;
        
        // Update streak
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split('T')[0];
        
        if (challengeData.history[yesterdayStr]?.passed) {
          challengeData.currentStreak++;
        } else {
          challengeData.currentStreak = 1;
        }
        
        if (challengeData.currentStreak > challengeData.bestStreak) {
          challengeData.bestStreak = challengeData.currentStreak;
        }
      }
      
      if (result.stars > (challengeData.history[today].stars || 0)) {
        challengeData.history[today].stars = result.stars;
      }
      
      saveChallengeData();
      updateChallengeStats();
      
      // Track achievement
      if (window.achievementTracker) {
        window.achievementTracker.trackChallenge(
          result.passed,
          result.stars,
          challengeData.currentStreak
        );
      }
      
      // Show result
      renderResult(result, score);
      
    } catch (error) {
      console.error('Challenge submission error:', error);
      window.showToast?.('Failed to submit challenge', 'error');
    } finally {
      if (submitChallengeBtn) submitChallengeBtn.disabled = false;
      if (btnText) btnText.textContent = 'Submit';
      if (spinner) spinner.classList.add('hidden');
    }
  }
  
  function renderResult(result, score) {
    if (!challengeResult) return;
    
    challengeResult.classList.remove('hidden', 'passed', 'failed');
    challengeResult.classList.add(result.passed ? 'passed' : 'failed');
    
    // Icon and title
    const resultIcon = document.getElementById('result-icon');
    const resultTitle = document.getElementById('result-title');
    
    if (resultIcon && resultTitle) {
      if (result.passed) {
        if (result.stars >= 3) {
          resultIcon.textContent = '🏆';
          resultTitle.textContent = 'EXCEPTIONAL!';
        } else if (result.stars >= 2) {
          resultIcon.textContent = '⭐';
          resultTitle.textContent = 'Excellent Work!';
        } else {
          resultIcon.textContent = '✅';
          resultTitle.textContent = 'Challenge Complete!';
        }
      } else {
        resultIcon.textContent = '💪';
        resultTitle.textContent = 'Keep Trying!';
      }
    }
    
    // Score
    const resultScore = document.getElementById('result-score');
    if (resultScore) {
      resultScore.textContent = score;
    }
    
    // Stars
    const starsContainer = document.getElementById('result-stars');
    if (starsContainer) {
      starsContainer.innerHTML = [1, 2, 3].map((i, idx) => 
        `<span class="result-star ${i <= result.stars ? 'earned' : ''}" style="animation-delay: ${idx * 0.15}s">⭐</span>`
      ).join('');
    }
    
    // Feedback
    const feedbackContainer = document.getElementById('result-feedback');
    if (feedbackContainer && result.feedback) {
      feedbackContainer.innerHTML = result.feedback.map(f => 
        `<div class="result-feedback-item">${f}</div>`
      ).join('');
    }
    
    // Bonus results
    const bonusSection = document.getElementById('result-bonus-section');
    if (bonusSection && result.bonusObjectives) {
      bonusSection.innerHTML = `
        <div class="result-bonus-title">🎁 Bonus Objectives:</div>
        <div class="result-bonus-items">
          ${result.bonusObjectives.map(b => `
            <span class="result-bonus-item ${b.achieved ? 'achieved' : 'missed'}">
              ${b.achieved ? '✓' : '○'} ${b.text} ${b.achieved ? `(+${b.bonus})` : ''}
            </span>
          `).join('')}
        </div>
      `;
    }
    
    // Scroll to result
    challengeResult.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  
  // Event Listeners
  if (challengeHeader) {
    challengeHeader.addEventListener('click', () => {
      challengePanel?.classList.toggle('collapsed');
      localStorage.setItem('yta_challenge_collapsed', challengePanel?.classList.contains('collapsed') ? 'true' : 'false');
    });
    
    // Restore collapsed state
    if (localStorage.getItem('yta_challenge_collapsed') === 'true') {
      challengePanel?.classList.add('collapsed');
    }
  }
  
  if (challengeTitleInput) {
    challengeTitleInput.addEventListener('input', () => {
      if (challengeCharCount) {
        challengeCharCount.textContent = challengeTitleInput.value.length;
      }
    });
    
    challengeTitleInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        submitChallenge();
      }
    });
  }
  
  if (submitChallengeBtn) {
    submitChallengeBtn.addEventListener('click', submitChallenge);
  }
  
  // Try Again button
  document.getElementById('try-again-btn')?.addEventListener('click', () => {
    if (challengeTitleInput) {
      challengeTitleInput.value = '';
      challengeTitleInput.focus();
      if (challengeCharCount) challengeCharCount.textContent = '0';
    }
    challengeResult?.classList.add('hidden');
  });
  
  // Use in Scorer button
  document.getElementById('use-in-scorer-btn')?.addEventListener('click', () => {
    const title = challengeTitleInput?.value;
    if (title) {
      const scorerInput = document.getElementById('title-input');
      if (scorerInput) {
        scorerInput.value = title;
        scorerInput.dispatchEvent(new Event('input'));
        // Scroll to scorer input
        scorerInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
        scorerInput.focus();
      }
    }
  });
  
  // Add to Command Palette
  if (window.commandPaletteCommands) {
    window.commandPaletteCommands.push({
      id: 'daily-challenge',
      name: 'Daily Title Challenge',
      shortcut: '',
      category: 'Quick Tools',
      action: () => {
        // Navigate to Scorer tab
        document.querySelector('[data-tab="scorer"]')?.click();
        // Expand challenge panel
        challengePanel?.classList.remove('collapsed');
        // Focus input
        setTimeout(() => challengeTitleInput?.focus(), 100);
      }
    });
  }
  
  // Initialize
  loadDailyChallenge();
  updateChallengeStats();
  
  console.log('🎯 Daily Title Challenge loaded');
})();

// ============================================
// ACHIEVEMENTS SYSTEM
// ============================================
(function() {
  'use strict';
  
  const STORAGE_KEY = 'yta_achievements';
  
  // Achievement definitions with tiers
  const ACHIEVEMENTS = [
    // Scoring achievements
    { id: 'first_score', name: 'First Steps', desc: 'Score your first title', icon: '🌱', points: 5, rarity: 'common', category: 'scoring', check: (d) => d.titlesScored >= 1 },
    { id: 'score_10', name: 'Getting Warmed Up', desc: 'Score 10 titles', icon: '📝', points: 10, rarity: 'common', category: 'scoring', check: (d) => d.titlesScored >= 10 },
    { id: 'score_50', name: 'Title Apprentice', desc: 'Score 50 titles', icon: '📋', points: 25, rarity: 'uncommon', category: 'scoring', check: (d) => d.titlesScored >= 50 },
    { id: 'score_100', name: 'Century Club', desc: 'Score 100 titles', icon: '💯', points: 50, rarity: 'rare', category: 'scoring', check: (d) => d.titlesScored >= 100 },
    { id: 'score_250', name: 'Title Master', desc: 'Score 250 titles', icon: '🎓', points: 100, rarity: 'epic', category: 'scoring', check: (d) => d.titlesScored >= 250 },
    { id: 'score_500', name: 'Title Grandmaster', desc: 'Score 500 titles', icon: '👑', points: 200, rarity: 'legendary', category: 'scoring', check: (d) => d.titlesScored >= 500 },
    
    // High score achievements
    { id: 'score_70', name: 'Above Average', desc: 'Get a score of 70+', icon: '📈', points: 10, rarity: 'common', category: 'quality', check: (d) => d.highestScore >= 70 },
    { id: 'score_80', name: 'Great Title', desc: 'Get a score of 80+', icon: '⭐', points: 20, rarity: 'uncommon', category: 'quality', check: (d) => d.highestScore >= 80 },
    { id: 'score_90', name: 'Outstanding Title', desc: 'Get a score of 90+', icon: '🌟', points: 50, rarity: 'rare', category: 'quality', check: (d) => d.highestScore >= 90 },
    { id: 'score_95', name: 'Near Perfect', desc: 'Get a score of 95+', icon: '💎', points: 100, rarity: 'epic', category: 'quality', check: (d) => d.highestScore >= 95 },
    { id: 'score_100_perfect', name: 'Perfection', desc: 'Get a perfect 100 score', icon: '🏆', points: 250, rarity: 'legendary', category: 'quality', check: (d) => d.highestScore >= 100 },
    
    // Pattern achievements
    { id: 'pattern_emoji', name: 'Emoji Enthusiast', desc: 'Score 10 titles with emojis', icon: '😀', points: 15, rarity: 'common', category: 'patterns', check: (d) => d.patterns.emoji >= 10 },
    { id: 'pattern_numbers', name: 'Numbers Game', desc: 'Score 10 titles with numbers', icon: '🔢', points: 15, rarity: 'common', category: 'patterns', check: (d) => d.patterns.numbers >= 10 },
    { id: 'pattern_questions', name: 'Curious Mind', desc: 'Score 10 question titles', icon: '❓', points: 15, rarity: 'common', category: 'patterns', check: (d) => d.patterns.questions >= 10 },
    { id: 'pattern_howto', name: 'Tutorial Creator', desc: 'Score 10 how-to titles', icon: '📚', points: 20, rarity: 'uncommon', category: 'patterns', check: (d) => d.patterns.howTo >= 10 },
    { id: 'pattern_listicle', name: 'List Master', desc: 'Score 10 listicle titles', icon: '📋', points: 20, rarity: 'uncommon', category: 'patterns', check: (d) => d.patterns.listicle >= 10 },
    { id: 'pattern_all', name: 'Pattern Polyglot', desc: 'Use all 5 main patterns', icon: '🎨', points: 50, rarity: 'rare', category: 'patterns', check: (d) => d.patterns.emoji >= 1 && d.patterns.numbers >= 1 && d.patterns.questions >= 1 && d.patterns.howTo >= 1 && d.patterns.listicle >= 1 },
    
    // Feature exploration achievements
    { id: 'use_swipefile', name: 'Collector', desc: 'Save 5 titles to Swipe File', icon: '📚', points: 10, rarity: 'common', category: 'explorer', check: (d) => d.swipeFileSaved >= 5 },
    { id: 'use_swipefile_pro', name: 'Title Hoarder', desc: 'Save 25 titles to Swipe File', icon: '🗄️', points: 30, rarity: 'uncommon', category: 'explorer', check: (d) => d.swipeFileSaved >= 25 },
    { id: 'track_channel', name: 'Spy Mode', desc: 'Track your first channel', icon: '👀', points: 10, rarity: 'common', category: 'explorer', check: (d) => d.channelsTracked >= 1 },
    { id: 'track_5_channels', name: 'Competitive Intel', desc: 'Track 5 channels', icon: '🔍', points: 25, rarity: 'uncommon', category: 'explorer', check: (d) => d.channelsTracked >= 5 },
    { id: 'use_comparison', name: 'A/B Tester', desc: 'Compare two titles', icon: '⚖️', points: 10, rarity: 'common', category: 'explorer', check: (d) => d.comparisonsRun >= 1 },
    { id: 'use_crossniche', name: 'Cross-Pollinator', desc: 'Explore cross-niche patterns', icon: '🌐', points: 10, rarity: 'common', category: 'explorer', check: (d) => d.crossNicheUsed >= 1 },
    { id: 'use_generator', name: 'Content Machine', desc: 'Generate titles from a transcript', icon: '🎬', points: 15, rarity: 'uncommon', category: 'explorer', check: (d) => d.generatorUsed >= 1 },
    { id: 'use_optimizer', name: 'Resurrection Artist', desc: 'Use the title optimizer on a channel', icon: '🔧', points: 20, rarity: 'uncommon', category: 'explorer', check: (d) => d.optimizerUsed >= 1 },
    { id: 'use_bulk', name: 'Efficiency Expert', desc: 'Bulk score 10+ titles at once', icon: '📊', points: 15, rarity: 'uncommon', category: 'explorer', check: (d) => d.bulkScoreUsed >= 1 },
    { id: 'outlier-scanner', name: 'Outlier Hunter', desc: 'Scan trending for channel outliers', icon: '🚀', points: 20, rarity: 'uncommon', category: 'explorer', check: (d) => d.outlierScansRun >= 1 },
    { id: 'market_scout', name: 'Market Scout', desc: 'Scout the competitive landscape for a title', icon: '🔭', points: 20, rarity: 'uncommon', category: 'explorer', check: (d) => d.marketScoutUsed >= 1 },
    { id: 'compare_stack_used', name: 'Title Collector', desc: 'Add titles to the compare stack', icon: '📊', points: 10, rarity: 'common', category: 'explorer', check: (d) => d.compareStackUsed >= 1 },
    { id: 'compare_stack_5', name: 'Comparison Pro', desc: 'Collect 5+ titles in compare stack', icon: '📊', points: 20, rarity: 'uncommon', category: 'explorer', check: (d) => d.compareStack5 >= 1 },
    { id: 'compare_stack_scored', name: 'Stack Scorer', desc: 'Score all titles in a compare stack', icon: '✨', points: 25, rarity: 'uncommon', category: 'explorer', check: (d) => d.compareStackScored >= 1 },
    
    // Challenge achievements
    { id: 'challenge_first', name: 'Challenger', desc: 'Complete your first daily challenge', icon: '🎯', points: 15, rarity: 'common', category: 'challenges', check: (d) => d.challengesCompleted >= 1 },
    { id: 'challenge_5', name: 'Challenge Accepted', desc: 'Complete 5 daily challenges', icon: '🏅', points: 30, rarity: 'uncommon', category: 'challenges', check: (d) => d.challengesCompleted >= 5 },
    { id: 'challenge_streak_3', name: 'On a Roll', desc: 'Get a 3-day challenge streak', icon: '🔥', points: 25, rarity: 'uncommon', category: 'challenges', check: (d) => d.challengeStreak >= 3 },
    { id: 'challenge_streak_7', name: 'Weekly Warrior', desc: 'Get a 7-day challenge streak', icon: '💪', points: 75, rarity: 'rare', category: 'challenges', check: (d) => d.challengeStreak >= 7 },
    { id: 'challenge_3_stars', name: 'Star Performer', desc: 'Get 3 stars on a challenge', icon: '⭐', points: 30, rarity: 'uncommon', category: 'challenges', check: (d) => d.threeStarChallenges >= 1 },
    { id: 'challenge_10_stars', name: 'Constellation', desc: 'Get 3 stars on 10 challenges', icon: '🌟', points: 100, rarity: 'epic', category: 'challenges', check: (d) => d.threeStarChallenges >= 10 },
    
    // Tournament achievements  
    { id: 'tournament_first', name: 'Tournament Entry', desc: 'Complete your first title tournament', icon: '🏟️', points: 15, rarity: 'common', category: 'tournaments', check: (d) => d.tournamentsCompleted >= 1 },
    { id: 'tournament_5', name: 'Tournament Regular', desc: 'Complete 5 tournaments', icon: '🎖️', points: 40, rarity: 'uncommon', category: 'tournaments', check: (d) => d.tournamentsCompleted >= 5 },
    { id: 'tournament_large', name: 'Battle Royale', desc: 'Run a tournament with 8+ titles', icon: '⚔️', points: 25, rarity: 'rare', category: 'tournaments', check: (d) => d.largeTournaments >= 1 },
    
    // Template achievements
    { id: 'template_creator', name: 'Template Creator', desc: 'Create your first custom template', icon: '🗂️', points: 15, rarity: 'common', category: 'explorer', check: (d) => d.templatesCreated >= 1 },
    { id: 'template_collector', name: 'Template Collector', desc: 'Create 5 custom templates', icon: '📁', points: 30, rarity: 'uncommon', category: 'explorer', check: (d) => (d.totalTemplates || 0) >= 5 },
    { id: 'template_master', name: 'Template Master', desc: 'Create 10 custom templates', icon: '🏛️', points: 50, rarity: 'rare', category: 'explorer', check: (d) => (d.totalTemplates || 0) >= 10 },
    { id: 'niche_explorer', name: 'Niche Explorer', desc: 'Use templates from 3 different niches', icon: '🎯', points: 20, rarity: 'common', category: 'explorer', check: (d) => (d.nichesExplored?.length || 0) >= 3 },
    { id: 'niche_master', name: 'Niche Master', desc: 'Use templates from all 10 niches', icon: '🌟', points: 75, rarity: 'epic', category: 'explorer', check: (d) => (d.nichesExplored?.length || 0) >= 10 },
    
    // Special achievements
    { id: 'night_owl', name: 'Night Owl', desc: 'Score a title between midnight and 5am', icon: '🦉', points: 20, rarity: 'uncommon', category: 'special', check: (d) => d.nightOwl >= 1 },
    { id: 'early_bird', name: 'Early Bird', desc: 'Score a title between 5am and 7am', icon: '🐦', points: 20, rarity: 'uncommon', category: 'special', check: (d) => d.earlyBird >= 1 },
    { id: 'weekend_warrior', name: 'Weekend Warrior', desc: 'Score titles on 3 consecutive weekends', icon: '🎉', points: 30, rarity: 'rare', category: 'special', check: (d) => d.weekendStreak >= 3 },
    { id: 'power_user', name: 'Power User', desc: 'Use 10 different features in one session', icon: '⚡', points: 50, rarity: 'rare', category: 'special', check: (d) => d.featuresUsedInSession >= 10 },
    { id: 'improvement_10', name: 'Growth Mindset', desc: 'Improve a title by 10+ points', icon: '📈', points: 20, rarity: 'uncommon', category: 'special', check: (d) => d.biggestImprovement >= 10 },
    { id: 'improvement_20', name: 'Transformation', desc: 'Improve a title by 20+ points', icon: '🚀', points: 50, rarity: 'rare', category: 'special', check: (d) => d.biggestImprovement >= 20 },
    { id: 'beat_competitor', name: 'Competitor Crusher', desc: 'Generate a title that beats a competitor\'s', icon: '💥', points: 25, rarity: 'uncommon', category: 'special', check: (d) => d.competitorBeaten >= 1 },
    { id: 'viral_pattern', name: 'Viral Visionary', desc: 'Score 90+ on a title using a trending pattern', icon: '🌊', points: 40, rarity: 'rare', category: 'special', check: (d) => d.viralPatternHits >= 1 },
    
    // Ultimate achievements
    { id: 'completionist', name: 'Completionist', desc: 'Unlock 30 achievements', icon: '🎖️', points: 150, rarity: 'epic', category: 'meta', check: (d) => d.achievementsUnlocked >= 30 },
    { id: 'title_legend', name: 'Title Legend', desc: 'Reach 1000 achievement points', icon: '👑', points: 0, rarity: 'legendary', category: 'meta', check: (d) => d.totalPoints >= 1000 },
  ];
  
  // Rank progression
  const RANKS = [
    { name: 'Novice', minPoints: 0, icon: '🌱' },
    { name: 'Apprentice', minPoints: 50, icon: '📝' },
    { name: 'Journeyman', minPoints: 150, icon: '📋' },
    { name: 'Expert', minPoints: 300, icon: '⭐' },
    { name: 'Master', minPoints: 500, icon: '🎓' },
    { name: 'Grandmaster', minPoints: 800, icon: '💎' },
    { name: 'Legend', minPoints: 1200, icon: '👑' },
  ];
  
  // Load achievement data
  let achievementData = loadData();
  let sessionFeatures = new Set();
  
  function loadData() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to load achievements:', e);
    }
    return getDefaultData();
  }
  
  function getDefaultData() {
    return {
      unlocked: {},
      stats: {
        titlesScored: 0,
        highestScore: 0,
        swipeFileSaved: 0,
        channelsTracked: 0,
        comparisonsRun: 0,
        crossNicheUsed: 0,
        generatorUsed: 0,
        optimizerUsed: 0,
        bulkScoreUsed: 0,
        outlierScansRun: 0,
        marketScoutUsed: 0,
        challengesCompleted: 0,
        challengeStreak: 0,
        threeStarChallenges: 0,
        tournamentsCompleted: 0,
        largeTournaments: 0,
        nightOwl: 0,
        earlyBird: 0,
        weekendStreak: 0,
        featuresUsedInSession: 0,
        biggestImprovement: 0,
        competitorBeaten: 0,
        viralPatternHits: 0,
        achievementsUnlocked: 0,
        totalPoints: 0,
        patterns: {
          emoji: 0,
          numbers: 0,
          questions: 0,
          howTo: 0,
          listicle: 0
        }
      },
      lastWeekendScored: null
    };
  }
  
  function saveData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(achievementData));
    } catch (e) {
      console.error('Failed to save achievements:', e);
    }
  }
  
  function getRank(points) {
    let rank = RANKS[0];
    for (const r of RANKS) {
      if (points >= r.minPoints) {
        rank = r;
      }
    }
    return rank;
  }
  
  function getNextRank(points) {
    for (const r of RANKS) {
      if (r.minPoints > points) {
        return r;
      }
    }
    return null;
  }
  
  function checkAchievements() {
    const newUnlocks = [];
    const checkData = {
      ...achievementData.stats,
      patterns: achievementData.stats.patterns,
      achievementsUnlocked: Object.keys(achievementData.unlocked).length,
      totalPoints: calculatePoints()
    };
    
    for (const ach of ACHIEVEMENTS) {
      if (!achievementData.unlocked[ach.id] && ach.check(checkData)) {
        achievementData.unlocked[ach.id] = {
          date: new Date().toISOString(),
          points: ach.points
        };
        newUnlocks.push(ach);
      }
    }
    
    if (newUnlocks.length > 0) {
      achievementData.stats.achievementsUnlocked = Object.keys(achievementData.unlocked).length;
      achievementData.stats.totalPoints = calculatePoints();
      saveData();
      
      // Show notifications for each new unlock
      newUnlocks.forEach((ach, i) => {
        setTimeout(() => showAchievementToast(ach), i * 3500);
      });
      
      updateBadgeCount();
    }
    
    return newUnlocks;
  }
  
  function calculatePoints() {
    let points = 0;
    for (const id in achievementData.unlocked) {
      const ach = ACHIEVEMENTS.find(a => a.id === id);
      if (ach) {
        points += ach.points;
      }
    }
    return points;
  }
  
  function showAchievementToast(achievement) {
    // Remove existing toast if any
    const existing = document.querySelector('.achievement-toast');
    if (existing) existing.remove();
    
    const toast = document.createElement('div');
    toast.className = 'achievement-toast';
    toast.innerHTML = `
      <button class="achievement-toast-close">&times;</button>
      <div class="achievement-toast-icon">${achievement.icon}</div>
      <div class="achievement-toast-content">
        <div class="achievement-toast-label">🏆 Achievement Unlocked!</div>
        <div class="achievement-toast-name">${achievement.name}</div>
        <div class="achievement-toast-desc">${achievement.desc}</div>
        <div class="achievement-toast-points">+${achievement.points} points</div>
      </div>
    `;
    
    document.body.appendChild(toast);
    
    // Play a subtle sound effect if available
    try {
      const audio = new Audio('data:audio/wav;base64,UklGRl9vT19teleaW1pZWVlZWVmYmJiYm5ubm5ycnJycnZ2dnZ6enp6fn5+foKCgoKGhoaKioqKjo6OkpKSk');
      audio.volume = 0.3;
      audio.play().catch(() => {}); // Ignore autoplay restrictions
    } catch (e) {}
    
    // Close button
    toast.querySelector('.achievement-toast-close').addEventListener('click', () => {
      toast.style.animation = 'achievement-slide-in 0.3s ease reverse';
      setTimeout(() => toast.remove(), 300);
    });
    
    // Auto dismiss
    setTimeout(() => {
      if (toast.parentNode) {
        toast.style.animation = 'achievement-slide-in 0.3s ease reverse';
        setTimeout(() => toast.remove(), 300);
      }
    }, 5000);
  }
  
  function updateBadgeCount() {
    const btn = document.getElementById('achievements-btn');
    if (!btn) return;
    
    const unlockedCount = Object.keys(achievementData.unlocked).length;
    let badge = btn.querySelector('.badge-count');
    
    if (unlockedCount > 0) {
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'badge-count';
        btn.appendChild(badge);
      }
      badge.textContent = unlockedCount;
    } else if (badge) {
      badge.remove();
    }
  }
  
  function renderAchievementsModal(filter = 'all') {
    const list = document.getElementById('achievements-list');
    if (!list) return;
    
    const points = calculatePoints();
    const rank = getRank(points);
    const nextRank = getNextRank(points);
    
    // Update stats
    document.getElementById('ach-unlocked-count').textContent = Object.keys(achievementData.unlocked).length;
    document.getElementById('ach-total-count').textContent = ACHIEVEMENTS.length;
    document.getElementById('ach-points').textContent = points;
    document.getElementById('ach-level').textContent = `${rank.icon} ${rank.name}`;
    
    // Update progress bar
    const progressFill = document.getElementById('ach-progress-fill');
    const progressText = document.getElementById('ach-progress-text');
    
    if (nextRank) {
      const prevRankPoints = rank.minPoints;
      const progress = ((points - prevRankPoints) / (nextRank.minPoints - prevRankPoints)) * 100;
      progressFill.style.width = `${Math.min(100, progress)}%`;
      progressText.textContent = `${points} / ${nextRank.minPoints} points to ${nextRank.name}`;
    } else {
      progressFill.style.width = '100%';
      progressText.textContent = `Max rank achieved! (${points} points)`;
    }
    
    // Filter achievements
    let filtered = ACHIEVEMENTS;
    if (filter === 'unlocked') {
      filtered = ACHIEVEMENTS.filter(a => achievementData.unlocked[a.id]);
    } else if (filter === 'locked') {
      filtered = ACHIEVEMENTS.filter(a => !achievementData.unlocked[a.id]);
    } else if (filter === 'rare') {
      filtered = ACHIEVEMENTS.filter(a => ['rare', 'epic', 'legendary'].includes(a.rarity));
    }
    
    // Render achievements
    list.innerHTML = filtered.map(ach => {
      const unlocked = achievementData.unlocked[ach.id];
      const progress = getAchievementProgress(ach);
      
      return `
        <div class="achievement-card ${unlocked ? 'unlocked' : 'locked'}">
          <div class="achievement-icon">${ach.icon}</div>
          <div class="achievement-info">
            <div class="achievement-header">
              <span class="achievement-name">${ach.name}</span>
              <span class="achievement-rarity ${ach.rarity}">${ach.rarity}</span>
            </div>
            <div class="achievement-desc">${ach.desc}</div>
            ${progress && !unlocked ? `
              <div class="achievement-progress">
                <div class="achievement-progress-bar">
                  <div class="achievement-progress-fill" style="width: ${progress.percent}%"></div>
                </div>
                <div class="achievement-progress-text">${progress.current} / ${progress.target}</div>
              </div>
            ` : ''}
            <div class="achievement-footer">
              <span class="achievement-points">${ach.points} pts</span>
              ${unlocked ? `<span class="achievement-date">Unlocked ${formatDate(unlocked.date)}</span>` : ''}
            </div>
          </div>
        </div>
      `;
    }).join('');
  }
  
  function getAchievementProgress(ach) {
    const stats = achievementData.stats;
    
    // Define progress trackers for specific achievements
    const progressMap = {
      'score_10': { current: stats.titlesScored, target: 10 },
      'score_50': { current: stats.titlesScored, target: 50 },
      'score_100': { current: stats.titlesScored, target: 100 },
      'score_250': { current: stats.titlesScored, target: 250 },
      'score_500': { current: stats.titlesScored, target: 500 },
      'pattern_emoji': { current: stats.patterns.emoji, target: 10 },
      'pattern_numbers': { current: stats.patterns.numbers, target: 10 },
      'pattern_questions': { current: stats.patterns.questions, target: 10 },
      'pattern_howto': { current: stats.patterns.howTo, target: 10 },
      'pattern_listicle': { current: stats.patterns.listicle, target: 10 },
      'use_swipefile': { current: stats.swipeFileSaved, target: 5 },
      'use_swipefile_pro': { current: stats.swipeFileSaved, target: 25 },
      'track_5_channels': { current: stats.channelsTracked, target: 5 },
      'challenge_5': { current: stats.challengesCompleted, target: 5 },
      'challenge_streak_3': { current: stats.challengeStreak, target: 3 },
      'challenge_streak_7': { current: stats.challengeStreak, target: 7 },
      'challenge_10_stars': { current: stats.threeStarChallenges, target: 10 },
      'tournament_5': { current: stats.tournamentsCompleted, target: 5 },
      'completionist': { current: Object.keys(achievementData.unlocked).length, target: 30 },
      'title_legend': { current: calculatePoints(), target: 1000 },
    };
    
    const p = progressMap[ach.id];
    if (!p) return null;
    
    return {
      current: Math.min(p.current, p.target),
      target: p.target,
      percent: Math.min(100, (p.current / p.target) * 100)
    };
  }
  
  function formatDate(isoDate) {
    const date = new Date(isoDate);
    const now = new Date();
    const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    
    return date.toLocaleDateString();
  }
  
  // Public API for tracking events
  window.achievementTracker = {
    trackScore: function(score, title) {
      achievementData.stats.titlesScored++;
      if (score > achievementData.stats.highestScore) {
        achievementData.stats.highestScore = score;
      }
      
      // Track patterns
      if (/[\u{1F300}-\u{1F9FF}]/u.test(title)) achievementData.stats.patterns.emoji++;
      if (/\d/.test(title)) achievementData.stats.patterns.numbers++;
      if (/\?/.test(title)) achievementData.stats.patterns.questions++;
      if (/\bhow\s+to\b/i.test(title)) achievementData.stats.patterns.howTo++;
      if (/^\d+\s+/i.test(title) || /\btop\s+\d+/i.test(title)) achievementData.stats.patterns.listicle++;
      
      // Time-based achievements
      const hour = new Date().getHours();
      if (hour >= 0 && hour < 5) achievementData.stats.nightOwl++;
      if (hour >= 5 && hour < 7) achievementData.stats.earlyBird++;
      
      // Weekend tracking
      const day = new Date().getDay();
      if (day === 0 || day === 6) {
        const weekNum = getWeekNumber(new Date());
        if (achievementData.lastWeekendScored !== weekNum) {
          if (achievementData.lastWeekendScored === weekNum - 1) {
            achievementData.stats.weekendStreak++;
          } else {
            achievementData.stats.weekendStreak = 1;
          }
          achievementData.lastWeekendScored = weekNum;
        }
      }
      
      sessionFeatures.add('score');
      achievementData.stats.featuresUsedInSession = sessionFeatures.size;
      
      saveData();
      checkAchievements();
    },
    
    trackSwipeFileSave: function() {
      achievementData.stats.swipeFileSaved++;
      sessionFeatures.add('swipefile');
      achievementData.stats.featuresUsedInSession = sessionFeatures.size;
      saveData();
      checkAchievements();
    },
    
    trackChannelTrack: function() {
      achievementData.stats.channelsTracked++;
      sessionFeatures.add('tracker');
      achievementData.stats.featuresUsedInSession = sessionFeatures.size;
      saveData();
      checkAchievements();
    },
    
    trackComparison: function() {
      achievementData.stats.comparisonsRun++;
      sessionFeatures.add('comparison');
      achievementData.stats.featuresUsedInSession = sessionFeatures.size;
      saveData();
      checkAchievements();
    },
    
    trackCrossNiche: function() {
      achievementData.stats.crossNicheUsed++;
      sessionFeatures.add('crossniche');
      achievementData.stats.featuresUsedInSession = sessionFeatures.size;
      saveData();
      checkAchievements();
    },
    
    trackGenerator: function() {
      achievementData.stats.generatorUsed++;
      sessionFeatures.add('generator');
      achievementData.stats.featuresUsedInSession = sessionFeatures.size;
      saveData();
      checkAchievements();
    },
    
    trackOptimizer: function() {
      achievementData.stats.optimizerUsed++;
      sessionFeatures.add('optimizer');
      achievementData.stats.featuresUsedInSession = sessionFeatures.size;
      saveData();
      checkAchievements();
    },
    
    trackBulkScore: function() {
      achievementData.stats.bulkScoreUsed++;
      sessionFeatures.add('bulk');
      achievementData.stats.featuresUsedInSession = sessionFeatures.size;
      saveData();
      checkAchievements();
    },
    
    trackOutlierScan: function() {
      achievementData.stats.outlierScansRun++;
      sessionFeatures.add('outlier-scanner');
      achievementData.stats.featuresUsedInSession = sessionFeatures.size;
      saveData();
      checkAchievements();
    },
    
    trackMarketScout: function() {
      achievementData.stats.marketScoutUsed++;
      sessionFeatures.add('market_scout');
      achievementData.stats.featuresUsedInSession = sessionFeatures.size;
      saveData();
      checkAchievements();
    },
    
    trackTemplateCreate: function(totalTemplates) {
      achievementData.stats.templatesCreated = (achievementData.stats.templatesCreated || 0) + 1;
      achievementData.stats.totalTemplates = totalTemplates;
      sessionFeatures.add('templates');
      achievementData.stats.featuresUsedInSession = sessionFeatures.size;
      saveData();
      checkAchievements();
    },
    
    trackChallenge: function(passed, stars, streak) {
      if (passed) {
        achievementData.stats.challengesCompleted++;
        if (streak > achievementData.stats.challengeStreak) {
          achievementData.stats.challengeStreak = streak;
        }
        if (stars >= 3) {
          achievementData.stats.threeStarChallenges++;
        }
      }
      sessionFeatures.add('challenge');
      achievementData.stats.featuresUsedInSession = sessionFeatures.size;
      saveData();
      checkAchievements();
    },
    
    trackTournament: function(titleCount) {
      achievementData.stats.tournamentsCompleted++;
      if (titleCount >= 8) {
        achievementData.stats.largeTournaments++;
      }
      sessionFeatures.add('tournament');
      achievementData.stats.featuresUsedInSession = sessionFeatures.size;
      saveData();
      checkAchievements();
    },
    
    trackImprovement: function(improvement) {
      if (improvement > achievementData.stats.biggestImprovement) {
        achievementData.stats.biggestImprovement = improvement;
      }
      saveData();
      checkAchievements();
    },
    
    trackCompetitorBeaten: function() {
      achievementData.stats.competitorBeaten++;
      sessionFeatures.add('beat');
      achievementData.stats.featuresUsedInSession = sessionFeatures.size;
      saveData();
      checkAchievements();
    },
    
    trackViralPattern: function(score) {
      if (score >= 90) {
        achievementData.stats.viralPatternHits++;
        saveData();
        checkAchievements();
      }
    },
    
    trackFeature: function(feature) {
      sessionFeatures.add(feature);
      achievementData.stats.featuresUsedInSession = sessionFeatures.size;
      saveData();
      checkAchievements();
    }
  };
  
  function getWeekNumber(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  }
  
  // Initialize UI
  function init() {
    // Button click
    const btn = document.getElementById('achievements-btn');
    const modal = document.getElementById('achievements-modal');
    const closeBtn = document.getElementById('close-achievements');
    
    if (btn && modal) {
      btn.addEventListener('click', () => {
        modal.classList.remove('hidden');
        renderAchievementsModal();
      });
    }
    
    if (closeBtn && modal) {
      closeBtn.addEventListener('click', () => modal.classList.add('hidden'));
    }
    
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.add('hidden');
      });
    }
    
    // Filter buttons
    document.querySelectorAll('.ach-filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.ach-filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderAchievementsModal(btn.dataset.filter);
      });
    });
    
    // Update badge
    updateBadgeCount();
    
    // Add to command palette
    if (window.commandPaletteCommands) {
      window.commandPaletteCommands.push({
        id: 'achievements',
        name: 'View Achievements',
        shortcut: '',
        category: 'Quick Tools',
        action: () => {
          document.getElementById('achievements-modal')?.classList.remove('hidden');
          renderAchievementsModal();
        }
      });
    }
    
    // Check achievements on load (for any that should have been unlocked)
    setTimeout(checkAchievements, 1000);
    
    console.log('🏆 Achievements system loaded');
  }
  
  // Wait for DOM
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

// ============================================
// REGIONAL PATTERN COMPARISON
// ============================================
(function() {
  'use strict';
  
  const patternLabels = {
    questions: '❓ Questions',
    numbers: '🔢 Numbers',
    emojis: '😀 Emojis',
    howTo: '📚 How-To',
    listicle: '📋 Listicles',
    caps: '🔠 ALL CAPS',
    brackets: '【】 Brackets',
    colons: ': Colons',
    stories: '📖 Stories',
    challenges: '🎯 Challenges',
    urgency: '⚡ Urgency',
    secrets: '🔮 Secrets',
    avgLength: '📏 Avg Length'
  };
  
  async function compareRegions() {
    const checkboxes = document.querySelectorAll('#region-checkboxes input:checked');
    const regions = Array.from(checkboxes).map(cb => cb.value);
    
    if (regions.length < 2) {
      showToast('Please select at least 2 regions to compare', 'warning');
      return;
    }
    
    if (regions.length > 6) {
      showToast('Maximum 6 regions at a time', 'warning');
      return;
    }
    
    const btn = document.getElementById('compare-regions-btn');
    const emptyState = document.getElementById('regional-empty-state');
    const loading = document.getElementById('regional-loading');
    const results = document.getElementById('regional-results');
    
    // Show loading
    btn.querySelector('.btn-text').textContent = 'Comparing...';
    btn.querySelector('.spinner').classList.remove('hidden');
    btn.disabled = true;
    emptyState.classList.add('hidden');
    loading.classList.remove('hidden');
    results.classList.add('hidden');
    
    try {
      const response = await fetch(`/api/regional-comparison?regions=${regions.join(',')}`);
      const data = await response.json();
      
      if (data.error) {
        throw new Error(data.error);
      }
      
      renderRegionalResults(data);
      results.classList.remove('hidden');
      
      // Track achievement
      if (window.Achievements) {
        window.Achievements.trackFeature('regional-comparison');
      }
      
    } catch (error) {
      console.error('Regional comparison error:', error);
      showToast('Failed to compare regions: ' + error.message, 'error');
      emptyState.classList.remove('hidden');
    } finally {
      btn.querySelector('.btn-text').textContent = '🌍 Compare Regions';
      btn.querySelector('.spinner').classList.add('hidden');
      btn.disabled = false;
      loading.classList.add('hidden');
    }
  }
  
  function renderRegionalResults(data) {
    renderInsights(data.insights);
    renderChart(data.regions, data.patterns);
    renderProfiles(data.regions);
    renderTraits(data.uniqueFinds);
  }
  
  function renderInsights(insights) {
    const container = document.getElementById('regional-insights');
    
    if (!insights || insights.length === 0) {
      container.innerHTML = '<p class="no-data">No significant regional differences detected</p>';
      return;
    }
    
    container.innerHTML = insights.slice(0, 5).map(insight => `
      <div class="regional-insight">
        <span class="insight-pattern">${patternLabels[insight.pattern] || insight.pattern}</span>: 
        <span class="insight-high">${insight.highValue}%</span> in ${data?.regions?.[insight.highRegion]?.name || insight.highRegion} vs 
        <span class="insight-low">${insight.lowValue}%</span> in ${data?.regions?.[insight.lowRegion]?.name || insight.lowRegion}
        <span style="color: var(--text-secondary); font-size: 0.8rem;"> (${insight.spread}% spread)</span>
      </div>
    `).join('');
  }
  
  function renderChart(regions, patterns) {
    const container = document.getElementById('regional-chart');
    const regionCodes = Object.keys(regions);
    
    // Filter out avgLength for the chart (different scale)
    const patternKeys = Object.keys(patterns).filter(p => p !== 'avgLength');
    
    // Find max values for each pattern
    const maxPerPattern = {};
    for (const pattern of patternKeys) {
      maxPerPattern[pattern] = Math.max(...Object.values(patterns[pattern].regions));
    }
    
    let html = `
      <table class="regional-chart-table">
        <thead>
          <tr>
            <th>Pattern</th>
            ${regionCodes.map(code => `<th>${regions[code].name}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
    `;
    
    for (const pattern of patternKeys) {
      html += `<tr>
        <td>${patternLabels[pattern] || pattern}</td>
        ${regionCodes.map(code => {
          const value = patterns[pattern].regions[code] || 0;
          const isMax = value === maxPerPattern[pattern] && value > 0;
          const level = value >= 40 ? 'high' : value >= 20 ? 'medium' : 'low';
          return `<td><span class="regional-value ${isMax ? 'highest' : level}">${value}%</span></td>`;
        }).join('')}
      </tr>`;
    }
    
    // Add avgLength row
    if (patterns.avgLength) {
      const avgLengthMax = Math.max(...Object.values(patterns.avgLength.regions));
      html += `<tr>
        <td>${patternLabels.avgLength}</td>
        ${regionCodes.map(code => {
          const value = patterns.avgLength.regions[code] || 0;
          const isMax = value === avgLengthMax;
          return `<td><span class="regional-value ${isMax ? 'highest' : ''}">${value}</span></td>`;
        }).join('')}
      </tr>`;
    }
    
    html += '</tbody></table>';
    container.innerHTML = html;
  }
  
  function renderProfiles(regions) {
    const container = document.getElementById('regional-profiles');
    
    container.innerHTML = Object.entries(regions).map(([code, data]) => {
      const patterns = data.patterns;
      // Find top 3 patterns
      const topPatterns = Object.entries(patterns)
        .filter(([k]) => k !== 'avgLength')
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4);
      
      const topTitle = data.topTitles?.[0];
      
      return `
        <div class="regional-profile-card">
          <div class="regional-profile-header">
            <span class="regional-profile-name">${data.name}</span>
            <span class="regional-profile-count">${data.videoCount} videos</span>
          </div>
          <div class="regional-profile-patterns">
            ${topPatterns.map(([p, v], i) => `
              <span class="pattern-badge ${i === 0 ? 'highlight' : ''}">${patternLabels[p]?.split(' ')[0] || ''} ${v}%</span>
            `).join('')}
          </div>
          ${topTitle ? `
            <div class="regional-profile-top">
              <div class="regional-profile-top-label">#1 Trending:</div>
              <div class="regional-profile-top-title" 
                   onclick="useInScorer('${escapeHtml(topTitle.title)}')"
                   title="${escapeHtml(topTitle.title)} — ${formatViews(topTitle.views)} views">
                ${escapeHtml(topTitle.title.length > 50 ? topTitle.title.substring(0, 50) + '...' : topTitle.title)}
              </div>
            </div>
          ` : ''}
        </div>
      `;
    }).join('');
  }
  
  function renderTraits(uniqueFinds) {
    const container = document.getElementById('regional-traits');
    
    if (!uniqueFinds || uniqueFinds.length === 0) {
      container.innerHTML = '<p class="no-data">All regions show similar patterns</p>';
      return;
    }
    
    container.innerHTML = uniqueFinds.map(find => `
      <div class="regional-trait-card">
        <span class="trait-region">${find.regionName}</span>
        <div class="trait-items">
          ${find.traits.map(t => `
            <span class="trait-item ${t.direction}">
              ${patternLabels[t.pattern]?.split(' ')[0] || ''} ${t.pattern}
              <span class="trait-diff">${t.direction === 'more' ? '+' : ''}${t.diff}%</span>
            </span>
          `).join('')}
        </div>
      </div>
    `).join('');
  }
  
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML.replace(/'/g, "\\'").replace(/"/g, '\\"');
  }
  
  function formatViews(views) {
    if (!views) return '0';
    if (views >= 1000000) return (views / 1000000).toFixed(1) + 'M';
    if (views >= 1000) return (views / 1000).toFixed(1) + 'K';
    return views.toString();
  }
  
  function showToast(message, type = 'info') {
    if (window.showToast) {
      window.showToast(message, type);
    } else {
      alert(message);
    }
  }
  
  // Initialize
  function init() {
    const btn = document.getElementById('compare-regions-btn');
    if (btn) {
      btn.addEventListener('click', compareRegions);
    }
    
    // Add to command palette
    if (window.commandPaletteCommands) {
      window.commandPaletteCommands.push({
        id: 'regional-comparison',
        name: 'Regional Pattern Comparison',
        shortcut: '',
        category: 'Analysis',
        action: () => {
          // Switch to analysis tab
          document.querySelector('[data-tab="analysis"]')?.click();
          // Scroll to the section
          setTimeout(() => {
            document.querySelector('.regional-comparison-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 100);
        }
      });
    }
    
    console.log('🌍 Regional Pattern Comparison loaded');
  }
  
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

// ============================================
// PATTERN RECOGNITION QUIZ
// ============================================
(function() {
  'use strict';
  
  const QUIZ_STORAGE_KEY = 'yta_pattern_quiz';
  
  // Pattern definitions for the quiz
  const PATTERNS = {
    question: { label: '❓ Question', detect: (t) => /\?$/.test(t), explanation: 'Ends with a question mark' },
    number: { label: '🔢 Number', detect: (t) => /\d/.test(t), explanation: 'Contains numbers for specificity' },
    emoji: { label: '😊 Emoji', detect: (t) => /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]/u.test(t), explanation: 'Uses emoji for visual appeal' },
    howto: { label: '📚 How-To', detect: (t) => /^how\s+to/i.test(t), explanation: 'Tutorial/educational format' },
    brackets: { label: '【】 Brackets', detect: (t) => /[\[\]【】\(\)]/.test(t), explanation: 'Uses brackets for context/tags' },
    caps: { label: '🔠 ALL CAPS', detect: (t) => /[A-Z]{3,}/.test(t), explanation: 'Has emphasized CAPS words' },
    listicle: { label: '📝 Listicle', detect: (t) => /^\d+\s/i.test(t) || /^top\s+\d/i.test(t), explanation: 'List format (starts with number)' },
    colon: { label: '➡️ Colon/Pipe', detect: (t) => /[:|]/.test(t), explanation: 'Uses colon/pipe for structure' },
    challenge: { label: '🏆 Challenge', detect: (t) => /challenge|vs\.?|versus|battle/i.test(t), explanation: 'Challenge/competition format' },
    reaction: { label: '😱 Reaction', detect: (t) => /react|reaction|responds?|watching/i.test(t), explanation: 'Reaction content format' },
    secret: { label: '🤫 Secret/Reveal', detect: (t) => /secret|reveal|truth|hidden|exposed/i.test(t), explanation: 'Mystery/reveal format' },
    urgency: { label: '⚡ Urgency', detect: (t) => /now|today|must|need|stop|don\'?t|before|after/i.test(t), explanation: 'Creates urgency/FOMO' }
  };
  
  let quizData = loadQuizData();
  let currentQuiz = null;
  let currentQuestion = 0;
  let quizAnswers = [];
  let quizStartTime = null;
  let questionStartTime = null;
  
  function loadQuizData() {
    try {
      const saved = localStorage.getItem(QUIZ_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to load quiz data:', e);
    }
    return {
      totalPlayed: 0,
      totalCorrect: 0,
      totalQuestions: 0,
      bestStreak: 0,
      currentStreak: 0,
      lastPlayed: null,
      history: []
    };
  }
  
  function saveQuizData() {
    try {
      localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(quizData));
    } catch (e) {
      console.error('Failed to save quiz data:', e);
    }
  }
  
  function getMasteryLevel(accuracy) {
    if (accuracy >= 90) return 'Master';
    if (accuracy >= 75) return 'Expert';
    if (accuracy >= 60) return 'Advanced';
    if (accuracy >= 40) return 'Intermediate';
    return 'Beginner';
  }
  
  function updateMiniStats() {
    const accuracy = quizData.totalQuestions > 0 
      ? Math.round((quizData.totalCorrect / quizData.totalQuestions) * 100) 
      : 0;
    const accEl = document.getElementById('quiz-accuracy-mini');
    const streakEl = document.getElementById('quiz-streak-mini');
    
    if (accEl) accEl.textContent = `🎯 ${accuracy > 0 ? accuracy + '%' : '--'}`;
    if (streakEl) streakEl.textContent = `🔥 ${quizData.currentStreak}`;
  }
  
  function updateHistoryStats() {
    const totalEl = document.getElementById('quiz-total-played');
    const correctEl = document.getElementById('quiz-total-correct');
    const streakEl = document.getElementById('quiz-best-streak');
    const levelEl = document.getElementById('quiz-mastery-level');
    
    const accuracy = quizData.totalQuestions > 0 
      ? (quizData.totalCorrect / quizData.totalQuestions) * 100 
      : 0;
    
    if (totalEl) totalEl.textContent = quizData.totalPlayed;
    if (correctEl) correctEl.textContent = quizData.totalCorrect;
    if (streakEl) streakEl.textContent = quizData.bestStreak;
    if (levelEl) levelEl.textContent = getMasteryLevel(accuracy);
  }
  
  function getVideosForQuiz() {
    // Try to get videos from the app's cached trending data
    if (window.app && window.app.videos && window.app.videos.length > 0) {
      return window.app.videos;
    }
    // Fallback: try localStorage
    try {
      const cached = localStorage.getItem('yta_trending_cache');
      if (cached) {
        const data = JSON.parse(cached);
        if (data.videos && data.videos.length > 0) return data.videos;
      }
    } catch (e) {}
    return [];
  }
  
  function generateQuizQuestions(mode, difficulty) {
    const videos = getVideosForQuiz();
    if (videos.length < 5) {
      showToast('Load trending videos first to start the quiz!', 'error');
      return null;
    }
    
    const questionCount = { easy: 5, medium: 10, hard: 15 }[difficulty] || 10;
    const shuffled = [...videos].sort(() => Math.random() - 0.5);
    const questions = [];
    
    if (mode === 'identify') {
      // Pattern identification mode
      for (let i = 0; i < Math.min(questionCount, shuffled.length); i++) {
        const video = shuffled[i];
        const patterns = Object.entries(PATTERNS)
          .filter(([key, p]) => p.detect(video.title))
          .map(([key, p]) => key);
        
        questions.push({
          type: 'identify',
          title: video.title,
          views: video.viewCount,
          channel: video.channelTitle,
          correctPatterns: patterns,
          allPatterns: Object.keys(PATTERNS)
        });
      }
    } else if (mode === 'predict') {
      // Title battle mode
      for (let i = 0; i < Math.min(questionCount, Math.floor(shuffled.length / 2)); i++) {
        const videoA = shuffled[i * 2];
        const videoB = shuffled[i * 2 + 1];
        const winner = videoA.viewCount > videoB.viewCount ? 'a' : 'b';
        
        questions.push({
          type: 'predict',
          titleA: videoA.title,
          titleB: videoB.title,
          viewsA: videoA.viewCount,
          viewsB: videoB.viewCount,
          channelA: videoA.channelTitle,
          channelB: videoB.channelTitle,
          correct: winner
        });
      }
    } else if (mode === 'score') {
      // Score guess mode
      for (let i = 0; i < Math.min(questionCount, shuffled.length); i++) {
        const video = shuffled[i];
        // Calculate actual score using the app's scoring function if available
        let actualScore = 50;
        if (window.app && typeof window.app.calculateTitleScore === 'function') {
          try {
            const scoreResult = window.app.calculateTitleScore(video.title);
            actualScore = scoreResult.score || 50;
          } catch (e) {
            actualScore = estimateScore(video.title);
          }
        } else {
          actualScore = estimateScore(video.title);
        }
        
        questions.push({
          type: 'score',
          title: video.title,
          views: video.viewCount,
          channel: video.channelTitle,
          actualScore: actualScore
        });
      }
    }
    
    return questions;
  }
  
  function estimateScore(title) {
    // Simple score estimation based on patterns
    let score = 50;
    if (/\?$/.test(title)) score += 5;
    if (/\d/.test(title)) score += 5;
    if (/[\u{1F300}-\u{1F9FF}]/u.test(title)) score += 3;
    if (title.length >= 40 && title.length <= 60) score += 10;
    else if (title.length < 30) score -= 10;
    if (/^how\s+to/i.test(title)) score += 8;
    if (/[\[\]【】\(\)]/.test(title)) score += 5;
    if (/[A-Z]{3,}/.test(title)) score += 3;
    if (/secret|reveal|truth/i.test(title)) score += 5;
    return Math.min(100, Math.max(0, score));
  }
  
  function startQuiz() {
    const mode = document.querySelector('.quiz-mode-btn.active')?.dataset.mode || 'identify';
    const difficulty = document.getElementById('quiz-difficulty')?.value || 'medium';
    
    const questions = generateQuizQuestions(mode, difficulty);
    if (!questions || questions.length === 0) return;
    
    currentQuiz = {
      mode,
      difficulty,
      questions,
      totalQuestions: questions.length
    };
    currentQuestion = 0;
    quizAnswers = [];
    quizStartTime = Date.now();
    
    // Show modal
    const modal = document.getElementById('quiz-modal');
    modal?.classList.remove('hidden');
    
    // Show correct mode content
    document.getElementById('quiz-identify-mode')?.classList.toggle('hidden', mode !== 'identify');
    document.getElementById('quiz-battle-mode')?.classList.toggle('hidden', mode !== 'predict');
    document.getElementById('quiz-score-mode')?.classList.toggle('hidden', mode !== 'score');
    
    // Reset state
    document.getElementById('quiz-question-area')?.classList.remove('hidden');
    document.getElementById('quiz-feedback')?.classList.add('hidden');
    document.getElementById('quiz-results')?.classList.add('hidden');
    
    showQuestion(0);
  }
  
  function showQuestion(index) {
    if (!currentQuiz || index >= currentQuiz.questions.length) {
      showResults();
      return;
    }
    
    currentQuestion = index;
    questionStartTime = Date.now();
    const q = currentQuiz.questions[index];
    
    // Update progress
    const progress = ((index) / currentQuiz.totalQuestions) * 100;
    const progressFill = document.getElementById('quiz-progress-fill');
    if (progressFill) progressFill.style.width = `${progress}%`;
    
    document.getElementById('quiz-question-number').textContent = 
      `Question ${index + 1}/${currentQuiz.totalQuestions}`;
    
    // Show question area, hide feedback
    document.getElementById('quiz-question-area')?.classList.remove('hidden');
    document.getElementById('quiz-feedback')?.classList.add('hidden');
    
    if (q.type === 'identify') {
      showIdentifyQuestion(q);
    } else if (q.type === 'predict') {
      showPredictQuestion(q);
    } else if (q.type === 'score') {
      showScoreQuestion(q);
    }
  }
  
  function showIdentifyQuestion(q) {
    document.getElementById('quiz-title-text').textContent = q.title;
    document.getElementById('quiz-title-views').textContent = `${formatViews(q.views)} views`;
    
    const optionsEl = document.getElementById('quiz-pattern-options');
    optionsEl.innerHTML = q.allPatterns.map(key => {
      const p = PATTERNS[key];
      return `
        <label class="quiz-pattern-option" data-pattern="${key}">
          <input type="checkbox" name="pattern" value="${key}">
          <span class="pattern-label">${p.label}</span>
        </label>
      `;
    }).join('');
    
    // Add click handlers
    optionsEl.querySelectorAll('.quiz-pattern-option').forEach(opt => {
      opt.addEventListener('click', (e) => {
        if (e.target.tagName !== 'INPUT') {
          const checkbox = opt.querySelector('input');
          checkbox.checked = !checkbox.checked;
        }
        opt.classList.toggle('selected', opt.querySelector('input').checked);
      });
    });
  }
  
  function showPredictQuestion(q) {
    document.getElementById('quiz-battle-a').textContent = q.titleA;
    document.getElementById('quiz-battle-b').textContent = q.titleB;
    
    // Reset selection
    document.querySelectorAll('.quiz-battle-option').forEach(btn => {
      btn.classList.remove('selected', 'correct', 'incorrect');
    });
    
    // Add click handlers
    document.querySelectorAll('.quiz-battle-option').forEach(btn => {
      const handler = () => {
        document.querySelectorAll('.quiz-battle-option').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
      };
      btn.onclick = handler;
    });
  }
  
  function showScoreQuestion(q) {
    document.getElementById('quiz-score-title').textContent = q.title;
    
    const slider = document.getElementById('quiz-score-input');
    const display = document.getElementById('quiz-score-display');
    
    slider.value = 50;
    display.textContent = '50';
    
    slider.oninput = () => {
      display.textContent = slider.value;
    };
  }
  
  function submitAnswer() {
    if (!currentQuiz) return;
    
    const q = currentQuiz.questions[currentQuestion];
    let isCorrect = false;
    let partialCorrect = false;
    let feedback = {};
    
    if (q.type === 'identify') {
      const selected = Array.from(document.querySelectorAll('.quiz-pattern-option input:checked'))
        .map(el => el.value);
      
      const correctSet = new Set(q.correctPatterns);
      const selectedSet = new Set(selected);
      
      const correctCount = selected.filter(p => correctSet.has(p)).length;
      const wrongCount = selected.filter(p => !correctSet.has(p)).length;
      const missedCount = q.correctPatterns.filter(p => !selectedSet.has(p)).length;
      
      isCorrect = correctCount === q.correctPatterns.length && wrongCount === 0;
      partialCorrect = correctCount > 0 && !isCorrect;
      
      feedback = {
        correct: q.correctPatterns,
        selected,
        correctCount,
        wrongCount,
        missedCount
      };
      
      // Highlight correct/incorrect
      document.querySelectorAll('.quiz-pattern-option').forEach(opt => {
        const pattern = opt.dataset.pattern;
        const isSelected = selectedSet.has(pattern);
        const shouldBeSelected = correctSet.has(pattern);
        
        if (isSelected && shouldBeSelected) opt.classList.add('correct');
        else if (isSelected && !shouldBeSelected) opt.classList.add('incorrect');
        else if (!isSelected && shouldBeSelected) opt.classList.add('missed');
      });
      
    } else if (q.type === 'predict') {
      const selected = document.querySelector('.quiz-battle-option.selected')?.dataset.choice;
      
      if (!selected) {
        showToast('Please select a title!', 'error');
        return;
      }
      
      isCorrect = selected === q.correct;
      feedback = {
        selected,
        correct: q.correct,
        viewsA: q.viewsA,
        viewsB: q.viewsB
      };
      
      // Highlight correct/incorrect
      document.querySelectorAll('.quiz-battle-option').forEach(btn => {
        const choice = btn.dataset.choice;
        if (choice === q.correct) btn.classList.add('correct');
        else if (choice === selected && choice !== q.correct) btn.classList.add('incorrect');
      });
      
    } else if (q.type === 'score') {
      const guessed = parseInt(document.getElementById('quiz-score-input').value);
      const actual = q.actualScore;
      const diff = Math.abs(guessed - actual);
      
      isCorrect = diff <= 10; // Within 10 points is correct
      partialCorrect = diff <= 20 && !isCorrect;
      
      feedback = {
        guessed,
        actual,
        diff
      };
    }
    
    // Record answer
    const answer = {
      questionIndex: currentQuestion,
      correct: isCorrect,
      partial: partialCorrect,
      feedback,
      timeMs: Date.now() - questionStartTime
    };
    quizAnswers.push(answer);
    
    // Update streak
    if (isCorrect) {
      quizData.currentStreak++;
      quizData.totalCorrect++;
      if (quizData.currentStreak > quizData.bestStreak) {
        quizData.bestStreak = quizData.currentStreak;
      }
    } else {
      quizData.currentStreak = 0;
    }
    quizData.totalQuestions++;
    
    showFeedback(q, answer);
  }
  
  function showFeedback(q, answer) {
    document.getElementById('quiz-question-area')?.classList.add('hidden');
    document.getElementById('quiz-feedback')?.classList.remove('hidden');
    
    const resultEl = document.getElementById('feedback-result');
    const iconEl = document.getElementById('feedback-icon');
    const textEl = document.getElementById('feedback-text');
    const explEl = document.getElementById('feedback-explanation');
    
    resultEl.className = 'feedback-result';
    
    if (answer.correct) {
      resultEl.classList.add('correct');
      iconEl.textContent = '✅';
      textEl.textContent = 'Correct!';
    } else if (answer.partial) {
      resultEl.classList.add('partial');
      iconEl.textContent = '🟡';
      textEl.textContent = 'Partially Correct';
    } else {
      resultEl.classList.add('incorrect');
      iconEl.textContent = '❌';
      textEl.textContent = 'Incorrect';
    }
    
    // Build explanation
    let explHTML = '';
    
    if (q.type === 'identify') {
      const patterns = answer.feedback.correct.map(key => PATTERNS[key]?.label || key);
      explHTML = `
        <h4>Patterns in this title:</h4>
        <div class="feedback-patterns">
          ${patterns.map(p => `<span class="feedback-pattern-tag">${p}</span>`).join('')}
        </div>
        ${answer.feedback.correctCount > 0 && !answer.correct ? 
          `<p class="feedback-tip">✓ You got ${answer.feedback.correctCount} right${answer.feedback.missedCount > 0 ? `, but missed ${answer.feedback.missedCount}` : ''}${answer.feedback.wrongCount > 0 ? ` and had ${answer.feedback.wrongCount} wrong` : ''}</p>` : ''
        }
        ${patterns.length === 0 ? '<p class="feedback-tip">This title uses minimal obvious patterns — sometimes simple works!</p>' : ''}
      `;
    } else if (q.type === 'predict') {
      const winnerTitle = answer.feedback.correct === 'a' ? q.titleA : q.titleB;
      explHTML = `
        <h4>The winner was Title ${answer.feedback.correct.toUpperCase()}</h4>
        <p class="feedback-tip">"${winnerTitle}"</p>
        <div class="feedback-views">
          <strong>Title A:</strong> ${formatViews(answer.feedback.viewsA)} views<br>
          <strong>Title B:</strong> ${formatViews(answer.feedback.viewsB)} views
        </div>
      `;
    } else if (q.type === 'score') {
      explHTML = `
        <h4>Score Comparison</h4>
        <p class="feedback-tip">
          Your guess: <strong>${answer.feedback.guessed}</strong><br>
          Actual score: <strong>${answer.feedback.actual}</strong><br>
          Difference: <strong>${answer.feedback.diff} points</strong>
        </p>
        ${answer.correct ? '<p>🎯 Within 10 points — excellent intuition!</p>' : 
          answer.partial ? '<p>📊 Within 20 points — getting closer!</p>' : 
          '<p>💪 Keep practicing to develop your scoring intuition!</p>'}
      `;
    }
    
    explEl.innerHTML = explHTML;
    
    // Check if last question
    const nextBtn = document.getElementById('quiz-next-btn');
    if (currentQuestion >= currentQuiz.totalQuestions - 1) {
      nextBtn.textContent = 'See Results →';
    } else {
      nextBtn.textContent = 'Next Question →';
    }
  }
  
  function nextQuestion() {
    if (currentQuestion >= currentQuiz.totalQuestions - 1) {
      showResults();
    } else {
      showQuestion(currentQuestion + 1);
    }
  }
  
  function skipQuestion() {
    quizAnswers.push({
      questionIndex: currentQuestion,
      correct: false,
      skipped: true,
      timeMs: Date.now() - questionStartTime
    });
    quizData.currentStreak = 0;
    quizData.totalQuestions++;
    nextQuestion();
  }
  
  function showResults() {
    const totalTime = Math.round((Date.now() - quizStartTime) / 1000);
    const correctCount = quizAnswers.filter(a => a.correct).length;
    const percentage = Math.round((correctCount / currentQuiz.totalQuestions) * 100);
    const bestStreak = quizAnswers.reduce((max, a, i) => {
      if (!a.correct) return max;
      let streak = 1;
      for (let j = i + 1; j < quizAnswers.length && quizAnswers[j].correct; j++) streak++;
      return Math.max(max, streak);
    }, 0);
    
    // Update quiz data
    quizData.totalPlayed++;
    quizData.lastPlayed = new Date().toISOString();
    quizData.history.push({
      mode: currentQuiz.mode,
      difficulty: currentQuiz.difficulty,
      score: percentage,
      correct: correctCount,
      total: currentQuiz.totalQuestions,
      time: totalTime,
      date: new Date().toISOString()
    });
    if (quizData.history.length > 50) quizData.history = quizData.history.slice(-50);
    saveQuizData();
    
    // Show results
    document.getElementById('quiz-question-area')?.classList.add('hidden');
    document.getElementById('quiz-feedback')?.classList.add('hidden');
    document.getElementById('quiz-results')?.classList.remove('hidden');
    
    // Update progress bar to 100%
    const progressFill = document.getElementById('quiz-progress-fill');
    if (progressFill) progressFill.style.width = '100%';
    
    // Grade
    let grade, gradeText, emoji;
    if (percentage >= 90) { grade = 'A+'; gradeText = 'Pattern Master!'; emoji = '🏆'; }
    else if (percentage >= 80) { grade = 'A'; gradeText = 'Pattern Expert'; emoji = '🌟'; }
    else if (percentage >= 70) { grade = 'B'; gradeText = 'Well Done!'; emoji = '👏'; }
    else if (percentage >= 60) { grade = 'C'; gradeText = 'Good Effort'; emoji = '💪'; }
    else if (percentage >= 50) { grade = 'D'; gradeText = 'Keep Practicing'; emoji = '📚'; }
    else { grade = 'F'; gradeText = 'Study Up!'; emoji = '🎯'; }
    
    document.getElementById('results-emoji').textContent = emoji;
    document.getElementById('results-title').textContent = 
      percentage >= 70 ? 'Quiz Complete!' : 'Keep Practicing!';
    document.getElementById('results-score').textContent = percentage;
    document.getElementById('results-correct').textContent = correctCount;
    document.getElementById('results-total').textContent = currentQuiz.totalQuestions;
    document.getElementById('results-streak').textContent = bestStreak;
    document.getElementById('results-time').textContent = `${totalTime}s`;
    
    const gradeEl = document.getElementById('results-grade');
    gradeEl.querySelector('.grade-letter').textContent = grade;
    gradeEl.querySelector('.grade-text').textContent = gradeText;
    
    // Animate score ring
    const ring = document.getElementById('results-ring');
    if (ring) {
      const circumference = 2 * Math.PI * 45;
      const offset = circumference - (percentage / 100) * circumference;
      setTimeout(() => {
        ring.style.strokeDashoffset = offset;
      }, 100);
    }
    
    // Insights
    const insightsEl = document.getElementById('results-insights');
    const insights = [];
    
    if (currentQuiz.mode === 'identify') {
      const patternMisses = {};
      quizAnswers.forEach((a, i) => {
        if (!a.correct && a.feedback?.correct) {
          a.feedback.correct.forEach(p => {
            patternMisses[p] = (patternMisses[p] || 0) + 1;
          });
        }
      });
      const mostMissed = Object.entries(patternMisses).sort((a, b) => b[1] - a[1])[0];
      if (mostMissed) {
        insights.push(`📊 You often missed the "${PATTERNS[mostMissed[0]]?.label || mostMissed[0]}" pattern`);
      }
    }
    
    if (percentage >= 80) {
      insights.push('🎯 Excellent pattern recognition skills!');
    }
    if (bestStreak >= 5) {
      insights.push(`🔥 Impressive ${bestStreak}-answer streak!`);
    }
    if (totalTime < currentQuiz.totalQuestions * 8) {
      insights.push('⚡ Quick thinking! You answered fast.');
    }
    if (percentage < 50) {
      insights.push('💡 Tip: Look for numbers, questions, and emotional words');
    }
    
    insightsEl.innerHTML = insights.length > 0 ? `
      <h4>💡 Insights</h4>
      ${insights.map(i => `<div class="insight-item">${i}</div>`).join('')}
    ` : '';
    
    // Update mini stats
    updateMiniStats();
    updateHistoryStats();
    
    // Check achievements
    checkQuizAchievements(percentage, correctCount, bestStreak);
  }
  
  function checkQuizAchievements(percentage, correctCount, streak) {
    if (typeof window.checkAchievement !== 'function') return;
    
    // Quiz-related achievements
    if (quizData.totalPlayed >= 1) window.checkAchievement?.('quiz_first');
    if (quizData.totalPlayed >= 10) window.checkAchievement?.('quiz_veteran');
    if (percentage === 100) window.checkAchievement?.('quiz_perfect');
    if (streak >= 10) window.checkAchievement?.('quiz_streak_10');
    if (quizData.bestStreak >= 20) window.checkAchievement?.('quiz_streak_20');
  }
  
  function closeQuiz() {
    document.getElementById('quiz-modal')?.classList.add('hidden');
    currentQuiz = null;
    currentQuestion = 0;
    quizAnswers = [];
  }
  
  function formatViews(views) {
    if (!views) return '0';
    if (views >= 1000000) return (views / 1000000).toFixed(1) + 'M';
    if (views >= 1000) return (views / 1000).toFixed(1) + 'K';
    return views.toString();
  }
  
  function showToast(msg, type) {
    if (window.showToast) window.showToast(msg, type);
    else console.log(msg);
  }
  
  // Initialize
  function init() {
    // Mode selection
    document.querySelectorAll('.quiz-mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.quiz-mode-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });
    
    // Start button
    document.getElementById('start-quiz-btn')?.addEventListener('click', startQuiz);
    
    // Modal controls
    document.getElementById('close-quiz')?.addEventListener('click', closeQuiz);
    document.getElementById('quiz-submit-btn')?.addEventListener('click', submitAnswer);
    document.getElementById('quiz-skip-btn')?.addEventListener('click', skipQuestion);
    document.getElementById('quiz-next-btn')?.addEventListener('click', nextQuestion);
    document.getElementById('quiz-retry-btn')?.addEventListener('click', () => {
      document.getElementById('quiz-results')?.classList.add('hidden');
      startQuiz();
    });
    document.getElementById('quiz-close-btn')?.addEventListener('click', closeQuiz);
    
    // Close on escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !document.getElementById('quiz-modal')?.classList.contains('hidden')) {
        closeQuiz();
      }
    });
    
    // Close on backdrop click
    document.getElementById('quiz-modal')?.addEventListener('click', (e) => {
      if (e.target.id === 'quiz-modal') closeQuiz();
    });
    
    // Load stats
    updateMiniStats();
    updateHistoryStats();
    
    // Add to command palette
    if (window.commandPaletteCommands) {
      window.commandPaletteCommands.push({
        id: 'pattern-quiz',
        name: 'Pattern Recognition Quiz',
        desc: 'Test your pattern identification skills',
        icon: '🧠',
        category: 'Analysis',
        action: () => {
          document.querySelector('[data-tab="analysis"]')?.click();
          setTimeout(() => {
            document.querySelector('.pattern-quiz-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 100);
        }
      });
      window.commandPaletteCommands.push({
        id: 'start-quiz',
        name: 'Start Pattern Quiz',
        desc: 'Begin a new pattern recognition quiz',
        icon: '🚀',
        category: 'Quick Tools',
        action: () => {
          document.querySelector('[data-tab="analysis"]')?.click();
          setTimeout(startQuiz, 200);
        }
      });
    }
    
    console.log('🧠 Pattern Recognition Quiz loaded');
  }
  
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
