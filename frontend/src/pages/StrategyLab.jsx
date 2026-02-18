import React, { useState } from 'react'
import Header from '../components/strategy-lab/Header'
import HookPatterns from '../components/strategy-lab/HookPatterns'
import ViralHookLibrary from '../components/strategy-lab/ViralHookLibrary'
import TitleFormulas from '../components/strategy-lab/TitleFormulas'
import PowerWordsLibrary from '../components/strategy-lab/PowerWordsLibrary'
import TitlePsychologyAnalyzer from '../components/strategy-lab/TitlePsychologyAnalyzer'
import QuickTips from '../components/strategy-lab/QuickTips'
import ThumbnailGuide from '../components/strategy-lab/ThumbnailGuide'
import PackagingWorkflow from '../components/strategy-lab/PackagingWorkflow'
import CTRMatrix from '../components/strategy-lab/CTRMatrix'
import BENScoreCalculator from '../components/strategy-lab/BENScoreCalculator'
import TitleFlipTimer from '../components/strategy-lab/TitleFlipTimer'
import TitleIterationTracker from '../components/strategy-lab/TitleIterationTracker'
import TitlePerformanceDashboard from '../components/strategy-lab/TitlePerformanceDashboard'
import HookPerformanceTracker from '../components/strategy-lab/HookPerformanceTracker'
import ThreesecondTest from '../components/strategy-lab/ThreesecondTest'
import ThumbnailABPreview from '../components/strategy-lab/ThumbnailABPreview'
import ABTestPlanner from '../components/strategy-lab/ABTestPlanner'
import FormulaWorksheet from '../components/strategy-lab/FormulaWorksheet'
import RetentionBenchmarks from '../components/strategy-lab/RetentionBenchmarks'
import RetentionAnalyzer from '../components/strategy-lab/RetentionAnalyzer'
import ABTestingGuide from '../components/strategy-lab/ABTestingGuide'
import PreProductionChecklist from '../components/strategy-lab/PreProductionChecklist'
import PackagingScorecard from '../components/strategy-lab/PackagingScorecard'
import CrossNicheAnalyzer from '../components/strategy-lab/CrossNicheAnalyzer'
import PatternToTitleGenerator from '../components/strategy-lab/PatternToTitleGenerator'
import NicheFormulaFinder from '../components/strategy-lab/NicheFormulaFinder'
import ThumbnailPsychologyDecoder from '../components/strategy-lab/ThumbnailPsychologyDecoder'
import NicheGapExplorer from '../components/strategy-lab/NicheGapExplorer'
import TopicIdeaGenerator from '../components/strategy-lab/TopicIdeaGenerator'
import TitleSplitTestingTracker from '../components/strategy-lab/TitleSplitTestingTracker'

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
          <div>
            <HookPatterns />
            <ViralHookLibrary />
            <TitleFormulas />
            <PowerWordsLibrary />
            <ThumbnailGuide />
            <QuickTips />
          </div>
        )}

        {/* Tools Tab */}
        {activeTab === 'tools' && (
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
        )}

        {/* Workflows Tab */}
        {activeTab === 'workflows' && (
          <div>
            <PackagingScorecard />
            <PackagingWorkflow />
            <PreProductionChecklist />
            <CTRMatrix />
            <RetentionBenchmarks />
            <ABTestingGuide />
          </div>
        )}
      </div>
    </div>
  )
}

export default StrategyLab
