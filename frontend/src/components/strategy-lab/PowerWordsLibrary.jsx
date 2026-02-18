import React, { useState, useMemo } from 'react';

// Data from knowledge base - psychological triggers and power words
const POWER_WORDS_DATA = [
  // Curiosity Triggers
  { word: 'Secret', category: 'Curiosity', psychology: 'Exclusivity + insider knowledge', example: 'The Secret Technique Pro Editors Use', intensity: 'high' },
  { word: 'Hidden', category: 'Curiosity', psychology: 'Discovery + exclusivity', example: 'Hidden Features in Photoshop', intensity: 'high' },
  { word: 'No One Tells You', category: 'Curiosity', psychology: 'FOMO + exclusivity + secrets', example: 'What No One Tells You About YouTube', intensity: 'high' },
  { word: 'This', category: 'Curiosity', psychology: 'Demonstrative proximity + intrigue', example: 'This Changed Everything', intensity: 'medium' },
  { word: 'That', category: 'Curiosity', psychology: 'Demonstrative distance + mystery', example: 'That One Trick Everyone Misses', intensity: 'medium' },
  { word: 'Shocking', category: 'Curiosity', psychology: 'Surprise + emotional spike', example: 'The Shocking Truth About Coffee', intensity: 'high' },
  { word: 'Revealed', category: 'Curiosity', psychology: 'Unveiling + discovery', example: 'Tesla FSD Update Revealed', intensity: 'medium' },
  
  // Urgency/Scarcity
  { word: 'Never', category: 'Urgency', psychology: 'Absolute + prohibition creates FOMO', example: 'Never Do This When Trading Stocks', intensity: 'high' },
  { word: 'Always', category: 'Urgency', psychology: 'Absolute + universal truth', example: 'Always Check This Before Buying', intensity: 'medium' },
  { word: 'Stop', category: 'Urgency', psychology: 'Immediate action + challenges beliefs', example: 'Stop Doing 100 Pushups a Day', intensity: 'high' },
  { word: 'Now', category: 'Urgency', psychology: 'Immediate relevance', example: 'Why You Need This Now', intensity: 'medium' },
  { word: 'Before', category: 'Urgency', psychology: 'Deadline + prevention', example: 'Watch This Before You Invest', intensity: 'high' },
  
  // Authority/Trust
  { word: 'Proven', category: 'Authority', psychology: 'Evidence-based credibility', example: '7 Proven Title Formulas', intensity: 'medium' },
  { word: 'Expert', category: 'Authority', psychology: 'Expertise + credibility', example: 'Expert Reveals Trading Strategy', intensity: 'medium' },
  { word: 'Science', category: 'Authority', psychology: 'Research-backed authority', example: 'The Science of Viral Videos', intensity: 'high' },
  { word: 'Tested', category: 'Authority', psychology: 'Verification + reliability', example: 'I Tested 50 AI Tools', intensity: 'medium' },
  
  // Fear/Warning
  { word: 'Warning', category: 'Fear', psychology: 'Danger + protective instinct', example: 'Warning: This Stock Could Crash', intensity: 'high' },
  { word: 'Mistake', category: 'Fear', psychology: 'Error avoidance + learning', example: 'The #1 Editing Mistake Beginners Make', intensity: 'medium' },
  { word: 'Dangerous', category: 'Fear', psychology: 'Threat + risk awareness', example: 'Why This Diet is Dangerous', intensity: 'high' },
  { word: 'Wrong', category: 'Fear', psychology: 'Correction + challenges assumptions', example: 'Everything You Know About SEO is Wrong', intensity: 'high' },
  
  // Hope/Aspiration
  { word: 'Transform', category: 'Hope', psychology: 'Change + improvement promise', example: 'Transform Your Channel in 30 Days', intensity: 'high' },
  { word: 'Finally', category: 'Hope', psychology: 'Resolution + long-awaited solution', example: 'Finally, A Simple Way to Edit Fast', intensity: 'medium' },
  { word: 'Easy', category: 'Hope', psychology: 'Accessibility + low barrier', example: 'The Easiest Way to Learn Python', intensity: 'medium' },
  { word: 'Simple', category: 'Hope', psychology: 'Simplicity + clarity', example: 'A Simple Framework for Growth', intensity: 'medium' },
  { word: 'Ultimate', category: 'Hope', psychology: 'Completeness + definitive', example: 'The Ultimate Guide to Thumbnails', intensity: 'medium' },
  
  // Specificity/Numbers
  { word: 'X Ways to...', category: 'Specificity', psychology: 'Concrete promise + actionable', example: '7 Ways to Double Your CTR', intensity: 'high' },
  { word: 'X Habits...', category: 'Specificity', psychology: 'Specific behaviors + transformation', example: '4 One-Minute Habits That Save 20 Hours', intensity: 'high' },
  { word: 'In X Minutes', category: 'Specificity', psychology: 'Time constraint + achievable', example: 'Become a Better Reader in 8 Minutes', intensity: 'high' },
  { word: 'Step-by-Step', category: 'Specificity', psychology: 'Clarity + followable process', example: 'Step-by-Step Instagram Growth', intensity: 'medium' },
  
  // Controversy/Polarization
  { word: 'Everyone', category: 'Controversy', psychology: 'Universal claim + challenges', example: 'Everyone is Wrong About AI', intensity: 'high' },
  { word: 'Nobody', category: 'Controversy', psychology: 'Exclusivity + contrarian', example: 'Nobody Talks About This Stock', intensity: 'high' },
  { word: 'vs', category: 'Controversy', psychology: 'Comparison + competition', example: 'Tesla vs Lucid: Which Will Win?', intensity: 'medium' },
  { word: 'Better Than', category: 'Controversy', psychology: 'Superiority + comparison', example: 'Better Than ChatGPT', intensity: 'high' },
  
  // Personal/Relational
  { word: 'You', category: 'Personal', psychology: 'Direct address + relevance', example: 'Why You Should Start Now', intensity: 'high' },
  { word: 'Your', category: 'Personal', psychology: 'Ownership + personalization', example: 'Transform Your Editing Workflow', intensity: 'high' },
  { word: 'I', category: 'Personal', psychology: 'Personal experience + relatability', example: 'I Tried This for 90 Days', intensity: 'medium' },
  { word: 'My', category: 'Personal', psychology: 'Personal stake + authenticity', example: 'My $10M YouTube Strategy', intensity: 'medium' },
];

