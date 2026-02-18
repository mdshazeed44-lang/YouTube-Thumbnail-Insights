import React, { useState, useEffect } from 'react'
import Header from '../components/strategy-lab/Header'
import HookPatterns from '../components/strategy-lab/HookPatterns'
import TitleFormulas from '../components/strategy-lab/TitleFormulas'
import PowerWordsLibrary from '../components/strategy-lab/PowerWordsLibrary'
import TitlePsychologyAnalyzer from '../components/strategy-lab/TitlePsychologyAnalyzer'
import QuickTips from '../components/strategy-lab/QuickTips'
import ThumbnailGuide from '../components/strategy-lab/ThumbnailGuide'
import PackagingWorkflow from '../components/strategy-lab/PackagingWorkflow'
import CTRMatrix from '../components/strategy-lab/CTRMatrix'
import BENScoreCalculator from '../components/strategy-lab/BENScoreCalculator'
import TitleFlipTimer from '../components/strategy-lab/TitleFlipTimer'
import ThreesecondTest from '../components/strategy-lab/ThreesecondTest'
import FormulaWorksheet from '../components/strategy-lab/FormulaWorksheet'
import RetentionBenchmarks from '../components/strategy-lab/RetentionBenchmarks'
import RetentionAnalyzer from '../components/strategy-lab/RetentionAnalyzer'
import ABTestingGuide from '../components/strategy-lab/ABTestingGuide'

const StrategyLab = () => {
  const [activeSection, setActiveSection] = useState('')

  const sections = [
    { id: 'hook-patterns', label: 'Hook Patterns' },
    { id: 'title-formulas', label: 'Title Formulas' },
    { id: 'power-words', label: 'Power Words' },
    { id: 'psychology-analyzer', label: 'Title Psychology Analyzer' },
    { id: 'ben-calculator', label: 'BEN Score Calculator' },
    { id: 'title-flip', label: 'Title Flip Timer' },
    { id: 'thumbnail-test', label: '3-Second Thumbnail Test' },
    { id: 'formula-worksheet', label: 'Formula Worksheet' },
    { id: 'thumbnail-guide', label: 'Thumbnail Guide' },
    { id: 'packaging-workflow', label: 'Packaging Workflow' },
    { id: 'ctr-matrix', label: 'CTR Matrix' },
    { id: 'retention-benchmarks', label: 'Retention Benchmarks' },
    { id: 'retention-analyzer', label: 'Retention Analyzer' },
    { id: 'ab-testing', label: 'A/B Testing Guide' },
  ]

  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY + 200
      
      for (const section of sections) {
        const element = document.getElementById(section.id)
        if (element) {
          const { offsetTop, offsetHeight } = element
          if (scrollPosition >= offsetTop && scrollPosition < offsetTop + offsetHeight) {
            setActiveSection(section.id)
            break
          }
        }
      }
    }

    window.addEventListener('scroll', handleScroll)
    handleScroll() // Initial check
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const scrollToSection = (sectionId) => {
    const element = document.getElementById(sectionId)
    if (element) {
      const yOffset = -100
      const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset
      window.scrollTo({ top: y, behavior: 'smooth' })
    }
  }

  return (
    <div style={{
      maxWidth: 1400,
      margin: '0 auto',
      fontFamily: "'Roboto', sans-serif",
    }}>
      <Header />
      
      {/* Section Navigation */}
      <div style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        background: '#1B1B1F',
        borderBottom: '1px solid #303030',
        marginBottom: 24,
        padding: '12px 0',
      }}>
        <div style={{
          overflowX: 'auto',
          overflowY: 'hidden',
          whiteSpace: 'nowrap',
          paddingBottom: 4,
          scrollbarWidth: 'thin',
          scrollbarColor: '#B58AF6 #1B1B1F',
        }}>
          <div style={{
            display: 'inline-flex',
            gap: 8,
            padding: '0 16px',
          }}>
            {sections.map((section) => (
              <button
                key={section.id}
                onClick={() => scrollToSection(section.id)}
                style={{
                  padding: '8px 16px',
                  background: activeSection === section.id ? '#B58AF6' : '#2A2A2F',
                  color: activeSection === section.id ? '#000000' : '#FFFFFF',
                  border: 'none',
                  borderRadius: 20,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  whiteSpace: 'nowrap',
                }}
                onMouseEnter={(e) => {
                  if (activeSection !== section.id) {
                    e.currentTarget.style.background = '#B58AF633'
                  }
                }}
                onMouseLeave={(e) => {
                  if (activeSection !== section.id) {
                    e.currentTarget.style.background = '#2A2A2F'
                  }
                }}
              >
                {section.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div id="hook-patterns"><HookPatterns /></div>
      <div id="title-formulas"><TitleFormulas /></div>
      <div id="power-words"><PowerWordsLibrary /></div>
      <div id="psychology-analyzer"><TitlePsychologyAnalyzer /></div>
      <div id="ben-calculator"><BENScoreCalculator /></div>
      <div id="title-flip"><TitleFlipTimer /></div>
      <div id="thumbnail-test"><ThreesecondTest /></div>
      <div id="formula-worksheet"><FormulaWorksheet /></div>
      <QuickTips />
      <div id="thumbnail-guide"><ThumbnailGuide /></div>
      <div id="packaging-workflow"><PackagingWorkflow /></div>
      <div id="ctr-matrix"><CTRMatrix /></div>
      <div id="retention-benchmarks"><RetentionBenchmarks /></div>
      <div id="retention-analyzer"><RetentionAnalyzer /></div>
      <div id="ab-testing"><ABTestingGuide /></div>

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
