import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApi } from '../hooks/useApi'
import UrlInput from '../components/UrlInput'
import VideoInfoCard from '../components/VideoInfoCard'
import GeneratedTitlesList from '../components/GeneratedTitlesList'
import TranscriptPreview from '../components/TranscriptPreview'

const Generator = () => {
  const navigate = useNavigate()
  const [mode, setMode] = useState('formula') // 'formula' or 'video'
  
  // Formula mode state
  const [formulas, setFormulas] = useState([])
  const [selectedFormula, setSelectedFormula] = useState(null)
  const [topic, setTopic] = useState('')
  const [generatedFromFormula, setGeneratedFromFormula] = useState(null)
  
  // Video mode state
  const [url, setUrl] = useState('')
  const [videoData, setVideoData] = useState(null)
  const [transcriptData, setTranscriptData] = useState(null)
  const [generatedTitles, setGeneratedTitles] = useState(null)
  const [sortByScore, setSortByScore] = useState(true)
  const [progress, setProgress] = useState('')
  
  const { request, loading, error } = useApi()

  // Load formulas on mount
  useEffect(() => {
    const loadFormulas = async () => {
      try {
        const data = await request('/api/title-formulas')
        setFormulas(data.formulas || [])
      } catch (err) {
        console.error('Failed to load formulas:', err)
      }
    }
    loadFormulas()
  }, [])

  const extractVideoId = (url) => {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/,
      /youtube\.com\/embed\/([^&\n?#]+)/,
      /youtube\.com\/v\/([^&\n?#]+)/
    ]
    for (const pattern of patterns) {
      const match = url.match(pattern)
      if (match) return match[1]
    }
    return null
  }

  const handleGenerateFromFormula = async (e) => {
    e.preventDefault()
    if (!selectedFormula || !topic.trim()) return

    setGeneratedFromFormula(null)
    setProgress('Generating titles with AI...')

    try {
      const result = await request('/api/generate-titles-from-formula', {
        method: 'POST',
        body: JSON.stringify({
          formula: selectedFormula.formula_template,
          topic: topic.trim(),
          proofExamples: selectedFormula.example_titles || [],
        })
      })
      
      setGeneratedFromFormula(result)
      setProgress('')
    } catch (err) {
      console.error('Formula generation failed:', err)
      setProgress('')
    }
  }

  const handleAnalyze = async (e) => {
    e.preventDefault()
    if (!url.trim()) return

    const videoId = extractVideoId(url)
    if (!videoId) {
      alert('Invalid YouTube URL')
      return
    }

    setVideoData(null)
    setTranscriptData(null)
    setGeneratedTitles(null)
    setProgress('Fetching video info...')

    try {
      const video = await request(`/api/video/${videoId}`)
      setVideoData(video)
      
      setProgress('Fetching transcript...')
      const transcript = await request(`/api/transcript/${videoId}`)
      setTranscriptData(transcript)
      
      setProgress('Generating titles...')
      const generated = await request('/api/generate-titles', {
        method: 'POST',
        body: JSON.stringify({
          transcript: transcript.transcript,
          analysis: transcript.analysis,
          videoTitle: video.title,
          channelName: video.channelTitle
        })
      })
      setGeneratedTitles(generated)
      setProgress('')
      
    } catch (err) {
      console.error('Analysis failed:', err)
      setProgress('')
    }
  }

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text)
  }

  const handleUseInScorer = (title) => {
    navigate('/scorer', { state: { title } })
  }

  return (
    <div>
      <header style={{ marginBottom: 32, textAlign: 'center' }}>
        <h1 style={{
          fontSize: '2.5rem',
          fontWeight: 'bold',
          background: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          marginBottom: 8,
        }}>
          🎬 Title Generator
        </h1>
        <p style={{ fontSize: '1.1rem', color: '#9ca3af', marginBottom: 24 }}>
          Generate optimized titles from formulas or videos
        </p>

        {/* Mode selector */}
        <div style={{ display: 'flex', gap: 16, justifyContent: 'center' }}>
          <button
            onClick={() => setMode('formula')}
            style={{
              padding: '12px 24px',
              background: mode === 'formula' ? 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)' : '#2d2d3f',
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: '1rem',
              fontWeight: mode === 'formula' ? 'bold' : 'normal',
            }}
          >
            ✨ Formula-Powered
          </button>
          <button
            onClick={() => setMode('video')}
            style={{
              padding: '12px 24px',
              background: mode === 'video' ? 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)' : '#2d2d3f',
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: '1rem',
              fontWeight: mode === 'video' ? 'bold' : 'normal',
            }}
          >
            🎥 From Video
          </button>
        </div>
      </header>

      {mode === 'formula' ? (
        <div>
          {/* Formula Selector */}
          <div className="card" style={{ marginBottom: 32 }}>
            <h2 style={{ fontSize: '1.5rem', marginBottom: 16 }}>
              1. Choose a Proven Formula
            </h2>
            <p style={{ color: '#9ca3af', marginBottom: 20 }}>
              These formulas have generated viral videos across multiple channels
            </p>
            
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: 12,
              maxHeight: 400,
              overflowY: 'auto',
              padding: 4,
            }}>
              {formulas.map((formula, idx) => (
                <div
                  key={idx}
                  onClick={() => setSelectedFormula(formula)}
                  style={{
                    padding: 16,
                    background: selectedFormula?.formula_template === formula.formula_template 
                      ? '#7c3aed30' 
                      : '#0f0f1a',
                    border: selectedFormula?.formula_template === formula.formula_template 
                      ? '2px solid #7c3aed' 
                      : '1px solid #2d2d3f',
                    borderRadius: 8,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                  onMouseEnter={(e) => {
                    if (selectedFormula?.formula_template !== formula.formula_template) {
                      e.currentTarget.style.borderColor = '#7c3aed50'
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (selectedFormula?.formula_template !== formula.formula_template) {
                      e.currentTarget.style.borderColor = '#2d2d3f'
                    }
                  }}
                >
                  <div style={{ 
                    fontSize: '1.1rem', 
                    fontWeight: 'bold',
                    marginBottom: 8,
                    color: '#fff',
                  }}>
                    {formula.formula_template}
                  </div>
                  <div style={{ 
                    display: 'flex', 
                    gap: 12,
                    fontSize: '0.9rem',
                    color: '#9ca3af',
                  }}>
                    <span style={{ color: '#22c55e', fontWeight: 'bold' }}>
                      {formula.avg_multiplier}× avg
                    </span>
                    <span>·</span>
                    <span>{formula.channel_count} channels</span>
                    <span>·</span>
                    <span>{formula.niches?.length || 0} niches</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Topic Input */}
          {selectedFormula && (
            <div className="card" style={{ marginBottom: 32 }}>
              <h2 style={{ fontSize: '1.5rem', marginBottom: 16 }}>
                2. Enter Your Topic
              </h2>
              <form onSubmit={handleGenerateFromFormula}>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g., intermittent fasting, React hooks, Bitcoin ETF..."
                  style={{
                    width: '100%',
                    padding: 16,
                    fontSize: '1.1rem',
                    background: '#0f0f1a',
                    border: '1px solid #2d2d3f',
                    borderRadius: 8,
                    color: '#fff',
                    marginBottom: 16,
                  }}
                />
                <button
                  type="submit"
                  disabled={loading || !topic.trim()}
                  style={{
                    width: '100%',
                    padding: 16,
                    background: loading || !topic.trim() 
                      ? '#2d2d3f' 
                      : 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 8,
                    cursor: loading || !topic.trim() ? 'not-allowed' : 'pointer',
                    fontSize: '1.1rem',
                    fontWeight: 'bold',
                  }}
                >
                  {loading ? '✨ Generating...' : '✨ Generate Titles'}
                </button>
              </form>
              
              {progress && (
                <p style={{ marginTop: 16, color: '#9ca3af', textAlign: 'center' }}>
                  {progress}
                </p>
              )}
            </div>
          )}

          {/* Results */}
          {generatedFromFormula && (
            <div className="card" style={{ marginBottom: 32 }}>
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 24,
              }}>
                <h2 style={{ fontSize: '1.5rem' }}>
                  Generated Titles
                </h2>
                <div style={{
                  padding: '6px 12px',
                  background: '#22c55e20',
                  color: '#22c55e',
                  borderRadius: 6,
                  fontSize: '0.9rem',
                  fontWeight: 'bold',
                }}>
                  {generatedFromFormula.count} titles
                </div>
              </div>

              <div style={{ 
                padding: 16,
                background: '#7c3aed20',
                border: '1px solid #7c3aed',
                borderRadius: 8,
                marginBottom: 24,
              }}>
                <div style={{ fontSize: '0.9rem', color: '#9ca3af', marginBottom: 4 }}>
                  Based on formula:
                </div>
                <div style={{ fontSize: '1.1rem', fontWeight: 'bold', marginBottom: 12 }}>
                  {generatedFromFormula.formula}
                </div>
                <div style={{ fontSize: '0.9rem', color: '#22c55e' }}>
                  ✓ Proven across {selectedFormula?.channel_count} channels 
                  with {selectedFormula?.avg_multiplier}× avg multiplier
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {generatedFromFormula.titles.map((title, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: 16,
                      background: '#0f0f1a',
                      border: '1px solid #2d2d3f',
                      borderRadius: 8,
                    }}
                  >
                    <div style={{ 
                      fontSize: '1.2rem',
                      marginBottom: 12,
                      fontWeight: '500',
                    }}>
                      {title}
                    </div>

                    <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                      <button
                        onClick={() => handleUseInScorer(title)}
                        style={{
                          padding: '8px 16px',
                          background: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
                          color: '#fff',
                          border: 'none',
                          borderRadius: 6,
                          cursor: 'pointer',
                          fontSize: '0.9rem',
                        }}
                      >
                        📊 Score This Title
                      </button>
                      <button
                        onClick={() => handleCopy(title)}
                        style={{
                          padding: '8px 16px',
                          background: '#2d2d3f',
                          color: '#9ca3af',
                          border: 'none',
                          borderRadius: 6,
                          cursor: 'pointer',
                          fontSize: '0.9rem',
                        }}
                      >
                        📋 Copy
                      </button>
                    </div>

                    {/* Proof section - expandable */}
                    <details style={{ marginTop: 12 }}>
                      <summary style={{ 
                        cursor: 'pointer', 
                        color: '#9ca3af',
                        fontSize: '0.9rem',
                      }}>
                        💡 See proof this formula works
                      </summary>
                      <div style={{ 
                        marginTop: 12,
                        padding: 12,
                        background: '#16213e',
                        borderRadius: 6,
                      }}>
                        {generatedFromFormula.proof_examples?.slice(0, 3).map((ex, i) => (
                          <div 
                            key={i}
                            style={{ 
                              marginBottom: 8,
                              paddingBottom: 8,
                              borderBottom: i < 2 ? '1px solid #2d2d3f' : 'none',
                            }}
                          >
                            <div style={{ fontSize: '0.9rem', marginBottom: 4 }}>
                              "{ex.title}"
                            </div>
                            <div style={{ 
                              fontSize: '0.8rem', 
                              color: '#9ca3af',
                              display: 'flex',
                              gap: 12,
                            }}>
                              <span>{ex.channel_name}</span>
                              <span style={{ color: '#22c55e' }}>
                                {ex.multiplier}× multiplier
                              </span>
                              <span>{Math.round(ex.views / 1000)}K views</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </details>
                  </div>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="card" style={{
              background: '#ef444420',
              border: '1px solid #ef4444',
              color: '#ef4444',
              marginBottom: 32,
            }}>
              Error: {error}
            </div>
          )}
        </div>
      ) : (
        <div>
          <UrlInput 
            url={url}
            setUrl={setUrl}
            onSubmit={handleAnalyze}
            loading={loading}
            progress={progress}
          />

          {error && (
            <div className="card" style={{
              background: '#ef444420',
              border: '1px solid #ef4444',
              color: '#ef4444',
              marginBottom: 32,
            }}>
              Error: {error}
            </div>
          )}

          <VideoInfoCard videoData={videoData} />

          <GeneratedTitlesList
            generatedTitles={generatedTitles}
            sortByScore={sortByScore}
            setSortByScore={setSortByScore}
            onUseInScorer={handleUseInScorer}
            onCopy={handleCopy}
          />

          <TranscriptPreview transcriptData={transcriptData} />
        </div>
      )}
    </div>
  )
}

export default Generator
