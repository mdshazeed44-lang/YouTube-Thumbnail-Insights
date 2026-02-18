import { useState, useEffect } from 'react';

export default function PatternToTitleGenerator() {
  const [patterns, setPatterns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPattern, setSelectedPattern] = useState(null);
  const [topic, setTopic] = useState('');
  const [context, setContext] = useState('');
  const [generatedTitles, setGeneratedTitles] = useState([]);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetchPatterns();
  }, []);

  async function fetchPatterns() {
    try {
      const res = await fetch('/api/scanner/patterns');
      const data = await res.json();
      // Filter for cross-channel patterns only (single-channel penalty applied means lower scores)
      // and sort by best score
      const crossChannel = data.patterns
        .filter(p => p.channels > 1)
        .sort((a, b) => b.bestScore - a.bestScore)
        .slice(0, 30); // Top 30 patterns
      setPatterns(crossChannel);
    } catch (err) {
      console.error('Failed to load patterns:', err);
    } finally {
      setLoading(false);
    }
  }

  function generateTitles() {
    if (!selectedPattern || !topic.trim()) return;

    setGenerating(true);
    
    const pattern = selectedPattern;
    const userTopic = topic.trim();
    const userContext = context.trim();
    
    // Extract the formula structure
    const formula = pattern.formula;
    
    // Generate 5 variations using different packaging techniques
    const variations = [];
    
    // Variation 1: Direct substitution
    variations.push(substituteFormula(formula, userTopic, userContext, 'direct'));
    
    // Variation 2: With curiosity gap
    variations.push(substituteFormula(formula, userTopic, userContext, 'curiosity'));
    
    // Variation 3: With specificity
    variations.push(substituteFormula(formula, userTopic, userContext, 'specific'));
    
    // Variation 4: With emotional trigger
    variations.push(substituteFormula(formula, userTopic, userContext, 'emotional'));
    
    // Variation 5: With authority/social proof
    variations.push(substituteFormula(formula, userTopic, userContext, 'authority'));
    
    setGeneratedTitles(variations);
    setGenerating(false);
  }

  function substituteFormula(formula, topic, ctx, technique) {
    let title = formula;
    
    // Replace typed slots with user content
    const replacements = {
      '[THING]': topic,
      '[Thing]': topic,
      '[thing]': topic.toLowerCase(),
      '[TOPIC]': topic,
      '[Topic]': topic,
      '[topic]': topic.toLowerCase(),
      '[SUBJECT]': topic,
      '[Subject]': topic,
    };
    
    // Apply base replacements
    for (const [slot, value] of Object.entries(replacements)) {
      title = title.replace(new RegExp(slot.replace(/\[/g, '\\[').replace(/\]/g, '\\]'), 'g'), value);
    }
    
    // Apply technique-specific modifications
    switch (technique) {
      case 'direct':
        // Just clean up any remaining brackets
        title = cleanupTitle(title, ctx);
        break;
        
      case 'curiosity':
        // Add curiosity elements for remaining slots
        title = title.replace(/\[NUMBER\]/gi, 'X');
        title = title.replace(/\[DURATION\]/gi, 'a few minutes');
        title = title.replace(/\[AMOUNT\]/gi, 'thousands');
        title = title.replace(/\[YEAR\]/gi, new Date().getFullYear().toString());
        title = cleanupTitle(title, ctx);
        break;
        
      case 'specific':
        // Add specificity
        title = title.replace(/\[NUMBER\]/gi, Math.floor(Math.random() * 10) + 3);
        title = title.replace(/\[DURATION\]/gi, '30 days');
        title = title.replace(/\[AMOUNT\]/gi, '$10,000');
        title = title.replace(/\[YEAR\]/gi, new Date().getFullYear().toString());
        title = cleanupTitle(title, ctx);
        break;
        
      case 'emotional':
        // Add emotional intensity
        title = title.replace(/\[NUMBER\]/gi, '7');
        title = title.replace(/\[DURATION\]/gi, 'overnight');
        title = title.replace(/\[AMOUNT\]/gi, 'everything');
        title = title.replace(/\[YEAR\]/gi, 'this year');
        title = cleanupTitle(title, ctx);
        break;
        
      case 'authority':
        // Add authority markers
        title = title.replace(/\[NUMBER\]/gi, '5');
        title = title.replace(/\[DURATION\]/gi, '60 days');
        title = title.replace(/\[AMOUNT\]/gi, '$50K');
        title = title.replace(/\[YEAR\]/gi, '2026');
        if (ctx) {
          title = title + ` (${ctx})`;
        }
        title = cleanupTitle(title, ctx);
        break;
    }
    
    return title;
  }

  function cleanupTitle(title, ctx) {
    // Replace any remaining common slots with sensible defaults
    title = title.replace(/\[PERSON\]/gi, 'experts');
    title = title.replace(/\[ASIDE\]/gi, ctx || 'what you need to know');
    title = title.replace(/\[RESULT\]/gi, 'results');
    title = title.replace(/\[ACTION\]/gi, 'doing this');
    title = title.replace(/\[VERB\]/gi, 'discover');
    
    // Remove any remaining brackets
    title = title.replace(/\[.*?\]/g, '...');
    
    // Clean up spacing
    title = title.replace(/\s+/g, ' ').trim();
    
    return title;
  }

  function copyTitle(title) {
    navigator.clipboard.writeText(title);
  }

  const containerStyle = {
    background: '#1B1B1F',
    borderRadius: '2px',
    padding: '24px',
    marginBottom: '16px'
  };

  const headingStyle = {
    fontSize: '20px',
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: '8px'
  };

  const descStyle = {
    color: '#9CA3AF',
    fontSize: '14px',
    marginBottom: '24px',
    lineHeight: '1.6'
  };

  const labelStyle = {
    display: 'block',
    fontSize: '13px',
    fontWeight: '500',
    color: '#FFFFFF',
    marginBottom: '8px'
  };

  const selectStyle = {
    width: '100%',
    background: '#141416',
    border: '1px solid #2A2A2F',
    borderRadius: '2px',
    padding: '10px 12px',
    fontSize: '14px',
    color: '#FFFFFF',
    marginBottom: '20px',
    cursor: 'pointer'
  };

  const inputStyle = {
    width: '100%',
    background: '#141416',
    border: '1px solid #2A2A2F',
    borderRadius: '2px',
    padding: '10px 12px',
    fontSize: '14px',
    color: '#FFFFFF',
    marginBottom: '20px',
    fontFamily: 'Inter, system-ui, sans-serif'
  };

  const buttonStyle = {
    background: '#B58AF6',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '2px',
    padding: '12px 24px',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer',
    width: '100%',
    marginBottom: '24px'
  };

  const buttonDisabledStyle = {
    ...buttonStyle,
    background: '#4A4A4F',
    cursor: 'not-allowed'
  };

  const patternInfoStyle = {
    background: '#141416',
    border: '1px solid #2A2A2F',
    borderRadius: '2px',
    padding: '16px',
    marginBottom: '20px'
  };

  const titleCardStyle = {
    background: '#141416',
    border: '1px solid #2A2A2F',
    borderRadius: '2px',
    padding: '16px',
    marginBottom: '12px',
    cursor: 'pointer',
    transition: 'border-color 0.2s',
    position: 'relative'
  };

  const badgeStyle = (color) => ({
    display: 'inline-block',
    background: color,
    color: '#FFFFFF',
    fontSize: '11px',
    fontWeight: '500',
    padding: '4px 8px',
    borderRadius: '2px',
    marginRight: '8px'
  });

  return (
    <div style={containerStyle}>
      <h2 style={headingStyle}>Pattern-to-Title Generator</h2>
      <p style={descStyle}>
        Select a proven cross-niche pattern from the scanner database, enter your video topic, and generate title variations using that formula. These patterns have been validated across multiple channels and niches.
      </p>

      {loading ? (
        <div style={{ color: '#9CA3AF', textAlign: 'center', padding: '40px' }}>
          Loading patterns...
        </div>
      ) : (
        <>
          <label style={labelStyle}>
            1. Select a Proven Pattern ({patterns.length} available)
          </label>
          <select 
            style={selectStyle}
            value={selectedPattern ? patterns.indexOf(selectedPattern) : ''}
            onChange={(e) => {
              const idx = parseInt(e.target.value);
              setSelectedPattern(idx >= 0 ? patterns[idx] : null);
              setGeneratedTitles([]);
            }}
          >
            <option value="">Choose a pattern...</option>
            {patterns.map((p, idx) => (
              <option key={idx} value={idx}>
                {p.formula} (Score: {p.bestScore.toFixed(1)} | {p.channels} channels | {p.niches} niches)
              </option>
            ))}
          </select>

          {selectedPattern && (
            <div style={patternInfoStyle}>
              <div style={{ marginBottom: '12px' }}>
                <div style={{ fontSize: '15px', fontWeight: '500', color: '#FFFFFF', marginBottom: '8px' }}>
                  {selectedPattern.formula}
                </div>
                <div style={{ fontSize: '13px', color: '#9CA3AF', marginBottom: '12px' }}>
                  <span style={badgeStyle('#10B981')}>Score: {selectedPattern.bestScore.toFixed(1)}</span>
                  <span style={badgeStyle('#3B82F6')}>{selectedPattern.titleCount} titles</span>
                  <span style={badgeStyle('#8B5CF6')}>{selectedPattern.channels} channels</span>
                  <span style={badgeStyle('#F59E0B')}>{selectedPattern.niches} niches</span>
                  <span style={badgeStyle('#EC4899')}>{selectedPattern.mult.toFixed(1)}× avg multiplier</span>
                </div>
                <div style={{ fontSize: '12px', color: '#6B7280' }}>
                  Example titles from this pattern:
                </div>
                {selectedPattern.examples && selectedPattern.examples.slice(0, 3).map((ex, idx) => (
                  <div key={idx} style={{ fontSize: '12px', color: '#9CA3AF', marginTop: '4px', paddingLeft: '12px' }}>
                    • {ex.title}
                  </div>
                ))}
              </div>
            </div>
          )}

          <label style={labelStyle}>
            2. Enter Your Video Topic
          </label>
          <input
            type="text"
            style={inputStyle}
            placeholder="e.g., AI coding tools, Tesla earnings, fitness routines..."
            value={topic}
            onChange={(e) => {
              setTopic(e.target.value);
              setGeneratedTitles([]);
            }}
          />

          <label style={labelStyle}>
            3. Add Context (Optional)
          </label>
          <input
            type="text"
            style={inputStyle}
            placeholder="e.g., according to industry experts, based on my experience, leaked documents..."
            value={context}
            onChange={(e) => {
              setContext(e.target.value);
              setGeneratedTitles([]);
            }}
          />

          <button
            style={!selectedPattern || !topic.trim() ? buttonDisabledStyle : buttonStyle}
            onClick={generateTitles}
            disabled={!selectedPattern || !topic.trim()}
          >
            {generating ? 'Generating...' : 'Generate Title Variations'}
          </button>

          {generatedTitles.length > 0 && (
            <>
              <div style={{ fontSize: '14px', fontWeight: '500', color: '#FFFFFF', marginBottom: '12px' }}>
                Generated Variations:
              </div>
              {generatedTitles.map((title, idx) => (
                <div
                  key={idx}
                  style={titleCardStyle}
                  onClick={() => copyTitle(title)}
                  onMouseEnter={(e) => e.currentTarget.style.borderColor = '#B58AF6'}
                  onMouseLeave={(e) => e.currentTarget.style.borderColor = '#2A2A2F'}
                >
                  <div style={{ fontSize: '14px', color: '#FFFFFF', marginBottom: '4px' }}>
                    {title}
                  </div>
                  <div style={{ fontSize: '11px', color: '#6B7280' }}>
                    Variation {idx + 1} • Click to copy
                  </div>
                </div>
              ))}
              <div style={{ fontSize: '12px', color: '#9CA3AF', marginTop: '16px', textAlign: 'center' }}>
                💡 Tip: These are starting points. Test in BEN Score Calculator and refine based on your audience.
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