const PowerWordsLibrary = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedIntensity, setSelectedIntensity] = useState('All');

  const categories = ['All', ...new Set(POWER_WORDS_DATA.map(w => w.category))];
  const intensities = ['All', 'high', 'medium'];

  const filteredWords = useMemo(() => {
    return POWER_WORDS_DATA.filter(item => {
      const matchesSearch = searchTerm === '' || 
        item.word.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.psychology.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.example.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesIntensity = selectedIntensity === 'All' || item.intensity === selectedIntensity;
      
      return matchesSearch && matchesCategory && matchesIntensity;
    });
  }, [searchTerm, selectedCategory, selectedIntensity]);

  const intensityColor = (intensity) => {
    switch(intensity) {
      case 'high': return '#FF6B6B';
      case 'medium': return '#FFB347';
      default: return '#B58AF6';
    }
  };

  const categoryEmoji = (category) => {
    switch(category) {
      case 'Curiosity': return '🔍';
      case 'Urgency': return '⚡';
      case 'Authority': return '🎓';
      case 'Fear': return '⚠️';
      case 'Hope': return '✨';
      case 'Specificity': return '🎯';
      case 'Controversy': return '💥';
      case 'Personal': return '👤';
      default: return '📌';
    }
  };

  return (
    <div style={{ 
      background: '#1B1B1F', 
      borderRadius: '2px', 
      padding: '32px',
      marginBottom: '24px' 
    }}>
      <div style={{ marginBottom: '24px' }}>
        <h2 style={{ 
          color: '#FFFFFF', 
          fontSize: '28px', 
          fontWeight: 700, 
          marginBottom: '8px',
          fontFamily: '"Bebas Neue", sans-serif'
        }}>
          🔥 Power Words & Triggers Library
        </h2>
        <p style={{ color: '#999', fontSize: '14px', lineHeight: '1.5' }}>
          Psychological triggers and power words from expert sources. Search by word, psychology, or browse by category.
        </p>
      </div>

      {/* Filters */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: '1fr 200px 150px', 
        gap: '12px',
        marginBottom: '24px' 
      }}>
        <input
          type="text"
          placeholder="Search words, psychology, or examples..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            background: '#141416',
            border: '1px solid #2A2A2E',
            borderRadius: '2px',
            padding: '12px 16px',
            color: '#FFFFFF',
            fontSize: '14px',
            outline: 'none'
          }}
        />
        
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          style={{
            background: '#141416',
            border: '1px solid #2A2A2E',
            borderRadius: '2px',
            padding: '12px 16px',
            color: '#FFFFFF',
            fontSize: '14px',
            outline: 'none'
          }}
        >
          {categories.map(cat => (
            <option key={cat} value={cat}>{cat === 'All' ? 'All Categories' : cat}</option>
          ))}
        </select>

        <select
          value={selectedIntensity}
          onChange={(e) => setSelectedIntensity(e.target.value)}
          style={{
            background: '#141416',
            border: '1px solid #2A2A2E',
            borderRadius: '2px',
            padding: '12px 16px',
            color: '#FFFFFF',
            fontSize: '14px',
            outline: 'none'
          }}
        >
          {intensities.map(int => (
            <option key={int} value={int}>
              {int === 'All' ? 'All Impact' : int.charAt(0).toUpperCase() + int.slice(1) + ' Impact'}
            </option>
          ))}
        </select>
      </div>

      {/* Results Count */}
      <div style={{ 
        color: '#666', 
        fontSize: '13px', 
        marginBottom: '16px',
        fontWeight: 500
      }}>
        {filteredWords.length} trigger{filteredWords.length !== 1 ? 's' : ''} found
      </div>

      {/* Power Words Grid */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
        gap: '16px' 
      }}>
        {filteredWords.map((item, idx) => (
          <div 
            key={idx}
            style={{
              background: '#141416',
              border: '1px solid #2A2A2E',
              borderRadius: '2px',
              padding: '16px',
              transition: 'border-color 0.2s',
              cursor: 'default'
            }}
            onMouseEnter={(e) => e.currentTarget.style.borderColor = intensityColor(item.intensity)}
            onMouseLeave={(e) => e.currentTarget.style.borderColor = '#2A2A2E'}
          >
            {/* Header */}
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between',
              marginBottom: '12px' 
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '16px' }}>{categoryEmoji(item.category)}</span>
                <span style={{ 
                  color: '#FFFFFF',
                  fontSize: '16px',
                  fontWeight: 600
                }}>
                  {item.word}
                </span>
              </div>
              <div style={{
                background: intensityColor(item.intensity) + '20',
                color: intensityColor(item.intensity),
                padding: '4px 10px',
                borderRadius: '12px',
                fontSize: '11px',
                fontWeight: 600,
                textTransform: 'uppercase'
              }}>
                {item.intensity}
              </div>
            </div>

            {/* Category */}
            <div style={{ 
              color: '#B58AF6',
              fontSize: '12px',
              fontWeight: 600,
              textTransform: 'uppercase',
              marginBottom: '8px'
            }}>
              {item.category}
            </div>

            {/* Psychology */}
            <div style={{ 
              color: '#CCC',
              fontSize: '13px',
              lineHeight: '1.5',
              marginBottom: '12px',
              minHeight: '40px'
            }}>
              {item.psychology}
            </div>

            {/* Example */}
            <div style={{
              background: '#1B1B1F',
              border: '1px solid #2A2A2E',
              borderRadius: '2px',
              padding: '10px 12px',
              fontSize: '13px',
              color: '#999',
              fontStyle: 'italic'
            }}>
              "{item.example}"
            </div>
          </div>
        ))}
      </div>

      {filteredWords.length === 0 && (
        <div style={{
          textAlign: 'center',
          padding: '48px 24px',
          color: '#666'
        }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔍</div>
          <div style={{ fontSize: '16px', fontWeight: 500, marginBottom: '8px' }}>
            No triggers found
          </div>
          <div style={{ fontSize: '14px' }}>
            Try a different search term or filter
          </div>
        </div>
      )}

      {/* Quick Stats */}
      <div style={{ 
        marginTop: '24px',
        padding: '16px',
        background: '#141416',
        borderRadius: '2px',
        display: 'flex',
        gap: '32px',
        flexWrap: 'wrap',
        fontSize: '13px'
      }}>
        <div>
          <span style={{ color: '#666' }}>Total triggers:</span>{' '}
          <span style={{ color: '#FFFFFF', fontWeight: 600 }}>{POWER_WORDS_DATA.length}</span>
        </div>
        <div>
          <span style={{ color: '#666' }}>High impact:</span>{' '}
          <span style={{ color: '#FF6B6B', fontWeight: 600 }}>
            {POWER_WORDS_DATA.filter(w => w.intensity === 'high').length}
          </span>
        </div>
        <div>
          <span style={{ color: '#666' }}>Categories:</span>{' '}
          <span style={{ color: '#B58AF6', fontWeight: 600 }}>{categories.length - 1}</span>
        </div>
      </div>
    </div>
  );
};

export default PowerWordsLibrary;
