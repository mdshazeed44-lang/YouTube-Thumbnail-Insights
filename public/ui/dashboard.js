/* Lightweight dashboard UI for wiring existing API endpoints */

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  });
  (Array.isArray(children) ? children : [children]).filter(Boolean).forEach((c) => {
    if (typeof c === 'string') node.appendChild(document.createTextNode(c));
    else node.appendChild(c);
  });
  return node;
}

function prettyJson(obj) {
  try { return JSON.stringify(obj, null, 2); } catch { return String(obj); }
}

async function postJson(endpoint, payload, { timeoutMs = 60000 } = {}) {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload || {}),
      signal: controller.signal
    });

    const text = await res.text();
    let json = null;
    try { json = text ? JSON.parse(text) : {}; } catch { json = { raw: text }; }

    if (!res.ok) {
      const err = new Error(json && json.error ? json.error : `Request failed (${res.status})`);
      err.status = res.status;
      err.details = json;
      throw err;
    }

    return { status: res.status, data: json };
  } finally {
    clearTimeout(t);
  }
}

function badgeForStatus(httpStatus) {
  if (httpStatus >= 200 && httpStatus < 300) return { cls: 'ok', text: `OK ${httpStatus}` };
  if (httpStatus === 206) return { cls: 'warn', text: 'Partial (206)' };
  if (httpStatus >= 400) return { cls: 'bad', text: `Error ${httpStatus}` };
  return { cls: '', text: String(httpStatus) };
}

