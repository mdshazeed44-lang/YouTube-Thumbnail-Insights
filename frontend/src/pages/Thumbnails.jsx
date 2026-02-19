import React, { Suspense, lazy, useState, useEffect, useRef } from 'react'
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

const allTabs = tabCategories.flatMap(c => c.tabs)

const tabKeywords = {
  psychology: ['brain', 'curiosity', 'emotion', 'click', 'ctr', '3 cs', 'attention'],
  synergy: ['title', 'packaging', 'complement', 'paddy', 'galloway'],
  checklist: ['review', 'check', 'mrbeast', 'quality', 'process', 'glance'],
  mistakes: ['error', 'wrong', 'bad', 'avoid', 'fix', 'common'],
  audit: ['rate', 'score', 'upload', 'analyze', 'feedback', 'grade'],
  elements: ['3 element', 'three element', 'clarity', 'mobile', 'composition'],
  color: ['palette', 'contrast', 'saturation', 'warm', 'cool', 'hue'],
  feedtest: ['feed', 'home', 'sidebar', 'standout', 'compete', 'size'],
  beforeafter: ['compare', 'iteration', 'improve', 'version', 'side by side'],
  brief: ['concept', 'generate', 'idea', 'plan', 'create', 'designer'],
  frameworks: ['3 cs', 'ccn', 'framework', 'rule', 'principle', 'theory'],
  colorcombos: ['palette', 'combination', 'scheme', 'red', 'blue', 'yellow'],
  textguide: ['font', 'word', 'text', 'readability', 'typography', 'overlay'],
  faceguide: ['face', 'expression', 'eye', 'emotion', 'portrait', 'person'],
  process: ['workflow', 'production', 'mrbeast', '50 concept', 'funnel'],
  abtesting: ['split test', 'ab test', 'a/b', 'variant', 'watch time', 'experiment'],
  platform: ['mobile', 'desktop', 'dark mode', 'device', 'screen', 'responsive'],
  branding: ['brand', 'consistent', 'logo', 'identity', 'recognition'],
  trends: ['trend', 'current', 'timeless', 'evolution', 'style', 'modern'],
  niches: ['niche', 'tech', 'finance', 'lifestyle', 'gaming', 'category'],
  swipefile: ['example', 'inspiration', 'reference', 'great', 'best', 'annotate'],
  cheatsheet: ['summary', 'quick', 'reference', 'one page', 'overview', 'tldr'],
  ideagen: ['idea', 'suggest', 'concept', 'brainstorm', 'generate', 'topic'],
}

const Thumbnails = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') || 'psychology'
  const [filterText, setFilterText] = useState('')

  const setActiveTab = (tabId) => {
    setSearchParams({ tab: tabId })
    setFilterText('')
  }

  const ActiveComponent = tabComponents[activeTab] || tabComponents.psychology

  const activeIndex = allTabs.findIndex(t => t.id === activeTab)
  const prevIndexRef = useRef(activeIndex)
  const [slideDir, setSlideDir] = useState('none') // 'left' | 'right' | 'none'
  const [animating, setAnimating] = useState(false)

  useEffect(() => {
    const prevIdx = prevIndexRef.current
    const newIdx = activeIndex
    if (prevIdx === newIdx) return
    setSlideDir(newIdx > prevIdx ? 'left' : 'right')
    setAnimating(false)
    const t = requestAnimationFrame(() => setAnimating(true))
    prevIndexRef.current = newIdx
    return () => cancelAnimationFrame(t)
  }, [activeIndex])

  const filterLower = filterText.toLowerCase().trim()
  const filteredCategories = filterLower
    ? tabCategories.map(cat => ({
        ...cat,
        tabs: cat.tabs.filter(tab => {
          const keywords = tabKeywords[tab.id] || []
          return (
            tab.label.toLowerCase().includes(filterLower) ||
            tab.icon.includes(filterText) ||
            keywords.some(kw => kw.includes(filterLower))
          )
        }),
      })).filter(cat => cat.tabs.length > 0)
    : tabCategories

  return (
    <div>
      <style>{`
        @keyframes thumbSlideLeft {
          from { opacity: 0; transform: translateX(24px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes thumbSlideRight {
          from { opacity: 0; transform: translateX(-24px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes thumbFadeIn {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .thumb-search::placeholder {
          color: #5A5A64;
        }
        .thumb-search:focus {
          border-color: #B58AF6 !important;
          outline: none;
        }
        @keyframes tabPulseGlow {
          0%, 100% { box-shadow: 0 0 0 0 rgba(234, 179, 8, 0); }
          50% { box-shadow: 0 0 8px 2px rgba(234, 179, 8, 0.25); }
        }
        .thumb-tab-btn {
          transition: all 150ms ease !important;
        }
        .thumb-tab-btn:hover {
          transform: translateY(-1px);
        }
        .thumb-tab-btn:active {
          transform: translateY(0) scale(0.97);
        }
        .thumb-tab-btn-active {
          animation: tabPulseGlow 2s ease-in-out 1 !important;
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
          .thumb-search {
            font-size: 13px !important;
          }
        }
      `}</style>
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 className="thumb-title" style={{ margin: 0, marginBottom: 8, fontSize: 30, fontWeight: 700 }}>
              Thumbnails
            </h1>
            <p className="thumb-subtitle" style={{ fontSize: 15, color: '#5A5A64', margin: 0 }}>
              Data-driven thumbnail knowledge from top YouTube experts
            </p>
          </div>
          <div style={{ position: 'relative' }}>
            <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 14, color: '#5A5A64', pointerEvents: 'none' }}>🔎</span>
            <input
              className="thumb-search"
              type="text"
              placeholder="Filter tabs…"
              value={filterText}
              onChange={e => setFilterText(e.target.value)}
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 999,
                padding: '8px 14px 8px 32px',
                fontSize: 14,
                color: '#E0E0E0',
                fontFamily: 'var(--font-primary)',
                width: 180,
                transition: 'border-color 150ms ease',
              }}
            />
          </div>
        </div>
      </div>

      <div style={{
        marginBottom: 32,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}>
        {filteredCategories.map(cat => (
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
                  className={`thumb-tab-btn${activeTab === tab.id ? ' thumb-tab-btn-active' : ''}`}
                  style={{
                    background: activeTab === tab.id ? '#eab308' : 'transparent',
                    color: activeTab === tab.id ? '#000000' : '#999999',
                    boxShadow: activeTab === tab.id ? '0 2px 8px rgba(234, 179, 8, 0.3)' : 'none',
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

      {filterLower && filteredCategories.length === 0 && (
        <div style={{
          textAlign: 'center',
          padding: '24px 0',
          color: '#5A5A64',
          fontSize: 14,
          fontFamily: 'var(--font-primary)',
        }}>
          No tabs match "<span style={{ color: '#B58AF6' }}>{filterText}</span>" — try a different keyword
        </div>
      )}

      <div
        key={activeTab}
        style={{
          animation: animating
            ? `${slideDir === 'left' ? 'thumbSlideLeft' : slideDir === 'right' ? 'thumbSlideRight' : 'thumbFadeIn'} 0.25s ease-out forwards`
            : 'thumbFadeIn 0.25s ease-out forwards',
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
