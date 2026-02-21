import React, { useState, Suspense, lazy } from 'react'
import Header from '../components/strategy-lab/Header'

// Lazy load all tab-specific components for code-splitting
// Reference Tab Components
const HookPatterns = lazy(() => import('../components/strategy-lab/HookPatterns'))
const ViralHookLibrary = lazy(() => import('../components/strategy-lab/ViralHookLibrary'))
const TitleFormulas = lazy(() => import('../components/strategy-lab/TitleFormulas'))
const PowerWordsLibrary = lazy(() => import('../components/strategy-lab/PowerWordsLibrary'))
const ThumbnailGuide = lazy(() => import('../components/strategy-lab/ThumbnailGuide'))
const QuickTips = lazy(() => import('../components/strategy-lab/QuickTips'))

// Tools Tab Components
const TitlePsychologyAnalyzer = lazy(() => import('../components/strategy-lab/TitlePsychologyAnalyzer'))
const BENScoreCalculator = lazy(() => import('../components/strategy-lab/BENScoreCalculator'))
const TitleFlipTimer = lazy(() => import('../components/strategy-lab/TitleFlipTimer'))
const TitleIterationTracker = lazy(() => import('../components/strategy-lab/TitleIterationTracker'))
const TitlePerformanceDashboard = lazy(() => import('../components/strategy-lab/TitlePerformanceDashboard'))
const HookPerformanceTracker = lazy(() => import('../components/strategy-lab/HookPerformanceTracker'))
const ThreesecondTest = lazy(() => import('../components/strategy-lab/ThreesecondTest'))
const ThumbnailABPreview = lazy(() => import('../components/strategy-lab/ThumbnailABPreview'))
const ThumbnailPsychologyDecoder = lazy(() => import('../components/strategy-lab/ThumbnailPsychologyDecoder'))
const ABTestPlanner = lazy(() => import('../components/strategy-lab/ABTestPlanner'))
const TitleSplitTestingTracker = lazy(() => import('../components/strategy-lab/TitleSplitTestingTracker'))
const FormulaWorksheet = lazy(() => import('../components/strategy-lab/FormulaWorksheet'))
const PatternToTitleGenerator = lazy(() => import('../components/strategy-lab/PatternToTitleGenerator'))
const NicheFormulaFinder = lazy(() => import('../components/strategy-lab/NicheFormulaFinder'))
const NicheGapExplorer = lazy(() => import('../components/strategy-lab/NicheGapExplorer'))
const TopicIdeaGenerator = lazy(() => import('../components/strategy-lab/TopicIdeaGenerator'))
const RetentionAnalyzer = lazy(() => import('../components/strategy-lab/RetentionAnalyzer'))
const CrossNicheAnalyzer = lazy(() => import('../components/strategy-lab/CrossNicheAnalyzer'))

// Workflows Tab Components
const PackagingScorecard = lazy(() => import('../components/strategy-lab/PackagingScorecard'))
const PackagingWorkflow = lazy(() => import('../components/strategy-lab/PackagingWorkflow'))
const PreProductionChecklist = lazy(() => import('../components/strategy-lab/PreProductionChecklist'))
const CTRMatrix = lazy(() => import('../components/strategy-lab/CTRMatrix'))
const RetentionBenchmarks = lazy(() => import('../components/strategy-lab/RetentionBenchmarks'))
const ScriptBlueprint = lazy(() => import('../components/strategy-lab/ScriptBlueprint'))
const ABTestingGuide = lazy(() => import('../components/strategy-lab/ABTestingGuide'))

// Loading component for Suspense fallback
const LoadingFallback = () => (
  <div style={{
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 300,
    color: '#888',
    fontSize: 14,
  }}>
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 12,
    }}>
      <div style={{
        width: 40,
        height: 40,
        border: '3px solid #333',
        borderTopColor: '#B58AF6',
        borderRadius: '50%',
        animation: 'spin 0.8s linear infinite',
      }} />
      <div>Loading component...</div>
    </div>
    <style>{`
      @keyframes spin {
        to { transform: rotate(360deg); }
      }
    `}</style>
  </div>
)

const StrategyLab = () => {
  const [activeTab, setActiveTab] = useState('reference')

  const tabs = [
    { id: 'reference', label: '📚 Reference', emoji: '📚', name: 'Reference' },
    { id: 'tools', label: '🛠️ Tools', emoji: '🛠️', name: 'Tools' },
    { id: 'workflows', label: '📋 Workflows', emoji: '📋', name: 'Workflows' },
  ]

  return (
    <div style={{
      fontFamily: "'Roboto', sans-serif",
    }}>
      {/* Full-width Header */}
      <div style={{
        maxWidth: 1400,
        margin: '0 auto',
      }}>
        <Header />
      </div>

      {/* Sub-Tab Navigation */}
      <div style={{
        position: 'sticky',
        top: 0,
        zIndex: 40,
        background: '#1B1B1F',
        borderBottom: '1px solid #303030',
      }}>
        <div style={{
          maxWidth: 1400,
          margin: '0 auto',
          display: 'flex',
          gap: 0,
        }}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                flex: 1,
                padding: '16px 24px',
                background: 'transparent',
                border: 'none',
                borderBottom: activeTab === tab.id ? '3px solid #B58AF6' : '3px solid transparent',
                color: activeTab === tab.id ? '#FFFFFF' : '#AAAAAA',
                fontSize: 15,
                fontWeight: activeTab === tab.id ? 600 : 400,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
              onMouseEnter={(e) => {
                if (activeTab !== tab.id) {
                  e.currentTarget.style.color = '#FFFFFF'
                }
              }}
              onMouseLeave={(e) => {
                if (activeTab !== tab.id) {
                  e.currentTarget.style.color = '#AAAAAA'
                }
              }}
            >
              <span style={{ fontSize: 18 }}>{tab.emoji}</span>
              <span>{tab.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Content Area */}
      <div style={{
        maxWidth: 1400,
        margin: '0 auto',
        padding: '24px',
      }}>
        {/* Reference Tab */}
        {activeTab === 'reference' && (
          <Suspense fallback={<LoadingFallback />}>
            <div>
              <HookPatterns />
              <ViralHookLibrary />
              <TitleFormulas />
              <PowerWordsLibrary />
              <ThumbnailGuide />
              <QuickTips />
            </div>
          </Suspense>
        )}

        {/* Tools Tab */}
        {activeTab === 'tools' && (
          <Suspense fallback={<LoadingFallback />}>
            <div>
              <TitlePsychologyAnalyzer />
              <BENScoreCalculator />
              <TitleFlipTimer />
              <TitleIterationTracker />
              <TitlePerformanceDashboard />
              <HookPerformanceTracker />
              <ThreesecondTest />
              <ThumbnailABPreview />
              <ThumbnailPsychologyDecoder />
              <ABTestPlanner />
              <TitleSplitTestingTracker />
              <FormulaWorksheet />
              <PatternToTitleGenerator />
              <NicheFormulaFinder />
              <NicheGapExplorer />
              <TopicIdeaGenerator />
              <RetentionAnalyzer />
              <CrossNicheAnalyzer />
            </div>
          </Suspense>
        )}

        {/* Workflows Tab */}
        {activeTab === 'workflows' && (
          <Suspense fallback={<LoadingFallback />}>
            <div>
              <ScriptBlueprint />
              <PackagingScorecard />
              <PackagingWorkflow />
              <PreProductionChecklist />
              <CTRMatrix />
              <RetentionBenchmarks />
              <ABTestingGuide />
            </div>
          </Suspense>
        )}
      </div>
    </div>
  )
}

export default StrategyLab
