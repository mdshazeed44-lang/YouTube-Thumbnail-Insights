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
import PreProductionChecklist from '../components/strategy-lab/PreProductionChecklist'

const StrategyLab = () => {
  const [activeSection, setActiveSection] = useState('')

  const sectionGroups = [
    {
      title: 'Reference',
      sections: [
        { id: 'hook-patterns', label: 'Hook Patterns' },
        { id: 'title-formulas', label: 'Title Formulas' },
        { id: 'power-words', label: 'Power Words' },
        { id: 'thumbnail-guide', label: 'Thumbnail Guide' },
      ]
    },
    {
      title: 'Interactive Tools',
      sections: [
        { id: 'psychology-analyzer', label: 'Psychology Analyzer' },
        { id: 'ben-calculator', label: 'BEN Score Calculator' },
        { id: 'title-flip', label: 'Title Flip Timer' },
        { id: 'thumbnail-test', label: '3-Second Thumbnail Test' },
        { id: 'formula-worksheet', label: 'Formula Worksheet' },
        { id: 'retention-analyzer', label: 'Retention Analyzer' },
      ]
    },
    {
      title: 'Workflows',
      sections: [
        { id: 'packaging-workflow', label: 'Packaging Workflow' },
        { id: 'pre-production', label: 'Pre-Production Checklist' },
        { id: 'ctr-matrix', label: 'CTR Matrix' },
        { id: 'retention-benchmarks', label: 'Retention Benchmarks' },
        { id: 'ab-testing', label: 'A/B Testing Guide' },
      ]
    }
  ]

  const allSections = sectionGroups.flatMap(group => group.sections)

  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY + 200
      
      for (const section of allSections) {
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
      const yOffset = -20
      const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset
      window.scrollTo({ top: y, behavior: 'smooth' })
    }
  }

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

      {/* Sidebar + Content Layout */}
      <div style={{
        display: 'flex',
        maxWidth: 1400,
        margin: '0 auto',
        position: 'relative',
      }}>
        {/* Left Sidebar */}
        <div style={{
          position: 'fixed',
          left: 'max(0px, calc((100vw - 1400px) / 2))',
          top: 0,
          width: 220,
          height: '100vh',
          background: '#141416',
          borderRight: '1px solid #303030',
          overflowY: 'auto',
          paddingTop: 24,
          paddingBottom: 24,
          zIndex: 50,
        }}>
          {sectionGroups.map((group, groupIndex) => (
            <div key={groupIndex} style={{ marginBottom: 24 }}>
              {/* Group Title */}
              <div style={{
                fontSize: 11,
                fontWeight: 700,
                color: '#666666',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                padding: '0 16px',
                marginBottom: 8,
              }}>
                {group.title}
              </div>
              
              {/* Group Sections */}
              {group.sections.map((section) => (
                <button
                  key={section.id}
                  onClick={() => scrollToSection(section.id)}
                  style={{
                    width: '100%',
                    padding: '8px 16px',
                    background: 'transparent',
                    color: activeSection === section.id ? '#B58AF6' : '#AAAAAA',
                    border: 'none',
                    borderLeft: activeSection === section.id ? '3px solid #B58AF6' : '3px solid transparent',
                    fontSize: 13,
                    fontWeight: activeSection === section.id ? 600 : 400,
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s ease',
                    display: 'block',
                  }}
                  onMouseEnter={(e) => {
                    if (activeSection !== section.id) {
                      e.currentTarget.style.color = '#FFFFFF'
                      e.currentTarget.style.background = '#1B1B1F'
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (activeSection !== section.id) {
                      e.currentTarget.style.color = '#AAAAAA'
                      e.currentTarget.style.background = 'transparent'
                    }
                  }}
                >
                  {section.label}
                </button>
              ))}
            </div>
          ))}
        </div>

        {/* Main Content Area */}
        <div style={{
          marginLeft: 220,
          flex: 1,
          padding: '0 24px',
        }}>
          <div id="hook-patterns"><HookPatterns /></div>
          <div id="title-formulas"><TitleFormulas /></div>
          <div id="power-words"><PowerWordsLibrary /></div>
          <div id="thumbnail-guide"><ThumbnailGuide /></div>
          
          <div id="psychology-analyzer"><TitlePsychologyAnalyzer /></div>
          <div id="ben-calculator"><BENScoreCalculator /></div>
          <div id="title-flip"><TitleFlipTimer /></div>
          <div id="thumbnail-test"><ThreesecondTest /></div>
          <div id="formula-worksheet"><FormulaWorksheet /></div>
          <div id="retention-analyzer"><RetentionAnalyzer /></div>
          
          <div id="packaging-workflow"><PackagingWorkflow /></div>
          <div id="pre-production"><PreProductionChecklist /></div>
          <div id="ctr-matrix"><CTRMatrix /></div>
          <div id="retention-benchmarks"><RetentionBenchmarks /></div>
          <div id="ab-testing"><ABTestingGuide /></div>

          <QuickTips />

          {/* Coming Soon */}
          <div style={{
            marginTop: 32,
            marginBottom: 32,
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
      </div>
    </div>
  )
}

export default StrategyLab
