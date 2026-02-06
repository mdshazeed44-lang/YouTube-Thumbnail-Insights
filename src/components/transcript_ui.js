// Minimal transcript -> title UI wiring
// Attaches to #yt-transcript-form and handles fetch + display

async function postJSON(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json();
}

function el(id) { return document.getElementById(id); }

async function initTranscriptUI() {
  const form = el('yt-transcript-form');
  if (!form) return;
  const urlInput = el('yt-url');
  const status = el('yt-status');
  const transcriptPre = el('yt-transcript');
  const titlesList = el('yt-titles');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    status.textContent = 'Fetching transcript...';
    titlesList.innerHTML = '';
    transcriptPre.textContent = '';
    try {
      const data = await postJSON('/api/fetch-transcript', { url: urlInput.value });
      if (data.error) {
        status.textContent = 'Error: ' + data.error;
        return;
      }
      status.textContent = data.cached ? 'Transcript (cached)' : 'Transcript fetched';
      transcriptPre.textContent = data.transcript.map(t => t.text).join('\n');

      // Call transcript-to-title endpoint (respect Creator Mode if enabled)
      status.textContent = 'Generating titles...';
      try {
        const creatorMode = JSON.parse(localStorage.getItem('yta_creator_mode') || 'false');
        const headers = { 'Content-Type': 'application/json' };
        if (creatorMode) headers['X-YTA-CREATOR-MODE'] = '1';

        // New: allow toggling retriever usage and supplying a creatorId for creator-specific scoring
        // Support both the app's internal stub IDs (yt-*) and the public UI IDs (enable-retriever / creator-id)
        const retrieverToggle = el('yt-enable-retriever') || el('enable-retriever');
        const creatorIdInput = el('yt-creator-id') || el('creator-id');
        const enableRetriever = retrieverToggle ? Boolean(retrieverToggle.checked) : false;
        const creatorId = creatorIdInput ? creatorIdInput.value.trim() : undefined;

        const resp = await fetch('/api/transcript-to-title', {
          method: 'POST',
          headers,
          body: JSON.stringify({ video_id: data.video_id, transcript: data.transcript, enableRetriever, creatorId })
        });
        const titlesResp = await resp.json();

        if (!resp.ok) {
          status.textContent = `Title generation failed (${resp.status}): ${titlesResp.error || resp.statusText}`;
          return;
        }

        if (titlesResp.error) {
          status.textContent = 'Title generation error: ' + titlesResp.error;
          return;
        }

        status.textContent = 'Done';
        titlesResp.titles = titlesResp.titles || [];
        titlesResp.titles.forEach(t => {
          const li = document.createElement('li');
          li.textContent = `${t.title} (${(t.score||0).toFixed(2)})`;
          titlesList.appendChild(li);
        });
      } catch (e) {
        status.textContent = 'Title generation unexpected error: ' + e.message;
      }
    } catch (err) {
      status.textContent = 'Unexpected error: ' + err.message;
    }
  });
}

module.exports = { initTranscriptUI };
module.exports.default = initTranscriptUI;
