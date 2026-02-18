import React, { useState, useRef } from 'react';

const PackagingScorecard = () => {
  const [title, setTitle] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [scores, setScores] = useState(null);
  const fileInputRef = useRef(null);

  const analyzePackaging = () => {
    if (!title.trim()) {
      alert('Please enter a title');
      return;
    }

    const displayUrl = thumbnailFile ? URL.createObjectURL(thumbnailFile) : thumbnailUrl;
    
    // CTR Potential (how well title+thumbnail work together)
    const titleLength = title.length;
    const hasThumbnail = !!(displayUrl);
    const hasNumbers = /\d+/.test(title);
    const hasEmoji = /[\u{1F300}-\u{1F9FF}]/u.test(title);
    const ctrScore = Math.min(10, 
      (hasThumbnail ? 5 : 2) +
      (titleLength >= 40 && titleLength <= 70 ? 2 : 0) +
      (hasNumbers ? 1 : 0) +
      (hasEmoji ? 1 : 0) +
      (title.includes('?') ? 1 : 0)
    );

    // Message Clarity (is the value prop clear?)
    const hasAction = /\b(how|why|what|when|where|stop|avoid|get|make|build|create|learn)\b/i.test(title);
    const specificityScore = hasNumbers ? 2 : (title.split(' ').some(w => w.length > 8) ? 1 : 0);
    const clarityScore = Math.min(10,
      (hasAction ? 3 : 1) +
      specificityScore +
      (titleLength < 80 ? 3 : 1) +
      (hasThumbnail ? 2 : 0)
    );

    // Curiosity Gap (intrigue without clickbait)
    const hasCuriosityWords = /\b(secret|reveal|truth|never|nobody|hidden|discover|finally)\b/i.test(title);
    const hasEllipsis = title.includes('...');
    const hasQuestion = title.includes('?');
    const hasParens = /\(.*\)/.test(title);
    const curiosityScore = Math.min(10,
      (hasQuestion ? 3 : 0) +
      (hasCuriosityWords ? 2 : 0) +
      (hasParens ? 2 : 0) +
      (hasEllipsis ? 1 : 0) +
      (hasThumbnail ? 2 : 0)
    );

    // Brand Fit (does it feel professional/aligned?)
    const hasAllCaps = title === title.toUpperCase() && title.length > 5;
    const hasExcessivePunctuation = (title.match(/[!?]/g) || []).length > 2;
    const hasClickbait = /\b(shocking|insane|crazy|destroyed|demolish|obliterate)\b/i.test(title);
    const brandScore = Math.max(1, 10 -
      (hasAllCaps ? 3 : 0) -
      (hasExcessivePunctuation ? 2 : 0) -
      (hasClickbait ? 2 : 0) -
      (!hasThumbnail ? 2 : 0)
    );

    // Retention Promise (sets realistic expectations?)
    const hasTimestamp = /\d+\s?(min|minute|hour|sec|second)/i.test(title);
    const hasBenefit = /\b(learn|discover|understand|master|improve|increase|boost|fix|solve)\b/i.test(title);
    const hasSpecifics = hasNumbers || /\b(step|tip|way|method|strategy|formula|framework)\b/i.test(title);
    const retentionScore = Math.min(10,
      4 +
      (hasTimestamp ? 2 : 0) +
      (hasBenefit ? 2 : 0) +
      (hasSpecifics ? 2 : 0)
    );

    // Mobile Readability (works on small screens?)
    const tooLong = titleLength > 70;
    const hasComplexWords = title.split(' ').filter(w => w.length > 12).length > 2;
    const mobileScore = Math.max(1, 10 -
      (tooLong ? 2 : 0) -
      (hasComplexWords ? 2 : 0) -
      (!hasThumbnail ? 3 : 0) -
      (titleLength > 100 ? 2 : 0)
    );

    const overall = Math.round((ctrScore + clarityScore + curiosityScore + brandScore + retentionScore + mobileScore) / 6 * 10) / 10;

    setScores({
      overall,
      dimensions: [
        { name: 'CTR Potential', score: ctrScore, desc: 'Title + thumbnail synergy' },
        { name: 'Message Clarity', score: clarityScore, desc: 'Clear value proposition' },
        { name: 'Curiosity Gap', score: curiosityScore, desc: 'Intrigue without clickbait' },
        { name: 'Brand Fit', score: brandScore, desc: 'Professional & aligned' },
        { name: 'Retention Promise', score: retentionScore, desc: 'Sets realistic expectations' },
        { name: 'Mobile Readability', score: mobileScore, desc: 'Works on small screens' }
      ],
      displayUrl,
      suggestions: generateSuggestions(ctrScore, clarityScore, curiosityScore, brandScore, retentionScore, mobileScore, title, hasThumbnail)
    });
  };

  const generateSuggestions = (ctr, clarity, curiosity, brand, retention, mobile, title, hasThumbnail) => {
    const suggestions = [];

    if (!hasThumbnail) suggestions.push('⚠️ Add a thumbnail — packaging needs both title AND visual');
    if (ctr < 6) suggestions.push('🎯 CTR: Add numbers, ask a question, or use stronger emotional triggers');
    if (clarity < 6) suggestions.push('💡 Clarity: Make the benefit more explicit — what will they learn/get/discover?');
    if (curiosity < 6) suggestions.push('🔮 Curiosity: Add a question, parenthetical aside, or hint at a surprising insight');
    if (brand < 6) suggestions.push('✨ Brand: Avoid all-caps or excessive punctuation — keep it credible');
    if (retention < 6) suggestions.push('⏱️ Retention: Include specifics (numbers, steps, duration) to set clear expectations');
    if (mobile < 6) suggestions.push('📱 Mobile: Shorten to 50-70 chars and avoid complex jargon');
    
    if (title.length > 80) suggestions.push('✂️ Title is too long — aim for 50-70 characters');
    if (title.length < 30) suggestions.push('📏 Title might be too short — add context or benefit');
    
    if (suggestions.length === 0) {
      suggestions.push('✅ Strong packaging — this combo should perform well!');
    }

    return suggestions;
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file && file.type.startsWith('image/')) {
      setThumbnailFile(file);
      setThumbnailUrl('');
    }
  };

  const resetAnalysis = () => {
    setScores(null);
    setTitle('');
    setThumbnailUrl('');
    setThumbnailFile(null);
  };

  const getScoreColor = (score) => {
    if (score >= 8) return '#4ade80';
    if (score >= 6) return '#fbbf24';
    return '#f87171';
  };

  return (
    <div style={{ marginBottom: '48px' }}>
      <h2 style={{ fontSize: '28px', fontWeight: '700', marginBottom: '12px', color: '#ffffff' }}>
        📊 Packaging Scorecard
      </h2>
      <p style={{ fontSize: '15px', color: '#9ca3af', marginBottom: '24px', lineHeight: '1.6' }}>
        Rate your title + thumbnail combo on 6 critical dimensions. Get an overall packaging score and specific improvement suggestions.
      </p>

      {!scores ? (
        <div style={{ background: '#1B1B1F', borderRadius: '8px', padding: '24px' }}>
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#ffffff', marginBottom: '8px' }}>
              Video Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter your video title..."
              style={{
                width: '100%',
                padding: '12px',
                background: '#141416',
                border: '1px solid #2a2a2e',
                borderRadius: '6px',
                color: '#ffffff',
                fontSize: '15px',
                outline: 'none'
              }}
              onFocus={(e) => e.target.style.borderColor = '#B58AF6'}
              onBlur={(e) => e.target.style.borderColor = '#2a2a2e'}
            />
            <div style={{ marginTop: '6px', fontSize: '13px', color: '#6b7280' }}>
              {title.length} characters {title.length >= 50 && title.length <= 70 && '✅ Sweet spot'}
            </div>
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#ffffff', marginBottom: '8px' }}>
              Thumbnail (Optional)
            </label>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
              <button
                onClick={() => fileInputRef.current?.click()}
                style={{
                  padding: '10px 16px',
                  background: '#2a2a2e',
                  border: '1px solid #3a3a3e',
                  borderRadius: '6px',
                  color: '#ffffff',
                  fontSize: '14px',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => e.target.style.background = '#3a3a3e'}
                onMouseLeave={(e) => e.target.style.background = '#2a2a2e'}
              >
                📁 Upload Image
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                style={{ display: 'none' }}
              />
              <div style={{ flex: 1 }}>
                <input
                  type="text"
                  value={thumbnailUrl}
                  onChange={(e) => {
                    setThumbnailUrl(e.target.value);
                    setThumbnailFile(null);
                  }}
                  placeholder="Or paste image URL..."
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    background: '#141416',
                    border: '1px solid #2a2a2e',
                    borderRadius: '6px',
                    color: '#ffffff',
                    fontSize: '14px',
                    outline: 'none'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#B58AF6'}
                  onBlur={(e) => e.target.style.borderColor = '#2a2a2e'}
                />
              </div>
            </div>
            {thumbnailFile && (
              <div style={{ marginTop: '8px', fontSize: '13px', color: '#4ade80' }}>
                ✅ {thumbnailFile.name}
              </div>
            )}
          </div>

          <button
            onClick={analyzePackaging}
            style={{
              width: '100%',
              padding: '14px',
              background: 'linear-gradient(135deg, #B58AF6 0%, #9b6fd9 100%)',
              border: 'none',
              borderRadius: '6px',
              color: '#ffffff',
              fontSize: '15px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'transform 0.2s'
            }}
            onMouseEnter={(e) => e.target.style.transform = 'scale(1.02)'}
            onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
          >
            🎯 Analyze Packaging
          </button>
        </div>
      ) : (
        <div style={{ background: '#1B1B1F', borderRadius: '8px', padding: '24px' }}>
          {/* Overall Score */}
          <div style={{ textAlign: 'center', marginBottom: '32px', paddingBottom: '24px', borderBottom: '1px solid #2a2a2e' }}>
            <div style={{ fontSize: '48px', fontWeight: '700', color: getScoreColor(scores.overall), marginBottom: '8px' }}>
              {scores.overall}
            </div>
            <div style={{ fontSize: '14px', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Overall Packaging Score
            </div>
          </div>

          {/* Preview */}
          {scores.displayUrl && (
            <div style={{ marginBottom: '32px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#ffffff', marginBottom: '12px' }}>
                Preview
              </h3>
              <div style={{ background: '#141416', borderRadius: '6px', padding: '16px' }}>
                <img 
                  src={scores.displayUrl} 
                  alt="Thumbnail preview"
                  style={{ 
                    width: '100%', 
                    maxWidth: '480px',
                    height: 'auto',
                    borderRadius: '4px',
                    marginBottom: '12px',
                    display: 'block'
                  }}
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.parentElement.innerHTML = '<div style="color: #f87171; font-size: 14px;">⚠️ Could not load thumbnail image</div>';
                  }}
                />
                <div style={{ fontSize: '15px', color: '#ffffff', lineHeight: '1.5' }}>
                  {title}
                </div>
              </div>
            </div>
          )}

          {/* Dimension Scores */}
          <div style={{ marginBottom: '32px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#ffffff', marginBottom: '16px' }}>
              Dimension Breakdown
            </h3>
            <div style={{ display: 'grid', gap: '12px' }}>
              {scores.dimensions.map((dim, idx) => (
                <div 
                  key={idx}
                  style={{
                    background: '#141416',
                    borderRadius: '6px',
                    padding: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '15px', fontWeight: '600', color: '#ffffff', marginBottom: '4px' }}>
                      {dim.name}
                    </div>
                    <div style={{ fontSize: '13px', color: '#6b7280' }}>
                      {dim.desc}
                    </div>
                  </div>
                  <div style={{
                    fontSize: '24px',
                    fontWeight: '700',
                    color: getScoreColor(dim.score),
                    minWidth: '48px',
                    textAlign: 'right'
                  }}>
                    {dim.score}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Suggestions */}
          <div style={{ marginBottom: '24px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#ffffff', marginBottom: '12px' }}>
              💡 Improvement Suggestions
            </h3>
            <div style={{ display: 'grid', gap: '8px' }}>
              {scores.suggestions.map((suggestion, idx) => (
                <div
                  key={idx}
                  style={{
                    background: suggestion.startsWith('✅') ? '#14532d' : '#141416',
                    border: `1px solid ${suggestion.startsWith('✅') ? '#166534' : '#2a2a2e'}`,
                    borderRadius: '6px',
                    padding: '12px',
                    fontSize: '14px',
                    color: suggestion.startsWith('✅') ? '#4ade80' : '#d1d5db',
                    lineHeight: '1.5'
                  }}
                >
                  {suggestion}
                </div>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              onClick={resetAnalysis}
              style={{
                flex: 1,
                padding: '12px',
                background: '#2a2a2e',
                border: '1px solid #3a3a3e',
                borderRadius: '6px',
                color: '#ffffff',
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.background = '#3a3a3e'}
              onMouseLeave={(e) => e.target.style.background = '#2a2a2e'}
            >
              ← Analyze Another
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PackagingScorecard;
