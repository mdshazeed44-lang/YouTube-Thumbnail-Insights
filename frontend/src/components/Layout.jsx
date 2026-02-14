import React, { useState, useEffect, useRef } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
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

/* YouTube-style SVG icons */
const icons = {
  home: (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
      <path d="M12 4.33l7 6.12V20h-4v-6H9v6H5v-9.55l7-6.12M12 3 4 10v11h6v-6h4v6h6V10l-8-7z"/>
    </svg>
  ),
  homeActive: (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
      <path d="M4 21V10l8-7 8 7v11h-6v-6h-4v6H4z"/>
    </svg>
  ),
  outliers: (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
      <path d="M16 6l2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6h-6z"/>
    </svg>
  ),
  generator: (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
      <path d="M19 9l1.25-2.75L23 5l-2.75-1.25L19 1l-1.25 2.75L15 5l2.75 1.25L19 9zm-7.5.5L9 4 6.5 9.5 1 12l5.5 2.5L9 20l2.5-5.5L17 12l-5.5-2.5zM19 15l-1.25 2.75L15 19l2.75 1.25L19 23l1.25-2.75L23 19l-2.75-1.25L19 15z"/>
    </svg>
  ),
  scorer: (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
      <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
    </svg>
  ),
  collections: (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
      <path d="M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H8V4h12v12z"/>
    </svg>
  ),
  myChannel: (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
      <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
    </svg>
  ),
  visualizer: (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
      <path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z"/>
    </svg>
  ),
  menu: (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
      <path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z"/>
    </svg>
  ),
  search: (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
      <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
    </svg>
  ),
}

const SIDEBAR_WIDTH = 240

const tabs = [
  { path: '/', label: 'Home', icon: 'home', activeIcon: 'homeActive' },
  { path: '/outliers', label: 'Outliers', icon: 'outliers' },
  { path: '/generator', label: 'Generator', icon: 'generator' },
  { path: '/scorer', label: 'Scorer', icon: 'scorer' },
  { path: '/collections', label: 'Collections', icon: 'collections' },
  { path: '/my-channel', label: 'My Channel', icon: 'myChannel' },
  { path: '/visualizer', label: 'Visualizer', icon: 'visualizer' },
]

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

