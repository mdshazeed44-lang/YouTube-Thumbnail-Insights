// Simple API handler to extract phrase scores from transcript text
// POST { transcript: string } -> { phrases: [{phrase, score}] }

const stopwords = new Set(['the','a','an','and','or','but','if','to','of','in','on','for','with','is','it','that']);

function extractPhrases(text) {
  if (!text) return [];
  const words = text.toLowerCase().replace(/[^a-z0-9\s]/g,' ').split(/\s+/).filter(Boolean);
  const counts = {};
  for (let i=0;i<words.length;i++){
    if (stopwords.has(words[i])) continue;
    const unigram = words[i];
    counts[unigram] = (counts[unigram]||0)+1;
    const bigram = words[i]+ ' ' + (words[i+1]||'');
    if (!stopwords.has(words[i+1]||'')) counts[bigram] = (counts[bigram]||0)+1;
  }
  // convert to array, score = normalized frequency
  const arr = Object.entries(counts).map(([phrase,count])=>({phrase, count}));
  arr.sort((a,b)=>b.count-a.count);
  const top = arr.slice(0,48);
  const max = top[0] ? top[0].count : 1;
  return top.map(o=>({phrase: o.phrase, score: o.count / max}));
}

module.exports = async function handler(req, res) {
  try {
    if (req.method !== 'POST') return res.status(405).json({error:'method'});
    const {transcript} = req.body||{};
    const phrases = extractPhrases(transcript || '');
    return res.json({phrases});
  } catch (e) {
    console.error(e);
    return res.status(500).json({error: 'server_error'});
  }
}
