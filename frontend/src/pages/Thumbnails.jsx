import React from 'react'
import { useSearchParams } from 'react-router-dom'
import PsychologyTab from './thumbnails/PsychologyTab'
import SynergyTab from './thumbnails/SynergyTab'
import ChecklistTab from './thumbnails/ChecklistTab'
import MistakesTab from './thumbnails/MistakesTab'
import AuditTool from './thumbnails/AuditTool'
import ThreeElementChecker from './thumbnails/ThreeElementChecker'
import ColorAnalyzer from './thumbnails/ColorAnalyzer'
import FeedTestSimulator from './thumbnails/FeedTestSimulator'
import BeforeAfterComparison from './thumbnails/BeforeAfterComparison'
import BriefGenerator from './thumbnails/BriefGenerator'
import FrameworksHub from './thumbnails/FrameworksHub'
import ColorCombosGuide from './thumbnails/ColorCombosGuide'
import TextGuide from './thumbnails/TextGuide'
import FaceGuide from './thumbnails/FaceGuide'
import ProcessGuide from './thumbnails/ProcessGuide'
import ABTestingGuide from './thumbnails/ABTestingGuide'
import PlatformGuide from './thumbnails/PlatformGuide'
import BrandingGuide from './thumbnails/BrandingGuide'
import ThumbnailTrends from './thumbnails/ThumbnailTrends'
import CheatSheet from './thumbnails/CheatSheet'
import NichePatterns from './thumbnails/NichePatterns'
import SwipeFile from './thumbnails/SwipeFile'
import IdeaGenerator from './thumbnails/IdeaGenerator'

const Thumbnails = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') || 'psychology'

  const tabs = [
    { id: 'psychology', label: 'Psychology', icon: '🎨' },
    { id: 'synergy', label: 'Title + Thumbnail', icon: '🤝' },
    { id: 'checklist', label: 'Checklist', icon: '✅' },
    { id: 'mistakes', label: 'Common Mistakes', icon: '❌' },
    { id: 'audit', label: 'Audit Tool', icon: '🔍' },
    { id: 'elements', label: '3-Element Check', icon: '🎯' },
    { id: 'color', label: 'Color Analyzer', icon: '🌈' },
    { id: 'feedtest', label: 'Feed Test', icon: '📺' },
    { id: 'beforeafter', label: 'Before/After', icon: '🔄' },
    { id: 'brief', label: 'Brief Generator', icon: '📋' },
    { id: 'frameworks', label: 'Frameworks', icon: '📚' },
    { id: 'colorcombos', label: 'Color Combos', icon: '🎨' },
    { id: 'textguide', label: 'Text Guide', icon: '🔤' },
    { id: 'faceguide', label: 'Face Guide', icon: '👤' },
    { id: 'process', label: 'Process', icon: '🏭' },
    { id: 'abtesting', label: 'A/B Testing', icon: '🧪' },
    { id: 'platform', label: 'Platforms', icon: '📱' },
    { id: 'branding', label: 'Branding', icon: '🏷️' },
    { id: 'trends', label: 'Trends', icon: '📈' },
    { id: 'cheatsheet', label: 'Cheat Sheet', icon: '📋' },
    { id: 'niches', label: 'Niche Patterns', icon: '🎯' },
    { id: 'swipefile', label: 'Swipe File', icon: '📂' },
    { id: 'ideagen', label: 'Idea Generator', icon: '💡' },
  ]

  const setActiveTab = (tabId) => {
    setSearchParams({ tab: tabId })
  }

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ margin: 0, marginBottom: 8, fontSize: 30, fontWeight: 700 }}>
          Thumbnails
        </h1>
        <p style={{ fontSize: 15, color: '#5A5A64', margin: 0 }}>
          Data-driven thumbnail knowledge from top YouTube experts
        </p>
      </div>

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
              if (activeTab !== tab.id) e.target.style.color = '#707070'
            }}
            onMouseLeave={(e) => {
              if (activeTab !== tab.id) e.target.style.color = '#999999'
            }}
          >
            <span style={{ marginRight: 6 }}>{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      <div>
        <div style={{ display: activeTab === 'psychology' ? 'block' : 'none' }}>
          <PsychologyTab />
        </div>
        <div style={{ display: activeTab === 'synergy' ? 'block' : 'none' }}>
          <SynergyTab />
        </div>
        <div style={{ display: activeTab === 'checklist' ? 'block' : 'none' }}>
          <ChecklistTab />
        </div>
        <div style={{ display: activeTab === 'mistakes' ? 'block' : 'none' }}>
          <MistakesTab />
        </div>
        <div style={{ display: activeTab === 'audit' ? 'block' : 'none' }}>
          <AuditTool />
        </div>
        <div style={{ display: activeTab === 'elements' ? 'block' : 'none' }}>
          <ThreeElementChecker />
        </div>
        <div style={{ display: activeTab === 'color' ? 'block' : 'none' }}>
          <ColorAnalyzer />
        </div>
        <div style={{ display: activeTab === 'feedtest' ? 'block' : 'none' }}>
          <FeedTestSimulator />
        </div>
        <div style={{ display: activeTab === 'beforeafter' ? 'block' : 'none' }}>
          <BeforeAfterComparison />
        </div>
        <div style={{ display: activeTab === 'brief' ? 'block' : 'none' }}>
          <BriefGenerator />
        </div>
        <div style={{ display: activeTab === 'frameworks' ? 'block' : 'none' }}>
          <FrameworksHub />
        </div>
        <div style={{ display: activeTab === 'colorcombos' ? 'block' : 'none' }}>
          <ColorCombosGuide />
        </div>
        <div style={{ display: activeTab === 'textguide' ? 'block' : 'none' }}>
          <TextGuide />
        </div>
        <div style={{ display: activeTab === 'faceguide' ? 'block' : 'none' }}>
          <FaceGuide />
        </div>
        <div style={{ display: activeTab === 'process' ? 'block' : 'none' }}>
          <ProcessGuide />
        </div>
        <div style={{ display: activeTab === 'abtesting' ? 'block' : 'none' }}>
          <ABTestingGuide />
        </div>
        <div style={{ display: activeTab === 'platform' ? 'block' : 'none' }}>
          <PlatformGuide />
        </div>
        <div style={{ display: activeTab === 'branding' ? 'block' : 'none' }}>
          <BrandingGuide />
        </div>
        <div style={{ display: activeTab === 'trends' ? 'block' : 'none' }}>
          <ThumbnailTrends />
        </div>
        <div style={{ display: activeTab === 'cheatsheet' ? 'block' : 'none' }}>
          <CheatSheet />
        </div>
        <div style={{ display: activeTab === 'niches' ? 'block' : 'none' }}>
          <NichePatterns />
        </div>
        <div style={{ display: activeTab === 'swipefile' ? 'block' : 'none' }}>
          <SwipeFile />
        </div>
        <div style={{ display: activeTab === 'ideagen' ? 'block' : 'none' }}>
          <IdeaGenerator />
        </div>
      </div>
    </div>
  )
}

export default Thumbnails
