import React, { useState, useEffect, useRef } from 'react'
import { NavLink } from 'react-router-dom'
import { useNiche } from '../context/NicheContext'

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

const Layout = ({ children }) => {
  const { niche, setNiche } = useNiche()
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
        background: 'var(--bg-card)',
        borderBottom: '1px solid var(--border-subtle)',
        padding: '0 32px',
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
            fontWeight: 700,
            fontSize: 16,
            color: 'var(--accent)',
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
                  padding: '18px 20px',
                  textDecoration: 'none',
                  color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                  fontWeight: isActive ? 600 : 500,
                  fontSize: 14,
                  borderBottom: isActive ? '2px solid var(--accent)' : '2px solid transparent',
                  whiteSpace: 'nowrap',
                  transition: 'all 150ms ease',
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
                color: niche ? '#0c1222' : '#eab308',
                border: niche ? 'none' : '1px solid #eab308',
                borderRadius: niche ? 'var(--radius-pill)' : 6,
                padding: '4px 12px',
                fontSize: 12,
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
                  e.target.style.background = 'rgba(234, 179, 8, 0.1)'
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
                boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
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
                      color: niche === nicheOption ? '#0c1222' : 'var(--text-primary)',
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
      <main style={{ flex: 1, padding: '40px 32px', maxWidth: 1440, width: '100%', margin: '0 auto' }}>
        {children}
      </main>
    </div>
  )
}

export default Layout
