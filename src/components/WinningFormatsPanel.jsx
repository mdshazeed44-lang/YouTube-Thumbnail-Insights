const React = require('react')

function WinningFormatsPanel({apiClient}){
  const [formats, setFormats] = React.useState([])
  const [loading, setLoading] = React.useState(false)

  async function runDetector(videos){
    setLoading(true)
    const res = await apiClient.post('/api/winning-formats', {videos})
    setFormats(res.data.results || [])
    setLoading(false)
  }

  return (
    React.createElement('div', {className:'winning-formats-panel'},
      React.createElement('h3', null, 'Winning Formats'),
      React.createElement('button', {onClick:()=>runDetector([])}, 'Run (provide videos)') ,
      loading && React.createElement('div', null, 'Loading...'),
      formats.map(f=>
        React.createElement('div', {key:f.signature, className:'format'},
          React.createElement('h4', null, f.signature + ' ('+f.count+') — uplift: '+f.score.toFixed(2)),
          React.createElement('ul', null, f.examples.map(e=>React.createElement('li',{key:e.videoId}, e.title + ' — '+e.views+' views')))
        )
      )
    )
  )
}

module.exports = WinningFormatsPanel
