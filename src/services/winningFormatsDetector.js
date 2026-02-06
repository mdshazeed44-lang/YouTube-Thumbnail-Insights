let natural
try { natural = require('natural') } catch (e) { natural = null }

// Simple winning formats detector
// Input: array of {videoId, title, views, avgViewsForChannel}
// Strategy: consider videos with views >= 3x avg as outliers, normalize titles by removing punctuation, numbers optional

function normalizeTitle(title){
  return title
    .toLowerCase()
    .replace(/[\u{1F300}-\u{1F6FF}]/gu, '') // remove emojis
    .replace(/[^a-z0-9\s]/g,'')
    .replace(/\s+/g,' ')
    .trim()
}

function titleSignature(title){
  // signature: sequence of token types (NUMBER, WORD, CAPS_WORD)
  const tokens = title.split(/\s+/)
  return tokens.map(t => {
    if (/^\d+$/.test(t)) return 'NUM'
    if (t === t.toUpperCase() && /[A-Z]/.test(t)) return 'CAPS'
    return 'WORD'
  }).join(' ')
}

function detectWinningFormats(videos, options={outlierMultiplier:3, minExamples:2}){
  const {outlierMultiplier, minExamples} = options
  const outliers = videos.filter(v => v.views >= (v.avgViewsForChannel || 0) * outlierMultiplier)
  const map = new Map()
  outliers.forEach(v =>{
    const norm = normalizeTitle(v.title)
    const sig = titleSignature(norm)
    const key = sig
    if (!map.has(key)) map.set(key, {signature:key, examples:[]})
    map.get(key).examples.push(Object.assign({}, v, {norm}))
  })

  // filter by minExamples and score by average uplift
  const results = []
  for (const [k, val] of map.entries()){
    if (val.examples.length < minExamples) continue
    const avgOutlierViews = val.examples.reduce((s,e)=>s+e.views,0)/val.examples.length
    const avgChannel = val.examples.reduce((s,e)=>s+(e.avgViewsForChannel||0),0)/val.examples.length
    const uplift = avgChannel > 0 ? avgOutlierViews/avgChannel : 1
    results.push({signature:k, examples: val.examples, score: uplift, count: val.examples.length})
  }
  results.sort((a,b)=>b.score - a.score)
  return results
}

module.exports = {detectWinningFormats, normalizeTitle, titleSignature}
