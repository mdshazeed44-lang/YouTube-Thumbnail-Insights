import React, { useState } from 'react'
import { card, sectionTitle, tabRow, tabStyle, TABS } from './platformGuideStyles'
import { MobileTab, DesktopTab, TVTab } from './PlatformMobileTabs'
import { ShortsTab, DarkModeTab, SurfacesTab } from './PlatformAdvancedTabs'

const content = [MobileTab, DesktopTab, TVTab, ShortsTab, DarkModeTab, SurfacesTab]

export default function PlatformGuide() {
  const [tab, setTab] = useState(0)
  const Tab = content[tab]

  return (
    <div>
      <div style={card}>
        <h2 style={sectionTitle}>
          📱 Platform-Specific Thumbnail Guide
        </h2>
        <p style={{ fontSize: 14, color: '#8A8A94', margin: '0 0 20px 0', lineHeight: 1.5 }}>
          Your thumbnail appears across mobile, desktop, TV, and multiple YouTube surfaces — each with 
          different sizes, contexts, and viewer behaviors. Design for all of them.
        </p>

        <div style={tabRow}>
          {TABS.map((t, i) => (
            <button key={i} style={tabStyle(tab === i)} onClick={() => setTab(i)}>{t}</button>
          ))}
        </div>

        <Tab />
      </div>
    </div>
  )
}
