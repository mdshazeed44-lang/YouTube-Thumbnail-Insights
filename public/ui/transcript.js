(function(){
  const urlInput = document.getElementById('video-url');
  const transcriptInput = document.getElementById('transcript-text');
  const generateBtn = document.getElementById('generate-btn');
  const clearBtn = document.getElementById('clear-btn');
  const statusEl = document.getElementById('status');
  const resultsEl = document.getElementById('results');
  const titlesList = document.getElementById('titles-list');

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

  generateBtn.addEventListener('click', async ()=>{
    setStatus('Generating…');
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
      if (!res.ok) {
        const err = await res.json().catch(()=>({error: res.statusText}));
        setStatus('Error: ' + (err.error || res.statusText), true);
        return;
      }
      const data = await res.json();
      // Expect data.titles = [{title, score, confidence}] per server contract
      renderTitles(data.titles || []);
      setStatus(`Generated ${ (data.titles||[]).length } titles.`);
    } catch (e){
      setStatus('Network error: '+e.message, true);
    }
  });

  clearBtn.addEventListener('click', ()=>{
    urlInput.value=''; transcriptInput.value=''; titlesList.innerHTML=''; resultsEl.classList.add('hidden'); setStatus('');
  });
})();