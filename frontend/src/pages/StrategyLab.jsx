import React from 'react'
import Header from '../components/strategy-lab/Header'
import HookPatterns from '../components/strategy-lab/HookPatterns'
import TitleFormulas from '../components/strategy-lab/TitleFormulas'
import PowerWordsLibrary from '../components/strategy-lab/PowerWordsLibrary'
import TitlePsychologyAnalyzer from '../components/strategy-lab/TitlePsychologyAnalyzer'
import QuickTips from '../components/strategy-lab/QuickTips'
import ThumbnailGuide from '../components/strategy-lab/ThumbnailGuide'
import PackagingWorkflow from '../components/strategy-lab/PackagingWorkflow'
import PreProductionChecklist from '../components/strategy-lab/PreProductionChecklist'
import CTRMatrix from '../components/strategy-lab/CTRMatrix'
import BENScoreCalculator from '../components/strategy-lab/BENScoreCalculator'
import TitleFlipTimer from '../components/strategy-lab/TitleFlipTimer'
import ThreesecondTest from '../components/strategy-lab/ThreesecondTest'
import FormulaWorksheet from '../components/strategy-lab/FormulaWorksheet'
import RetentionBenchmarks from '../components/strategy-lab/RetentionBenchmarks'
import RetentionAnalyzer from '../components/strategy-lab/RetentionAnalyzer'
import ABTestingGuide from '../components/strategy-lab/ABTestingGuide'

const StrategyLab = () => {
  return (
    <div style={{
      maxWidth: 1400,
      margin: '0 auto',
      fontFamily: "'Roboto', sans-serif",
    }}>
      <Header />
      <HookPatterns />
      <TitleFormulas />
      <PowerWordsLibrary />
      <TitlePsychologyAnalyzer />
      <BENScoreCalculator />
      <TitleFlipTimer />
      <ThreesecondTest />
      <FormulaWorksheet />
      <QuickTips />
      <ThumbnailGuide />
      <PackagingWorkflow />
      <PreProductionChecklist />
      <CTRMatrix />
      <RetentionBenchmarks />
      <RetentionAnalyzer />
      <ABTestingGuide />

      {/* Coming Soon */}
      <div style={{
        marginTop: 32,
        padding: 24,
        background: '#12121288',
        border: '1px dashed #303030',
        borderRadius: 12,
        textAlign: 'center',
      }}>
        <div style={{ fontSize: 32, marginBottom: 12 }}>🚀</div>
        <h3 style={{ fontSize: 18, fontWeight: 700, color: '#ffffff', marginBottom: 8 }}>
          More Tools Coming Soon
        </h3>
        <p style={{ fontSize: 13, color: '#AAAAAA' }}>
          Cross-Niche Pattern Analyzer • Viral Hook Library • More coming soon
        </p>
      </div>
    </div>
  )
}

export default StrategyLab
