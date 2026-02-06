(function(){
  'use strict';

  const badge = document.getElementById('oauth-badge');
  const text = document.getElementById('oauth-text');
  const btnConnect = document.getElementById('btn-connect');
  const btnRefresh = document.getElementById('btn-refresh');

  const videoIdInput = document.getElementById('video-id');
  const btnPull = document.getElementById('btn-pull');
  const outcomesPreview = document.getElementById('outcomes-preview');

  function setBadge(state, label){
    badge.className = 'badge ' + state;
    text.textContent = label;
  }

  async function fetchOAuthStatus(){
    try {
      const res = await fetch('/api/oauth/status');
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'status_failed');

      if (!data.configured) {
        setBadge('warn', 'Not configured');
        btnConnect.disabled = true;
        btnConnect.textContent = 'Connect (needs env)';
        return;
      }

      if (data.authenticated && !data.tokenExpired) {
        setBadge('ok', 'Connected');
        btnConnect.disabled = true;
        btnConnect.textContent = 'Connected';
      } else {
        setBadge('off', 'Not connected');
        btnConnect.disabled = false;
        btnConnect.textContent = 'Connect (placeholder)';
      }

    } catch (err) {
      console.error(err);
      setBadge('off', 'Error');
      btnConnect.disabled = true;
    }
  }

  async function startOAuth(){
    // This uses the existing /api/oauth/start endpoint. If it is unconfigured,
    // it will return a 503 with JSON.
    try {
      const res = await fetch('/api/oauth/start');
      const data = await res.json();
      if (!data.ok) throw new Error(data.message || data.error || 'oauth_start_failed');
      window.open(data.authUrl, 'oauth_popup', 'width=600,height=700');
    } catch (err) {
      alert('OAuth start failed: ' + err.message);
    }
  }

  async function refreshOutcomes(){
    try {
      const res = await fetch('/api/outcomes/list?limit=10');
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'outcomes_list_failed');
      outcomesPreview.textContent = JSON.stringify(data.items, null, 2);
    } catch (err) {
      outcomesPreview.textContent = 'Failed to load outcomes: ' + err.message;
    }
  }

  async function pullSnapshot(){
    const videoId = (videoIdInput.value || '').trim();
    if (!videoId) return alert('Enter a videoId');

    btnPull.disabled = true;
    btnPull.textContent = 'Pulling…';
    try {
      const res = await fetch('/api/outcomes/pull', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ videoId })
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'pull_failed');
      await refreshOutcomes();
    } catch (err) {
      alert('Pull failed: ' + err.message);
    } finally {
      btnPull.disabled = false;
      btnPull.textContent = 'Pull snapshot → store outcome';
    }
  }

  btnRefresh.addEventListener('click', fetchOAuthStatus);
  btnConnect.addEventListener('click', startOAuth);
  btnPull.addEventListener('click', pullSnapshot);

  // init
  fetchOAuthStatus();
  refreshOutcomes();
})();