function renderCTRPredictorCard(data) {
  const ctr = data.predictedCTR || {};
  const rating = data.rating || {};
  const factors = data.factors || [];
  const suggestions = data.suggestions || [];
  const potential = data.potential || {};
  
  // Determine gauge color based on CTR
  const ctrMid = parseFloat(ctr.mid) || 3.5;
  let gaugeColor = '#f87171'; // red
  if (ctrMid >= 10) gaugeColor = '#a855f7'; // purple - viral
  else if (ctrMid >= 7) gaugeColor = '#60a5fa'; // blue - excellent
  else if (ctrMid >= 5) gaugeColor = '#34d399'; // green - good
  else if (ctrMid >= 3.5) gaugeColor = '#fbbf24'; // yellow - average
  
  const gaugePercent = Math.min(100, (ctrMid / 15) * 100);
  
  const card = el('div', { class: 'card ctr-card' });
  
  // Header with rating
  const head = el('div', { class: 'card-head' }, [
    el('div', { class: 'card-title', text: `${rating.emoji || '🎯'} CTR Prediction` }),
    el('div', { class: `badge ${rating.tier === 'viral' ? 'ok' : rating.tier === 'excellent' ? 'ok' : rating.tier === 'good' ? 'ok' : 'warn'}`, text: rating.label || 'Unknown' })
  ]);
  card.appendChild(head);
  
  const body = el('div', { class: 'card-body' });
  
  // CTR Gauge visualization
  const gaugeContainer = el('div', { class: 'ctr-gauge-container' });
  gaugeContainer.innerHTML = `
    <div class="ctr-gauge">
      <div class="ctr-gauge-bg"></div>
      <div class="ctr-gauge-fill" style="width: ${gaugePercent}%; background: ${gaugeColor};"></div>
      <div class="ctr-gauge-marks">
        <span style="left:0%">0%</span>
        <span style="left:23%">3.5%</span>
        <span style="left:33%">5%</span>
        <span style="left:47%">7%</span>
        <span style="left:67%">10%</span>
        <span style="left:100%">15%</span>
      </div>
    </div>
    <div class="ctr-value">
      <span class="ctr-range">${ctr.low || '?'}% – ${ctr.high || '?'}%</span>
      <span class="ctr-mid">${ctr.mid || '?'}%</span>
      <span class="ctr-confidence">Confidence: ${data.confidence || 'unknown'}</span>
    </div>
  `;
  body.appendChild(gaugeContainer);
  
  // Factor breakdown
  const factorSection = el('div', { class: 'ctr-factors' });
  factorSection.appendChild(el('h4', { text: 'Factor Analysis' }));
  
  const factorGrid = el('div', { class: 'factor-grid' });
  factors.forEach(f => {
    const factorEl = el('div', { class: `factor-item ${f.matched ? 'matched' : 'missed'}` });
    factorEl.innerHTML = `
      <span class="factor-icon">${f.matched ? '✅' : '○'}</span>
      <span class="factor-label">${f.label}</span>
      <span class="factor-boost">${f.matched ? '+' + f.boost + '%' : '--'}</span>
    `;
    factorGrid.appendChild(factorEl);
  });
  factorSection.appendChild(factorGrid);
  body.appendChild(factorSection);
  
  // Suggestions
  if (suggestions.length > 0) {
    const suggestSection = el('div', { class: 'ctr-suggestions' });
    suggestSection.appendChild(el('h4', { text: '💡 Improvement Suggestions' }));
    
    const suggestList = el('ul', { class: 'suggest-list' });
    suggestions.slice(0, 4).forEach(s => {
      const li = el('li', { class: `priority-${s.priority || 'low'}` });
      li.innerHTML = `
        <span class="suggest-text">${s.text}</span>
        <span class="suggest-boost">+${s.potentialBoost || 0}%</span>
      `;
      suggestList.appendChild(li);
    });
    suggestSection.appendChild(suggestList);
    
    // Potential CTR
    if (potential.improvement && potential.improvement > 0) {
      const potentialEl = el('div', { class: 'ctr-potential' });
      potentialEl.innerHTML = `
        <span>Potential CTR with improvements:</span>
        <strong>${potential.ctr}%</strong>
        <span class="potential-gain">(+${potential.improvement}%)</span>
      `;
      suggestSection.appendChild(potentialEl);
    }
    
    body.appendChild(suggestSection);
  }
  
  // Benchmarks
  const benchmarks = data.benchmarks || {};
  const benchSection = el('div', { class: 'ctr-benchmarks' });
  benchSection.innerHTML = `
    <h4>📊 Benchmarks</h4>
    <div class="benchmark-grid">
      <span class="bench-label">YouTube Average:</span><span>${benchmarks.youtube_average || '3-5%'}</span>
      <span class="bench-label">Good:</span><span>${benchmarks.good || '5-7%'}</span>
      <span class="bench-label">Excellent:</span><span>${benchmarks.excellent || '7-10%'}</span>
      <span class="bench-label">Viral:</span><span>${benchmarks.viral || '10%+'}</span>
    </div>
  `;
  body.appendChild(benchSection);
  
  // Collapsible raw JSON
  const details = el('details', { class: 'raw-json' });
  details.appendChild(el('summary', { text: 'Raw JSON Response' }));
  details.appendChild(el('pre', {}, prettyJson(data)));
  body.appendChild(details);
  
  card.appendChild(body);
  return card;
}

