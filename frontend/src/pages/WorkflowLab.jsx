import { useState, useRef } from 'react'

// ─── Minimal BEN badge ─────────────────────────────────────────────
const BenBadge = ({ label, value }) => {
  const color = value >= 9.0 ? '#10B981' : value >= 8.0 ? '#F59E0B' : value >= 7.0 ? '#888' : '#EF4444'
  return (
    <span style={{ fontSize: '0.65rem', fontWeight: 700, color, marginRight: 6 }}>
      {label}:{value?.toFixed?.(1) ?? '?'}
    </span>
  )
}

// ─── Score ring ────────────────────────────────────────────────────
const ScoreRing = ({ score, size = 44 }) => {
  const color = score >= 9.0 ? '#10B981' : score >= 8.0 ? '#F59E0B' : score >= 7.0 ? '#888' : '#EF4444'
  const pct = Math.min(score / 10, 1)
  const r = (size - 6) / 2
  const circ = 2 * Math.PI * r
  return (
    <svg width={size} height={size} style={{ flexShrink: 0 }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#2A2A30" strokeWidth={3} />
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={3}
        strokeDasharray={`${circ * pct} ${circ * (1 - pct)}`}
        strokeLinecap="round" transform={`rotate(-90 ${size/2} ${size/2})`} />
      <text x={size/2} y={size/2 + 1} textAnchor="middle" dominantBaseline="central"
        style={{ fontSize: size * 0.32, fontWeight: 700, fill: color }}>{score?.toFixed?.(1)}</text>
    </svg>
  )
}

// ─── Hook type colors ──────────────────────────────────────────────
const HOOK_COLORS = {
  stat: '#E91E63', quote: '#9C27B0', claim: '#3F51B5', analogy: '#009688',
  revelation: '#FF5722', contrast: '#795548', prediction: '#607D8B',
}

const API_BASE = ''

async function request(url, body) {
  const res = await fetch(API_BASE + url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`)
  return res.json()
}

const WorkflowLab = () => {
  const [transcript, setTranscript] = useState('')
  const [videoUrl, setVideoUrl] = useState('')
  const [analysis, setAnalysis] = useState(null)
  const [titles, setTitles] = useState([])
  const [hooks, setHooks] = useState([])
  const [meta, setMeta] = useState(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState(null)
  const [selectedTitle, setSelectedTitle] = useState(null)
  const [compareMode, setCompareMode] = useState(false)
  const [mainTitles, setMainTitles] = useState([])
  const [mainHooks, setMainHooks] = useState([])
  const startTime = useRef(null)
  const [elapsed, setElapsed] = useState(0)

  // Fetch transcript from video URL
  const fetchTranscript = async () => {
    if (!videoUrl) return
    const match = videoUrl.match(/(?:v=|\/)([\w-]{11})/)
    if (!match) { setError('Invalid YouTube URL'); return }
    try {
      const res = await fetch(`/api/transcript/${match[1]}`)
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setTranscript(data.transcript || '')
      setError(null)
    } catch (e) { setError(e.message) }
  }

  // Run the full pipeline
  const runPipeline = async (labOnly = true) => {
    if (!transcript || transcript.length < 50) { setError('Need a transcript (50+ chars)'); return }
    setError(null)
    setAnalyzing(true)
    setTitles([])
    setMainTitles([])
    setHooks([])
    setMainHooks([])
    startTime.current = Date.now()
    const timer = setInterval(() => setElapsed(((Date.now() - startTime.current) / 1000).toFixed(1)), 500)

    try {
      // Step 1: Analyze
      const { analysis: a } = await request('/api/analyze-script', { transcript })
      setAnalysis(a)
      setAnalyzing(false)
      setGenerating(true)

      // Step 2+3: Generate (lab version)
      const topic = a.core_angle || 'video topic'
      const labResult = await request('/api/lab/generate-titles', { topic, analysis: a, transcriptExcerpt: transcript })
      setTitles(labResult.titles || [])
      setHooks(labResult.hooks || [])
      setMeta(labResult.meta || null)

      // Optionally also run main pipeline for comparison
      if (compareMode) {
        const mainResult = await request('/api/generate-titles-llm', { topic, analysis: a })
        setMainTitles(mainResult.titles || [])
        setMainHooks(mainResult.hooks || [])
      }
    } catch (e) {
      setError(e.message)
    } finally {
      setGenerating(false)
      clearInterval(timer)
      setElapsed(((Date.now() - startTime.current) / 1000).toFixed(1))
    }
  }

  const scoreDistribution = (titlesArr) => {
    if (!titlesArr.length) return null
    const scores = titlesArr.map(t => t.overall_score || 0)
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length
    const above85 = scores.filter(s => s >= 8.5).length
    const above9 = scores.filter(s => s >= 9.0).length
    return { min: Math.min(...scores), max: Math.max(...scores), avg, above85, above9, total: scores.length }
  }

  const labDist = scoreDistribution(titles)
  const mainDist = scoreDistribution(mainTitles)

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto', padding: '24px 20px', fontFamily: 'Inter, Roboto, sans-serif' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
        <h1 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 32, color: '#fff', margin: 0, letterSpacing: 1 }}>
          🧪 Workflow Lab
        </h1>
        <span style={{ background: '#B58AF622', color: '#B58AF6', padding: '4px 10px', borderRadius: 6, fontSize: 12, fontWeight: 700 }}>
          {meta?.lab_version || 'v1-calibration'}
        </span>
        {elapsed > 0 && (
          <span style={{ color: '#666', fontSize: 13 }}>{elapsed}s</span>
        )}
      </div>

      {/* Input */}
      <div style={{ background: '#1B1B1F', borderRadius: 8, padding: 16, marginBottom: 16, border: '1px solid #2a2a2e' }}>
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <input
            value={videoUrl}
            onChange={e => setVideoUrl(e.target.value)}
            placeholder="YouTube URL (paste to auto-fetch transcript)"
            onKeyDown={e => e.key === 'Enter' && fetchTranscript()}
            style={{ flex: 1, padding: '8px 12px', background: '#141416', border: '1px solid #333', borderRadius: 6, color: '#fff', fontSize: 13 }}
          />
          <button onClick={fetchTranscript} style={{ padding: '8px 16px', background: '#B58AF6', color: '#000', border: 'none', borderRadius: 6, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
            Fetch
          </button>
        </div>
        <textarea
          value={transcript}
          onChange={e => setTranscript(e.target.value)}
          placeholder="Or paste transcript here..."
          rows={4}
          style={{ width: '100%', padding: 12, background: '#141416', border: '1px solid #333', borderRadius: 6, color: '#ccc', fontSize: 13, resize: 'vertical', boxSizing: 'border-box' }}
        />
        <div style={{ display: 'flex', gap: 8, marginTop: 12, alignItems: 'center' }}>
          <button onClick={() => runPipeline()} disabled={analyzing || generating}
            style={{ padding: '10px 24px', background: analyzing || generating ? '#333' : '#10B981', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 700, fontSize: 14, cursor: analyzing || generating ? 'default' : 'pointer' }}>
            {analyzing ? '🔍 Analyzing...' : generating ? '✍️ Generating...' : '🚀 Run Lab Pipeline'}
          </button>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#888', fontSize: 13, cursor: 'pointer' }}>
            <input type="checkbox" checked={compareMode} onChange={e => setCompareMode(e.target.checked)} />
            Compare with main pipeline
          </label>
        </div>
      </div>

      {error && (
        <div style={{ background: '#EF444422', border: '1px solid #EF4444', borderRadius: 6, padding: 12, marginBottom: 16, color: '#EF4444', fontSize: 13 }}>
          {error}
        </div>
      )}

      {/* Analysis banner */}
      {analysis && (
        <div style={{ background: '#161619', borderRadius: 8, padding: '12px 16px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, border: '1px solid #2a2a2e' }}>
          <span style={{ padding: '3px 8px', fontSize: 11, fontWeight: 700, background: '#a855f722', color: '#a855f7', borderRadius: 10, textTransform: 'uppercase' }}>
            {analysis.video_type}
          </span>
          <div style={{ flex: 1, fontSize: 13, color: '#ddd', fontWeight: 600 }}>{analysis.core_angle}</div>
          {(analysis.title_hooks || []).slice(0, 4).map((h, i) => (
            <span key={i} style={{ padding: '2px 6px', fontSize: 11, fontWeight: 600, background: (HOOK_COLORS[h.type] || '#888') + '22', color: HOOK_COLORS[h.type] || '#888', borderRadius: 8 }}>
              {h.type}
            </span>
          ))}
        </div>
      )}

      {/* Score comparison banner */}
      {labDist && (
        <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
          <div style={{ flex: 1, background: '#10B98115', border: '1px solid #10B98133', borderRadius: 8, padding: 14 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#10B981', marginBottom: 8 }}>🧪 LAB (v1-calibration)</div>
            <div style={{ display: 'flex', gap: 16, fontSize: 13, color: '#ccc' }}>
              <span>Range: <strong style={{ color: '#fff' }}>{labDist.min.toFixed(1)}-{labDist.max.toFixed(1)}</strong></span>
              <span>Avg: <strong style={{ color: '#fff' }}>{labDist.avg.toFixed(1)}</strong></span>
              <span>≥8.5: <strong style={{ color: labDist.above85 > 0 ? '#F59E0B' : '#666' }}>{labDist.above85}/{labDist.total}</strong></span>
              <span>≥9.0: <strong style={{ color: labDist.above9 > 0 ? '#10B981' : '#666' }}>{labDist.above9}/{labDist.total}</strong></span>
            </div>
          </div>
          {mainDist && (
            <div style={{ flex: 1, background: '#B58AF615', border: '1px solid #B58AF633', borderRadius: 8, padding: 14 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#B58AF6', marginBottom: 8 }}>📊 MAIN (current production)</div>
              <div style={{ display: 'flex', gap: 16, fontSize: 13, color: '#ccc' }}>
                <span>Range: <strong style={{ color: '#fff' }}>{mainDist.min.toFixed(1)}-{mainDist.max.toFixed(1)}</strong></span>
                <span>Avg: <strong style={{ color: '#fff' }}>{mainDist.avg.toFixed(1)}</strong></span>
                <span>≥8.5: <strong style={{ color: mainDist.above85 > 0 ? '#F59E0B' : '#666' }}>{mainDist.above85}/{mainDist.total}</strong></span>
                <span>≥9.0: <strong style={{ color: mainDist.above9 > 0 ? '#10B981' : '#666' }}>{mainDist.above9}/{mainDist.total}</strong></span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Title columns */}
      {hooks.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(hooks.length, 4)}, 1fr)`, gap: 12 }}>
          {hooks.map((hook, hi) => {
            const colTitles = titles.filter(t => t.hook_index === hi).sort((a, b) => (b.overall_score || 0) - (a.overall_score || 0))
            return (
              <div key={hi}>
                {/* Column header */}
                <div style={{ background: '#1B1B1F', borderRadius: '8px 8px 0 0', padding: 12, borderBottom: `2px solid ${HOOK_COLORS[hook.type] || '#888'}` }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                    <span style={{ fontSize: 16 }}>{hook.source === 'opening' ? '📍' : '💎'}</span>
                    <span style={{ padding: '2px 6px', fontSize: 10, fontWeight: 700, background: (HOOK_COLORS[hook.type] || '#888') + '22', color: HOOK_COLORS[hook.type] || '#888', borderRadius: 6, textTransform: 'uppercase' }}>
                      {hook.type}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: '#ccc', lineHeight: 1.4 }}>{hook.hook}</div>
                  <div style={{ fontSize: 11, color: '#666', marginTop: 4 }}>strength {hook.strength}/10</div>
                </div>
                {/* Titles */}
                {colTitles.map((t, ti) => (
                  <div key={ti} onClick={() => setSelectedTitle(selectedTitle === t ? null : t)}
                    style={{
                      background: '#1B1B1F', padding: 12, borderBottom: '1px solid #2a2a2e',
                      cursor: 'pointer', transition: 'background 0.15s',
                      borderRadius: ti === colTitles.length - 1 ? '0 0 8px 8px' : 0,
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = '#222226'}
                    onMouseLeave={e => e.currentTarget.style.background = '#1B1B1F'}
                  >
                    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                      <ScoreRing score={t.overall_score || 0} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 14, fontWeight: 700, color: '#fff', lineHeight: 1.4, marginBottom: 3 }}>{t.title}</div>
                        <div style={{ fontSize: 11, fontWeight: 600, color: '#F0B060', marginBottom: 4 }}>
                          {t.packaging?.replace(/_/g, ' ')}
                          {t.inspired_by && t.inspired_by !== 'original' && <span style={{ color: '#10B981' }}> · {t.inspired_by}</span>}
                        </div>
                        <div style={{ display: 'flex', gap: 4 }}>
                          {t.ben && <>
                            <BenBadge label="B" value={t.ben.b} />
                            <BenBadge label="E" value={t.ben.e} />
                            <BenBadge label="N" value={t.ben.n} />
                          </>}
                        </div>
                        {/* Detail view on click */}
                        {selectedTitle === t && t.ben_reasoning && (
                          <div style={{ marginTop: 10, padding: 10, background: '#141416', borderRadius: 6, fontSize: 12, color: '#999' }}>
                            <div><strong style={{ color: '#4CAF50' }}>B:</strong> {t.ben_reasoning.b}</div>
                            <div><strong style={{ color: '#2196F3' }}>E:</strong> {t.ben_reasoning.e}</div>
                            <div><strong style={{ color: '#FF9800' }}>N:</strong> {t.ben_reasoning.n}</div>
                            {t.inspired_by && t.inspired_by !== 'original' && (
                              <div style={{ marginTop: 6, color: '#10B981' }}>Formula: {t.inspired_by} (A/B tested)</div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      )}

      {/* Iteration notes */}
      <div style={{ marginTop: 32, background: '#1B1B1F', borderRadius: 8, padding: 20, border: '1px solid #2a2a2e' }}>
        <h3 style={{ color: '#B58AF6', fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Iteration 2: Draft → Sharpen</h3>
        <p style={{ color: '#999', fontSize: 13, lineHeight: 1.6, marginBottom: 12 }}>
          <strong style={{ color: '#ccc' }}>Building on:</strong> Iteration 1 (calibration anchoring) raised avg from 7.7 → 8.6 and ≥8.5 from 0/19 → 16/20.
          But one-shot generation asks the LLM to be creative AND critical simultaneously — competing modes.
        </p>
        <p style={{ color: '#999', fontSize: 13, lineHeight: 1.6, marginBottom: 12 }}>
          <strong style={{ color: '#ccc' }}>Key change:</strong> Two-stage generation within a single LLM call. Stage 1: draft 8 titles in pure creative mode 
          (no scoring, go wild, try weird framings). Stage 2: switch to editor mode — kill the 3 weakest, tighten the survivors, 
          then score honestly against calibration examples. Forced elements: at least 1 "Stop" opener, 1 parenthetical, 1 pure emotional punch.
        </p>
        <p style={{ color: '#999', fontSize: 13, lineHeight: 1.6 }}>
          <strong style={{ color: '#ccc' }}>What to look for:</strong> Bolder/more unexpected titles from the creative stage, 
          tighter editing in the sharpen stage, more honest scoring (some titles should drop below 8.5 if they're not truly there).
          Target: at least 2-3 titles hitting genuine 9.0+.
        </p>
      </div>
    </div>
  )
}

export default WorkflowLab
