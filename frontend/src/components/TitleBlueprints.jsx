import React, { useMemo, useState } from 'react'
import { groupByFingerprint } from '../utils/titleFingerprint'

const formatNumber = (num) => {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
  return num.toString()
}

const TitleBlueprints = ({ outliers }) => {
  const [sectionExpanded, setSectionExpanded] = useState(true)
  const [expandedBlueprints, setExpandedBlueprints] = useState(new Set())
  const blueprints = useMemo(() => groupByFingerprint(outliers), [outliers])

  if (blueprints.length === 0) return null

  const multiplierColor = (m) => {
    if (m >= 10) return '#eab308'
    if (m >= 5) return '#a855f7'
    return '#38bdf8'
  }

  const toggleBlueprint = (fingerprint) => {
    setExpandedBlueprints(prev => {
      const next = new Set(prev)
      next.has(fingerprint) ? next.delete(fingerprint) : next.add(fingerprint)
      return next
    })
  }

  // Separate blueprints with examples from empty ones
  const withExamples = blueprints.filter(bp => bp.examples && bp.examples.length > 0)
  const withoutExamples = blueprints.filter(bp => !bp.examples || bp.examples.length === 0)

  return (
    <div style={{ marginTop: '32px' }}>
      <div
        onClick={() => setSectionExpanded(!sectionExpanded)}
        style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', marginBottom: sectionExpanded ? '16px' : '0' }}
      >
        <span style={{ color: 'var(--text-muted)', fontSize: '18px' }}>{sectionExpanded ? '▼' : '▶'}</span>
        <h2 style={{ color: 'var(--text-primary)', fontSize: '22px', fontWeight: 700, margin: 0, fontFamily: 'var(--font-display)' }}>
          🧬 Title Blueprints
        </h2>
        <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
          {withExamples.length} structure{withExamples.length !== 1 ? 's' : ''} ranked by performance
        </span>
      </div>

      {sectionExpanded && (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {withExamples.map((bp, i) => {
              const isExpanded = expandedBlueprints.has(bp.fingerprint)
              const topExample = bp.examples[0]

              return (
                <div key={i} style={{
                  background: '#111827',
                  border: `1px solid ${isExpanded ? 'rgba(234, 179, 8, 0.3)' : 'rgba(255, 255, 255, 0.06)'}`,
                  borderRadius: '10px',
                  overflow: 'hidden',
                  transition: 'border-color 0.2s',
                }}>
                  {/* Collapsed row */}
                  <div
                    onClick={() => toggleBlueprint(bp.fingerprint)}
                    style={{
                      padding: '12px 16px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                    }}
                    onMouseEnter={(e) => {
                      if (!isExpanded) e.currentTarget.parentElement.style.borderColor = 'rgba(234, 179, 8, 0.2)'
                    }}
                    onMouseLeave={(e) => {
                      if (!isExpanded) e.currentTarget.parentElement.style.borderColor = 'rgba(255, 255, 255, 0.06)'
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {/* Blueprint structure */}
                      <div style={{
                        color: '#c084fc',
                        fontSize: '13px',
                        fontFamily: 'monospace',
                        fontWeight: 600,
                        marginBottom: '3px',
                      }}>
                        {bp.fingerprint}
                      </div>
                      {/* Preview: top example */}
                      {topExample && (
                        <div style={{
                          color: '#94a3b8',
                          fontSize: '12px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}>
                          "{topExample.title}"
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                      <span style={{ color: '#64748b', fontSize: '11px', fontWeight: 600 }}>
                        {bp.count} video{bp.count !== 1 ? 's' : ''}
                      </span>
                      <span style={{
                        background: multiplierColor(bp.avgMultiplier) + '22',
                        color: multiplierColor(bp.avgMultiplier),
                        padding: '3px 8px',
                        borderRadius: '6px',
                        fontSize: '12px',
                        fontWeight: 700,
                        fontFamily: 'var(--font-mono)',
                      }}>
                        {bp.avgMultiplier}×
                      </span>
                      <svg
                        width="14" height="14" viewBox="0 0 20 20"
                        fill="#64748b"
                        style={{
                          transition: 'transform 0.2s',
                          transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                        }}
                      >
                        <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </div>
                  </div>

                  {/* Expanded: all examples */}
                  {isExpanded && (
                    <div style={{
                      borderTop: '1px solid rgba(255, 255, 255, 0.06)',
                      padding: '10px 16px',
                      background: 'rgba(0, 0, 0, 0.2)',
                    }}>
                      {bp.examples.map((o, j) => (
                        <div key={j} style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '6px 0',
                          borderBottom: j < bp.examples.length - 1 ? '1px solid rgba(255, 255, 255, 0.04)' : 'none',
                          gap: '12px',
                        }}>
                          <span style={{
                            color: '#e2e8f0',
                            fontSize: '13px',
                            fontWeight: 600,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            flex: 1,
                          }}>
                            {o.title}
                          </span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                            {o.channelName && (
                              <span style={{ color: '#475569', fontSize: '11px' }}>{o.channelName}</span>
                            )}
                            {o.views && (
                              <span style={{ color: '#64748b', fontSize: '11px', fontFamily: 'var(--font-mono)' }}>
                                {formatNumber(o.views)}
                              </span>
                            )}
                            <span style={{
                              color: multiplierColor(o.multiplier || 0),
                              fontWeight: 700,
                              fontSize: '12px',
                              fontFamily: 'var(--font-mono)',
                              minWidth: '36px',
                              textAlign: 'right',
                            }}>
                              {(o.multiplier || 0).toFixed(1)}×
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* Emerging: blueprints with no examples */}
          {withoutExamples.length > 0 && (
            <div style={{ marginTop: '16px' }}>
              <h3 style={{
                color: '#64748b',
                fontSize: '13px',
                fontWeight: 600,
                marginBottom: '8px',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}>
                Emerging Structures
                <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0, marginLeft: '6px', fontSize: '11px' }}>
                  — detected but no outlier matches yet
                </span>
              </h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {withoutExamples.map((bp, i) => (
                  <span key={i} style={{
                    background: '#111827',
                    border: '1px solid rgba(255, 255, 255, 0.04)',
                    borderRadius: '6px',
                    padding: '5px 10px',
                    color: '#64748b',
                    fontSize: '12px',
                    fontFamily: 'monospace',
                  }}>
                    {bp.fingerprint}
                  </span>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default TitleBlueprints
