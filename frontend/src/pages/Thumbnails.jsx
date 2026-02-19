import React, { Suspense, lazy, useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'

const PsychologyTab = lazy(() => import('./thumbnails/PsychologyTab'))
const SynergyTab = lazy(() => import('./thumbnails/SynergyTab'))
const ChecklistTab = lazy(() => import('./thumbnails/ChecklistTab'))
const MistakesTab = lazy(() => import('./thumbnails/MistakesTab'))
const AuditTool = lazy(() => import('./thumbnails/AuditTool'))
const ThreeElementChecker = lazy(() => import('./thumbnails/ThreeElementChecker'))
const ColorAnalyzer = lazy(() => import('./thumbnails/ColorAnalyzer'))
const FeedTestSimulator = lazy(() => import('./thumbnails/FeedTestSimulator'))
const BeforeAfterComparison = lazy(() => import('./thumbnails/BeforeAfterComparison'))
const BriefGenerator = lazy(() => import('./thumbnails/BriefGenerator'))
const FrameworksHub = lazy(() => import('./thumbnails/FrameworksHub'))
const ColorCombosGuide = lazy(() => import('./thumbnails/ColorCombosGuide'))
const TextGuide = lazy(() => import('./thumbnails/TextGuide'))
const FaceGuide = lazy(() => import('./thumbnails/FaceGuide'))
const ProcessGuide = lazy(() => import('./thumbnails/ProcessGuide'))
const ABTestingGuide = lazy(() => import('./thumbnails/ABTestingGuide'))
const PlatformGuide = lazy(() => import('./thumbnails/PlatformGuide'))
const BrandingGuide = lazy(() => import('./thumbnails/BrandingGuide'))
const ThumbnailTrends = lazy(() => import('./thumbnails/ThumbnailTrends'))
const CheatSheet = lazy(() => import('./thumbnails/CheatSheet'))
const NichePatterns = lazy(() => import('./thumbnails/NichePatterns'))
const SwipeFile = lazy(() => import('./thumbnails/SwipeFile'))
const IdeaGenerator = lazy(() => import('./thumbnails/IdeaGenerator'))

const tabComponents = {
  psychology: PsychologyTab,
  synergy: SynergyTab,
  checklist: ChecklistTab,
  mistakes: MistakesTab,
  audit: AuditTool,
  elements: ThreeElementChecker,
  color: ColorAnalyzer,
  feedtest: FeedTestSimulator,
  beforeafter: BeforeAfterComparison,
  brief: BriefGenerator,
  frameworks: FrameworksHub,
  colorcombos: ColorCombosGuide,
  textguide: TextGuide,
  faceguide: FaceGuide,
  process: ProcessGuide,
  abtesting: ABTestingGuide,
  platform: PlatformGuide,
  branding: BrandingGuide,
  trends: ThumbnailTrends,
  cheatsheet: CheatSheet,
  niches: NichePatterns,
  swipefile: SwipeFile,
  ideagen: IdeaGenerator,
}

const tabCategories = [
  {
    label: 'Foundations',
    tabs: [
      { id: 'psychology', label: 'Psychology', icon: '🧠' },
      { id: 'synergy', label: 'Title + Thumb', icon: '🤝' },
      { id: 'checklist', label: 'Checklist', icon: '✅' },
      { id: 'mistakes', label: 'Mistakes', icon: '❌' },
    ],
  },
  {
    label: 'Tools',
    tabs: [
      { id: 'audit', label: 'Audit', icon: '🔍' },
      { id: 'elements', label: '3-Element', icon: '🎯' },
      { id: 'color', label: 'Color', icon: '🌈' },
      { id: 'feedtest', label: 'Feed Test', icon: '📺' },
      { id: 'beforeafter', label: 'Before/After', icon: '🔄' },
      { id: 'brief', label: 'Brief Gen', icon: '📋' },
      { id: 'ideagen', label: 'Idea Gen', icon: '💡' },
    ],
  },
  {
    label: 'Guides',
    tabs: [
      { id: 'frameworks', label: 'Frameworks', icon: '📚' },
      { id: 'colorcombos', label: 'Colors', icon: '🎨' },
      { id: 'textguide', label: 'Text', icon: '🔤' },
      { id: 'faceguide', label: 'Faces', icon: '👤' },
      { id: 'process', label: 'Process', icon: '🏭' },
      { id: 'abtesting', label: 'A/B Testing', icon: '🧪' },
      { id: 'platform', label: 'Platforms', icon: '📱' },
      { id: 'branding', label: 'Branding', icon: '🏷️' },
      { id: 'trends', label: 'Trends', icon: '📈' },
      { id: 'niches', label: 'Niches', icon: '🎯' },
      { id: 'swipefile', label: 'Swipe File', icon: '📂' },
      { id: 'cheatsheet', label: 'Cheat Sheet', icon: '📝' },
    ],
  },
]

const LoadingFallback = () => (
  <div style={{
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 200,
    color: '#5A5A64',
    fontSize: 14,
    fontFamily: 'var(--font-primary)',
  }}>
    <div style={{
      width: 20,
      height: 20,
      border: '2px solid var(--border-subtle)',
      borderTopColor: '#B58AF6',
      borderRadius: '50%',
      animation: 'spin 0.6s linear infinite',
      marginRight: 10,
    }} />
    Loading…
    <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
  </div>
)

const Thumbnails = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') || 'psychology'

  const setActiveTab = (tabId) => {
    setSearchParams({ tab: tabId })
  }

  const ActiveComponent = tabComponents[activeTab] || tabComponents.psychology

  const [fadeIn, setFadeIn] = useState(true)
  useEffect(() => {
    setFadeIn(false)
    const t = requestAnimationFrame(() => setFadeIn(true))
    return () => cancelAnimationFrame(t)
  }, [activeTab])

  return (
    <div>
      <style>{`
        @keyframes thumbFadeIn {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (max-width: 640px) {
          .thumb-cat-row {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 4px !important;
          }
          .thumb-cat-label {
            min-width: unset !important;
            font-size: 10px !important;
            margin-bottom: 2px;
          }
          .thumb-tab-btn {
            padding: 6px 10px !important;
            font-size: 12px !important;
          }
          .thumb-tab-strip {
            -webkit-overflow-scrolling: touch;
            scrollbar-width: none;
          }
          .thumb-tab-strip::-webkit-scrollbar {
            display: none;
          }
          .thumb-title {
            font-size: 24px !important;
          }
          .thumb-subtitle {
            font-size: 13px !important;
          }
        }
      `}</style>
      <div style={{ marginBottom: 28 }}>
        <h1 className="thumb-title" style={{ margin: 0, marginBottom: 8, fontSize: 30, fontWeight: 700 }}>
          Thumbnails
        </h1>
        <p className="thumb-subtitle" style={{ fontSize: 15, color: '#5A5A64', margin: 0 }}>
          Data-driven thumbnail knowledge from top YouTube experts
        </p>
      </div>

      <div style={{
        marginBottom: 32,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}>
        {tabCategories.map(cat => (
          <div key={cat.label} className="thumb-cat-row" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="thumb-cat-label" style={{
              fontSize: 11,
              fontWeight: 700,
              color: '#5A5A64',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              minWidth: 80,
              fontFamily: 'var(--font-primary)',
            }}>
              {cat.label}
            </span>
            <div className="thumb-tab-strip" style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-pill)',
              padding: '4px',
              display: 'flex',
              gap: 4,
              overflowX: 'auto',
              flex: 1,
            }}>
              {cat.tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className="thumb-tab-btn"
                  style={{
                    background: activeTab === tab.id ? '#eab308' : 'transparent',
                    color: activeTab === tab.id ? '#000000' : '#999999',
                    border: 'none',
                    padding: '8px 14px',
                    borderRadius: 999,
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    transition: 'all 150ms ease',
                    fontFamily: 'var(--font-primary)',
                  }}
                  onMouseEnter={(e) => {
                    if (activeTab !== tab.id) e.target.style.color = '#cccccc'
                  }}
                  onMouseLeave={(e) => {
                    if (activeTab !== tab.id) e.target.style.color = '#999999'
                  }}
                >
                  <span style={{ marginRight: 5 }}>{tab.icon}</span>
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div
        key={activeTab}
        style={{
          animation: fadeIn ? 'thumbFadeIn 0.25s ease-out forwards' : 'none',
        }}
      >
        <Suspense fallback={<LoadingFallback />}>
          <ActiveComponent />
        </Suspense>
      </div>
    </div>
  )
}

export default Thumbnails
