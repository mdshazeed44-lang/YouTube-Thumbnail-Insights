// Simple deterministic retriever stub for tests
// Exports getTopicsFromTranscript(transcript) which returns fixed topics derived deterministically

function getTopicsFromTranscript(transcript) {
  if (!transcript || typeof transcript !== 'string') return [];
  const text = transcript.toLowerCase();
  const topics = new Set();

  // crude heuristics to extract topics deterministically
  const keywords = ['how to', 'tutorial', 'review', 'unboxing', 'vs', 'comparison', 'tips', 'tricks', 'economy', 'money', 'health', 'fitness', 'recipe', 'cooking', 'gameplay', 'walkthrough'];
  for (const k of keywords) {
    if (text.includes(k)) topics.add(k.replace(/\s+/g, ' '));
  }

  // fallback: pick most common nouns-ish words (very naive)
  const words = text.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  const freq = {};
  for (const w of words) {
    if (w.length < 4) continue;
    freq[w] = (freq[w] || 0) + 1;
  }
  const sorted = Object.entries(freq).sort((a,b)=>b[1]-a[1]).slice(0,5).map(e=>e[0]);
  for (const s of sorted) topics.add(s);

  return Array.from(topics);
}

module.exports = { getTopicsFromTranscript };
