import React, { useState, useEffect, useRef } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useNiche } from '../context/NicheContext'
import { useGlobalFilters } from '../context/GlobalFiltersContext'

// Pages that display YouTube data and need the date/views filter bar
const YOUTUBE_DATA_ROUTES = ['/', '/my-channel', '/collections']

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

const FilterChip = ({ label, active, onClick }) => (
  <button
    onClick={onClick}
    style={{
      background: active ? '#ffffff' : '#272727',
      color: active ? '#0f0f0f' : '#ffffff',
      border: 'none',
      borderRadius: 8,
      padding: '6px 12px',
      fontSize: 14,
      fontWeight: 500,
      cursor: 'pointer',
      whiteSpace: 'nowrap',
      transition: 'all 150ms ease',
      fontFamily: "'Roboto', sans-serif",
    }}
    onMouseEnter={(e) => {
      if (!active) e.target.style.background = '#3f3f3f'
    }}
    onMouseLeave={(e) => {
      if (!active) e.target.style.background = '#272727'
    }}
  >
    {label}
  </button>
)

const tabs = [
  { path: '/', label: 'Home' },
  { path: '/outliers', label: 'Outliers' },
  { path: '/bruhancer', label: 'Bru-Titles' },
  { path: '/thumbnails', label: 'Thumbnails' },
  { path: '/generator', label: 'Generator' },
  { path: '/scorer', label: 'Scorer' },
  { path: '/collections', label: 'Collections' },
  { path: '/my-channel', label: 'My Channel' },
  // { path: '/visualizer', label: 'Visualizer' }, // removed
  { path: '/workflow', label: 'Workflow' },
  { path: '/workflow-lab', label: '🧪 Lab' },
  { path: '/strategy-lab', label: '📚 Strategy' },
]

