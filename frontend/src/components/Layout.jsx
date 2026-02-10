import React from 'react'
import { NavLink } from 'react-router-dom'

const Layout = ({ children }) => {
  const tabs = [
    { path: '/', label: 'Home' },
    { path: '/outliers', label: 'Outliers' },
    { path: '/generator', label: 'Generator' },
    { path: '/scorer', label: 'Score Title' },
    { path: '/my-channel', label: '📺 My Channel' },
  ]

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
          gap: '8px',
          overflowX: 'auto',
        }}>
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
      </nav>
      <main style={{ flex: 1, padding: '32px 24px', maxWidth: 1200, width: '100%', margin: '0 auto' }}>
        {children}
      </main>
    </div>
  )
}

export default Layout
