import React, { useState, useEffect, useRef } from 'react'
import { NavLink } from 'react-router-dom'
import { useNiche } from '../context/NicheContext'
import { useGlobalFilters } from '../context/GlobalFiltersContext'

const NICHE_EMOJIS = {
  Fitness: '🏋️',
  Gaming: '🎮',
  Tech: '💻',
  Finance: '💰',
  Entertainment: '🎬',
  Education: '📚',
  Food: '🍔',
  'Self-Improvement': '✨',
  Beauty: '💄',
  Music: '🎵',
  Sports: '⚽',
  News: '📰',
}

const FilterPill = ({ label, active, onClick }) => (
  <button
    onClick={onClick}
    style={{
      background: active ? 'var(--accent-primary-dim)' : 'transparent',
      color: active ? 'var(--accent-primary)' : 'var(--text-muted)',
      border: `1px solid ${active ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
      borderRadius: 'var(--radius-pill)',
      padding: '3px 12px',
      fontSize: 12,
      fontWeight: 500,
      cursor: 'pointer',
      whiteSpace: 'nowrap',
      transition: 'all 150ms ease',
      fontFamily: 'var(--font-body)',
    }}
  >
    {label}
  </button>
)

const Layout = ({ children }) => {
  const { niche, setNiche } = useNiche()
  const { recency, setRecency, viewRange, setViewRange, isDefault, RECENCY_OPTIONS, VIEW_RANGE_OPTIONS } = useGlobalFilters()
  const [niches, setNiches] = useState([])
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [channelInfo, setChannelInfo] = useState(null)
  const dropdownRef = useRef(null)

  const tabs = [
    { path: '/', label: 'Home' },
    { path: '/outliers', label: 'Outliers' },
    { path: '/generator', label: 'Generator' },
    { path: '/scorer', label: 'Scorer' },
    { path: '/collections', label: 'Collections' },
    { path: '/my-channel', label: 'My Channel' },
    { path: '/visualizer', label: 'Visualizer' },
  ]

  useEffect(() => {
    // Fetch available niches
    fetch('/api/niches')
      .then(res => res.json())
      .then(data => setNiches(data.niches || []))
      .catch(err => console.error('Failed to fetch niches:', err))
    
    // Fetch channel info
    fetch('/api/my-channel/info')
      .then(res => res.json())
      .then(data => setChannelInfo(data))
      .catch(err => console.error('Failed to fetch channel info:', err))
  }, [])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleNicheSelect = (selectedNiche) => {
    setNiche(selectedNiche)
    setDropdownOpen(false)
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-primary)' }}>
      <nav style={{
        background: '#141416',
        borderBottom: 'none',
        boxShadow: 'inset 0 -1px 0 0 #2A2A30',
        padding: '0 6vw',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        backdropFilter: 'blur(8px)',
      }}>
        <div style={{
          maxWidth: 1440,
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
        }}>
          {/* App name */}
          <div style={{
            fontWeight: 600,
            fontSize: 11,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            color: '#EAEAF0',
            paddingRight: 24,
            whiteSpace: 'nowrap',
          }}>
            Title Analyzer
          </div>
          
          {/* Main tabs */}
          <div style={{ display: 'flex', gap: 0, overflowX: 'auto', flex: 1 }}>
            {tabs.map(tab => (
              <NavLink
                key={tab.path}
                to={tab.path}
                end={tab.path === '/'}
                style={({ isActive }) => ({
                  padding: '24px 24px',
                  textDecoration: 'none',
                  color: isActive ? '#EAEAF0' : '#5A5A64',
                  fontWeight: 600,
                  fontSize: 11,
                  letterSpacing: '0.18em',
                  textTransform: 'uppercase',
                  borderBottom: isActive ? '1px solid #B58AF6' : '1px solid transparent',
                  whiteSpace: 'nowrap',
                  transition: 'all 200ms ease',
                  position: 'relative',
                })}
                onMouseEnter={(e) => {
                  if (!e.currentTarget.className.includes('active')) {
                    e.currentTarget.style.color = 'var(--text-primary)'
                  }
                }}
                onMouseLeave={(e) => {
                  if (!e.currentTarget.className.includes('active')) {
                    e.currentTarget.style.color = 'var(--text-secondary)'
                  }
                }}
              >
                {tab.label}
              </NavLink>
            ))}
          </div>

          {/* Channel avatar */}
          {channelInfo && channelInfo.avatar_url && (
            <NavLink
              to="/my-channel"
              style={{
                display: 'flex',
                alignItems: 'center',
                flexShrink: 0,
                textDecoration: 'none',
              }}
            >
              <img
                src={channelInfo.avatar_url}
                alt={channelInfo.channel_name}
                style={{ 
                  width: 28, 
                  height: 28, 
                  borderRadius: '50%',
                  border: '1px solid var(--border-default)',
                  transition: 'all 150ms ease',
                }}
                onMouseEnter={(e) => {
                  e.target.style.borderColor = 'var(--accent)'
                }}
                onMouseLeave={(e) => {
                  e.target.style.borderColor = 'var(--border-default)'
                }}
              />
            </NavLink>
          )}

          {/* Niche selector pill */}
          <div style={{ position: 'relative', flexShrink: 0 }} ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              style={{
                background: niche ? 'var(--accent)' : 'transparent',
                color: niche ? '#141416' : '#B58AF6',
                border: '1px solid #B58AF6',
                borderRadius: 2,
                padding: '4px 12px',
                fontSize: 11,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                whiteSpace: 'nowrap',
                transition: 'all 150ms ease',
                fontFamily: 'var(--font-body)',
              }}
              onMouseEnter={(e) => {
                if (!niche) {
                  e.target.style.background = 'rgba(181, 138, 246, 0.1)'
                }
              }}
              onMouseLeave={(e) => {
                if (!niche) {
                  e.target.style.background = 'transparent'
                }
              }}
            >
              {niche ? (
                <>
                  <span>{NICHE_EMOJIS[niche] || '📁'}</span>
                  <span>{niche}</span>
                </>
              ) : (
                <span>Set your niche →</span>
              )}
            </button>

            {/* Dropdown */}
            {dropdownOpen && (
              <div style={{
                position: 'absolute',
                top: '100%',
                right: 0,
                marginTop: 8,
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-card)',
                minWidth: 200,
                maxHeight: 300,
                overflowY: 'auto',
                boxShadow: '0 8px 24px #5A5A64',
                zIndex: 200,
              }}>
                {niche && (
                  <button
                    onClick={() => handleNicheSelect('')}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      background: 'transparent',
                      color: 'var(--danger)',
                      border: 'none',
                      borderBottom: '1px solid var(--border-subtle)',
                      textAlign: 'left',
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'background 150ms ease',
                      fontFamily: 'var(--font-body)',
                    }}
                    onMouseEnter={(e) => e.target.style.background = 'var(--bg-card-hover)'}
                    onMouseLeave={(e) => e.target.style.background = 'transparent'}
                  >
                    Clear niche
                  </button>
                )}
                {niches.map(nicheOption => (
                  <button
                    key={nicheOption}
                    onClick={() => handleNicheSelect(nicheOption)}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      background: niche === nicheOption ? 'var(--accent)' : 'transparent',
                      color: niche === nicheOption ? '#141416' : 'var(--text-primary)',
                      border: 'none',
                      textAlign: 'left',
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      transition: 'background 150ms ease',
                      fontFamily: 'var(--font-body)',
                    }}
                    onMouseEnter={(e) => {
                      if (niche !== nicheOption) {
                        e.target.style.background = 'var(--bg-card-hover)'
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (niche !== nicheOption) {
                        e.target.style.background = 'transparent'
                      }
                    }}
                  >
                    <span>{NICHE_EMOJIS[nicheOption] || '📁'}</span>
                    <span>{nicheOption}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Global filter bar */}
      <div style={{
        background: '#141416',
        borderBottom: 'none',
        boxShadow: 'inset 0 -1px 0 0 #2A2A30',
        padding: '10px 6vw',
        position: 'sticky',
        top: 72,
        zIndex: 99,
      }}>
        <div style={{
          maxWidth: 1440,
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          gap: 24,
        }}>
          {/* Recency */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.18em' }}>Period</span>
            <div style={{ display: 'flex', gap: 4 }}>
              {RECENCY_OPTIONS.map(opt => (
                <FilterPill
                  key={opt.value}
                  label={opt.label}
                  active={recency === opt.value}
                  onClick={() => setRecency(opt.value)}
                />
              ))}
            </div>
          </div>

          <div style={{ width: 1, height: 20, background: 'var(--border-subtle)' }} />

          {/* View range */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.18em' }}>Views</span>
            <div style={{ display: 'flex', gap: 4 }}>
              {VIEW_RANGE_OPTIONS.map(opt => (
                <FilterPill
                  key={opt.value}
                  label={opt.label}
                  active={viewRange === opt.value}
                  onClick={() => setViewRange(opt.value)}
                />
              ))}
            </div>
          </div>

          {!isDefault && (
            <>
              <div style={{ width: 1, height: 20, background: 'var(--border-subtle)' }} />
              <button
                onClick={() => { setRecency(0); setViewRange('any') }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-muted)',
                  fontSize: 12,
                  cursor: 'pointer',
                  fontFamily: 'var(--font-body)',
                  textDecoration: 'underline',
                }}
              >
                Reset filters
              </button>
            </>
          )}
        </div>
      </div>

      <main style={{ flex: 1, padding: '48px 6vw', maxWidth: 1440, width: '100%', margin: '0 auto' }}>
        {children}
      </main>
    </div>
  )
}

export default Layout
