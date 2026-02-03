function extractTopicsFromTranscript(transcript, maxTopics = 6) {
  if (!transcript) return [];
  // Very simple heuristic: word frequency for nouns-ish words
  const stop = new Set(['the','and','to','of','a','in','is','it','that','for','on','with','as','are','this','be','you','i','we','they','he','she']);
  const words = transcript.toLowerCase().replace(/[^a-z0-9\s]/g,' ').split(/\s+/).filter(Boolean);
  const freq = {};
  for (const w of words) {
    if (w.length < 3) continue;
    if (stop.has(w)) continue;
    freq[w] = (freq[w] || 0) + 1;
  }
  const topics = Object.keys(freq).sort((a,b)=>freq[b]-freq[a]).slice(0, maxTopics);
  return topics;
}

function generateTitles(topics, style = 'general') {
  if (!topics || topics.length===0) return [];
  const t0 = topics[0];
  const titles = [];
  titles.push(`${t0.charAt(0).toUpperCase()+t0.slice(1)} — What You Need to Know`);
  titles.push(`How ${t0} Changed My Life (And How It Can Help You)`);
  titles.push(`${t0}: 5 Surprising Things You Didn't Know`);
  titles.push(`${t0} Explained in Under 5 Minutes`);
  titles.push(`The Truth About ${t0}`);
  // add combination with second topic if present
  if (topics[1]) titles.push(`${t0} vs ${topics[1]} — Which One Wins?`);
  return titles;
}

module.exports = { extractTopicsFromTranscript, generateTitles };
