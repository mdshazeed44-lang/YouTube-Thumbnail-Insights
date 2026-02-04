const express = require('express');
const router = express.Router();
const { extractTopics, generateCandidates, scoreCandidates } = require('../services/transcriptToTitleService');

router.post('/transcript-to-title', express.json(), async (req, res)=>{
  const { transcript } = req.body || {};
  if (!transcript || typeof transcript !== 'string' || transcript.trim().length < 20) return res.status(400).json({error: 'transcript required and must be >= 20 chars'});
  try{
    const topics = extractTopics(transcript, 6);
    const candidates = generateCandidates(transcript, topics);
    const scored = scoreCandidates(candidates);
    // Return as `titles` for UI convenience (each item: {title, reason, score, retrieverScore?})
    return res.json({ topics, titles: scored });
  }catch(err){
    console.error('transcript-to-title error', err);
    return res.status(500).json({error: 'internal error'});
  }
});

module.exports = router;
