const express = require('express');
const router = express.Router();
const { generateTitlesFromTranscript } = require('../../src/titleGenerator');

// POST /api/generate-titles { transcript }
router.post('/', async (req,res)=>{
  try{
    const { transcript } = req.body;
    if(!transcript) return res.status(400).json({ error: 'transcript required' });
    const results = generateTitlesFromTranscript(transcript);
    res.json({ results });
  }catch(err){
    console.error(err);
    res.status(500).json({ error: 'internal' });
  }
});

module.exports = router;
