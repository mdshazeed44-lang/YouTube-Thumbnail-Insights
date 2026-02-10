import React, { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FilterProvider } from '../context/FilterContext'
import OutliersDashboard from './outliers/OutliersDashboard'
import OutliersScanner from './outliers/OutliersScanner'
import OutliersRepeatWinners from './outliers/OutliersRepeatWinners'
import OutliersTitleFormulas from './outliers/OutliersTitleFormulas'
import OutliersNicheGaps from './outliers/OutliersNicheGaps'

const Outliers = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') || 'dashboard'

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'scanner', label: 'Scanner', icon: '🔍' },
    { id: 'repeat-winners', label: 'Repeat Winners', icon: '🏆' },
    { id: 'title-formulas', label: 'Title Formulas', icon: '🧬' },
    { id: 'niche-gaps', label: 'Niche Gaps', icon: '💎' },
  ]

  const setActiveTab = (tabId) => {
    setSearchParams({ tab: tabId })
  }

  return (
    <FilterProvider>
      <div>
        {/* Header */}
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ margin: 0, marginBottom: 8 }}>
            Outliers
          </h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0 }}>
            Find viral breakthrough titles and patterns across YouTube
          </p>
        </div>

        {/* Sub-Navigation - Pill Segmented Control */}
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-pill)',
          padding: '4px',
          marginBottom: 24,
          display: 'flex',
          gap: 4,
          overflowX: 'auto',
        }}>
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                background: activeTab === tab.id ? 'var(--accent)' : 'transparent',
                color: activeTab === tab.id ? 'var(--text-primary)' : 'var(--text-secondary)',
                border: 'none',
                padding: '10px 20px',
                borderRadius: 'var(--radius-pill)',
                fontSize: 14,
                fontWeight: 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 150ms ease',
                fontFamily: 'var(--font-primary)',
              }}
              onMouseEnter={(e) => {
                if (activeTab !== tab.id) {
                  e.target.style.color = 'var(--text-primary)'
                }
              }}
              onMouseLeave={(e) => {
                if (activeTab !== tab.id) {
                  e.target.style.color = 'var(--text-secondary)'
                }
              }}
            >
              <span style={{ marginRight: 6 }}>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div>
          {activeTab === 'dashboard' && <OutliersDashboard />}
          {activeTab === 'scanner' && <OutliersScanner />}
          {activeTab === 'repeat-winners' && <OutliersRepeatWinners />}
          {activeTab === 'title-formulas' && <OutliersTitleFormulas />}
          {activeTab === 'niche-gaps' && <OutliersNicheGaps />}
        </div>
      </div>
    </FilterProvider>
  )
}

export default Outliers
