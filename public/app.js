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
    document.getElementById('run-analysis').addEventListener('click', () => this.runAnalysis());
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

  async runAnalysis() {
    if (this.videos.length === 0) {
      alert('Load trending videos first!');
      return;
    }

    const btn = document.getElementById('run-analysis');
    btn.disabled = true;
    btn.textContent = 'Analyzing...';

    try {
      const titles = this.videos.map(v => v.title);
      
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ titles })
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
