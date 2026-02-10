import React, { useState } from 'react'
import { detectChannelPatterns } from '../utils/patternDetector'
import { saveToSwipeFile } from '../utils/swipeFile'

const ProvenPatterns = ({ outliers, onSwipeFileChange }) => {
  const channelPatterns = detectChannelPatterns(outliers)
  const [expandedChannels, setExpandedChannels] = useState(() => 
    new Set(channelPatterns.slice(0, 3).map(cp => cp.channelId))
  )
  const [saveStatuses, setSaveStatuses] = useState({})

  if (channelPatterns.length === 0) return null

  const toggleChannel = (channelId) => {
    setExpandedChannels(prev => {
      const newSet = new Set(prev)
      newSet.has(channelId) ? newSet.delete(channelId) : newSet.add(channelId)
      return newSet
    })
  }

  const handleSavePattern = (channelName, pattern) => {
    const key = `${channelName}-${pattern.key}`
    if (saveStatuses[key] === 'saved' || saveStatuses[key] === 'already-saved') return
    setSaveStatuses(prev => ({ ...prev, [key]: 'saving' }))
    let savedAny = false
    for (const outlier of pattern.outliers) {
      const result = saveToSwipeFile({
        title: outlier.title,
        channelName: channelName,
        multiplier: outlier.multiplier,
        patternType: pattern.name,
        patternIcon: pattern.icon,
      })
      if (result.success || result.alreadySaved) savedAny = true
    }
    setSaveStatuses(prev => ({ ...prev, [key]: savedAny ? 'saved' : 'idle' }))
    if (savedAny) {
      onSwipeFileChange?.()
      setTimeout(() => setSaveStatuses(prev => ({ ...prev, [key]: 'idle' })), 2000)
    }
  }

  const getSaveButtonText = (status) => ({
    'saving': '💾 Saving...',
    'saved': '✅ Saved',
    'already-saved': '✅ Already Saved'
  }[status] || '💾 Save Pattern')

  return (
    <div style={{
      background: 'linear-gradient(135deg, #064e3b 0%, #0d9488 100%)',
      borderRadius: '16px',
      padding: '24px',
      marginBottom: '32px',
      border: '2px solid #14b8a6',
      boxShadow: '0 4px 20px rgba(20, 184, 166, 0.2)',
    }}>
      <div style={{ marginBottom: '24px' }}>
        <h2 style={{ fontSize: '28px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span>🔁</span>Proven Patterns
        </h2>
        <p style={{ color: '#d1fae5', fontSize: '14px' }}>
          Repeatable formulas that work — patterns found in multiple outliers from the same channel
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {channelPatterns.map((cp) => {
          const isExpanded = expandedChannels.has(cp.channelId)
          
          return (
            <div key={cp.channelId} style={{
              background: 'rgba(255, 255, 255, 0.1)',
              borderRadius: '12px',
              overflow: 'hidden',
              border: '1px solid rgba(255, 255, 255, 0.2)',
            }}>
              <div style={{
                padding: '16px 20px',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'rgba(255, 255, 255, 0.05)',
              }} onClick={() => toggleChannel(cp.channelId)}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ fontSize: '20px' }}>{isExpanded ? '▼' : '▶'}</span>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: '16px' }}>{cp.channelName}</span>
                  <span style={{
                    background: 'rgba(255, 255, 255, 0.2)',
                    color: 'var(--text-primary)',
                    padding: '4px 12px',
                    borderRadius: '12px',
                    fontSize: '13px',
                    fontWeight: 600,
                  }}>
                    {cp.outlierCount} outliers • {cp.patterns.length} patterns
                  </span>
                </div>
              </div>

              {isExpanded && (
                <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {cp.patterns.map((pattern) => {
                    const saveKey = `${cp.channelName}-${pattern.key}`
                    const saveStatus = saveStatuses[saveKey] || 'idle'
                    
                    return (
                      <div key={pattern.key} style={{
                        background: 'rgba(255, 255, 255, 0.08)',
                        borderRadius: '8px',
                        padding: '16px',
                        border: '1px solid rgba(255, 255, 255, 0.15)',
                      }}>
                        <div style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          marginBottom: '12px',
                        }}>
                          <div>
                            <div style={{
                              color: 'var(--text-primary)',
                              fontWeight: 700,
                              fontSize: '15px',
                              marginBottom: '4px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                            }}>
                              <span>{pattern.icon}</span>
                              <span>{pattern.name} format</span>
                            </div>
                            <div style={{ color: '#d1fae5', fontSize: '13px' }}>
                              Used in {pattern.count} outlier title{pattern.count > 1 ? 's' : ''} (avg {pattern.avgMultiplier.toFixed(1)}x)
                            </div>
                          </div>
                          
                          <button
                            onClick={() => handleSavePattern(cp.channelName, pattern)}
                            disabled={saveStatus !== 'idle'}
                            style={{
                              background: saveStatus === 'saved' || saveStatus === 'already-saved' 
                                ? 'rgba(34, 197, 94, 0.3)' 
                                : 'rgba(255, 255, 255, 0.2)',
                              color: 'var(--text-primary)',
                              border: 'none',
                              padding: '8px 16px',
                              borderRadius: '8px',
                              cursor: saveStatus === 'idle' ? 'pointer' : 'default',
                              fontSize: '13px',
                              fontWeight: 600,
                              opacity: saveStatus === 'idle' ? 1 : 0.7,
                              transition: 'all 0.2s',
                            }}
                          >
                            {getSaveButtonText(saveStatus)}
                          </button>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          {pattern.outliers.map((outlier, idx) => (
                            <div key={`${outlier.id}-${idx}`} style={{
                              color: '#d1fae5',
                              fontSize: '14px',
                              paddingLeft: '24px',
                              display: 'flex',
                              alignItems: 'flex-start',
                              gap: '8px',
                            }}>
                              <span style={{ opacity: 0.7, flexShrink: 0 }}>•</span>
                              <div style={{ flex: 1 }}>
                                <span style={{ color: 'var(--text-primary)' }}>"{outlier.title}"</span>
                                <span style={{ marginLeft: '8px', color: '#6ee7b7', fontWeight: 600 }}>
                                  ({outlier.multiplier.toFixed(1)}x)
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default ProvenPatterns
