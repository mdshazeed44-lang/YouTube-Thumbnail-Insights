import React, { useState, useEffect } from 'react';

const TitlePerformanceDashboard = () => {
  const [stats, setStats] = useState(null);
  const [topPerformers, setTopPerformers] = useState([]);
  const [patterns, setPatterns] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyzePerformance();
  }, []);

  const analyzePerformance = () => {
    const saved = localStorage.getItem('titleIterationTracker');
    if (!saved) {
      setLoading(false);
      return;
    }

    const videos = JSON.parse(saved);
    if (videos.length === 0) {
      setLoading(false);
      return;
    }

    // Calculate aggregate stats
    let totalIterations = 0;
    let totalImprovedCTR = 0;
    let totalImprovedViews = 0;
    let totalDeclinedCTR = 0;
    let totalDeclinedViews = 0;
    let totalCTRChanges = 0;
    let totalViewChanges = 0;
    const allTitles = [];
    const performers = [];

    videos.forEach(video => {
      totalIterations += video.iterations.length;
      
      // Analyze each iteration vs previous
      for (let i = 1; i < video.iterations.length; i++) {
        const prev = video.iterations[i - 1];
        const curr = video.iterations[i];

        // CTR improvement tracking
        if (prev.ctr !== null && curr.ctr !== null) {
          const ctrChange = curr.ctr - prev.ctr;
          totalCTRChanges++;
          if (ctrChange > 0) totalImprovedCTR++;
          else if (ctrChange < 0) totalDeclinedCTR++;
        }

        // View improvement tracking
        if (prev.views !== null && curr.views !== null) {
          const viewChange = curr.views - prev.views;
          totalViewChanges++;
          if (viewChange > 0) totalImprovedViews++;
          else if (viewChange < 0) totalDeclinedViews++;
        }

        // Track top performers (biggest improvements)
        if (prev.ctr !== null && curr.ctr !== null) {
          const improvement = ((curr.ctr - prev.ctr) / prev.ctr) * 100;
          if (improvement > 5) { // At least 5% improvement
            performers.push({
              title: curr.title,
              improvement: improvement,
              beforeCTR: prev.ctr,
              afterCTR: curr.ctr,
              date: new Date(curr.date)
            });
          }
        }
      }

      // Collect all titles for pattern analysis
      video.iterations.forEach(iter => {
        allTitles.push({
          title: iter.title,
          ctr: iter.ctr,
          views: iter.views
        });
      });
    });

    // Sort top performers
    performers.sort((a, b) => b.improvement - a.improvement);
    setTopPerformers(performers.slice(0, 5));

    // Detect patterns in successful titles
    const detectedPatterns = detectPatterns(allTitles, performers);
    setPatterns(detectedPatterns);

    setStats({
      totalVideos: videos.length,
      totalIterations,
      avgIterationsPerVideo: (totalIterations / videos.length).toFixed(1),
      ctrSuccessRate: totalCTRChanges > 0 ? ((totalImprovedCTR / totalCTRChanges) * 100).toFixed(0) : 0,
      viewSuccessRate: totalViewChanges > 0 ? ((totalImprovedViews / totalViewChanges) * 100).toFixed(0) : 0,
      totalImprovedCTR,
      totalDeclinedCTR,
      totalImprovedViews,
      totalDeclinedViews
    });

    setLoading(false);
  };

  const detectPatterns = (allTitles, topPerformers) => {
    // Extract common patterns from top performers
    const patterns = [];
    const topTitles = topPerformers.map(p => p.title.toLowerCase());

    // Check for question marks
    const questionCount = topTitles.filter(t => t.includes('?')).length;
    if (questionCount >= topPerformers.length * 0.4) {
      patterns.push({
        pattern: 'Questions',
        frequency: `${Math.round((questionCount / topPerformers.length) * 100)}%`,
        insight: 'Your best titles often use questions to create curiosity',
        examples: topPerformers.filter(p => p.title.includes('?')).slice(0, 2).map(p => p.title)
      });
    }

    // Check for numbers
    const numberCount = topTitles.filter(t => /\d+/.test(t)).length;
    if (numberCount >= topPerformers.length * 0.4) {
      patterns.push({
        pattern: 'Specificity (Numbers)',
        frequency: `${Math.round((numberCount / topPerformers.length) * 100)}%`,
        insight: 'Concrete numbers boost your CTR',
        examples: topPerformers.filter(p => /\d+/.test(p.title)).slice(0, 2).map(p => p.title)
      });
    }

    // Check for common power words
    const powerWords = ['how', 'why', 'stop', 'never', 'always', 'secret', 'truth', 'revealed', 'exposed'];
    const powerWordMatches = {};
    
    topTitles.forEach(title => {
      powerWords.forEach(word => {
        if (title.includes(word)) {
          powerWordMatches[word] = (powerWordMatches[word] || 0) + 1;
        }
      });
    });

    Object.entries(powerWordMatches)
      .filter(([word, count]) => count >= 2)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .forEach(([word, count]) => {
        patterns.push({
          pattern: `"${word.charAt(0).toUpperCase() + word.slice(1)}" opener`,
          frequency: `${count} times`,
          insight: `This word appears in your top performers`,
          examples: topPerformers.filter(p => p.title.toLowerCase().includes(word)).slice(0, 2).map(p => p.title)
        });
      });

    // Check for parentheses (asides)
    const parenCount = topTitles.filter(t => t.includes('(')).length;
    if (parenCount >= topPerformers.length * 0.3) {
      patterns.push({
        pattern: 'Parenthetical Asides',
        frequency: `${Math.round((parenCount / topPerformers.length) * 100)}%`,
        insight: 'Adding context in parentheses works for you',
        examples: topPerformers.filter(p => p.title.includes('(')).slice(0, 2).map(p => p.title)
      });
    }

    return patterns;
  };

  const styles = {
    container: {
      fontFamily: 'Inter, system-ui, sans-serif',
      maxWidth: '1200px',
      margin: '0 auto',
      padding: '20px',
      color: '#E0E0E0'
    },
    header: {
      marginBottom: '30px'
    },
    title: {
      fontSize: '32px',
      fontWeight: '700',
      color: '#FFFFFF',
      marginBottom: '8px'
    },
    subtitle: {
      fontSize: '16px',
      color: '#888888',
      lineHeight: '1.6'
    },
    emptyState: {
      textAlign: 'center',
      padding: '60px 20px',
      background: '#1B1B1F',
      borderRadius: '12px',
      marginTop: '40px'
    },
    emptyIcon: {
      fontSize: '64px',
      marginBottom: '20px'
    },
    emptyTitle: {
      fontSize: '20px',
      fontWeight: '600',
      color: '#FFFFFF',
      marginBottom: '12px'
    },
    emptyText: {
      fontSize: '16px',
      color: '#888888',
      maxWidth: '500px',
      margin: '0 auto 20px',
      lineHeight: '1.6'
    },
    emptyHint: {
      fontSize: '14px',
      color: '#666666',
      fontStyle: 'italic'
    },
    statsGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
      gap: '20px',
      marginBottom: '40px'
    },
    statCard: {
      background: '#1B1B1F',
      borderRadius: '12px',
      padding: '24px',
      border: '1px solid #2A2A2F'
    },
    statLabel: {
      fontSize: '13px',
      color: '#888888',
      textTransform: 'uppercase',
      letterSpacing: '0.5px',
      marginBottom: '8px',
      fontWeight: '500'
    },
    statValue: {
      fontSize: '36px',
      fontWeight: '700',
      color: '#FFFFFF',
      marginBottom: '4px'
    },
    statSubtext: {
      fontSize: '13px',
      color: '#666666'
    },
    section: {
      marginBottom: '40px'
    },
    sectionTitle: {
      fontSize: '20px',
      fontWeight: '600',
      color: '#FFFFFF',
      marginBottom: '16px'
    },
    performerCard: {
      background: '#1B1B1F',
      borderRadius: '8px',
      padding: '16px',
      marginBottom: '12px',
      border: '1px solid #2A2A2F'
    },
    performerHeader: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: '8px'
    },
    performerTitle: {
      fontSize: '15px',
      color: '#FFFFFF',
      fontWeight: '500',
      lineHeight: '1.4',
      flex: 1,
      marginRight: '12px'
    },
    improvementBadge: {
      background: '#1B4332',
      color: '#40916C',
      padding: '4px 10px',
      borderRadius: '6px',
      fontSize: '13px',
      fontWeight: '600',
      whiteSpace: 'nowrap'
    },
    performerStats: {
      fontSize: '13px',
      color: '#666666',
      display: 'flex',
      gap: '16px'
    },
    patternCard: {
      background: '#1B1B1F',
      borderRadius: '8px',
      padding: '16px',
      marginBottom: '12px',
      border: '1px solid #2A2A2F'
    },
    patternHeader: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: '8px'
    },
    patternName: {
      fontSize: '15px',
      color: '#B58AF6',
      fontWeight: '600'
    },
    patternFreq: {
      fontSize: '13px',
      color: '#888888',
      fontWeight: '500'
    },
    patternInsight: {
      fontSize: '14px',
      color: '#CCCCCC',
      marginBottom: '12px',
      lineHeight: '1.5'
    },
    exampleLabel: {
      fontSize: '12px',
      color: '#666666',
      textTransform: 'uppercase',
      letterSpacing: '0.5px',
      marginBottom: '6px'
    },
    example: {
      fontSize: '13px',
      color: '#888888',
      fontStyle: 'italic',
      marginBottom: '4px',
      paddingLeft: '12px',
      borderLeft: '2px solid #2A2A2F'
    },
    successRate: (rate) => ({
      color: rate >= 60 ? '#40916C' : rate >= 40 ? '#F4A261' : '#E76F51'
    })
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.emptyState}>
          <div style={styles.emptyIcon}>📊</div>
          <div style={styles.emptyTitle}>Loading performance data...</div>
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div style={styles.container}>
        <div style={styles.header}>
          <h2 style={styles.title}>📊 Title Performance Dashboard</h2>
          <p style={styles.subtitle}>
            Aggregate insights from all your title iterations. Learn what works best for your content.
          </p>
        </div>
        <div style={styles.emptyState}>
          <div style={styles.emptyIcon}>📈</div>
          <div style={styles.emptyTitle}>No performance data yet</div>
          <p style={styles.emptyText}>
            Start tracking your titles with the Title Iteration Tracker to see aggregate stats, 
            patterns, and insights about what works best for your channel.
          </p>
          <p style={styles.emptyHint}>
            Tip: You need at least 2 iterations on a video to track improvements
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>📊 Title Performance Dashboard</h2>
        <p style={styles.subtitle}>
          Aggregate insights from {stats.totalVideos} video{stats.totalVideos !== 1 ? 's' : ''} and {stats.totalIterations} title iteration{stats.totalIterations !== 1 ? 's' : ''}
        </p>
      </div>

      {/* Stats Grid */}
      <div style={styles.statsGrid}>
        <div style={styles.statCard}>
          <div style={styles.statLabel}>Videos Tracked</div>
          <div style={styles.statValue}>{stats.totalVideos}</div>
          <div style={styles.statSubtext}>
            {stats.avgIterationsPerVideo} iterations per video avg
          </div>
        </div>

        <div style={styles.statCard}>
          <div style={styles.statLabel}>CTR Success Rate</div>
          <div style={{...styles.statValue, ...styles.successRate(parseInt(stats.ctrSuccessRate))}}>
            {stats.ctrSuccessRate}%
          </div>
          <div style={styles.statSubtext}>
            {stats.totalImprovedCTR} improved, {stats.totalDeclinedCTR} declined
          </div>
        </div>

        <div style={styles.statCard}>
          <div style={styles.statLabel}>View Success Rate</div>
          <div style={{...styles.statValue, ...styles.successRate(parseInt(stats.viewSuccessRate))}}>
            {stats.viewSuccessRate}%
          </div>
          <div style={styles.statSubtext}>
            {stats.totalImprovedViews} improved, {stats.totalDeclinedViews} declined
          </div>
        </div>

        <div style={styles.statCard}>
          <div style={styles.statLabel}>Top Performers</div>
          <div style={styles.statValue}>{topPerformers.length}</div>
          <div style={styles.statSubtext}>
            Titles with 5%+ CTR improvement
          </div>
        </div>
      </div>

      {/* Top Performers */}
      {topPerformers.length > 0 && (
        <div style={styles.section}>
          <h3 style={styles.sectionTitle}>🏆 Top Performing Iterations</h3>
          {topPerformers.map((performer, idx) => (
            <div key={idx} style={styles.performerCard}>
              <div style={styles.performerHeader}>
                <div style={styles.performerTitle}>{performer.title}</div>
                <div style={styles.improvementBadge}>
                  +{performer.improvement.toFixed(0)}%
                </div>
              </div>
              <div style={styles.performerStats}>
                <span>CTR: {performer.beforeCTR}% → {performer.afterCTR}%</span>
                <span>•</span>
                <span>{performer.date.toLocaleDateString()}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pattern Analysis */}
      {patterns.length > 0 && (
        <div style={styles.section}>
          <h3 style={styles.sectionTitle}>🎯 Patterns in Your Top Performers</h3>
          {patterns.map((pattern, idx) => (
            <div key={idx} style={styles.patternCard}>
              <div style={styles.patternHeader}>
                <div style={styles.patternName}>{pattern.pattern}</div>
                <div style={styles.patternFreq}>{pattern.frequency}</div>
              </div>
              <div style={styles.patternInsight}>{pattern.insight}</div>
              {pattern.examples && pattern.examples.length > 0 && (
                <div>
                  <div style={styles.exampleLabel}>Examples:</div>
                  {pattern.examples.map((example, exIdx) => (
                    <div key={exIdx} style={styles.example}>"{example}"</div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Insights Summary */}
      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>💡 Key Insights</h3>
        <div style={{...styles.patternCard, borderLeft: '3px solid #B58AF6'}}>
          <div style={{fontSize: '14px', color: '#CCCCCC', lineHeight: '1.7'}}>
            {stats.ctrSuccessRate >= 60 && (
              <p style={{marginBottom: '12px'}}>
                ✅ <strong>Strong iteration strategy</strong> — {stats.ctrSuccessRate}% of your title changes improved CTR. 
                You're learning what works for your audience.
              </p>
            )}
            {stats.ctrSuccessRate < 60 && stats.ctrSuccessRate >= 40 && (
              <p style={{marginBottom: '12px'}}>
                ⚠️ <strong>Mixed results</strong> — {stats.ctrSuccessRate}% success rate means you're testing, 
                but may need to lean more into proven patterns.
              </p>
            )}
            {stats.ctrSuccessRate < 40 && (
              <p style={{marginBottom: '12px'}}>
                ⚠️ <strong>Test more conservatively</strong> — {stats.ctrSuccessRate}% success rate suggests 
                your iterations aren't improving performance. Focus on proven formulas.
              </p>
            )}
            {patterns.length > 0 && (
              <p style={{marginBottom: '12px'}}>
                📊 You have {patterns.length} recurring pattern{patterns.length !== 1 ? 's' : ''} in top performers. 
                Double down on what's working.
              </p>
            )}
            {topPerformers.length > 0 && (
              <p style={{marginBottom: '0'}}>
                🎯 Your best improvement was <strong>+{topPerformers[0].improvement.toFixed(0)}%</strong> CTR. 
                Study what made that title work.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TitlePerformanceDashboard;
