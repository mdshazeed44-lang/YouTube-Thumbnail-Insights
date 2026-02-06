(function(){
  const urlInput = document.getElementById('video-url');
  const transcriptInput = document.getElementById('transcript-text');
  const generateBtn = document.getElementById('generate-btn');
  const clearBtn = document.getElementById('clear-btn');
  const statusEl = document.getElementById('status');
  const resultsEl = document.getElementById('results');
  const titlesList = document.getElementById('titles-list');
  const previewRow = document.getElementById('transcript-preview-row');
  const previewSection = document.getElementById('transcript-preview');
  const previewTextEl = document.getElementById('transcript-preview-text');
  const showPreviewCheckbox = document.getElementById('show-transcript-preview');

  function setStatus(text, isError){
    statusEl.textContent = text || '';
    statusEl.className = isError ? 'status error' : 'status';
  }

  function renderTitles(titles){
    titlesList.innerHTML = '';
    if (!titles || titles.length === 0) return;
    titles.forEach(t => {
      const card = document.createElement('div');
      card.className = 'title-card';
      const txt = document.createElement('div');
      txt.className = 'title-text';
      txt.textContent = t.title;
      const meta = document.createElement('div');
      meta.className = 'title-meta';
      meta.textContent = `Score: ${t.score} • Confidence: ${t.confidence || '—'}`;
      const actions = document.createElement('div');
      actions.className = 'title-actions';
      const copy = document.createElement('button');
      copy.textContent = 'Copy';
      copy.className = 'btn-small';
      copy.addEventListener('click', ()=>{ navigator.clipboard.writeText(t.title); });
      actions.appendChild(copy);
      card.appendChild(txt);
      card.appendChild(meta);
      card.appendChild(actions);
      titlesList.appendChild(card);
    });
    resultsEl.classList.remove('hidden');
  }

  function setBusy(isBusy){
    generateBtn.disabled = !!isBusy;
    generateBtn.textContent = isBusy ? 'Generating…' : 'Generate Titles';
  }

  function friendlyError(err){
    const code = err && (err.error || err.code);
    const message = err && (err.message || err.details);

    if (code === 'invalid_url') return 'Please paste a valid YouTube video URL.';
    if (code === 'missing_input') return 'Paste a YouTube URL or transcript text first.';
    if (code === 'private_video') return message || 'This video is private/unlisted. Transcript can’t be fetched without access.';
    if (code === 'no_captions') return 'No captions/transcript available for this video.';
    if (code === 'video_not_found') return 'Video not found (private/removed) or URL is incorrect.';
    if (code === 'rate_limited') return 'Rate limited while fetching transcript. Try again in a bit.';

    return message || (code ? `Error: ${code}` : 'Something went wrong.');
  }

  generateBtn.addEventListener('click', async ()=>{
    setStatus('');
    setBusy(true);
    resultsEl.classList.add('hidden');
    titlesList.innerHTML = '';

    const payload = {};
    const transcript = transcriptInput.value.trim();
    const url = urlInput.value.trim();
    if (transcript) payload.transcript = transcript;
    if (url && !transcript) payload.videoUrl = url;

    // Include retriever options if present
    const retrieverEl = document.getElementById('enable-retriever');
    const creatorIdEl = document.getElementById('creator-id');
    if (retrieverEl && retrieverEl.checked) payload.enableRetriever = true;
    if (creatorIdEl && creatorIdEl.value.trim()) payload.creatorId = creatorIdEl.value.trim();

    try {
      const res = await fetch('/api/generate-titles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json().catch(()=>null);

      if (!res.ok) {
        setStatus(friendlyError(data || { error: res.statusText }), true);
        return;
      }

      // If the server returned a fetched transcriptText, expose the preview toggle
      const transcriptText = data && data.transcriptText;
      if (transcriptText && transcriptText.trim()) {
        previewTextEl.textContent = transcriptText.trim();
        previewRow.style.display = '';
        // default to hidden until user opts in
        previewSection.style.display = 'none';
        previewSection.classList.add('hidden');
        showPreviewCheckbox.checked = false;
      } else {
        // hide preview controls if nothing to show
        previewTextEl.textContent = '';
        previewRow.style.display = 'none';
        previewSection.style.display = 'none';
        previewSection.classList.add('hidden');
      }

      renderTitles((data && data.titles) || []);
      setStatus(`Generated ${ ((data && data.titles) || []).length } titles.`);
    } catch (e){
      setStatus('Network error: '+e.message, true);
    } finally {
      setBusy(false);
    }
  });

  clearBtn.addEventListener('click', ()=>{
    urlInput.value=''; transcriptInput.value=''; titlesList.innerHTML=''; resultsEl.classList.add('hidden'); setStatus('');
  });

  // Toggle transcript preview visibility when checkbox changes
  showPreviewCheckbox.addEventListener('change', ()=>{
    if (showPreviewCheckbox.checked) {
      previewSection.classList.remove('hidden');
      previewSection.style.display = '';
    } else {
      previewSection.classList.add('hidden');
      previewSection.style.display = 'none';
    }
  });
})();