import React, { useMemo, useState } from 'react'
import { groupByFingerprint } from '../utils/titleFingerprint'

const TitleBlueprints = ({ outliers }) => {
  const [expanded, setExpanded] = useState(true)
  const blueprints = useMemo(() => groupByFingerprint(outliers), [outliers])

  if (blueprints.length === 0) return null

  const multiplierColor = (m) => m >= 10 ? 'var(--warning)' : m >= 5 ? 'var(--accent)' : 'var(--info)'

  return (
    <div style={{ marginTop: '32px' }}>
      <div
        onClick={() => setExpanded(!expanded)}
        style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', marginBottom: expanded ? '16px' : '0' }}
      >
        <span style={{ color: 'var(--text-muted)', fontSize: '18px' }}>{expanded ? '▼' : '▶'}</span>
        <h2 style={{ color: 'var(--text-primary)', fontSize: '22px', fontWeight: 700, margin: 0 }}>
          🧬 Title Blueprints
        </h2>
        <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
          Abstract title structures ranked by performance
        </span>
      </div>

      {expanded && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {blueprints.map((bp, i) => (
            <div key={i} style={{
              background: 'var(--bg-card)', border: '1px solid var(--border-default)',
              borderRadius: '12px', padding: '18px',
            }}>
              {/* Blueprint header */}
              <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
                gap: '12px', marginBottom: '12px',
              }}>
                <div style={{
                  color: 'var(--accent)', fontSize: '15px', fontFamily: 'monospace',
                  fontWeight: 600, lineHeight: 1.4, flex: 1,
                  background: 'var(--bg-card)', padding: '10px 14px',
                  borderRadius: '8px', border: '1px solid #a855f740',
                }}>
                  {bp.fingerprint}
                </div>
                <div style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px', flexShrink: 0,
                }}>
                  <span style={{
                    background: multiplierColor(bp.avgMultiplier) + '20',
                    color: multiplierColor(bp.avgMultiplier),
                    padding: '4px 12px', borderRadius: '8px',
                    fontSize: '14px', fontWeight: 700,
                  }}>
                    avg {bp.avgMultiplier}x
                  </span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
                    {bp.count} outlier{bp.count !== 1 ? 's' : ''}
                  </span>
                </div>
              </div>

              {/* Example titles */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {bp.examples.map((o, j) => (
                  <div key={j} style={{ display: 'flex', gap: '8px', fontSize: '13px' }}>
                    <span style={{ color: 'var(--text-muted)', flexShrink: 0 }}>•</span>
                    <span style={{ color: '#d1d5db', flex: 1 }}>"{o.title}"</span>
                    <span style={{
                      color: multiplierColor(o.multiplier || 0),
                      fontWeight: 600, flexShrink: 0, fontSize: '12px',
                    }}>
                      {(o.multiplier || 0).toFixed(1)}x
                    </span>
                    {o.channelName && (
                      <span style={{ color: '#4b5563', fontSize: '11px', flexShrink: 0 }}>
                        — {o.channelName}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default TitleBlueprints