const Layout = ({ children }) => {
  const { niche, setNiche } = useNiche()
  const { recency, setRecency, viewRange, setViewRange, isDefault, RECENCY_OPTIONS, VIEW_RANGE_OPTIONS } = useGlobalFilters()
  const [niches, setNiches] = useState([])
  const [nicheDropdownOpen, setNicheDropdownOpen] = useState(false)
  const [channelInfo, setChannelInfo] = useState(null)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchFocused, setSearchFocused] = useState(false)
  const nicheRef = useRef(null)
  const location = useLocation()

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

  const currentSidebarWidth = sidebarCollapsed ? 72 : SIDEBAR_WIDTH

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#0f0f0f' }}>
      {/* === HEADER === */}
      <header style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: 56,
        background: '#0f0f0f',
        display: 'flex',
        alignItems: 'center',
        padding: '0 16px',
        zIndex: 200,
        gap: 16,
      }}>
        {/* Hamburger + Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, minWidth: sidebarCollapsed ? 56 : SIDEBAR_WIDTH - 16 }}>
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'white',
              cursor: 'pointer',
              padding: 8,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background 150ms',
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = '#272727'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
          >
            {icons.menu}
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, textDecoration: 'none' }}>
            <svg viewBox="0 0 90 20" width="90" height="20" fill="none">
              <rect width="28" height="20" rx="4" fill="#FF0000"/>
              <path d="M11 6.5v7l6-3.5-6-3.5z" fill="white"/>
              <text x="33" y="15" fill="white" fontFamily="Roboto" fontSize="14" fontWeight="700" letterSpacing="-.5">YTA</text>
            </svg>
          </div>
        </div>

        {/* Search bar */}
        <div style={{ flex: 1, maxWidth: 640, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{
            display: 'flex',
            flex: 1,
            maxWidth: 540,
          }}>
            <input
              type="text"
              placeholder="Search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              style={{
                flex: 1,
                background: '#121212',
                border: `1px solid ${searchFocused ? '#1c62b9' : '#303030'}`,
                borderRight: 'none',
                borderRadius: '40px 0 0 40px',
                padding: '8px 16px',
                color: 'white',
                fontSize: 16,
                outline: 'none',
                fontFamily: "'Roboto', sans-serif",
                boxShadow: searchFocused ? 'inset 0 1px 2px rgba(0,0,0,.3)' : 'none',
                width: 'auto',
              }}
            />
            <button style={{
              background: '#222222',
              border: `1px solid ${searchFocused ? '#1c62b9' : '#303030'}`,
              borderLeft: 'none',
              borderRadius: '0 40px 40px 0',
              padding: '0 20px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              color: 'white',
            }}>
              {icons.search}
            </button>
          </div>
        </div>

        {/* Right side: niche selector + avatar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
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
      </header>

      <div style={{ display: 'flex', paddingTop: 56 }}>
        {/* === SIDEBAR === */}
        <nav style={{
          position: 'fixed',
          top: 56,
          left: 0,
          bottom: 0,
          width: currentSidebarWidth,
          background: '#0f0f0f',
          overflowY: 'auto',
          overflowX: 'hidden',
          transition: 'width 200ms ease',
          zIndex: 100,
          padding: '12px 0',
        }}>
          {tabs.map(tab => {
            const isActive = tab.path === '/' ? location.pathname === '/' : location.pathname.startsWith(tab.path)
            const iconEl = isActive && tab.activeIcon ? icons[tab.activeIcon] : icons[tab.icon]
            return (
              <NavLink
                key={tab.path}
                to={tab.path}
                end={tab.path === '/'}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 24,
                  padding: sidebarCollapsed ? '12px 0' : '8px 12px',
                  marginLeft: sidebarCollapsed ? 0 : 12,
                  marginRight: sidebarCollapsed ? 0 : 12,
                  borderRadius: 10,
                  textDecoration: 'none',
                  color: 'white',
                  fontSize: 14,
                  fontWeight: isActive ? 500 : 400,
                  background: isActive ? 'rgba(255,255,255,0.1)' : 'transparent',
                  transition: 'background 150ms',
                  justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
                  flexDirection: sidebarCollapsed ? 'column' : 'row',
                  fontFamily: "'Roboto', sans-serif",
                }}
                onMouseEnter={(e) => {
                  if (!isActive) e.currentTarget.style.background = 'rgba(255,255,255,0.05)'
                }}
                onMouseLeave={(e) => {
                  if (!isActive) e.currentTarget.style.background = 'transparent'
                }}
              >
                <span style={{ display: 'flex', flexShrink: 0 }}>{iconEl}</span>
                {sidebarCollapsed ? (
                  <span style={{ fontSize: 10, marginTop: 2 }}>{tab.label}</span>
                ) : (
                  <span>{tab.label}</span>
                )}
              </NavLink>
            )
          })}
        </nav>

        {/* === MAIN CONTENT === */}
        <main style={{
          flex: 1,
          marginLeft: currentSidebarWidth,
          transition: 'margin-left 200ms ease',
          minHeight: 'calc(100vh - 56px)',
          padding: '16px 24px 48px',
        }}>
          {/* Filter chips row */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            paddingBottom: 16,
            overflowX: 'auto',
            flexWrap: 'nowrap',
          }}>
            {/* Recency chips */}
            {RECENCY_OPTIONS.map(opt => (
              <FilterChip
                key={opt.value}
                label={opt.label}
                active={recency === opt.value}
                onClick={() => setRecency(opt.value)}
              />
            ))}

            <div style={{ width: 1, height: 24, background: '#303030', flexShrink: 0 }} />

            {/* View range chips */}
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

          {/* Page content */}
          <div style={{ maxWidth: 1284 }}>
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}

export default Layout
