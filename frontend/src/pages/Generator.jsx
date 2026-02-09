import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApi } from '../hooks/useApi'
import UrlInput from '../components/UrlInput'
import VideoInfoCard from '../components/VideoInfoCard'
import GeneratedTitlesList from '../components/GeneratedTitlesList'
import TranscriptPreview from '../components/TranscriptPreview'

const Generator = () => {
  const navigate = useNavigate()
  const [url, setUrl] = useState('')
  const [videoData, setVideoData] = useState(null)
  const [transcriptData, setTranscriptData] = useState(null)
  const [generatedTitles, setGeneratedTitles] = useState(null)
  const [sortByScore, setSortByScore] = useState(true)
  const [progress, setProgress] = useState('')
  const { request, loading, error } = useApi()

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
        <p style={{ fontSize: '1.1rem', color: '#9ca3af' }}>
          Generate optimized titles from any YouTube video
        </p>
      </header>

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
  )
}

export default Generator
