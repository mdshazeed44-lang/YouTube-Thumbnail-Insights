const { generateTitles } = require('../../src/titleGenerator');

export default function handler(req, res) {
  try {
    const { topics, count } = req.body || {};
    if (!topics || (!topics.mainTopic && !topics.keywords)) {
      return res.status(400).json({ error: 'Missing topics (mainTopic or keywords required)' });
    }
    const results = generateTitles(topics, count || 10);
    return res.status(200).json({ results });
  } catch (err) {
    console.error('generate-titles error', err);
    return res.status(500).json({ error: 'Internal error' });
  }
}
