import React, { useState } from 'react';

const ThumbnailABPreview = () => {
  const [thumbnailA, setThumbnailA] = useState(null);
  const [thumbnailB, setThumbnailB] = useState(null);
  const [ratingA, setRatingA] = useState(null);
  const [ratingB, setRatingB] = useState(null);
  const [showComparison, setShowComparison] = useState(false);

  const handleFileUpload = (e, side) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (side === 'A') {
          setThumbnailA(event.target.result);
          setRatingA(null);
        } else {
          setThumbnailB(event.target.result);
          setRatingB(null);
        }
        setShowComparison(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePaste = (side) => {
    navigator.clipboard.read().then(items => {
      for (const item of items) {
        for (const type of item.types) {
          if (type.startsWith('image/')) {
            item.getType(type).then(blob => {
              const reader = new FileReader();
              reader.onload = (event) => {
                if (side === 'A') {
                  setThumbnailA(event.target.result);
                  setRatingA(null);
                } else {
                  setThumbnailB(event.target.result);
                  setRatingB(null);
                }
                setShowComparison(false);
              };
              reader.readAsDataURL(blob);
            });
          }
        }
      }
    }).catch(err => {
      alert('Paste failed. Copy an image first, then click Paste.');
    });
  };

  const handleUrlInput = (side) => {
    const url = prompt(`Enter image URL for Thumbnail ${side}:`);
    if (url) {
      if (side === 'A') {
        setThumbnailA(url);
        setRatingA(null);
      } else {
        setThumbnailB(url);
        setRatingB(null);
      }
      setShowComparison(false);
    }
  };

  const handleRating = (side, rating) => {
    if (side === 'A') {
      setRatingA(rating);
    } else {
      setRatingB(rating);
    }
    
    // Show comparison automatically when both rated
    if ((side === 'A' && ratingB !== null) || (side === 'B' && ratingA !== null)) {
      setTimeout(() => setShowComparison(true), 300);
    }
  };

  const clearThumbnail = (side) => {
    if (side === 'A') {
      setThumbnailA(null);
      setRatingA(null);
    } else {
      setThumbnailB(null);
      setRatingB(null);
    }
    setShowComparison(false);
  };

  const getComparisonInsights = () => {
    if (ratingA === null || ratingB === null) return null;
    
    const diff = ratingA - ratingB;
    const winner = diff > 0 ? 'A' : diff < 0 ? 'B' : 'TIE';
    const absDiff = Math.abs(diff);
    
    let verdict = '';
    let insights = [];
    
    if (winner === 'TIE') {
      verdict = '🤝 Dead Heat';
      insights = [
        'Both thumbnails scored equally — trust your gut or run a live A/B test',
        'Consider context: which aligns better with your title and topic?',
        'When in doubt, test the bolder/riskier option first'
      ];
    } else if (absDiff === 1) {
      verdict = `${winner === 'A' ? '🥇' : '🥈'} Thumbnail ${winner} edges ahead`;
      insights = [
        'Margin is tight — both are viable options',
        'Small wins compound: go with the higher-rated one',
        'Consider running both as variants across different videos'
      ];
    } else if (absDiff === 2) {
      verdict = `${winner === 'A' ? '🥇' : '🥈'} Thumbnail ${winner} wins clearly`;
      insights = [
        'Clear preference — lead with the winner',
        'Study what makes the winner stronger: contrast? emotion? clarity?',
        'Keep the loser as a backup or variant for different topics'
      ];
    } else {
      verdict = `${winner === 'A' ? '🥇' : '🥈'} Thumbnail ${winner} dominates`;
      insights = [
        'No contest — the winner is significantly stronger',
        'Learn from the gap: what does the winner have that the loser lacks?',
        'Consider redesigning the weaker option rather than using it as-is'
      ];
    }
    
    return { winner, verdict, insights, diff: absDiff };
  };

  const comparison = showComparison ? getComparisonInsights() : null;

  return (
    <div style={{
      padding: '24px',
      background: '#1B1B1F',
      borderRadius: '2px',
      marginBottom: '16px'
    }}>
      <h3 style={{
        fontSize: '18px',
        fontWeight: '600',
        color: '#FFFFFF',
        marginBottom: '8px'
      }}>
        Thumbnail A/B Preview
      </h3>
      <p style={{
        fontSize: '14px',
        color: '#9CA3AF',
        marginBottom: '20px',
        lineHeight: '1.5'
      }}>
        Upload or paste two thumbnail options, view them at mobile size, rate each on clarity + impact, 
        then get a recommendation. Helps break decision paralysis.
      </p>

      {/* Thumbnail Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '20px',
        marginBottom: '20px'
      }}>
        {/* Thumbnail A */}
        <div>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '12px'
          }}>
            <h4 style={{
              fontSize: '14px',
              fontWeight: '600',
              color: '#B58AF6',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              Thumbnail A
            </h4>
            {thumbnailA && (
              <button
                onClick={() => clearThumbnail('A')}
                style={{
                  background: 'transparent',
                  border: '1px solid #374151',
                  borderRadius: '2px',
                  color: '#9CA3AF',
                  fontSize: '12px',
                  padding: '4px 8px',
                  cursor: 'pointer'
                }}
              >
                Clear
              </button>
            )}
          </div>

          {!thumbnailA ? (
            <div style={{
              background: '#141416',
              border: '2px dashed #374151',
              borderRadius: '2px',
              padding: '24px',
              textAlign: 'center'
            }}>
              <p style={{
                fontSize: '13px',
                color: '#6B7280',
                marginBottom: '16px'
              }}>
                No thumbnail loaded
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{
                  background: '#B58AF6',
                  color: '#FFFFFF',
                  padding: '8px 16px',
                  borderRadius: '2px',
                  fontSize: '13px',
                  fontWeight: '500',
                  cursor: 'pointer',
                  display: 'inline-block'
                }}>
                  Upload Image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, 'A')}
                    style={{ display: 'none' }}
                  />
                </label>
                <button
                  onClick={() => handlePaste('A')}
                  style={{
                    background: 'transparent',
                    border: '1px solid #4B5563',
                    color: '#D1D5DB',
                    padding: '8px 16px',
                    borderRadius: '2px',
                    fontSize: '13px',
                    fontWeight: '500',
                    cursor: 'pointer'
                  }}
                >
                  Paste from Clipboard
                </button>
                <button
                  onClick={() => handleUrlInput('A')}
                  style={{
                    background: 'transparent',
                    border: '1px solid #4B5563',
                    color: '#D1D5DB',
                    padding: '8px 16px',
                    borderRadius: '2px',
                    fontSize: '13px',
                    fontWeight: '500',
                    cursor: 'pointer'
                  }}
                >
                  Enter URL
                </button>
              </div>
            </div>
          ) : (
            <>
              <div style={{
                background: '#141416',
                padding: '12px',
                borderRadius: '2px',
                marginBottom: '12px'
              }}>
                <p style={{
                  fontSize: '11px',
                  color: '#6B7280',
                  marginBottom: '8px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Mobile Preview (375px width)
                </p>
                <img
                  src={thumbnailA}
                  alt="Thumbnail A"
                  style={{
                    width: '100%',
                    maxWidth: '375px',
                    height: 'auto',
                    borderRadius: '2px',
                    display: 'block'
                  }}
                />
              </div>

              <div>
                <p style={{
                  fontSize: '12px',
                  color: '#9CA3AF',
                  marginBottom: '8px'
                }}>
                  Rate this thumbnail (1-10):
                </p>
                <div style={{
                  display: 'flex',
                  gap: '6px',
                  flexWrap: 'wrap'
                }}>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(num => (
                    <button
                      key={num}
                      onClick={() => handleRating('A', num)}
                      style={{
                        background: ratingA === num ? '#B58AF6' : '#141416',
                        border: '1px solid #374151',
                        borderRadius: '2px',
                        color: ratingA === num ? '#FFFFFF' : '#9CA3AF',
                        fontSize: '13px',
                        fontWeight: '500',
                        padding: '8px 12px',
                        cursor: 'pointer',
                        minWidth: '40px'
                      }}
                    >
                      {num}
                    </button>
                  ))}
                </div>
                {ratingA && (
                  <p style={{
                    fontSize: '12px',
                    color: '#B58AF6',
                    marginTop: '8px'
                  }}>
                    Your rating: {ratingA}/10
                  </p>
                )}
              </div>
            </>
          )}
        </div>

        {/* Thumbnail B */}
        <div>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '12px'
          }}>
            <h4 style={{
              fontSize: '14px',
              fontWeight: '600',
              color: '#B58AF6',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              Thumbnail B
            </h4>
            {thumbnailB && (
              <button
                onClick={() => clearThumbnail('B')}
                style={{
                  background: 'transparent',
                  border: '1px solid #374151',
                  borderRadius: '2px',
                  color: '#9CA3AF',
                  fontSize: '12px',
                  padding: '4px 8px',
                  cursor: 'pointer'
                }}
              >
                Clear
              </button>
            )}
          </div>

          {!thumbnailB ? (
            <div style={{
              background: '#141416',
              border: '2px dashed #374151',
              borderRadius: '2px',
              padding: '24px',
              textAlign: 'center'
            }}>
              <p style={{
                fontSize: '13px',
                color: '#6B7280',
                marginBottom: '16px'
              }}>
                No thumbnail loaded
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{
                  background: '#B58AF6',
                  color: '#FFFFFF',
                  padding: '8px 16px',
                  borderRadius: '2px',
                  fontSize: '13px',
                  fontWeight: '500',
                  cursor: 'pointer',
                  display: 'inline-block'
                }}>
                  Upload Image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, 'B')}
                    style={{ display: 'none' }}
                  />
                </label>
                <button
                  onClick={() => handlePaste('B')}
                  style={{
                    background: 'transparent',
                    border: '1px solid #4B5563',
                    color: '#D1D5DB',
                    padding: '8px 16px',
                    borderRadius: '2px',
                    fontSize: '13px',
                    fontWeight: '500',
                    cursor: 'pointer'
                  }}
                >
                  Paste from Clipboard
                </button>
                <button
                  onClick={() => handleUrlInput('B')}
                  style={{
                    background: 'transparent',
                    border: '1px solid #4B5563',
                    color: '#D1D5DB',
                    padding: '8px 16px',
                    borderRadius: '2px',
                    fontSize: '13px',
                    fontWeight: '500',
                    cursor: 'pointer'
                  }}
                >
                  Enter URL
                </button>
              </div>
            </div>
          ) : (
            <>
              <div style={{
                background: '#141416',
                padding: '12px',
                borderRadius: '2px',
                marginBottom: '12px'
              }}>
                <p style={{
                  fontSize: '11px',
                  color: '#6B7280',
                  marginBottom: '8px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Mobile Preview (375px width)
                </p>
                <img
                  src={thumbnailB}
                  alt="Thumbnail B"
                  style={{
                    width: '100%',
                    maxWidth: '375px',
                    height: 'auto',
                    borderRadius: '2px',
                    display: 'block'
                  }}
                />
              </div>

              <div>
                <p style={{
                  fontSize: '12px',
                  color: '#9CA3AF',
                  marginBottom: '8px'
                }}>
                  Rate this thumbnail (1-10):
                </p>
                <div style={{
                  display: 'flex',
                  gap: '6px',
                  flexWrap: 'wrap'
                }}>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(num => (
                    <button
                      key={num}
                      onClick={() => handleRating('B', num)}
                      style={{
                        background: ratingB === num ? '#B58AF6' : '#141416',
                        border: '1px solid #374151',
                        borderRadius: '2px',
                        color: ratingB === num ? '#FFFFFF' : '#9CA3AF',
                        fontSize: '13px',
                        fontWeight: '500',
                        padding: '8px 12px',
                        cursor: 'pointer',
                        minWidth: '40px'
                      }}
                    >
                      {num}
                    </button>
                  ))}
                </div>
                {ratingB && (
                  <p style={{
                    fontSize: '12px',
                    color: '#B58AF6',
                    marginTop: '8px'
                  }}>
                    Your rating: {ratingB}/10
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Comparison Results */}
      {comparison && (
        <div style={{
          background: '#141416',
          border: '2px solid #B58AF6',
          borderRadius: '2px',
          padding: '20px',
          marginTop: '20px'
        }}>
          <h4 style={{
            fontSize: '16px',
            fontWeight: '600',
            color: '#B58AF6',
            marginBottom: '12px'
          }}>
            {comparison.verdict}
          </h4>
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '16px',
            marginBottom: '16px',
            paddingBottom: '16px',
            borderBottom: '1px solid #374151'
          }}>
            <div>
              <p style={{ fontSize: '13px', color: '#6B7280', marginBottom: '4px' }}>
                Thumbnail A
              </p>
              <p style={{ fontSize: '24px', fontWeight: '600', color: '#FFFFFF' }}>
                {ratingA}/10
              </p>
            </div>
            <div>
              <p style={{ fontSize: '13px', color: '#6B7280', marginBottom: '4px' }}>
                Thumbnail B
              </p>
              <p style={{ fontSize: '24px', fontWeight: '600', color: '#FFFFFF' }}>
                {ratingB}/10
              </p>
            </div>
          </div>
          <div>
            <p style={{
              fontSize: '13px',
              color: '#9CA3AF',
              marginBottom: '8px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              fontWeight: '600'
            }}>
              Insights
            </p>
            {comparison.insights.map((insight, idx) => (
              <p
                key={idx}
                style={{
                  fontSize: '14px',
                  color: '#D1D5DB',
                  marginBottom: '8px',
                  lineHeight: '1.5',
                  paddingLeft: '12px',
                  borderLeft: '2px solid #374151'
                }}
              >
                {insight}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Instructions */}
      {!thumbnailA && !thumbnailB && (
        <div style={{
          background: '#141416',
          border: '1px solid #374151',
          borderRadius: '2px',
          padding: '16px',
          marginTop: '16px'
        }}>
          <p style={{
            fontSize: '13px',
            color: '#9CA3AF',
            lineHeight: '1.5'
          }}>
            <strong style={{ color: '#D1D5DB' }}>How to use:</strong> Upload two thumbnail variations, 
            rate each honestly (clarity + emotional impact at mobile size), then get a recommendation. 
            The comparison logic factors in rating difference and provides context-aware guidance.
          </p>
        </div>
      )}
    </div>
  );
};

export default ThumbnailABPreview;
