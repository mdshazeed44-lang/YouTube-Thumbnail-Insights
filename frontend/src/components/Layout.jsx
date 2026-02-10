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
    { path: '/trending', label: 'Trending' },
    { path: '/generator', label: 'Generator' },
    { path: '/scorer', label: 'Score Title' },
    { path: '/my-channel', label: '📺 My Channel' },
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
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#0a0a12' }}>
      <nav style={{
        background: '#1a1a2e',
        borderBottom: '1px solid #2a2a3e',
        padding: '0 24px',
        position: 'sticky',
        top: 0,
        zIndex: 100,
      }}>
        <div style={{
          maxWidth: 1200,
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
        }}>
          {/* Main tabs */}
          <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', flex: 1 }}>
            {tabs.map(tab => (
              <NavLink
                key={tab.path}
                to={tab.path}
                end={tab.path === '/'}
                style={({ isActive }) => ({
                  padding: '18px 24px',
                  textDecoration: 'none',
                  color: isActive ? '#a855f7' : '#9ca3af',
                  fontWeight: 600,
                  fontSize: 15,
                  borderBottom: isActive ? '2px solid #a855f7' : '2px solid transparent',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.2s',
                })}
              >
                {tab.label}
              </NavLink>
            ))}
          </div>

          {/* Channel indicator */}
          {channelInfo && (
            <NavLink
              to="/generator"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 12px',
                background: '#1e1e2e',
                border: '1px solid #2a2a3e',
                borderRadius: 20,
                textDecoration: 'none',
                color: '#e5e7eb',
                fontSize: 13,
                fontWeight: 600,
                flexShrink: 0,
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#111119'
                e.currentTarget.style.borderColor = '#a855f7'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = '#1e1e2e'
                e.currentTarget.style.borderColor = '#2a2a3e'
              }}
            >
              {channelInfo.avatar_url && (
                <img
                  src={channelInfo.avatar_url}
                  alt={channelInfo.channel_name}
                  style={{ width: 24, height: 24, borderRadius: '50%' }}
                />
              )}
              <span>{channelInfo.channel_name}</span>
            </NavLink>
          )}

          {/* Niche selector pill */}
          <div style={{ position: 'relative', flexShrink: 0 }} ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              style={{
                background: niche ? '#a855f7' : '#1e1e2e',
                color: niche ? '#fff' : '#6b7280',
                border: niche ? 'none' : '1px solid #2a2a3e',
                borderRadius: 20,
                padding: '8px 16px',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                whiteSpace: 'nowrap',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                if (!niche) {
                  e.target.style.background = '#111119'
                  e.target.style.color = '#9ca3af'
                }
              }}
              onMouseLeave={(e) => {
                if (!niche) {
                  e.target.style.background = '#1e1e2e'
                  e.target.style.color = '#6b7280'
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
                background: '#1a1a2e',
                border: '1px solid #2a2a3e',
                borderRadius: 8,
                minWidth: 200,
                maxHeight: 300,
                overflowY: 'auto',
                boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
                zIndex: 200,
              }}>
                {niche && (
                  <button
                    onClick={() => handleNicheSelect('')}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      background: 'transparent',
                      color: '#ef4444',
                      border: 'none',
                      borderBottom: '1px solid #2a2a3e',
                      textAlign: 'left',
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'background 0.2s',
                    }}
                    onMouseEnter={(e) => e.target.style.background = '#111119'}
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
                      background: niche === nicheOption ? '#a855f7' : 'transparent',
                      color: niche === nicheOption ? '#fff' : '#e5e7eb',
                      border: 'none',
                      textAlign: 'left',
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      transition: 'background 0.2s',
                    }}
                    onMouseEnter={(e) => {
                      if (niche !== nicheOption) {
                        e.target.style.background = '#111119'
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
      <main style={{ flex: 1, padding: '32px 24px', maxWidth: 1200, width: '100%', margin: '0 auto' }}>
        {children}
      </main>
    </div>
  )
}

export default Layout
