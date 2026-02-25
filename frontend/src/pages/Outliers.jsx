import React, { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FilterProvider } from '../context/FilterContext'
import GlobalFilterBar from '../components/GlobalFilterBar'
import Trending from './Trending'
import OutliersDashboard from './outliers/OutliersDashboard'
import OutliersScanner from './outliers/OutliersScanner'
import OutliersRepeatWinners from './outliers/OutliersRepeatWinners'
import OutliersNicheGaps from './outliers/OutliersNicheGaps'
import OutliersTitleFormulas from './outliers/OutliersTitleFormulas'
import OutliersTotalAnalysis from './outliers/OutliersTotalAnalysis'

const Outliers = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') || 'trending'

  const tabs = [
    { id: 'trending', label: 'Trending', icon: '🔥' },
    { id: 'title-formulas', label: 'Title Formulas', icon: '📋' },
    { id: 'total-analysis', label: 'Total Analysis', icon: '🧪' },
    { id: 'scanner', label: 'Scanner', icon: '🔍' },
    { id: 'repeat-winners', label: 'Repeat Winners', icon: '🏆' },
    { id: 'niche-gaps', label: 'Niche Gaps', icon: '💎' },
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
  ]

  const setActiveTab = (tabId) => {
    setSearchParams({ tab: tabId })
  }

  return (
    <FilterProvider>
      <div>
        {/* Header */}
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ margin: 0, marginBottom: 8, fontSize: 30, fontWeight: 700 }}>
            Outliers
          </h1>
          <p style={{ fontSize: 15, color: '#5A5A64', margin: 0 }}>
            Find viral breakthrough titles and patterns across YouTube
          </p>
        </div>

        {/* Sub-Navigation - Pill Segmented Control */}
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-pill)',
          padding: '5px',
          marginBottom: 32,
          display: 'flex',
          gap: 6,
          overflowX: 'auto',
        }}>
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                background: activeTab === tab.id ? '#eab308' : 'transparent',
                color: activeTab === tab.id ? '#000000' : '#999999',
                border: 'none',
                padding: '10px 20px',
                borderRadius: 999,
                fontSize: 14,
                fontWeight: 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 150ms ease',
                fontFamily: 'var(--font-primary)',
              }}
              onMouseEnter={(e) => {
                if (activeTab !== tab.id) {
                  e.target.style.color = '#707070'
                }
              }}
              onMouseLeave={(e) => {
                if (activeTab !== tab.id) {
                  e.target.style.color = '#999999'
                }
              }}
            >
              <span style={{ marginRight: 6 }}>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content - Keep mounted but toggle visibility to preserve state */}
        <div>
          <div style={{ display: activeTab === 'trending' ? 'block' : 'none' }}>
            <Trending />
          </div>
          <div style={{ display: activeTab === 'title-formulas' ? 'block' : 'none' }}>
            <OutliersTitleFormulas />
          </div>
          <div style={{ display: activeTab === 'total-analysis' ? 'block' : 'none' }}>
            <OutliersTotalAnalysis />
          </div>
          <div style={{ display: activeTab === 'scanner' ? 'block' : 'none' }}>
            <OutliersScanner />
          </div>
          <div style={{ display: activeTab === 'repeat-winners' ? 'block' : 'none' }}>
            <OutliersRepeatWinners />
          </div>
          <div style={{ display: activeTab === 'niche-gaps' ? 'block' : 'none' }}>
            <OutliersNicheGaps />
          </div>
          <div style={{ display: activeTab === 'dashboard' ? 'block' : 'none' }}>
            <OutliersDashboard />
          </div>
        </div>
      </div>
    </FilterProvider>
  )
}

export default Outliers
