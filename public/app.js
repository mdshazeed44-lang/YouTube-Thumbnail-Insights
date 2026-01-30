// YouTube Title Analyzer - Frontend

class TitleAnalyzer {
  constructor() {
    this.videos = [];
    this.init();
  }

  async init() {
    this.setupTabs();
    this.setupControls();
    await this.checkApiStatus();
    await this.loadRegions();
    await this.loadCategories();
    await this.loadTrending();
  }

  setupTabs() {
    document.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        
        tab.classList.add('active');
        document.getElementById(tab.dataset.tab).classList.add('active');
      });
    });
  }

  setupControls() {
    document.getElementById('refresh-btn').addEventListener('click', () => this.loadTrending());
    document.getElementById('region').addEventListener('change', () => this.loadTrending());
    document.getElementById('category').addEventListener('change', () => this.loadTrending());
  }

  async checkApiStatus() {
    try {
      const res = await fetch('/api/status');
      const data = await res.json();
      
      if (!data.apiKeyConfigured) {
        document.getElementById('api-warning').classList.remove('hidden');
      }
    } catch (e) {
      console.error('Status check failed:', e);
    }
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

    // Show loading state
    btn.disabled = true;
    btnText.textContent = 'Loading...';
    spinner.classList.remove('hidden');
    videoList.innerHTML = '<div class="loading">Fetching trending videos...</div>';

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
      this.renderVideos();
      this.updateStats();
      
      document.getElementById('last-updated').textContent = 
        new Date().toLocaleTimeString();

    } catch (e) {
      console.error('Failed to load trending:', e);
      videoList.innerHTML = '<div class="warning">Failed to load videos. Check console for details.</div>';
    } finally {
      btn.disabled = false;
      btnText.textContent = 'Refresh';
      spinner.classList.add('hidden');
    }
  }

  renderVideos() {
    const videoList = document.getElementById('video-list');
    
    if (this.videos.length === 0) {
      videoList.innerHTML = '<div class="loading">No videos found</div>';
      return;
    }

    videoList.innerHTML = this.videos.map(video => {
      const badges = this.getTitleBadges(video.title);
      const viewCount = this.formatNumber(video.viewCount);
      const likeCount = this.formatNumber(video.likeCount);

      return `
        <div class="video-card">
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
            </div>
          </div>
        </div>
      `;
    }).join('');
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
    
    // Emoji percentage
    const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u;
    const emojiCount = this.videos.filter(v => emojiRegex.test(v.title)).length;
    const emojiPct = Math.round((emojiCount / count) * 100);
    document.getElementById('emoji-count').textContent = emojiPct + '%';
    
    // Number percentage
    const numberCount = this.videos.filter(v => /\d/.test(v.title)).length;
    const numberPct = Math.round((numberCount / count) * 100);
    document.getElementById('number-count').textContent = numberPct + '%';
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

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  window.analyzer = new TitleAnalyzer();
});