const Layout = ({ children }) => {
  const location = useLocation()
  const showFilters = YOUTUBE_DATA_ROUTES.some(r => r === '/' ? location.pathname === '/' : location.pathname.startsWith(r))
  const { niche, setNiche } = useNiche()
  const { recency, setRecency, viewRange, setViewRange, isDefault, RECENCY_OPTIONS, VIEW_RANGE_OPTIONS } = useGlobalFilters()
  const [niches, setNiches] = useState([])
  const [nicheDropdownOpen, setNicheDropdownOpen] = useState(false)
  const [channelInfo, setChannelInfo] = useState(null)
  const nicheRef = useRef(null)

  useEffect(() => {
    fetch('/api/niches')
      .then(res => res.json())
      .then(data => setNiches(data.niches || []))
      .catch(err => console.error('Failed to fetch niches:', err))

    fetch('/api/my-channel/info')
      .then(res => res.json())
      .then(data => setChannelInfo(data))
      .catch(err => console.error('Failed to fetch channel info:', err))
  }, [])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (nicheRef.current && !nicheRef.current.contains(event.target)) {
        setNicheDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleNicheSelect = (selectedNiche) => {
    setNiche(selectedNiche)
    setNicheDropdownOpen(false)
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#0f0f0f' }}>
      {/* === TOP NAV BAR === */}
      <nav style={{
        background: '#0f0f0f',
        borderBottom: '1px solid #303030',
        padding: '0 24px',
        position: 'sticky',
        top: 0,
        zIndex: 100,
      }}>
        <div style={{
          maxWidth: 1440,
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          gap: 16,
        }}>
          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, paddingRight: 16, flexShrink: 0 }}>
            <svg viewBox="0 0 90 20" width="90" height="20" fill="none">
              <rect width="28" height="20" rx="4" fill="#FF0000"/>
              <path d="M11 6.5v7l6-3.5-6-3.5z" fill="white"/>
              <text x="33" y="15" fill="white" fontFamily="Roboto" fontSize="14" fontWeight="700" letterSpacing="-.5">YTA</text>
            </svg>
          </div>

          {/* Horizontal tabs */}
          <div style={{ display: 'flex', gap: 0, overflowX: 'auto', flex: 1 }}>
            {tabs.map(tab => (
              <NavLink
                key={tab.path}
                to={tab.path}
                end={tab.path === '/'}
                style={({ isActive }) => ({
                  padding: '18px 20px',
                  textDecoration: 'none',
                  color: isActive ? '#ffffff' : '#AAAAAA',
                  fontWeight: isActive ? 500 : 400,
                  fontSize: 14,
                  fontFamily: "'Roboto', sans-serif",
                  borderBottom: isActive ? '2px solid #ffffff' : '2px solid transparent',
                  whiteSpace: 'nowrap',
                  transition: 'all 150ms ease',
                })}
                onMouseEnter={(e) => {
                  if (!e.currentTarget.classList.contains('active')) {
                    e.currentTarget.style.color = '#ffffff'
                  }
                }}
                onMouseLeave={(e) => {
                  if (!e.currentTarget.classList.contains('active')) {
                    e.currentTarget.style.color = '#AAAAAA'
                  }
                }}
              >
                {tab.label}
              </NavLink>
            ))}
          </div>

          {/* Right side: niche + avatar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            {/* Niche selector */}
            <div style={{ position: 'relative' }} ref={nicheRef}>
              <button
                onClick={() => setNicheDropdownOpen(!nicheDropdownOpen)}
                style={{
                  background: niche ? '#272727' : 'transparent',
                  color: 'white',
                  border: '1px solid #303030',
                  borderRadius: 20,
                  padding: '6px 14px',
                  fontSize: 13,
                  fontWeight: 500,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  whiteSpace: 'nowrap',
                  transition: 'all 150ms ease',
                  fontFamily: "'Roboto', sans-serif",
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = '#272727'}
                onMouseLeave={(e) => { if (!niche) e.currentTarget.style.background = 'transparent' }}
              >
                {niche ? (
                  <><span>{NICHE_EMOJIS[niche] || '📁'}</span><span>{niche}</span></>
                ) : (
                  <span>Niche ▾</span>
                )}
              </button>

              {nicheDropdownOpen && (
                <div style={{
                  position: 'absolute',
                  top: '100%',
                  right: 0,
                  marginTop: 8,
                  background: '#212121',
                  border: '1px solid #303030',
                  borderRadius: 12,
                  minWidth: 200,
                  maxHeight: 320,
                  overflowY: 'auto',
                  boxShadow: '0 8px 28px rgba(0,0,0,0.5)',
                  zIndex: 300,
                }}>
                  {niche && (
                    <button
                      onClick={() => handleNicheSelect('')}
                      style={{
                        width: '100%',
                        padding: '10px 16px',
                        background: 'transparent',
                        color: '#f87171',
                        border: 'none',
                        borderBottom: '1px solid #303030',
                        textAlign: 'left',
                        fontSize: 14,
                        fontWeight: 500,
                        cursor: 'pointer',
                        fontFamily: "'Roboto', sans-serif",
                      }}
                      onMouseEnter={(e) => e.target.style.background = '#272727'}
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
                        padding: '10px 16px',
                        background: niche === nicheOption ? 'rgba(255,255,255,0.1)' : 'transparent',
                        color: 'white',
                        border: 'none',
                        textAlign: 'left',
                        fontSize: 14,
                        fontWeight: 400,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        fontFamily: "'Roboto', sans-serif",
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = '#272727'}
                      onMouseLeave={(e) => e.currentTarget.style.background = niche === nicheOption ? 'rgba(255,255,255,0.1)' : 'transparent'}
                    >
                      <span>{NICHE_EMOJIS[nicheOption] || '📁'}</span>
                      <span>{nicheOption}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Avatar */}
            {channelInfo && channelInfo.avatar_url ? (
              <NavLink to="/my-channel" style={{ textDecoration: 'none', display: 'flex' }}>
                <img
                  src={channelInfo.avatar_url}
                  alt={channelInfo.channel_name}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    cursor: 'pointer',
                  }}
                />
              </NavLink>
            ) : (
              <div style={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                background: '#3ea6ff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#0f0f0f',
                fontWeight: 500,
                fontSize: 14,
              }}>
                Y
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* === FILTER CHIPS BAR === (only on YouTube data pages) */}
      {showFilters && <div style={{
        background: '#0f0f0f',
        borderBottom: '1px solid #303030',
        padding: '10px 24px',
        position: 'sticky',
        top: 56,
        zIndex: 99,
      }}>
        <div style={{
          maxWidth: 1440,
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          overflowX: 'auto',
        }}>
          {RECENCY_OPTIONS.map(opt => (
            <FilterChip
              key={opt.value}
              label={opt.label}
              active={recency === opt.value}
              onClick={() => setRecency(opt.value)}
            />
          ))}

          <div style={{ width: 1, height: 24, background: '#303030', flexShrink: 0 }} />

          {VIEW_RANGE_OPTIONS.map(opt => (
            <FilterChip
              key={opt.value}
              label={opt.label}
              active={viewRange === opt.value}
              onClick={() => setViewRange(opt.value)}
            />
          ))}

          {!isDefault && (
            <>
              <div style={{ width: 1, height: 24, background: '#303030', flexShrink: 0 }} />
              <button
                onClick={() => { setRecency(0); setViewRange('any') }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#3ea6ff',
                  fontSize: 14,
                  cursor: 'pointer',
                  fontFamily: "'Roboto', sans-serif",
                  whiteSpace: 'nowrap',
                }}
              >
                Reset
              </button>
            </>
          )}
        </div>
      </div>}

      {/* === MAIN CONTENT === */}
      <main style={{
        flex: 1,
        padding: '32px 24px 48px',
        maxWidth: 1440,
        width: '100%',
        margin: '0 auto',
      }}>
        {children}
      </main>
    </div>
  )
}

export default Layout
