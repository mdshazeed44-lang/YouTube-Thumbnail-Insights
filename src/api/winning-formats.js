const {detectWinningFormats} = require('../services/winningFormatsDetector')

// POST /api/winning-formats
// body: {videos: [{videoId,title,views,avgViewsForChannel}], options?}
module.exports = async function handler(req, res){
  try{
    if (req.method !== 'POST') return res.status(405).end()
    const {videos, options} = req.body || {}
    if (!Array.isArray(videos)) return res.status(400).json({error:'videos array required'})
    const results = detectWinningFormats(videos, options)
    res.status(200).json({results})
  }catch(err){
    console.error('winning-formats error', err)
    res.status(500).json({error:err.message})
  }
}
