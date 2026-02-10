import React, { useMemo, useState } from 'react'
import { buildWordHeatmap } from '../utils/wordHeatmap'

const WordHeatmap = ({ outliers }) => {
  const [expanded, setExpanded] = useState(false)

  const heatmap = useMemo(() => {
    if (!outliers || outliers.length < 5) return []
    const titles = outliers.map(o => o.title)
    return buildWordHeatmap(titles)
  }, [outliers])

  if (heatmap.length === 0) return null

  // Color scale: low lift = dim purple, high lift = bright
  const maxLift = Math.max(...heatmap.flatMap(p => p.words.map(w => w.lift)))
  const cellColor = (lift) => {
    const t = Math.min(lift / Math.max(maxLift, 1), 1)
    const alpha = 0.15 + t * 0.85
    return `rgba(168, 85, 247, ${alpha.toFixed(2)})`
  }

  return (
    <div style={{ marginTop: '32px' }}>
      <div
        onClick={() => setExpanded(!expanded)}
        style={{
          display: 'flex', alignItems: 'center', gap: '10px',
          cursor: 'pointer', marginBottom: expanded ? '16px' : '0',
        }}
      >
        <span style={{ color: 'var(--text-muted)', fontSize: '18px' }}>{expanded ? '▼' : '▶'}</span>
        <h2 style={{
          color: 'var(--text-primary)', fontSize: '22px', fontWeight: 700, margin: 0,
        }}>
          🔥 Word Position Heatmap
        </h2>
        <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
          Which words appear disproportionately in outlier titles by position
        </span>
      </div>

      {expanded && (
        <div style={{
          background: 'var(--bg-card)', border: '1px solid var(--border-default)',
          borderRadius: '12px', padding: '20px', overflowX: 'auto',
        }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {heatmap.map((row) => (
              <div key={row.position} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{
                  color: 'var(--text-secondary)', fontSize: '12px', fontWeight: 600,
                  width: '70px', flexShrink: 0, textAlign: 'right',
                }}>
                  {row.label}
                </div>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {row.words.map((w) => (
                    <div
                      key={w.word}
                      title={`"${w.word}" — ${w.count}x in outliers, lift: ${w.lift}x`}
                      style={{
                        background: cellColor(w.lift),
                        color: 'var(--text-primary)',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        fontSize: '13px',
                        fontWeight: 600,
                        cursor: 'default',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {w.word}
                      <span style={{ opacity: 0.6, marginLeft: '4px', fontSize: '11px' }}>
                        {w.lift.toFixed(1)}x
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '14px' }}>
            Brighter = appears more often in outlier titles at that position. Hover for details.
          </div>
        </div>
      )}
    </div>
  )
}

export default WordHeatmap
