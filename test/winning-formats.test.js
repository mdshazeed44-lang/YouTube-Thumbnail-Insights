const {detectWinningFormats} = require('../src/services/winningFormatsDetector')
const assert = require('assert')

describe('winningFormatsDetector', ()=>{
  it('detects repeated signatures among outliers', ()=>{
    const videos = [
      {videoId:'a', title:'10 Ways To Save Money', views:3000, avgViewsForChannel:800},
      {videoId:'b', title:'5 Ways To Save Money', views:2900, avgViewsForChannel:800},
      {videoId:'c', title:'Why I Quit My Job', views:100, avgViewsForChannel:120},
      {videoId:'d', title:'7 Hacks To Save Money', views:3100, avgViewsForChannel:800}
    ]
    const res = detectWinningFormats(videos, {outlierMultiplier:2, minExamples:2})
    assert(res.length >=1)
    assert(res[0].signature.includes('WORD'))
  })
})
