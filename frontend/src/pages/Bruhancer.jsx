import React, { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FilterProvider } from '../context/FilterContext'
import BruhancerFormulas from './bruhancer/BruhancerFormulas'
import CreatorHooksFormulas from './bruhancer/CreatorHooksFormulas'
import PowerWordsTab from './bruhancer/PowerWordsTab'
import HookPatternsTab from './bruhancer/HookPatternsTab'
import TitleAnalyzerTab from './bruhancer/TitleAnalyzerTab'

const Bruhancer = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') || 'research'

  const tabs = [
    { id: 'research', label: 'Research Formulas', icon: '🔬' },
    { id: 'creatorhooks', label: 'A/B Test Winners', icon: '🎯' },
    { id: 'powerwords', label: 'Power Words', icon: '⚡' },
    { id: 'hookpatterns', label: 'Hook Patterns', icon: '🎣' },
    { id: 'analyzer', label: 'Title Analyzer', icon: '🧠' },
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
            Bruhancer Titles
          </h1>
          <p style={{ fontSize: 15, color: '#5A5A64', margin: 0 }}>
            Generate better titles using data-driven methods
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

        {/* Tab Content */}
        <div>
          <div style={{ display: activeTab === 'research' ? 'block' : 'none' }}>
            <BruhancerFormulas />
          </div>
          <div style={{ display: activeTab === 'creatorhooks' ? 'block' : 'none' }}>
            <CreatorHooksFormulas />
          </div>
          <div style={{ display: activeTab === 'powerwords' ? 'block' : 'none' }}>
            <PowerWordsTab />
          </div>
          <div style={{ display: activeTab === 'hookpatterns' ? 'block' : 'none' }}>
            <HookPatternsTab />
          </div>
          <div style={{ display: activeTab === 'analyzer' ? 'block' : 'none' }}>
            <TitleAnalyzerTab />
          </div>
        </div>
      </div>
    </FilterProvider>
  )
}

export default Bruhancer
