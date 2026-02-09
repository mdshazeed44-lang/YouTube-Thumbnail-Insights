/**
 * Title Tester - Frontend Logic
 * A/B testing for video titles
 */

class TitleTester {
  constructor(analyzer) {
    this.analyzer = analyzer;
    this.currentTab = 'dashboard';
    this.selectedVideo = null;
    this.channelVideos = [];
    this.testingPool = [];
    this.init();
  }

  init() {
    console.log('🧪 Title Tester initializing...');
    
    // Setup tab switching
    this.setupTabs();
    
    // Setup video selector
    this.setupVideoSelector();
    
    // Setup testing pool
    this.setupTestingPool();
    
    // Setup results view
    this.setupResults();
    
    // Setup modals
    this.setupModals();
    
    // Setup actions
    this.setupActions();
    
    // Load dashboard
    this.loadDashboard();
  }

  setupTabs() {
    const tabs = document.querySelectorAll('.tt-tab');
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const tabName = tab.dataset.ttTab;
        this.switchTab(tabName);
      });
    });
  }

  switchTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.tt-tab').forEach(tab => {
      tab.classList.toggle('active', tab.dataset.ttTab === tabName);
    });
    
    // Update tab content
    document.querySelectorAll('.tt-tab-content').forEach(content => {
      content.classList.toggle('active', content.id === `tt-${tabName}`);
    });
    
    this.currentTab = tabName;
    
    // Load data for the tab
    if (tabName === 'dashboard') {
      this.loadDashboard();
    } else if (tabName === 'pool') {
      this.loadTestingPool();
    } else if (tabName === 'results') {
      this.loadResults();
    }
  }

  setupVideoSelector() {
    const loadBtn = document.getElementById('tt-load-channel');
    const channelInput = document.getElementById('tt-channel-input');
    
    if (loadBtn) {
      loadBtn.addEventListener('click', () => {
        const channelId = this.extractChannelId(channelInput.value);
        if (channelId) {
          this.loadChannelVideos(channelId);
        } else {
          this.analyzer.toast('Please enter a valid channel ID or URL', 'error');
        }
      });
    }
  }

  extractChannelId(input) {
    input = input.trim();
    
    // Already a channel ID
    if (/^UC[\w-]{22}$/.test(input)) {
      return input;
    }
    
    // Extract from various YouTube URL formats
    const patterns = [
      /youtube\.com\/channel\/(UC[\w-]{22})/,
      /youtube\.com\/c\/([\w-]+)/,
      /youtube\.com\/@([\w-]+)/,
      /youtube\.com\/user\/([\w-]+)/
    ];
    
    for (const pattern of patterns) {
      const match = input.match(pattern);
      if (match) {
        return match[1];
      }
    }
    
    return null;
  }

  async loadChannelVideos(channelId) {
    const sortBy = document.getElementById('tt-sort-videos')?.value || 'oldest';
    const limit = document.getElementById('tt-video-limit')?.value || 50;
    
    // Show loading
    document.getElementById('tt-video-list').style.display = 'none';
    document.getElementById('tt-video-loading').style.display = 'block';
    
    try {
      const response = await fetch(`/api/title-tester/channel-videos?channelId=${channelId}&sortBy=${sortBy}&limit=${limit}`);
      
      if (!response.ok) {
        throw new Error('Failed to load channel videos');
      }
      
      const data = await response.json();
      
      this.channelVideos = data.videos;
      this.renderChannelInfo(data.channel);
      this.renderFilterInfo(data.filtered);
      this.renderVideoList(data.videos);
      
    } catch (error) {
      console.error('Error loading channel videos:', error);
      this.analyzer.toast('Failed to load channel videos', 'error');
    } finally {
      document.getElementById('tt-video-loading').style.display = 'none';
      document.getElementById('tt-video-list').style.display = 'grid';
    }
  }

  renderChannelInfo(channel) {
    const infoDiv = document.getElementById('tt-channel-info');
    if (!infoDiv) return;
    
    document.getElementById('tt-channel-name').textContent = channel.title;
    document.getElementById('tt-channel-subs').textContent = this.formatNumber(channel.subscriber_count);
    document.getElementById('tt-channel-videos').textContent = this.formatNumber(channel.total_videos);
    document.getElementById('tt-channel-avg').textContent = this.formatNumber(Math.round(channel.avg_views || 0));
    
    infoDiv.style.display = 'block';
  }

  renderFilterInfo(filtered) {
    const infoDiv = document.getElementById('tt-filter-info');
    if (!infoDiv) return;
    
    document.getElementById('tt-filter-shorts').textContent = filtered.excluded_shorts || 0;
    document.getElementById('tt-filter-new').textContent = filtered.excluded_new || 0;
    
    infoDiv.style.display = 'flex';
  }

  renderVideoList(videos) {
    const listDiv = document.getElementById('tt-video-list');
    if (!listDiv) return;
    
    if (videos.length === 0) {
      listDiv.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">🎬</div>
          <p>No videos match the filters</p>
          <p class="empty-hint">Try a different channel or adjust filters</p>
        </div>
      `;
      return;
    }
    
    listDiv.innerHTML = videos.map(video => `
      <div class="video-card ${video.recommended ? 'recommended' : ''}" data-video-id="${video.video_id}">
        <img class="video-thumb" src="${video.thumbnail_url}" alt="Thumbnail" loading="lazy">
        <div class="video-content">
          <h4 class="video-title">${this.escapeHtml(video.title)}</h4>
          <div class="video-stats">
            <div>${this.formatNumber(video.views)} views</div>
            <div>${this.formatNumber(Math.round(video.views_per_day))} views/day</div>
            <div>${Math.round(video.age_days)} days old</div>
          </div>
          ${video.suggestions.length > 0 ? `
            <div class="video-tags">
              ${video.suggestions.map(s => `
                <span class="video-tag ${s === 'underperforming' ? 'recommended' : ''}">${s}</span>
              `).join('')}
            </div>
          ` : ''}
        </div>
      </div>
    `).join('');
    
    // Add click handlers
    listDiv.querySelectorAll('.video-card').forEach(card => {
      card.addEventListener('click', () => {
        const videoId = card.dataset.videoId;
        const video = videos.find(v => v.video_id === videoId);
        if (video) {
          this.addVideoToPool(video);
        }
      });
    });
  }

  async addVideoToPool(video) {
    try {
      const response = await fetch('/api/title-tester/add-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          video_id: video.video_id,
          channel_id: video.channel_id,
          channel_title: video.channel_title,
          title: video.title,
          views: video.views,
          publish_date: video.publish_date,
          duration_seconds: video.duration_seconds,
          thumbnail_url: video.thumbnail_url,
          views_per_day: video.views_per_day,
          baseline_daily_rate: video.views_per_day
        })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to add video');
      }
      
      this.analyzer.toast('Video added to testing pool', 'success');
      
      // Switch to pool tab
      this.switchTab('pool');
      
    } catch (error) {
      console.error('Error adding video to pool:', error);
      this.analyzer.toast(error.message, 'error');
    }
  }

  async setupTestingPool() {
    const filterSelect = document.getElementById('tt-pool-filter');
    if (filterSelect) {
      filterSelect.addEventListener('change', () => {
        this.loadTestingPool();
      });
    }
  }

  async loadTestingPool() {
    const filter = document.getElementById('tt-pool-filter')?.value || '';
    
    try {
      const url = filter 
        ? `/api/title-tester/pool?status=${filter}`
        : '/api/title-tester/pool';
      
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error('Failed to load testing pool');
      }
      
      const data = await response.json();
      this.testingPool = data.videos;
      this.renderTestingPool(data.videos);
      
    } catch (error) {
      console.error('Error loading testing pool:', error);
      this.analyzer.toast('Failed to load testing pool', 'error');
    }
  }

  renderTestingPool(videos) {
    const listDiv = document.getElementById('tt-pool-list');
    if (!listDiv) return;
    
    if (videos.length === 0) {
      listDiv.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📝</div>
          <p>No videos in testing pool</p>
          <p class="empty-hint">Add videos from the selector to start building your testing queue</p>
        </div>
      `;
      return;
    }
    
    listDiv.innerHTML = videos.map(video => `
      <div class="pool-item" data-video-id="${video.video_id}">
        <img class="pool-thumb" src="${video.thumbnail_url}" alt="Thumbnail">
        <div class="pool-content">
          <div class="pool-title">${this.escapeHtml(video.original_title)}</div>
          <div class="pool-meta">
            <span>${this.formatNumber(video.views)} views</span>
            <span>${Math.round(video.views_per_day)} views/day</span>
            <span>${new Date(video.added_at).toLocaleDateString()}</span>
          </div>
        </div>
        <span class="pool-status ${video.status}">${video.status}</span>
      </div>
    `).join('');
    
    // Add click handlers
    listDiv.querySelectorAll('.pool-item').forEach(item => {
      item.addEventListener('click', () => {
        const videoId = item.dataset.videoId;
        const video = videos.find(v => v.video_id === videoId);
        if (video) {
          this.openVideoModal(video);
        }
      });
    });
  }

  async loadDashboard() {
    try {
      const response = await fetch('/api/title-tester/status');
      
      if (!response.ok) {
        throw new Error('Failed to load dashboard');
      }
      
      const data = await response.json();
      
      // Update stats
      document.getElementById('tt-stat-videos').textContent = data.stats.total_videos;
      document.getElementById('tt-stat-active').textContent = data.stats.active_tests;
      document.getElementById('tt-stat-completed').textContent = data.stats.completed_tests;
      document.getElementById('tt-stat-alternatives').textContent = data.stats.total_alternatives;
      
      // Update safety banner
      document.getElementById('tt-active-count').textContent = data.safety.active_count;
      
      // Update active tests
      this.renderActiveTests(data.active_tests);
      
      // Update recent activity
      this.renderRecentActivity(data.recent_activity);
      
    } catch (error) {
      console.error('Error loading dashboard:', error);
    }
  }

  renderActiveTests(tests) {
    const container = document.getElementById('tt-active-tests');
    if (!container) return;
    
    if (tests.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">🧪</div>
          <p>No active tests</p>
          <p class="empty-hint">Add videos from the selector or testing pool to start testing</p>
        </div>
      `;
      return;
    }
    
    container.innerHTML = tests.map(test => {
      const timeLeft = this.calculateTimeLeft(test.start_time, test.duration_hours);
      return `
        <div class="test-card">
          <div class="test-info">
            <strong>${this.escapeHtml(test.title_text)}</strong>
            <div class="test-meta">
              <span>${test.channel_title}</span>
              <span>Testing: ${test.test_order} of ${test.total_tests}</span>
            </div>
          </div>
          <div class="test-status">
            <div class="test-progress">
              <div class="progress-bar">
                <div class="progress-fill" style="width: ${timeLeft.percent}%"></div>
              </div>
              <span class="progress-text">${timeLeft.text}</span>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  renderRecentActivity(activities) {
    const container = document.getElementById('tt-recent-activity');
    if (!container) return;
    
    if (activities.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📋</div>
          <p>No activity yet</p>
        </div>
      `;
      return;
    }
    
    container.innerHTML = activities.map(activity => `
      <div class="activity-item">
        <div class="activity-time">${this.formatTimeAgo(activity.changed_at)}</div>
        <div class="activity-desc">${this.formatActivityDescription(activity)}</div>
      </div>
    `).join('');
  }

  formatActivityDescription(activity) {
    const type = activity.change_type;
    const videoTitle = this.escapeHtml(activity.from_title).substring(0, 40);
    
    if (type === 'test_start') {
      return `Started testing "${videoTitle}..."`;
    } else if (type === 'test_end') {
      return `Completed test for "${videoTitle}..."`;
    } else if (type === 'revert') {
      return `Reverted "${videoTitle}..." to original`;
    }
    
    return `Changed title for "${videoTitle}..."`;
  }

  setupResults() {
    const filterSelect = document.getElementById('tt-results-filter');
    if (filterSelect) {
      filterSelect.addEventListener('change', () => {
        this.loadResults();
      });
    }
  }

  async loadResults() {
    // For now, show empty state
    // In a full implementation, this would fetch and display results
    const listDiv = document.getElementById('tt-results-list');
    if (!listDiv) return;
    
    listDiv.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📈</div>
        <p>No test results yet</p>
        <p class="empty-hint">Complete a title test to see performance comparisons</p>
      </div>
    `;
  }

  setupModals() {
    // Video detail modal
    const videoModalClose = document.getElementById('tt-modal-close');
    if (videoModalClose) {
      videoModalClose.addEventListener('click', () => {
        this.closeVideoModal();
      });
    }
    
    // Change log modal
    const changelogClose = document.getElementById('tt-changelog-close');
    if (changelogClose) {
      changelogClose.addEventListener('click', () => {
        this.closeChangeLogModal();
      });
    }
  }

  async openVideoModal(video) {
    this.selectedVideo = video;
    
    const modal = document.getElementById('tt-video-modal');
    if (!modal) return;
    
    // Populate video info
    document.getElementById('tt-modal-title').textContent = video.original_title;
    document.getElementById('tt-modal-thumb').src = video.thumbnail_url;
    document.getElementById('tt-modal-views').textContent = this.formatNumber(video.views);
    document.getElementById('tt-modal-date').textContent = new Date(video.publish_date).toLocaleDateString();
    document.getElementById('tt-modal-vpd').textContent = this.formatNumber(Math.round(video.views_per_day));
    
    // Load alternatives
    await this.loadAlternatives(video.video_id);
    
    // Load schedule
    await this.loadSchedule(video.video_id);
    
    modal.classList.remove('hidden');
  }

  closeVideoModal() {
    const modal = document.getElementById('tt-video-modal');
    if (modal) {
      modal.classList.add('hidden');
    }
    this.selectedVideo = null;
  }

  async loadAlternatives(videoId) {
    try {
      const response = await fetch(`/api/title-tester/alternatives/${videoId}`);
      
      if (!response.ok) {
        throw new Error('Failed to load alternatives');
      }
      
      const data = await response.json();
      this.renderAlternatives(data.alternatives);
      
    } catch (error) {
      console.error('Error loading alternatives:', error);
    }
  }

  renderAlternatives(alternatives) {
    const listDiv = document.getElementById('tt-alternatives-list');
    if (!listDiv) return;
    
    if (alternatives.length === 0) {
      listDiv.innerHTML = `
        <div class="empty-state">
          <p>No alternatives yet</p>
        </div>
      `;
      return;
    }
    
    listDiv.innerHTML = alternatives.map(alt => `
      <div class="alternative-item" data-title-id="${alt.id}">
        <div class="alt-content">
          <div class="alt-title">${this.escapeHtml(alt.title_text)}</div>
          ${alt.score ? `<div class="alt-score">Score: ${alt.score}/100</div>` : ''}
        </div>
        <div class="alt-actions">
          <button class="btn secondary btn-sm" onclick="titleTester.editAlternative(${alt.id})">✏️</button>
          <button class="btn secondary btn-sm" onclick="titleTester.deleteAlternative(${alt.id})">🗑️</button>
        </div>
      </div>
    `).join('');
  }

  async loadSchedule(videoId) {
    try {
      const response = await fetch(`/api/title-tester/schedule/${videoId}`);
      
      if (!response.ok) {
        throw new Error('Failed to load schedule');
      }
      
      const data = await response.json();
      
      if (data.schedule && data.schedule.length > 0) {
        this.renderSchedule(data.schedule);
        document.getElementById('tt-schedule-section').style.display = 'block';
      } else {
        document.getElementById('tt-schedule-section').style.display = 'none';
      }
      
    } catch (error) {
      console.error('Error loading schedule:', error);
    }
  }

  renderSchedule(schedule) {
    const listDiv = document.getElementById('tt-schedule-list');
    if (!listDiv) return;
    
    listDiv.innerHTML = schedule.map((item, index) => `
      <div class="schedule-item">
        <div class="schedule-title">Test ${index + 1}: ${this.escapeHtml(item.title_text)}</div>
        <div class="schedule-meta">
          <span>Duration: ${item.duration_hours}hrs</span>
          <span>Status: ${item.status}</span>
          ${item.start_time ? `<span>Started: ${new Date(item.start_time).toLocaleString()}</span>` : ''}
        </div>
      </div>
    `).join('');
  }

  setupActions() {
    // Generate alternatives
    const generateBtn = document.getElementById('tt-generate-alternatives');
    if (generateBtn) {
      generateBtn.addEventListener('click', () => {
        if (this.selectedVideo) {
          this.generateAlternatives(this.selectedVideo);
        }
      });
    }
    
    // Add manual alternative
    const addBtn = document.getElementById('tt-add-alternative');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        if (this.selectedVideo) {
          this.addManualAlternative(this.selectedVideo);
        }
      });
    }
    
    // Remove video
    const removeBtn = document.getElementById('tt-remove-video');
    if (removeBtn) {
      removeBtn.addEventListener('click', () => {
        if (this.selectedVideo) {
          this.removeVideo(this.selectedVideo);
        }
      });
    }
    
    // View change log
    const changelogBtn = document.getElementById('tt-view-changelog');
    if (changelogBtn) {
      changelogBtn.addEventListener('click', () => {
        this.openChangeLogModal();
      });
    }
    
    // Revert all
    const revertBtn = document.getElementById('tt-revert-all');
    if (revertBtn) {
      revertBtn.addEventListener('click', () => {
        this.revertAll();
      });
    }
  }

  async generateAlternatives(video) {
    try {
      this.analyzer.toast('Generating alternative titles...', 'info');
      
      const response = await fetch('/api/title-tester/generate-alternatives', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          video_id: video.video_id,
          original_title: video.original_title,
          count: 5
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to generate alternatives');
      }
      
      const data = await response.json();
      
      // Save each alternative
      for (const alt of data.alternatives) {
        await fetch('/api/title-tester/alternatives', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            video_id: video.video_id,
            title_text: alt.title_text,
            score_data: alt.score_breakdown
          })
        });
      }
      
      // Reload alternatives
      await this.loadAlternatives(video.video_id);
      
      this.analyzer.toast(`Generated ${data.alternatives.length} alternative titles`, 'success');
      
    } catch (error) {
      console.error('Error generating alternatives:', error);
      this.analyzer.toast('Failed to generate alternatives', 'error');
    }
  }

  async addManualAlternative(video) {
    const titleText = prompt('Enter alternative title:');
    if (!titleText || titleText.trim().length === 0) {
      return;
    }
    
    try {
      const response = await fetch('/api/title-tester/alternatives', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          video_id: video.video_id,
          title_text: titleText.trim(),
          score_data: null
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to add alternative');
      }
      
      // Reload alternatives
      await this.loadAlternatives(video.video_id);
      
      this.analyzer.toast('Alternative added', 'success');
      
    } catch (error) {
      console.error('Error adding alternative:', error);
      this.analyzer.toast('Failed to add alternative', 'error');
    }
  }

  async deleteAlternative(titleId) {
    if (!confirm('Delete this alternative?')) {
      return;
    }
    
    try {
      const response = await fetch(`/api/title-tester/alternatives/${titleId}`, {
        method: 'DELETE'
      });
      
      if (!response.ok) {
        throw new Error('Failed to delete alternative');
      }
      
      // Reload alternatives
      if (this.selectedVideo) {
        await this.loadAlternatives(this.selectedVideo.video_id);
      }
      
      this.analyzer.toast('Alternative deleted', 'success');
      
    } catch (error) {
      console.error('Error deleting alternative:', error);
      this.analyzer.toast('Failed to delete alternative', 'error');
    }
  }

  async removeVideo(video) {
    if (!confirm(`Remove "${video.original_title}" from testing pool?`)) {
      return;
    }
    
    try {
      const response = await fetch(`/api/title-tester/pool/${video.video_id}`, {
        method: 'DELETE'
      });
      
      if (!response.ok) {
        throw new Error('Failed to remove video');
      }
      
      this.closeVideoModal();
      this.loadTestingPool();
      this.loadDashboard();
      
      this.analyzer.toast('Video removed from pool', 'success');
      
    } catch (error) {
      console.error('Error removing video:', error);
      this.analyzer.toast('Failed to remove video', 'error');
    }
  }

  async openChangeLogModal() {
    const modal = document.getElementById('tt-changelog-modal');
    if (!modal) return;
    
    modal.classList.remove('hidden');
    
    // Load change log
    try {
      const response = await fetch('/api/title-tester/change-log?limit=50');
      
      if (!response.ok) {
        throw new Error('Failed to load change log');
      }
      
      const data = await response.json();
      this.renderChangeLog(data.logs);
      
    } catch (error) {
      console.error('Error loading change log:', error);
      this.analyzer.toast('Failed to load change log', 'error');
    }
  }

  closeChangeLogModal() {
    const modal = document.getElementById('tt-changelog-modal');
    if (modal) {
      modal.classList.add('hidden');
    }
  }

  renderChangeLog(logs) {
    const listDiv = document.getElementById('tt-changelog-list');
    if (!listDiv) return;
    
    if (logs.length === 0) {
      listDiv.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📋</div>
          <p>No changes logged yet</p>
        </div>
      `;
      return;
    }
    
    listDiv.innerHTML = logs.map(log => `
      <div class="changelog-item">
        <div class="changelog-meta">
          <span>${new Date(log.changed_at).toLocaleString()}</span>
          <span class="changelog-type ${log.change_type}">${log.change_type}</span>
          <span class="changelog-success ${log.success ? 'yes' : 'no'}">${log.success ? '✅ Applied' : '⏳ Placeholder'}</span>
        </div>
        <div class="changelog-change">
          <span class="changelog-from">From: ${this.escapeHtml(log.from_title)}</span>
          <span class="changelog-to">To: ${this.escapeHtml(log.to_title)}</span>
        </div>
        ${log.notes ? `<div class="changelog-notes">${this.escapeHtml(log.notes)}</div>` : ''}
      </div>
    `).join('');
  }

  async revertAll() {
    if (!confirm('⚠️ This will log revert actions for all videos in the testing pool. OAuth is not yet enabled, so changes are placeholders. Continue?')) {
      return;
    }
    
    try {
      const response = await fetch('/api/title-tester/revert-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      
      if (!response.ok) {
        throw new Error('Failed to revert all');
      }
      
      const data = await response.json();
      
      this.analyzer.toast(data.message, 'success');
      this.loadDashboard();
      this.loadTestingPool();
      
    } catch (error) {
      console.error('Error reverting all:', error);
      this.analyzer.toast('Failed to revert all videos', 'error');
    }
  }

  // Utility Methods
  formatNumber(num) {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  formatTimeAgo(timestamp) {
    const now = new Date();
    const then = new Date(timestamp);
    const diffMs = now - then;
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  }

  calculateTimeLeft(startTime, durationHours) {
    if (!startTime) {
      return { text: 'Not started', percent: 0 };
    }
    
    const start = new Date(startTime);
    const end = new Date(start.getTime() + durationHours * 60 * 60 * 1000);
    const now = new Date();
    
    const totalMs = end - start;
    const elapsedMs = now - start;
    const remainingMs = end - now;
    
    if (remainingMs <= 0) {
      return { text: 'Completed', percent: 100 };
    }
    
    const percent = Math.min(100, (elapsedMs / totalMs) * 100);
    const hoursLeft = Math.ceil(remainingMs / (60 * 60 * 1000));
    
    return {
      text: `${hoursLeft}h remaining`,
      percent: percent
    };
  }
}

// Initialize when analyzer is ready
if (typeof window !== 'undefined') {
  window.titleTester = null;
}
