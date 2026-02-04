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

      // Call transcript-to-title stub endpoint
      status.textContent = 'Generating titles...';
      const titlesResp = await postJSON('/api/transcript-to-title', { video_id: data.video_id, transcript: data.transcript });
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
    } catch (err) {
      status.textContent = 'Unexpected error: ' + err.message;
    }
  });
}

module.exports = { initTranscriptUI };
module.exports.default = initTranscriptUI;
