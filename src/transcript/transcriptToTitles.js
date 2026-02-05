const { getTranscriptForUrl } = require('../../youtube_transcript_api');
const retriever = require('../services/retrieverStub');
const { generateIdeas } = require('../ideas/titleIdeas');

async function transcriptToTitles(videoUrl, opts = {}) {
  // opts: count
  const transcript = await getTranscriptForUrl(videoUrl);
  if (!transcript || transcript.length === 0) {
    return { error: 'no_transcript', message: 'No transcript or captions found for provided URL' };
  }

  // join transcript into a single text block
  const text = transcript.map(t => t.text || t).join(' ');
  const topics = retriever.getTopicsFromTranscript(text);
  const primaryTopic = topics && topics.length ? topics[0] : null;
  const ideas = generateIdeas(primaryTopic || 'topic', { count: opts.count || 10 });

  return {
    videoUrl,
    topics,
    primaryTopic,
    ideas
  };
}

module.exports = { transcriptToTitles };