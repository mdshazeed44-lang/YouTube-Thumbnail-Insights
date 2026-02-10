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
      <div style={{ fontFamily: "'Inter', -apple-system, sans-serif", color: '#e5e7eb' }}>
        {/* Header */}
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 32, fontWeight: 800, color: '#fff', margin: 0, marginBottom: 8 }}>
            Outliers
          </h1>
          <p style={{ fontSize: 14, color: '#6b7280', margin: 0 }}>
            Find viral breakthrough titles and patterns across YouTube
          </p>
        </div>

        {/* Sub-Navigation */}
        <div style={{
          background: '#111119',
          border: '1px solid #1e1e2e',
          borderRadius: 8,
          padding: '8px',
          marginBottom: 24,
          display: 'flex',
          gap: 8,
          overflowX: 'auto',
        }}>
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                background: activeTab === tab.id ? '#a855f7' : 'transparent',
                color: activeTab === tab.id ? '#fff' : '#9ca3af',
                border: 'none',
                padding: '10px 20px',
                borderRadius: 6,
                fontSize: 14,
                fontWeight: 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                if (activeTab !== tab.id) {
                  e.target.style.background = '#1a1a2a'
                  e.target.style.color = '#e5e7eb'
                }
              }}
              onMouseLeave={(e) => {
                if (activeTab !== tab.id) {
                  e.target.style.background = 'transparent'
                  e.target.style.color = '#9ca3af'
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
