/* global fetch */

let currentFingerprint = null;

function $(id) { return document.getElementById(id); }

function setStatus(el, msg, kind = 'info') {
  if (!el) return;
  el.textContent = msg || '';
  el.className = kind ? `status ${kind}` : 'status';
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function pct(x) {
  const n = typeof x === 'number' ? x : 0;
  return `${Math.round(n * 100)}%`;
}

function titleCaseHeuristic(title) {
  const t = String(title || '').trim();
  const letters = t.replace(/[^A-Za-z]/g, '');
  if (letters.length >= 6) {
    const upper = (letters.match(/[A-Z]/g) || []).length;
    if (upper / letters.length >= 0.85) return 'all_caps';
  }
  const words = t.split(/\s+/).filter(Boolean);
  const alpha = words.filter(w => /[A-Za-z]/.test(w));
  if (!alpha.length) return 'unknown';
  const cap = alpha.filter(w => /^[A-Z]/.test(w)).length;
  const ratio = cap / alpha.length;
  if (ratio >= 0.7) return 'title_case';
  if (ratio <= 0.25) return 'sentence_case';
  return 'mixed';
}

function detectFormat(title) {
  const t = String(title || '').trim();
  const lower = t.toLowerCase();
  return {
    question: /\?$/.test(t) || /^(why|how|what|when|where|who)\b/i.test(t),
    listicle: /^\s*(top\s+)?\d+\b/.test(t) || /\b(ways|things|tips|tricks|reasons|secrets|mistakes)\b/i.test(t),
    howto: /^\s*how\s+to\b/i.test(t),
    vs: /\bvs\.?\b/i.test(lower) || /\bversus\b/i.test(lower),
    story: /^\s*(i\s+(tried|tested|spent|bought|made|built|quit|started)|my\s)\b/i.test(lower)
  };
}

function preferredFormat(fp) {
  const f = (fp && fp.formats) || {};
  const order = [
    ['listicle', f.listicleRate || 0],
    ['question', f.questionRate || 0],
    ['howto', f.howToRate || 0],
    ['story', f.storyHookRate || 0],
    ['vs', f.vsRate || 0]
  ].sort((a, b) => b[1] - a[1]);
  return order[0] ? order[0][0] : 'howto';
}

function styleBiasScore(title, fp) {
  if (!fp) return 0;
  const t = String(title || '');
  let s = 0;

  // length preference
  const len = t.length;
  const p50 = fp.length && fp.length.p50Chars;
  const p75 = fp.length && fp.length.p75Chars;
  if (typeof p50 === 'number' && typeof p75 === 'number') {
    const min = Math.max(20, p50 - 10);
    const max = Math.min(90, p75 + 10);
    if (len >= min && len <= max) s += 5;
    else s -= 2;
  }

  // format preference
  const pref = preferredFormat(fp);
  const fmt = detectFormat(t);
  if (pref === 'listicle' && fmt.listicle) s += 6;
  if (pref === 'question' && fmt.question) s += 6;
  if (pref === 'howto' && fmt.howto) s += 6;
  if (pref === 'story' && fmt.story) s += 6;
  if (pref === 'vs' && fmt.vs) s += 6;

  // punctuation habits
  const p = fp.punctuation || {};
  if ((p.questionRate || 0) > 0.25 && /\?/.test(t)) s += 2;
  if ((p.exclamationRate || 0) > 0.20 && /!/.test(t)) s += 1;
  if ((p.colonRate || 0) > 0.20 && /:/.test(t)) s += 1;
  if ((p.dashRate || 0) > 0.20 && /[-–—]/.test(t)) s += 1;

  // capitalization
  const dom = fp.capitalization && fp.capitalization.dominant;
  if (dom && dom !== 'unknown') {
    const style = titleCaseHeuristic(t);
    if (style === dom) s += 1;
  }

  return s;
}

function renderFingerprint(fp) {
  $('fingerprint').classList.remove('hidden');

  const summary = {
    'Titles analyzed': fp.count,
    'Avg length (chars)': fp.avgTitleLength,
    'Preferred format': preferredFormat(fp),
    'Questions': pct(fp.formats && fp.formats.questionRate),
    'Listicles': pct(fp.formats && fp.formats.listicleRate),
    'How-to': pct(fp.formats && fp.formats.howToRate),
    'Tone (0-1)': fp.tone && fp.tone.score01,
    'Dominant caps': fp.capitalization && fp.capitalization.dominant
  };

  $('fp-summary').innerHTML = Object.entries(summary)
    .map(([k, v]) => `<div class="metric"><div class="k">${escapeHtml(k)}</div><div class="v">${escapeHtml(v)}</div></div>`)
    .join('');

  const bigrams = (fp.commonNgrams && fp.commonNgrams.bigrams) || [];
  const trigrams = (fp.commonNgrams && fp.commonNgrams.trigrams) || [];

  $('fp-bigrams').innerHTML = bigrams.slice(0, 12).map(x => `<li>${escapeHtml(x.key)} <span class="muted">(${x.count})</span></li>`).join('') || '<li class="muted">—</li>';
  $('fp-trigrams').innerHTML = trigrams.slice(0, 12).map(x => `<li>${escapeHtml(x.key)} <span class="muted">(${x.count})</span></li>`).join('') || '<li class="muted">—</li>';
}

async function postJson(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {})
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data && (data.error || data.message) ? (data.error || data.message) : `HTTP ${res.status}`;
    const err = new Error(msg);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

async function analyzeFingerprint() {
  setStatus($('fp-status'), 'Analyzing…');

  const channelId = $('channel-id').value.trim();
  const titlesText = $('titles-text').value;
  const titles = titlesText.split(/\n+/).map(s => s.trim()).filter(Boolean);

  const payload = channelId ? { channelId } : { titles };
  if (!channelId && titles.length === 0) {
    setStatus($('fp-status'), 'Provide a channel ID or paste some titles.', 'error');
    return;
  }

  const out = await postJson('/api/creator-fingerprint', payload);
  currentFingerprint = out.fingerprint;
  renderFingerprint(out.fingerprint);
  setStatus($('fp-status'), out.fromCache ? 'Loaded (cached).' : 'Loaded.');
}

function renderTitles(items) {
  $('titles').classList.remove('hidden');
  $('titles-list').innerHTML = (items || []).map((x) => {
    const reason = x.reason ? `<div class="muted">${escapeHtml(x.reason)}</div>` : '';
    const extra = typeof x.styleBias === 'number' ? `<span class="pill">style +${x.styleBias}</span>` : '';
    const score = typeof x.score === 'number' ? `<span class="pill">score ${x.score}</span>` : '';
    return `<div class="result-row"><div><div class="title">${escapeHtml(x.title)}</div>${reason}</div><div class="right">${score} ${extra}</div></div>`;
  }).join('');
}

async function generateTitles() {
  const transcript = $('transcript-text').value;
  if (!transcript || transcript.trim().length < 20) {
    setStatus($('gen-status'), 'Transcript required (min 20 chars).', 'error');
    return;
  }

  const mode = Array.from(document.querySelectorAll('input[name="mode"]')).find(r => r.checked)?.value || 'overall';
  setStatus($('gen-status'), 'Generating…');

  const out = await postJson('/api/transcript-to-title', { transcript });
  const titles = (out && out.titles) || [];

  if (mode === 'creator') {
    if (!currentFingerprint) {
      setStatus($('gen-status'), 'Load a fingerprint first (or switch to Best overall).', 'error');
      return;
    }

    const reranked = titles
      .map((x) => {
        const bias = styleBiasScore(x.title, currentFingerprint);
        return { ...x, styleBias: bias, score: (x.score || 0) + bias, reason: x.reason || 'Scored + reranked for creator style' };
      })
      .sort((a, b) => (b.score || 0) - (a.score || 0));

    renderTitles(reranked);
    setStatus($('gen-status'), 'Done (creator-biased).');
    return;
  }

  renderTitles(titles);
  setStatus($('gen-status'), 'Done.');
}

function clearAll() {
  $('channel-id').value = '';
  $('titles-text').value = '';
  $('transcript-text').value = '';
  currentFingerprint = null;
  $('fingerprint').classList.add('hidden');
  $('titles').classList.add('hidden');
  setStatus($('fp-status'), '');
  setStatus($('gen-status'), '');
}

window.addEventListener('DOMContentLoaded', () => {
  $('analyze-btn').addEventListener('click', () => analyzeFingerprint().catch(e => setStatus($('fp-status'), e.message, 'error')));
  $('generate-btn').addEventListener('click', () => generateTitles().catch(e => setStatus($('gen-status'), e.message, 'error')));
  $('clear-btn').addEventListener('click', clearAll);
});
