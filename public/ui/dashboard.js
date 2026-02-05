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

      const target =
        ['winning-formats', 'back-catalog', 'full-audit', 'compare'].includes(action) ? document.getElementById('channelResults')
        : ['scorecard', 'optimize-title', 'viral-predict', 'analyze-hook'].includes(action) ? document.getElementById('titleResults')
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
          const { status, data } = await postJson('/api/full-audit', { channelUrl });
          target.prepend(renderJsonCard({ title: `${titleLabel} (channelUrl)`, status, data }));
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
          const payload = { title };
          if (titleChannelUrl) payload.channelUrl = titleChannelUrl;
          const { status, data } = await postJson('/api/optimize-title', payload, { timeoutMs: 120000 });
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
}

run();
