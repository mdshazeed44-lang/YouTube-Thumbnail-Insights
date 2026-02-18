import { useState } from 'react';

/**
 * TopicIdeaGenerator — Discover proven topic angles based on scanner database
 * 
 * Input: Broad category/niche
 * Output: Topic clusters with performance metrics and example titles
 * Data source: Outliers table in scanner database
 */
export default function TopicIdeaGenerator() {
  const [selectedNiche, setSelectedNiche] = useState('');
  const [loading, setLoading] = useState(false);
  const [topics, setTopics] = useState([]);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);
  
  // Drill-down modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTopic, setModalTopic] = useState(null);
  const [modalTitles, setModalTitles] = useState([]);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState(null);
  const [sortBy, setSortBy] = useState('multiplier'); // multiplier | views | date
  const [sortDesc, setSortDesc] = useState(true);
  const [minMultiplier, setMinMultiplier] = useState(0);

  const niches = [
    'AI & Tech',
    'Investing & Finance',
    'Business & Entrepreneurship',
    'Health & Fitness',
    'Personal Development',
    'Education & Learning',
    'Gaming',
    'Marketing & Creator Economy',
    'Motivation & Inspiration',
    'Science & Technology',
    'Travel & Adventure',
    'Food & Cooking',
    'Automotive'
  ];

  const fetchTopics = async (niche) => {
    if (!niche) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const res = await fetch(`/api/scanner/topic-ideas?niche=${encodeURIComponent(niche)}`);
      if (!res.ok) {
        throw new Error(`API error: ${res.status}`);
      }
      
      const data = await res.json();
      setTopics(data.topics || []);
      setStats({
        totalOutliers: data.totalOutliers,
        topicsFound: data.topics?.length || 0
      });
    } catch (err) {
      console.error('Topic fetch error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchTopicDetails = async (topic, niche) => {
    setModalLoading(true);
    setModalError(null);
    
    try {
      const res = await fetch(`/api/scanner/topic-details?niche=${encodeURIComponent(niche)}&topic=${encodeURIComponent(topic)}`);
      if (!res.ok) {
        throw new Error(`API error: ${res.status}`);
      }
      
      const data = await res.json();
      setModalTitles(data.titles || []);
    } catch (err) {
      console.error('Topic details fetch error:', err);
      setModalError(err.message);
    } finally {
      setModalLoading(false);
    }
  };

  const handleNicheChange = (niche) => {
    setSelectedNiche(niche);
    fetchTopics(niche);
  };

  const openModal = (topic) => {
    setModalTopic(topic);
    setModalOpen(true);
    setSortBy('multiplier');
    setSortDesc(true);
    setMinMultiplier(0);
    fetchTopicDetails(topic.topic, selectedNiche);
  };

  const closeModal = () => {
    setModalOpen(false);
    setModalTopic(null);
    setModalTitles([]);
    setModalError(null);
  };

  const getScoreColor = (score) => {
    if (score >= 15) return '#4ade80'; // green
    if (score >= 10) return '#fbbf24'; // yellow
    return '#f87171'; // red
  };

  const copyTopic = (topic, e) => {
    e.stopPropagation(); // Prevent modal from opening
    navigator.clipboard.writeText(topic);
  };

  const copyTitle = (title, e) => {
    e.stopPropagation();
    navigator.clipboard.writeText(title);
  };

  // Filter and sort modal titles
  const getFilteredAndSortedTitles = () => {
    let filtered = modalTitles.filter(t => t.multiplier >= minMultiplier);
    
    filtered.sort((a, b) => {
      let aVal, bVal;
      
      if (sortBy === 'multiplier') {
        aVal = a.multiplier;
        bVal = b.multiplier;
      } else if (sortBy === 'views') {
        aVal = a.views;
        bVal = b.views;
      } else if (sortBy === 'date') {
        aVal = new Date(a.published_at).getTime();
        bVal = new Date(b.published_at).getTime();
      }
      
      return sortDesc ? bVal - aVal : aVal - bVal;
    });
    
    return filtered;
  };

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays < 30) return `${diffDays}d ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)}mo ago`;
    return `${Math.floor(diffDays / 365)}y ago`;
  };

  return (
    <div style={{
      background: '#1B1B1F',
      borderRadius: '8px',
      padding: '32px',
      marginBottom: '24px'
    }}>
      {/* Header */}
      <div style={{ marginBottom: '24px' }}>
        <h2 style={{
          fontSize: '24px',
          fontWeight: '700',
          color: '#fff',
          marginBottom: '8px',
          fontFamily: '"Bebas Neue", sans-serif',
          letterSpacing: '0.5px'
        }}>
          💡 Topic Idea Generator
        </h2>
        <p style={{
          color: '#999',
          fontSize: '15px',
          lineHeight: '1.6'
        }}>
          Discover proven topic angles based on what's already working in your niche. 
          Analyzed from {stats ? stats.totalOutliers.toLocaleString() : '1,000s of'} viral videos in the scanner database.
        </p>
      </div>

      {/* Niche Selector */}
      <div style={{ marginBottom: '24px' }}>
        <label style={{
          display: 'block',
          color: '#ccc',
          fontSize: '14px',
          fontWeight: '600',
          marginBottom: '12px'
        }}>
          Select Your Niche
        </label>
        <select
          value={selectedNiche}
          onChange={(e) => handleNicheChange(e.target.value)}
          style={{
            width: '100%',
            maxWidth: '400px',
            padding: '12px 16px',
            background: '#141416',
            border: '1px solid #2a2a2e',
            borderRadius: '6px',
            color: '#fff',
            fontSize: '15px',
            cursor: 'pointer',
            outline: 'none'
          }}
        >
          <option value="">Choose a niche...</option>
          {niches.map(niche => (
            <option key={niche} value={niche}>{niche}</option>
          ))}
        </select>
      </div>

      {/* Stats Bar */}
      {stats && !loading && (
        <div style={{
          display: 'flex',
          gap: '16px',
          marginBottom: '24px',
          padding: '16px',
          background: '#141416',
          borderRadius: '6px',
          border: '1px solid #2a2a2e'
        }}>
          <div>
            <div style={{ color: '#999', fontSize: '13px', marginBottom: '4px' }}>
              Topics Found
            </div>
            <div style={{ color: '#B58AF6', fontSize: '20px', fontWeight: '700' }}>
              {stats.topicsFound}
            </div>
          </div>
          <div style={{
            width: '1px',
            background: '#2a2a2e'
          }}></div>
          <div>
            <div style={{ color: '#999', fontSize: '13px', marginBottom: '4px' }}>
              Viral Videos Analyzed
            </div>
            <div style={{ color: '#4ade80', fontSize: '20px', fontWeight: '700' }}>
              {stats.totalOutliers}
            </div>
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div style={{
          textAlign: 'center',
          padding: '48px',
          color: '#999'
        }}>
          <div style={{
            display: 'inline-block',
            width: '32px',
            height: '32px',
            border: '3px solid #2a2a2e',
            borderTop: '3px solid #B58AF6',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            marginBottom: '16px'
          }}></div>
          <div>Analyzing {selectedNiche} viral videos...</div>
          <style>{`
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          `}</style>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div style={{
          padding: '16px',
          background: 'rgba(248, 113, 113, 0.1)',
          border: '1px solid rgba(248, 113, 113, 0.3)',
          borderRadius: '6px',
          color: '#f87171',
          fontSize: '14px'
        }}>
          Error loading topics: {error}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && selectedNiche && topics.length === 0 && (
        <div style={{
          textAlign: 'center',
          padding: '48px',
          color: '#999'
        }}>
          No topics found for {selectedNiche}. The database might need more videos from this niche.
        </div>
      )}

      {/* Topics Grid */}
      {!loading && topics.length > 0 && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: '16px'
        }}>
          {topics.map((topic, idx) => (
            <div
              key={idx}
              style={{
                background: '#141416',
                border: '1px solid #2a2a2e',
                borderRadius: '6px',
                padding: '20px',
                transition: 'all 0.2s',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = '#B58AF6';
                e.currentTarget.style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = '#2a2a2e';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
              onClick={() => openModal(topic)}
            >
              {/* Topic Title & Score */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                marginBottom: '12px'
              }}>
                <div style={{
                  fontSize: '17px',
                  fontWeight: '600',
                  color: '#fff',
                  flex: 1,
                  lineHeight: '1.3'
                }}>
                  {topic.topic}
                </div>
                <div style={{
                  fontSize: '20px',
                  fontWeight: '700',
                  color: getScoreColor(topic.score),
                  marginLeft: '12px'
                }}>
                  {topic.score}
                </div>
              </div>

              {/* Metrics Row */}
              <div style={{
                display: 'flex',
                gap: '16px',
                marginBottom: '12px',
                fontSize: '13px'
              }}>
                <div>
                  <span style={{ color: '#999' }}>Occurrences:</span>{' '}
                  <span style={{ color: '#fff', fontWeight: '600' }}>{topic.occurrences}</span>
                </div>
                <div>
                  <span style={{ color: '#999' }}>Avg Multi:</span>{' '}
                  <span style={{ color: '#4ade80', fontWeight: '600' }}>{topic.avgMultiplier}×</span>
                </div>
                <div>
                  <span style={{ color: '#999' }}>Max:</span>{' '}
                  <span style={{ color: '#fbbf24', fontWeight: '600' }}>{topic.maxMultiplier}×</span>
                </div>
              </div>

              {/* Example Titles */}
              <div style={{
                borderTop: '1px solid #2a2a2e',
                paddingTop: '12px',
                marginTop: '12px'
              }}>
                <div style={{
                  fontSize: '12px',
                  color: '#999',
                  marginBottom: '8px',
                  fontWeight: '600'
                }}>
                  EXAMPLE TITLES:
                </div>
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px'
                }}>
                  {topic.exampleTitles.map((title, i) => (
                    <div
                      key={i}
                      style={{
                        fontSize: '13px',
                        color: '#ccc',
                        lineHeight: '1.4',
                        paddingLeft: '12px',
                        borderLeft: '2px solid #2a2a2e'
                      }}
                    >
                      {title}
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{
                marginTop: '16px',
                display: 'flex',
                gap: '8px'
              }}>
                <button
                  onClick={(e) => copyTopic(topic.topic, e)}
                  style={{
                    flex: 1,
                    padding: '8px',
                    background: 'rgba(181, 138, 246, 0.1)',
                    border: '1px solid rgba(181, 138, 246, 0.3)',
                    borderRadius: '4px',
                    color: '#B58AF6',
                    fontSize: '12px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(181, 138, 246, 0.2)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(181, 138, 246, 0.1)';
                  }}
                >
                  📋 Copy Topic
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    openModal(topic);
                  }}
                  style={{
                    flex: 1,
                    padding: '8px',
                    background: 'rgba(74, 222, 128, 0.1)',
                    border: '1px solid rgba(74, 222, 128, 0.3)',
                    borderRadius: '4px',
                    color: '#4ade80',
                    fontSize: '12px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(74, 222, 128, 0.2)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(74, 222, 128, 0.1)';
                  }}
                >
                  🔍 View All Titles
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Usage Tip */}
      {!loading && topics.length > 0 && (
        <div style={{
          marginTop: '24px',
          padding: '16px',
          background: 'rgba(181, 138, 246, 0.1)',
          border: '1px solid rgba(181, 138, 246, 0.3)',
          borderRadius: '6px',
          fontSize: '14px',
          color: '#B58AF6'
        }}>
          <strong>💡 Usage Tip:</strong> These topics represent proven winning angles in {selectedNiche}. 
          Click "View All Titles" to see every example and analyze patterns, or "Copy Topic" to use in the Pattern-to-Title Generator 
          or Formula Worksheet.
        </div>
      )}

      {/* Topic Details Modal */}
      {modalOpen && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.85)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px'
          }}
          onClick={closeModal}
        >
          <div
            style={{
              background: '#1B1B1F',
              borderRadius: '8px',
              width: '100%',
              maxWidth: '900px',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              border: '1px solid #2a2a2e'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div style={{
              padding: '24px',
              borderBottom: '1px solid #2a2a2e',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start'
            }}>
              <div style={{ flex: 1 }}>
                <h3 style={{
                  fontSize: '22px',
                  fontWeight: '700',
                  color: '#fff',
                  marginBottom: '8px',
                  fontFamily: '"Bebas Neue", sans-serif'
                }}>
                  🔍 {modalTopic?.topic}
                </h3>
                {!modalLoading && modalTitles.length > 0 && (
                  <div style={{
                    display: 'flex',
                    gap: '16px',
                    fontSize: '14px',
                    color: '#999'
                  }}>
                    <div>
                      <span style={{ fontWeight: '600', color: '#fff' }}>
                        {getFilteredAndSortedTitles().length}
                      </span> titles
                    </div>
                    <div>
                      Avg: <span style={{ fontWeight: '600', color: '#4ade80' }}>
                        {modalTopic?.avgMultiplier}×
                      </span>
                    </div>
                    <div>
                      Max: <span style={{ fontWeight: '600', color: '#fbbf24' }}>
                        {modalTopic?.maxMultiplier}×
                      </span>
                    </div>
                  </div>
                )}
              </div>
              <button
                onClick={closeModal}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#999',
                  fontSize: '24px',
                  cursor: 'pointer',
                  padding: '0',
                  marginLeft: '16px',
                  lineHeight: '1'
                }}
              >
                ×
              </button>
            </div>

            {/* Filters & Sorting */}
            {!modalLoading && modalTitles.length > 0 && (
              <div style={{
                padding: '16px 24px',
                background: '#141416',
                borderBottom: '1px solid #2a2a2e',
                display: 'flex',
                gap: '16px',
                flexWrap: 'wrap',
                alignItems: 'center'
              }}>
                {/* Sort By */}
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <span style={{ fontSize: '13px', color: '#999', fontWeight: '600' }}>
                    Sort:
                  </span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    style={{
                      padding: '6px 12px',
                      background: '#1B1B1F',
                      border: '1px solid #2a2a2e',
                      borderRadius: '4px',
                      color: '#fff',
                      fontSize: '13px',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="multiplier">Multiplier</option>
                    <option value="views">Views</option>
                    <option value="date">Date</option>
                  </select>
                  <button
                    onClick={() => setSortDesc(!sortDesc)}
                    style={{
                      padding: '6px 12px',
                      background: '#1B1B1F',
                      border: '1px solid #2a2a2e',
                      borderRadius: '4px',
                      color: '#B58AF6',
                      fontSize: '13px',
                      cursor: 'pointer'
                    }}
                  >
                    {sortDesc ? '↓' : '↑'}
                  </button>
                </div>

                {/* Min Multiplier Filter */}
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <span style={{ fontSize: '13px', color: '#999', fontWeight: '600' }}>
                    Min Multi:
                  </span>
                  <select
                    value={minMultiplier}
                    onChange={(e) => setMinMultiplier(Number(e.target.value))}
                    style={{
                      padding: '6px 12px',
                      background: '#1B1B1F',
                      border: '1px solid #2a2a2e',
                      borderRadius: '4px',
                      color: '#fff',
                      fontSize: '13px',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="0">All</option>
                    <option value="3">3× (Notable)</option>
                    <option value="5">5× (Strong)</option>
                    <option value="10">10× (Viral)</option>
                    <option value="20">20× (Mega)</option>
                  </select>
                </div>

                <div style={{ marginLeft: 'auto', fontSize: '13px', color: '#999' }}>
                  Showing {getFilteredAndSortedTitles().length} of {modalTitles.length}
                </div>
              </div>
            )}

            {/* Modal Body */}
            <div style={{
              flex: 1,
              overflowY: 'auto',
              padding: '24px'
            }}>
              {modalLoading && (
                <div style={{
                  textAlign: 'center',
                  padding: '48px',
                  color: '#999'
                }}>
                  <div style={{
                    display: 'inline-block',
                    width: '32px',
                    height: '32px',
                    border: '3px solid #2a2a2e',
                    borderTop: '3px solid #B58AF6',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite',
                    marginBottom: '16px'
                  }}></div>
                  <div>Loading all titles...</div>
                </div>
              )}

              {modalError && (
                <div style={{
                  padding: '16px',
                  background: 'rgba(248, 113, 113, 0.1)',
                  border: '1px solid rgba(248, 113, 113, 0.3)',
                  borderRadius: '6px',
                  color: '#f87171',
                  fontSize: '14px'
                }}>
                  Error loading titles: {modalError}
                </div>
              )}

              {!modalLoading && !modalError && modalTitles.length === 0 && (
                <div style={{
                  textAlign: 'center',
                  padding: '48px',
                  color: '#999'
                }}>
                  No titles found for this topic.
                </div>
              )}

              {!modalLoading && getFilteredAndSortedTitles().length === 0 && modalTitles.length > 0 && (
                <div style={{
                  textAlign: 'center',
                  padding: '48px',
                  color: '#999'
                }}>
                  No titles match the current filters. Try adjusting the minimum multiplier.
                </div>
              )}

              {/* Titles List */}
              {!modalLoading && getFilteredAndSortedTitles().length > 0 && (
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}>
                  {getFilteredAndSortedTitles().map((title, idx) => (
                    <div
                      key={idx}
                      style={{
                        background: '#141416',
                        border: '1px solid #2a2a2e',
                        borderRadius: '6px',
                        padding: '16px',
                        transition: 'all 0.2s',
                        cursor: 'pointer'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = '#B58AF6';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = '#2a2a2e';
                      }}
                      onClick={(e) => copyTitle(title.title, e)}
                    >
                      {/* Title */}
                      <div style={{
                        fontSize: '15px',
                        color: '#fff',
                        marginBottom: '12px',
                        lineHeight: '1.4',
                        fontWeight: '500'
                      }}>
                        {title.title}
                      </div>

                      {/* Metrics Row */}
                      <div style={{
                        display: 'flex',
                        gap: '16px',
                        fontSize: '13px',
                        flexWrap: 'wrap'
                      }}>
                        <div>
                          <span style={{ color: '#999' }}>Channel:</span>{' '}
                          <span style={{ color: '#ccc' }}>{title.channel_name}</span>
                        </div>
                        <div>
                          <span style={{ color: '#999' }}>Views:</span>{' '}
                          <span style={{ color: '#fff', fontWeight: '600' }}>
                            {(title.views / 1000000).toFixed(1)}M
                          </span>
                        </div>
                        <div>
                          <span style={{ color: '#999' }}>Multi:</span>{' '}
                          <span style={{
                            color: title.multiplier >= 10 ? '#4ade80' : title.multiplier >= 5 ? '#fbbf24' : '#f87171',
                            fontWeight: '700'
                          }}>
                            {title.multiplier.toFixed(1)}×
                          </span>
                        </div>
                        <div>
                          <span style={{ color: '#999' }}>Posted:</span>{' '}
                          <span style={{ color: '#ccc' }}>{formatDate(title.published_at)}</span>
                        </div>
                      </div>

                      {/* Copy Hint */}
                      <div style={{
                        marginTop: '8px',
                        fontSize: '11px',
                        color: '#666',
                        fontStyle: 'italic'
                      }}>
                        Click to copy title
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