function renderJsonCard({ title, status, data, error }) {
  const isError = !!error;
  const badge = isError ? { cls: 'bad', text: 'Error' } : badgeForStatus(status || 200);

  const head = el('div', { class: 'card-head' }, [
    el('div', { class: 'card-title', text: title }),
    el('div', { class: `badge ${badge.cls}`, text: badge.text })
  ]);

  const body = el('div', { class: 'card-body' });

  if (isError) {
    const msg = error.message || 'Request failed';
    body.appendChild(el('div', { class: 'kv' }, [
      el('div', { text: 'Message' }), el('div', { text: msg }),
      el('div', { text: 'Details' }), el('div', { text: prettyJson(error.details || {}) })
    ]));
    return el('div', { class: 'card' }, [head, body]);
  }

  // Special-case: CTR Predictor
  if (data && typeof data === 'object' && data.predictedCTR && data.factors) {
    return renderCTRPredictorCard(data);
  }

  // Special-case: scorecard
  if (data && typeof data === 'object' && data.breakdown && (data.overallScore !== undefined || data.overallGrade)) {
    const kv = el('div', { class: 'kv' }, [
      el('div', { text: 'Overall' }),
      el('div', { text: `${data.overallScore ?? '--'} / 100 (${data.overallGrade ?? '--'})` }),
      el('div', { text: 'Top issue' }),
      el('div', { text: data.topIssue || '--' }),
      el('div', { text: 'Quick win' }),
      el('div', { text: data.quickWin || '--' })
    ]);
    body.appendChild(kv);

    const table = el('table', { class: 'table' });
    table.appendChild(el('thead', {}, el('tr', {}, [
      el('th', { text: 'Dimension' }),
      el('th', { text: 'Score' }),
      el('th', { text: 'Grade' }),
      el('th', { text: 'Notes' })
    ])));
    const tbody = el('tbody');
    Object.entries(data.breakdown || {}).forEach(([k, v]) => {
      tbody.appendChild(el('tr', {}, [
        el('td', { text: k }),
        el('td', { text: v && v.score !== undefined ? String(Math.round(v.score * 100) / 100) : '--' }),
        el('td', { text: v && v.grade ? v.grade : '--' }),
        el('td', { text: v && v.notes ? v.notes : '' })
      ]));
    });
    table.appendChild(tbody);
    body.appendChild(table);

    const pre = el('pre', {}, prettyJson(data));
    pre.style.maxHeight = '260px';
    body.appendChild(pre);

    return el('div', { class: 'card' }, [head, body]);
  }

  // Default: JSON
  const pre = el('pre', {}, prettyJson(data));
  body.appendChild(pre);
  return el('div', { class: 'card' }, [head, body]);
}

function setNotice(kind, text) {
  const node = document.getElementById('server-status');
  node.classList.remove('ok', 'warn', 'bad');
  if (kind) node.classList.add(kind);
  node.textContent = text;
}

function parseMultiLines(s) {
  return String(s || '')
    .split(/\r?\n|,/) // support newline or comma
    .map((x) => x.trim())
    .filter(Boolean);
}

async function checkServer() {
  try {
    const res = await fetch('/robots.txt', { cache: 'no-store' });
    if (res.ok) setNotice('ok', 'Server: reachable');
    else setNotice('warn', `Server: reachable, but returned ${res.status}`);
  } catch (e) {
    setNotice('bad', `Server: not reachable (${e && e.message ? e.message : String(e)})`);
  }
}

function wireClear(btnId, targetId) {
  document.getElementById(btnId).addEventListener('click', () => {
    document.getElementById(targetId).innerHTML = '';
  });
}

function withLoading(button, fn) {
  return async (...args) => {
    const prev = button.textContent;
    button.disabled = true;
    button.textContent = 'Working…';
    try {
      return await fn(...args);
    } finally {
      button.disabled = false;
      button.textContent = prev;
    }
  };
}

