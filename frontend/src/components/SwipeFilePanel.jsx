import React, { useState, useMemo } from 'react'
import { updateSwipeNote, removeFromSwipeFile, exportAsMarkdown, updateSwipeTags } from '../utils/swipeFile'

const SwipeFilePanel = ({ items, onClose, onUpdate }) => {
  const [editingNote, setEditingNote] = useState(null)
  const [noteText, setNoteText] = useState('')
  const [copiedId, setCopiedId] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterTag, setFilterTag] = useState(null)
  const [editingTags, setEditingTags] = useState(null)
  const [tagInput, setTagInput] = useState('')

  // All unique tags
  const allTags = useMemo(() => {
    const tags = new Set()
    items.forEach(i => (i.tags || []).forEach(t => tags.add(t)))
    return [...tags].sort()
  }, [items])

  // Filter items by search and tag
  const filteredItems = useMemo(() => {
    let result = items
    if (filterTag) {
      result = result.filter(i => (i.tags || []).includes(filterTag))
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      result = result.filter(i =>
        i.title.toLowerCase().includes(q) ||
        i.template.toLowerCase().includes(q) ||
        (i.notes || '').toLowerCase().includes(q) ||
        (i.tags || []).some(t => t.toLowerCase().includes(q))
      )
    }
    return result
  }, [items, filterTag, searchQuery])

  const handleAddTag = (id) => {
    if (!tagInput.trim()) return
    const item = items.find(i => i.id === id)
    if (!item) return
    const newTags = [...new Set([...(item.tags || []), tagInput.trim()])]
    updateSwipeTags(id, newTags)
    setTagInput('')
    setEditingTags(null)
    onUpdate()
  }

  const handleRemoveTag = (id, tag) => {
    const item = items.find(i => i.id === id)
    if (!item) return
    updateSwipeTags(id, (item.tags || []).filter(t => t !== tag))
    onUpdate()
  }

  const handleCopyTemplate = (item) => {
    navigator.clipboard.writeText(item.template)
    setCopiedId(item.id)
    setTimeout(() => setCopiedId(null), 1500)
  }

  const handleStartNote = (item) => {
    setEditingNote(item.id)
    setNoteText(item.notes || '')
  }

  const handleSaveNote = (id) => {
    updateSwipeNote(id, noteText)
    setEditingNote(null)
    setNoteText('')
    onUpdate()
  }

  const handleRemove = (id) => {
    removeFromSwipeFile(id)
    onUpdate()
  }

  const handleExport = () => {
    const md = exportAsMarkdown()
    if (!md) return
    const blob = new Blob([md], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `swipe-file-${new Date().toISOString().slice(0, 10)}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  const multiplierColor = (m) => {
    if (m >= 10) return 'var(--warning)'
    if (m >= 5) return 'var(--accent)'
    return 'var(--info)'
  }

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
          zIndex: 998, backdropFilter: 'blur(2px)',
        }}
      />

      {/* Panel */}
      <div style={{
        position: 'fixed', top: 0, right: 0, bottom: 0,
        width: '480px', maxWidth: '90vw',
        background: 'var(--bg-card)', borderLeft: '1px solid var(--border-default)',
        zIndex: 999, display: 'flex', flexDirection: 'column',
        animation: 'slideIn 0.2s ease-out',
      }}>
        {/* Header */}
        <div style={{
          padding: '20px 24px', borderBottom: '1px solid var(--border-default)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          flexShrink: 0,
        }}>
          <div>
            <h2 style={{ color: 'var(--text-primary)', fontSize: '20px', fontWeight: 700, margin: 0 }}>
              📋 Swipe File
            </h2>
            <div style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '4px' }}>
              {items.length} saved title{items.length !== 1 ? 's' : ''}
              {items.length > 0 && (() => {
                const avgMult = (items.reduce((s, i) => s + (i.multiplier || 0), 0) / items.length).toFixed(1)
                return <span> · avg {avgMult}x</span>
              })()}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            {items.length > 0 && (
              <button
                onClick={handleExport}
                style={{
                  background: 'var(--bg-elevated)', color: 'var(--text-primary)', border: 'none',
                  padding: '8px 14px', borderRadius: '8px', fontSize: '13px',
                  fontWeight: 600, cursor: 'pointer',
                }}
              >
                ⬇ Export .md
              </button>
            )}
            <button
              onClick={onClose}
              style={{
                background: 'var(--bg-elevated)', color: 'var(--text-secondary)', border: 'none',
                width: '36px', height: '36px', borderRadius: '8px',
                fontSize: '18px', cursor: 'pointer', display: 'flex',
                alignItems: 'center', justifyContent: 'center',
              }}
            >
              ✕
            </button>
          </div>
        </div>

        {/* Search + tag filter */}
        {items.length > 0 && (
          <div style={{ padding: '12px 24px 0', borderBottom: '1px solid var(--border-default)', flexShrink: 0 }}>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="🔍 Search titles, templates, notes..."
              style={{
                width: '100%', padding: '8px 12px', background: 'var(--bg-card)',
                border: '1px solid var(--border-default)', borderRadius: '8px',
                color: 'var(--text-primary)', fontSize: '13px', marginBottom: '8px',
                boxSizing: 'border-box', outline: 'none',
              }}
              onFocus={(e) => e.target.style.borderColor = 'var(--accent)'}
              onBlur={(e) => e.target.style.borderColor = 'var(--bg-elevated)'}
            />
            {allTags.length > 0 && (
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', paddingBottom: '10px' }}>
                <button
                  onClick={() => setFilterTag(null)}
                  style={{
                    background: filterTag === null ? 'var(--accent)' : 'var(--bg-elevated)',
                    color: filterTag === null ? 'var(--text-primary)' : 'var(--text-secondary)',
                    border: 'none', padding: '4px 10px', borderRadius: '12px',
                    fontSize: '11px', fontWeight: 600, cursor: 'pointer',
                  }}
                >All</button>
                {allTags.map(tag => (
                  <button
                    key={tag}
                    onClick={() => setFilterTag(filterTag === tag ? null : tag)}
                    style={{
                      background: filterTag === tag ? 'var(--accent)' : 'var(--bg-elevated)',
                      color: filterTag === tag ? 'var(--text-primary)' : 'var(--text-secondary)',
                      border: 'none', padding: '4px 10px', borderRadius: '12px',
                      fontSize: '11px', fontWeight: 600, cursor: 'pointer',
                    }}
                  >{tag}</button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Items */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 24px' }}>
          {filteredItems.length === 0 ? (
            <div style={{
              textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)',
            }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>📋</div>
              <div style={{ fontSize: '16px', fontWeight: 600, marginBottom: '8px' }}>
                No saved titles yet
              </div>
              <div style={{ fontSize: '14px' }}>
                Click "Save Pattern" on any outlier to add it here
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {filteredItems.map((item) => (
                <div key={item.id} style={{
                  background: 'var(--bg-card)', border: '1px solid var(--border-default)',
                  borderRadius: '10px', padding: '16px',
                }}>
                  {/* Title + multiplier */}
                  <div style={{
                    display: 'flex', justifyContent: 'space-between',
                    alignItems: 'flex-start', gap: '12px', marginBottom: '8px',
                  }}>
                    <div style={{
                      color: 'var(--text-primary)', fontSize: '14px', fontWeight: 600,
                      lineHeight: '1.4', flex: 1,
                    }}>
                      "{item.title}"
                    </div>
                    {item.multiplier > 0 && (
                      <span style={{
                        background: multiplierColor(item.multiplier) + '20',
                        color: multiplierColor(item.multiplier),
                        padding: '2px 8px', borderRadius: '6px',
                        fontSize: '13px', fontWeight: 700, flexShrink: 0,
                      }}>
                        {item.multiplier.toFixed(1)}x
                      </span>
                    )}
                  </div>

                  {/* Template */}
                  <div style={{
                    background: 'var(--bg-card)', border: '1px solid var(--border-default)',
                    borderRadius: '6px', padding: '10px 12px', marginBottom: '10px',
                    display: 'flex', justifyContent: 'space-between',
                    alignItems: 'center', gap: '8px',
                  }}>
                    <div style={{
                      color: 'var(--accent)', fontSize: '13px', fontFamily: 'monospace',
                      flex: 1, lineHeight: '1.4',
                    }}>
                      {item.template}
                    </div>
                    <button
                      onClick={() => handleCopyTemplate(item)}
                      style={{
                        background: copiedId === item.id ? 'var(--success)' : 'var(--bg-elevated)',
                        color: 'var(--text-primary)', border: 'none', padding: '4px 10px',
                        borderRadius: '6px', fontSize: '12px', fontWeight: 600,
                        cursor: 'pointer', flexShrink: 0, transition: 'all 0.15s',
                      }}
                    >
                      {copiedId === item.id ? '✓ Copied' : '📋 Copy'}
                    </button>
                  </div>

                  {/* Meta row */}
                  <div style={{
                    display: 'flex', gap: '12px', flexWrap: 'wrap',
                    fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px',
                  }}>
                    {item.channelName && <span>📺 {item.channelName}</span>}
                    {item.niche && <span>🏷 {item.niche}</span>}
                    {item.patternType && (
                      <span>{item.patternIcon || '📐'} {item.patternType}</span>
                    )}
                  </div>

                  {/* Tags */}
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '8px' }}>
                    {(item.tags || []).map(tag => (
                      <span key={tag} style={{
                        background: 'var(--bg-elevated)', color: 'var(--text-secondary)', padding: '2px 8px',
                        borderRadius: '8px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px',
                      }}>
                        {tag}
                        <span
                          onClick={() => handleRemoveTag(item.id, tag)}
                          style={{ cursor: 'pointer', opacity: 0.5, fontSize: '10px' }}
                        >✕</span>
                      </span>
                    ))}
                    {editingTags === item.id ? (
                      <input
                        type="text"
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') handleAddTag(item.id); if (e.key === 'Escape') setEditingTags(null) }}
                        placeholder="tag name"
                        autoFocus
                        style={{
                          background: 'var(--bg-card)', border: '1px solid #3a3a4e', borderRadius: '6px',
                          color: 'var(--text-primary)', padding: '2px 6px', fontSize: '11px', width: '80px', outline: 'none',
                        }}
                      />
                    ) : (
                      <span
                        onClick={() => { setEditingTags(item.id); setTagInput('') }}
                        style={{
                          color: 'var(--text-muted)', fontSize: '11px', cursor: 'pointer',
                          padding: '2px 6px', border: '1px dashed #3a3a4e', borderRadius: '8px',
                        }}
                      >+ tag</span>
                    )}
                  </div>

                  {/* Notes */}
                  {editingNote === item.id ? (
                    <div style={{ marginTop: '8px' }}>
                      <textarea
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        placeholder="Add your notes..."
                        style={{
                          width: '100%', minHeight: '60px', background: 'var(--bg-card)',
                          border: '1px solid #3a3a4e', borderRadius: '6px',
                          color: 'var(--text-primary)', padding: '8px', fontSize: '13px',
                          resize: 'vertical', fontFamily: 'inherit',
                        }}
                        autoFocus
                      />
                      <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                        <button
                          onClick={() => handleSaveNote(item.id)}
                          style={{
                            background: 'var(--success)', color: 'var(--text-primary)', border: 'none',
                            padding: '4px 12px', borderRadius: '6px', fontSize: '12px',
                            fontWeight: 600, cursor: 'pointer',
                          }}
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingNote(null)}
                          style={{
                            background: 'var(--bg-elevated)', color: 'var(--text-secondary)', border: 'none',
                            padding: '4px 12px', borderRadius: '6px', fontSize: '12px',
                            cursor: 'pointer',
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    item.notes ? (
                      <div
                        onClick={() => handleStartNote(item)}
                        style={{
                          background: 'var(--bg-card)', borderRadius: '6px', padding: '8px 10px',
                          color: 'var(--text-secondary)', fontSize: '13px', marginTop: '6px',
                          cursor: 'pointer', borderLeft: '3px solid #a855f7',
                        }}
                      >
                        {item.notes}
                      </div>
                    ) : null
                  )}

                  {/* Actions */}
                  <div style={{
                    display: 'flex', justifyContent: 'flex-end', gap: '6px',
                    marginTop: '8px',
                  }}>
                    <button
                      onClick={() => handleStartNote(item)}
                      style={{
                        background: 'none', color: 'var(--text-muted)', border: 'none',
                        fontSize: '12px', cursor: 'pointer', padding: '2px 6px',
                      }}
                    >
                      {item.notes ? '✏️ Edit note' : '📝 Add note'}
                    </button>
                    <button
                      onClick={() => handleRemove(item.id)}
                      style={{
                        background: 'none', color: 'var(--text-muted)', border: 'none',
                        fontSize: '12px', cursor: 'pointer', padding: '2px 6px',
                      }}
                    >
                      🗑 Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes slideIn {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
      `}</style>
    </>
  )
}

export default SwipeFilePanel
