const { extractTopicsFromTranscript, generateTitles } = require('../titleGenerator');
const creatorFingerprint = require('../creator_fingerprint');

function isRetrieverEnabled(opts = {}) {
  if (typeof opts.enableRetriever === 'boolean') return opts.enableRetriever;
  const v = String(process.env.ENABLE_RETRIEVER || '').toLowerCase();
  return v === 'true' || v === '1' || v === 'yes';
}

function getCreatorId(opts = {}) {
  return opts.creatorId || process.env.CREATOR_ID || null;
}

function buildCreatorStyleVariants(baseTitles, fingerprint) {
  // Very lightweight style bias: add a small number of variants that match the creator's typical patterns.
  // This is intentionally heuristic (and deterministic) so unit tests can assert behavior.
  const out = [];
  const preferNumbers = (fingerprint && fingerprint.pct_with_numbers >= 30);
  const preferEmoji = (fingerprint && fingerprint.pct_with_emoji >= 20);
  const preferCaps = (fingerprint && fingerprint.pct_all_caps >= 30);

  for (const t of baseTitles) {
    const s = String(t);
    if (preferNumbers && !/^\d+\b/.test(s)) out.push(`7 ${s}`);
    if (preferCaps && !/\b(SECRET|TRUTH|WHY|HOW)\b/.test(s)) out.push(`${s} (SECRET)`);
    if (preferEmoji && !/[\u{1F300}-\u{1FAFF}]/u.test(s)) out.push(`${s} 🔥`);
  }

  // De-dupe, keep stable order.
  const seen = new Set();
  const uniq = [];
  for (const t of out) {
    if (seen.has(t)) continue;
    seen.add(t);
    uniq.push(t);
  }
  return uniq;
}

// Lightweight adapter for routes that expect a "service" interface.
//
// When ENABLE_RETRIEVER=true (or opts.enableRetriever=true) and a retriever client is available,
// this will compute creator fingerprint + similar-title scores and bias candidates towards creator style.
async function fromTranscript(text, opts = {}) {
  const max = Number.isFinite(opts.max) ? opts.max : 10;
  const creatorId = getCreatorId(opts);

  const topics = extractTopicsFromTranscript(text, 6);
  const baseTitles = generateTitles(topics);

  const enableRetriever = isRetrieverEnabled(opts);
  const retriever = enableRetriever ? (opts.retriever || null) : null;

  let fingerprint = null;
  if (retriever && creatorId && typeof retriever.getTitles === 'function') {
    try {
      const stored = retriever.getTitles(creatorId, { limit: 50 }) || [];
      const priorTitles = stored.map((e) => (e && e.title ? String(e.title) : '')).filter(Boolean);
      fingerprint = creatorFingerprint.extractFingerprint(priorTitles);
    } catch (e) {
      fingerprint = null;
    }
  }

  const styleVariants = fingerprint ? buildCreatorStyleVariants(baseTitles, fingerprint) : [];

  // Candidate pool: base titles + a few style variants. Keep stable, deterministic order.
  const pool = [];
  for (const t of [...baseTitles, ...styleVariants]) pool.push(String(t));
  const deduped = Array.from(new Set(pool));

  // Score and include retriever info when available.
  const scored = deduped.map((t, idx) => {
    const baseScore = Math.max(0, 100 - idx * 5);

    let retrieverScore = undefined;
    let similar = undefined;
    let score = baseScore;

    if (retriever && creatorId && typeof retriever.scoreAgainstCreator === 'function') {
      try {
        const r = retriever.scoreAgainstCreator(creatorId, t);
        retrieverScore = (r && typeof r.score === 'number') ? r.score : 0;
        similar = (r && Array.isArray(r.matches)) ? r.matches : undefined;
        // Map cosine [0..1] → 0..20 bonus
        score += retrieverScore * 20;
      } catch (e) {
        retrieverScore = 0;
      }
    }

    // Add a small deterministic style bonus when the title matches creator fingerprint preferences.
    if (fingerprint) {
      if (fingerprint.pct_with_numbers >= 30 && /\d/.test(t)) score += 3;
      if (fingerprint.pct_all_caps >= 30 && /\b[A-Z]{3,}\b/.test(t)) score += 3;
      if (fingerprint.pct_with_emoji >= 20 && /[\u{1F300}-\u{1FAFF}]/u.test(t)) score += 3;
    }

    score = Math.max(0, Math.min(100, Math.round(score)));

    return {
      text: String(t),
      score,
      retrieverScore,
      similar,
      fingerprint
    };
  });

  scored.sort((a, b) => (b.score || 0) - (a.score || 0));
  return scored.slice(0, max);
}

module.exports = { fromTranscript, isRetrieverEnabled, buildCreatorStyleVariants };