async function run() {
  await checkServer();

  wireClear('clear-channel-results', 'channelResults');
  wireClear('clear-title-results', 'titleResults');
  wireClear('clear-ctr-results', 'ctrResults');
  wireClear('clear-ideas-results', 'ideaResults');

  document.querySelectorAll('button[data-action]').forEach((btn) => {
    const action = btn.getAttribute('data-action');

    btn.addEventListener('click', withLoading(btn, async () => {
      const channelUrl = document.getElementById('channelUrl')?.value?.trim();
      const compareUrlsRaw = document.getElementById('compareUrls')?.value;
      const title = document.getElementById('titleInput')?.value?.trim();
      const titleChannelUrl = document.getElementById('titleChannelUrl')?.value?.trim();
      const topic = document.getElementById('topicInput')?.value?.trim();
      const ideaCount = parseInt(document.getElementById('ideaCount')?.value, 10) || 12;
      const ctrTitle = document.getElementById('ctrTitleInput')?.value?.trim();
      const ctrNiche = document.getElementById('ctrNicheSelect')?.value || '';

      const target =
        ['winning-formats', 'back-catalog', 'full-audit', 'compare'].includes(action) ? document.getElementById('channelResults')
        : ['scorecard', 'optimize-title', 'viral-predict', 'analyze-hook'].includes(action) ? document.getElementById('titleResults')
        : action === 'ctr-predict' ? document.getElementById('ctrResults')
        : document.getElementById('ideaResults');

      const titleLabel = `/${action}`;

      try {
        // Channel analyzer
        if (action === 'winning-formats') {
          const { status, data } = await postJson('/api/winning-formats', { channelUrl });
          target.prepend(renderJsonCard({ title: `${titleLabel} (channelUrl)`, status, data }));
          return;
        }

        if (action === 'back-catalog') {
          const { status, data } = await postJson('/api/back-catalog', { channelUrl });
          target.prepend(renderJsonCard({ title: `${titleLabel} (channelUrl)`, status, data }));
          return;
        }

        if (action === 'full-audit') {
          // Note: /api/full-audit doesn't exist, use /api/channel-audit instead
          // channel-audit expects 'channel' param, not 'channelUrl'
          const { status, data } = await postJson('/api/channel-audit', { channel: channelUrl });
          target.prepend(renderJsonCard({ title: `${titleLabel} (channel)`, status, data }));
          return;
        }

        if (action === 'compare') {
          const urls = parseMultiLines(compareUrlsRaw);
          if (urls.length < 2) throw Object.assign(new Error('Provide at least 2 channel URLs to compare'), { details: { hint: 'Paste 2–5 URLs, one per line.' } });

          // Prefer /api/compare as requested, but fallback to legacy /api/channels/compare if server lacks it.
          try {
            const { status, data } = await postJson('/api/compare', { channelUrls: urls });
            target.prepend(renderJsonCard({ title: `${titleLabel} (channelUrls)`, status, data }));
            return;
          } catch (e) {
            // If 404, try legacy compare (channelIds-based) only if input already looks like IDs.
            if (e && e.status === 404) {
              const ids = urls.filter((u) => /^UC[a-zA-Z0-9_-]{20,}$/.test(u));
              if (ids.length >= 2) {
                const { status, data } = await postJson('/api/channels/compare', { channelIds: ids });
                target.prepend(renderJsonCard({ title: `${titleLabel} (fallback /api/channels/compare)`, status, data }));
                return;
              }
            }
            throw e;
          }
        }

        // Title tools
        if (action === 'scorecard') {
          const { status, data } = await postJson('/api/scorecard', { title });
          target.prepend(renderJsonCard({ title: `${titleLabel} (title)`, status, data }));
          return;
        }

        if (action === 'optimize-title') {
          // Note: /api/optimize-title doesn't exist, use /api/auto-improve instead
          const payload = { title };
          if (titleChannelUrl) payload.channelUrl = titleChannelUrl;
          const { status, data } = await postJson('/api/auto-improve', payload, { timeoutMs: 120000 });
          target.prepend(renderJsonCard({ title: `${titleLabel} (title)`, status, data }));
          return;
        }

        if (action === 'viral-predict') {
          const { status, data } = await postJson('/api/viral-predict', { title });
          target.prepend(renderJsonCard({ title: `${titleLabel} (title)`, status, data }));
          return;
        }

        if (action === 'analyze-hook') {
          const { status, data } = await postJson('/api/analyze-hook', { title });
          target.prepend(renderJsonCard({ title: `${titleLabel} (title)`, status, data }));
          return;
        }

        // CTR Predictor
        if (action === 'ctr-predict') {
          if (!ctrTitle) throw Object.assign(new Error('Enter a title to predict CTR'), { details: { hint: 'Type a YouTube title in the CTR Predictor field.' } });
          const payload = { title: ctrTitle };
          if (ctrNiche) payload.niche = ctrNiche;
          // Note: /api/ctr-predict doesn't exist, use /api/ctr instead
          const { status, data } = await postJson('/api/ctr', payload);
          target.prepend(renderJsonCard({ title: `CTR Prediction`, status, data }));
          return;
        }

        // Idea generator
        if (action === 'ideas') {
          const { status, data } = await postJson('/api/ideas', { topic, count: ideaCount });
          target.prepend(renderJsonCard({ title: `${titleLabel} (topic)`, status, data }));
          return;
        }

        if (action === 'ab-titles') {
          const { status, data } = await postJson('/api/ab-titles', { topic });
          target.prepend(renderJsonCard({ title: `${titleLabel} (topic)`, status, data }));
          return;
        }

        if (action === 'niche') {
          const { status, data } = await postJson('/api/niche', { niche: topic });
          target.prepend(renderJsonCard({ title: `${titleLabel} (niche)`, status, data }));
          return;
        }

      } catch (error) {
        target.prepend(renderJsonCard({ title: `${titleLabel}`, error }));
      }
    }));
  });

  // Transcript → Titles panel
  const transcriptGenerateBtn = document.getElementById('transcriptGenerateBtn');
  const transcriptClearBtn = document.getElementById('transcriptClearBtn');
  const transcriptResults = document.getElementById('transcriptResults');
  const transcriptStatus = document.getElementById('transcriptStatus');

  function setTranscriptStatus(text, isError) {
    if (!transcriptStatus) return;
    transcriptStatus.textContent = text || '';
    transcriptStatus.style.color = isError ? '#ef4444' : '';
  }

  function friendlyTranscriptError(details) {
    const code = details && (details.error || details.code);
    const msg = details && (details.message || details.details);

    if (code === 'invalid_url') return 'Please paste a valid YouTube video URL.';
    if (code === 'missing_input') return 'Paste a YouTube URL or transcript text first.';
    if (code === 'private_video') return msg || 'This video is private/unlisted. Transcript can’t be fetched without access.';
    if (code === 'no_captions') return 'No captions/transcript available for this video.';
    if (code === 'video_not_found') return 'Video not found (private/removed) or URL is incorrect.';
    if (code === 'rate_limited') return 'Rate limited while fetching transcript. Try again in a bit.';

    return msg || (code ? `Error: ${code}` : 'Something went wrong.');
  }

  if (transcriptGenerateBtn && transcriptResults) {
    transcriptGenerateBtn.addEventListener('click', withLoading(transcriptGenerateBtn, async () => {
      transcriptResults.innerHTML = '';
      setTranscriptStatus('');

      const videoUrl = document.getElementById('transcriptVideoUrl')?.value?.trim();
      const transcript = document.getElementById('transcriptText')?.value?.trim();

      const payload = {};
      if (transcript) payload.transcript = transcript;
      else if (videoUrl) payload.videoUrl = videoUrl;

      try {
        const { status, data } = await postJson('/api/generate-titles', payload, { timeoutMs: 120000 });
        setTranscriptStatus(`Generated ${(data && data.titles ? data.titles.length : 0)} titles.`);
        transcriptResults.prepend(renderJsonCard({ title: '/generate-titles', status, data }));
      } catch (e) {
        const details = e && e.details ? e.details : null;
        setTranscriptStatus(friendlyTranscriptError(details), true);
        transcriptResults.prepend(renderJsonCard({ title: '/generate-titles', error: e }));
      }
    }));
  }

  if (transcriptClearBtn && transcriptResults) {
    transcriptClearBtn.addEventListener('click', () => {
      const v = document.getElementById('transcriptVideoUrl');
      const t = document.getElementById('transcriptText');
      if (v) v.value = '';
      if (t) t.value = '';
      transcriptResults.innerHTML = '';
      setTranscriptStatus('');
    });
  }
}

run();
