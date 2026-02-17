import React, { useState, useEffect } from 'react'
import { useNiche } from '../../context/NicheContext'
import { useGlobalFilters } from '../../context/GlobalFiltersContext'
import { getNicheColor, getNicheStyle } from '../../utils/designHelpers'
import { useFilters, NICHE_LABELS } from '../../context/FilterContext'

const TIER_COLORS = { 
  'mega-viral': '#ff2d55', 
  viral: '#ff9500', 
  strong: '#30d158', 
  notable: '#5ac8fa' 
}

const TIER_LABELS = { 
  'mega-viral': '20x+', 
  viral: '10x+', 
  strong: '5x+', 
  notable: '3x+' 
}

const formatNumber = (n) => {
  if (!n) return '0'
  if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B'
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K'
  return String(n)
}

const StatCard = ({ title, value, color = 'var(--text-primary)', subtitle, borderColor }) => (
  <div style={{
    background: '#1B1B1F',
    border: '1px solid rgba(255,255,255,0.06)',
    borderLeft: borderColor ? `3px solid ${borderColor}` : undefined,
    borderRadius: 'var(--radius-card)',
    padding: '12px 16px',
    flex: 1,
    minWidth: 160,
  }}>
    <div style={{ fontSize: 11, color: '#5A5A64', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>
      {title}
    </div>
    <div style={{ fontSize: 48, fontWeight: 800, color, fontFamily: 'var(--font-display)', marginBottom: 0 }}>
      {value}
    </div>
    {subtitle && (
      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
        {subtitle}
      </div>
    )}
  </div>
)

const OutliersDashboard = () => {
  const { niche: globalNiche } = useNiche()
  const { recency, viewRange, appendToUrl } = useGlobalFilters()
  const { filters: globalFilters } = useFilters()
  const [stats, setStats] = useState(null)
  const [repeatWinners, setRepeatWinners] = useState([])
  const [formulas, setFormulas] = useState([])
  const [apiStats, setApiStats] = useState(null)
  const [nicheHealth, setNicheHealth] = useState([])
  const [breakoutChannels, setBreakoutChannels] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadDashboardData()
  }, [recency, viewRange])

  const loadDashboardData = async () => {
    setLoading(true)
    try {
      const effectiveDays = recency > 0 ? recency : 90
      const [statsRes, winnersRes, formulasRes, apiStatsRes, nicheHealthRes, breakoutRes] = await Promise.all([
        fetch(appendToUrl('/api/outliers/stats')).then(r => r.ok ? r.json() : null),
        fetch(appendToUrl('/api/repeat-winners?min=3&limit=10')).then(r => r.ok ? r.json() : null),
        fetch(appendToUrl(`/api/title-formulas?days=${effectiveDays}`)).then(r => r.ok ? r.json() : null),
        fetch('/api/api-stats').then(r => r.ok ? r.json() : null),
        fetch('/api/niche-health').then(r => r.ok ? r.json() : null),
        fetch('/api/breakout-channels?limit=10').then(r => r.ok ? r.json() : null),
      ])
      
      if (statsRes) setStats(statsRes)
      if (winnersRes) setRepeatWinners(winnersRes.channels || [])
      if (formulasRes) setFormulas(formulasRes.formulas || [])
      if (apiStatsRes) setApiStats(apiStatsRes)
      if (nicheHealthRes) setNicheHealth(nicheHealthRes)
      if (breakoutRes) setBreakoutChannels(breakoutRes.channels || [])
    } catch (error) {
      console.error('Failed to load dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div>
        {/* Skeleton stat cards */}
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 40 }}>
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="skeleton" style={{ height: 120, flex: 1, minWidth: 160 }} />
          ))}
        </div>
        {/* Skeleton highlights */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 20, marginBottom: 40 }}>
          <div className="skeleton" style={{ height: 200 }} />
          <div className="skeleton" style={{ height: 200 }} />
        </div>
        <p style={{ color: 'var(--text-muted)', textAlign: 'center' }}>Loading dashboard...</p>
      </div>
    )
  }

  // Apply global filters: niche filter on niche health cards
  const filteredNicheHealth = (() => {
    if (globalFilters.niche && globalFilters.niche !== 'all') {
      const nicheLabel = NICHE_LABELS[globalFilters.niche] || globalFilters.niche
      return nicheHealth.filter(n => 
        n.niche_id === globalFilters.niche || 
        n.label === nicheLabel ||
        n.label?.toLowerCase() === nicheLabel?.toLowerCase()
      )
    }
    return nicheHealth
  })()

  // Apply global filters: search + niche on breakout channels
  const filteredBreakoutChannels = (() => {
    let result = [...breakoutChannels]
    if (globalFilters.niche && globalFilters.niche !== 'all') {
      const nicheLabel = NICHE_LABELS[globalFilters.niche] || globalFilters.niche
      result = result.filter(c => 
        c.niche_id === globalFilters.niche || 
        c.niche === nicheLabel ||
        c.niche?.toLowerCase() === nicheLabel?.toLowerCase()
      )
    }
    if (globalFilters.searchQuery && globalFilters.searchQuery.trim()) {
      const q = globalFilters.searchQuery.toLowerCase().trim()
      result = result.filter(c => c.channel_name?.toLowerCase().includes(q))
    }
    if (globalFilters.channelSize && globalFilters.channelSize !== 'all') {
      const bounds = { 'under-100k': [0, 100000], '100k-500k': [100000, 500000], '500k-1m': [500000, 1000000], '1m-5m': [1000000, 5000000], '5m+': [5000000, Infinity] }
      const [min, max] = bounds[globalFilters.channelSize] || [0, Infinity]
      result = result.filter(c => {
        const subs = c.subscriber_count || 0
        return subs >= min && subs < max
      })
    }
    return result
  })()

  // Apply global filters: search on repeat winners
  const filteredRepeatWinners = (() => {
    let result = [...repeatWinners]
    if (globalFilters.searchQuery && globalFilters.searchQuery.trim()) {
      const q = globalFilters.searchQuery.toLowerCase().trim()
      result = result.filter(c => c.channel_name?.toLowerCase().includes(q))
    }
    if (globalFilters.niche && globalFilters.niche !== 'all') {
      const nicheLabel = NICHE_LABELS[globalFilters.niche] || globalFilters.niche
      result = result.filter(c => 
        c.niche === nicheLabel || c.niche === globalFilters.niche ||
        c.niche?.toLowerCase() === nicheLabel?.toLowerCase()
      )
    }
    return result
  })()

  // Find top formula and channel
  const topFormula = formulas.length > 0 
    ? formulas.reduce((max, f) => f.niches.length > max.niches.length ? f : max, formulas[0])
    : null
  
  const topChannel = filteredRepeatWinners.length > 0
    ? filteredRepeatWinners.reduce((max, c) => c.avg_multiplier > max.avg_multiplier ? c : max, filteredRepeatWinners[0])
    : null

  // Calculate niche breakdown
  const nicheBreakdown = stats?.top_niches || []

  return (
    <div>
      {/* Top Stats */}
      <div className="stagger" style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 32 }}>
        <StatCard 
          title="Total Outliers" 
          value={formatNumber(stats?.total || 0)} 
          color="var(--text-primary)"
          borderColor="var(--accent)"
        />
        <StatCard 
          title="Channels Scanned" 
          value={stats?.channelCount || 0} 
          color="var(--text-primary)"
          borderColor="var(--secondary)"
        />
        <StatCard 
          title="API Calls Today" 
          value={apiStats?.api_calls_today || 0} 
          color="var(--text-primary)"
          subtitle={`${apiStats?.cache_hit_rate || 0}% cache hit rate`}
          borderColor="var(--success)"
        />
        <StatCard 
          title="Mega-Viral" 
          value={stats?.tiers['mega-viral'] || 0} 
          color={TIER_COLORS['mega-viral']}
          borderColor={TIER_COLORS['mega-viral']}
        />
        <StatCard 
          title="Viral" 
          value={stats?.tiers.viral || 0} 
          color={TIER_COLORS.viral}
          borderColor={TIER_COLORS.viral}
        />
        <StatCard 
          title="Strong" 
          value={stats?.tiers.strong || 0} 
          color={TIER_COLORS.strong}
          borderColor={TIER_COLORS.strong}
        />
      </div>

      {/* Highlights Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 12, /* was 16px */ marginBottom: 24 /* was 32px */ }}>
        {/* Top Formula */}
        {topFormula && (
          <div style={{
            background: '#1B1B1F',
            border: '1px solid rgba(234, 179, 8, 0.2)',
            borderRadius: 'var(--radius-lg)',
            padding: 16,
            boxShadow: topFormula.niches.length >= 5 ? 'var(--shadow-glow-gold)' : undefined,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <span style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>Top Formula</span>
              {topFormula.niches.length >= 5 && (
                <span style={{ fontSize: 11, background: 'var(--accent-subtle)', color: 'var(--accent)', padding: '2px 8px', borderRadius: 'var(--radius-badge)', fontWeight: 600 }}>
                  Cross-Niche
                </span>
              )}
            </div>
            <div style={{ 
              fontSize: 18, 
              fontWeight: 700, 
              color: 'var(--text-primary)', 
              marginBottom: 12,
              fontFamily: 'var(--font-display)',
            }}>
              {topFormula.formula_template}
            </div>
            <div style={{ display: 'flex', gap: 12, fontSize: 12, color: 'var(--text-secondary)', marginBottom: 12 }}>
              <span><span style={{ color: 'var(--text-muted)' }}>Channels:</span> <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{topFormula.channel_count}</span></span>
              <span><span style={{ color: 'var(--text-muted)' }}>Videos:</span> <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{topFormula.video_count}</span></span>
              <span><span style={{ color: 'var(--text-muted)' }}>Avg:</span> <span style={{ color: 'var(--success)', fontWeight: 700 }}>{topFormula.avg_multiplier}×</span></span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {topFormula.niches.slice(0, 8).map(niche => (
                <span key={niche} style={getNicheStyle(niche)}>
                  {niche}
                </span>
              ))}
              {topFormula.niches.length > 8 && (
                <span style={{ fontSize: 11, color: 'var(--text-muted)', padding: '4px 8px' }}>
                  +{topFormula.niches.length - 8} more
                </span>
              )}
            </div>
          </div>
        )}

        {/* Top Channel */}
        {topChannel && (
          <div style={{
            background: '#1B1B1F',
            border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: 'var(--radius-lg)',
            padding: 16,
          }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 12 }}>
              Top Performer
            </div>
            <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>
              {topChannel.channel_name}
            </div>
            <div style={{ marginBottom: 12 }}>
              <span style={getNicheStyle(topChannel.niche)}>
                {topChannel.niche}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 16, fontSize: 13, color: 'var(--text-secondary)' }}>
              <div>
                <div style={{ color: 'var(--text-muted)', fontSize: 11, textTransform: 'uppercase' }}>Outliers</div>
                <div style={{ color: 'var(--text-primary)', fontSize: 24, fontWeight: 700 }}>{topChannel.outlier_count}</div>
              </div>
              <div>
                <div style={{ color: 'var(--text-muted)', fontSize: 11, textTransform: 'uppercase' }}>Avg Multiplier</div>
                <div style={{ color: 'var(--success)', fontSize: 24, fontWeight: 700 }}>{topChannel.avg_multiplier}×</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Niche Health Overview */}
      {filteredNicheHealth.length > 0 && (
        <div style={{ marginBottom: 24 /* was 32px */ }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>
            🌐 Niche Health Overview
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', /* was 280px */ gap: 12 /* was 16px */ }}>
            {(() => {
              // Sort: user's niche first, then by outlier count desc
              const sorted = [...filteredNicheHealth].sort((a, b) => {
                const aIsUser = globalNiche && a.label.toLowerCase() === globalNiche.toLowerCase();
                const bIsUser = globalNiche && b.label.toLowerCase() === globalNiche.toLowerCase();
                if (aIsUser && !bIsUser) return -1;
                if (!aIsUser && bIsUser) return 1;
                return b.total_outliers - a.total_outliers;
              });
              
              return sorted.map(niche => {
                const isUserNiche = globalNiche && niche.label.toLowerCase() === globalNiche.toLowerCase();
                const formatDate = (dateStr) => {
                  if (!dateStr) return 'Never';
                  const date = new Date(dateStr);
                  const now = Date.now();
                  const diff = now - date.getTime();
                  const hours = Math.floor(diff / (1000 * 60 * 60));
                  if (hours < 24) return `${hours}h ago`;
                  const days = Math.floor(hours / 24);
                  return `${days}d ago`;
                };

                return (
                  <div
                    key={niche.niche_id}
                    style={{
                      background: isUserNiche ? 'var(--accent-subtle)' : '#1B1B1F',
                      border: isUserNiche ? '2px solid var(--accent)' : '1px solid rgba(255,255,255,0.06)',
                      borderRadius: 'var(--radius-lg)',
                      padding: '12px 16px',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                      <h3 style={{
                        fontSize: 16,
                        fontWeight: 700,
                        color: getNicheColor(niche.label),
                        margin: 0,
                      }}>
                        {niche.label}
                      </h3>
                      {isUserNiche && (
                        <span style={{
                          fontSize: 10,
                          padding: '3px 8px',
                          borderRadius: 'var(--radius-badge)',
                          background: 'var(--accent-subtle)',
                          color: 'var(--accent)',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                        }}>
                          Your Niche
                        </span>
                      )}
                    </div>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                        <span style={{ color: 'var(--text-muted)' }}>Channels:</span>
                        <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{niche.channels_monitored}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                        <span style={{ color: 'var(--text-muted)' }}>Outliers:</span>
                        <span style={{ color: 'var(--success)', fontWeight: 700 }}>{niche.total_outliers}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                        <span style={{ color: 'var(--text-muted)' }}>Avg Multiplier:</span>
                        <span style={{ color: 'var(--accent)', fontWeight: 700 }}>{niche.avg_multiplier}×</span>
                      </div>
                    </div>

                    {niche.top_formula && (
                      <div style={{
                        background: 'var(--bg-primary)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-badge)',
                        padding: 10,
                        marginBottom: 8,
                      }}>
                        <div style={{ fontSize: 11, color: '#5A5A64', marginBottom: 4 }}>Top Formula:</div>
                        <div style={{
                          fontSize: 11,
                          fontWeight: 600,
                          color: 'var(--text-primary)',
                          fontFamily: "'JetBrains Mono', monospace",
                          lineHeight: 1.4,
                          marginBottom: 4,
                        }}>
                          {niche.top_formula}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--success)', fontWeight: 700 }}>
                          {niche.top_formula_multiplier}× avg
                        </div>
                      </div>
                    )}

                    <div style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'right' }}>
                      Last scanned: {formatDate(niche.last_scanned)}
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        </div>
      )}

      {/* Breakout Channels */}
      {filteredBreakoutChannels.length > 0 && (
        <div style={{
          background: '#1B1B1F',
          border: '1px solid rgba(255,255,255,0.06)',
          borderLeft: '3px solid var(--danger)',
          borderRadius: 'var(--radius-card)',
          padding: 16,
          marginBottom: 24,
        }}>
          <div style={{ marginBottom: 16 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>
              🥊 Breakout Channels
            </h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              These small channels (&lt;100K subs) consistently punch above their weight — study their titles
            </p>
          </div>
          <div style={{ display: 'grid', gap: 12 }}>
            {filteredBreakoutChannels.map((channel, i) => (
              <div key={channel.channel_id} style={{
                background: 'var(--bg-primary)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-badge)',
                padding: 12, /* was 16px */
                display: 'flex',
                alignItems: 'center',
                gap: 16,
              }}>
                <div style={{
                  fontSize: 20,
                  fontWeight: 700,
                  color: i === 0 ? 'var(--accent)' : i === 1 ? 'var(--text-secondary)' : i === 2 ? '#cd7f32' : '#AAAAAA',
                  minWidth: 32,
                }}>
                  #{i + 1}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
                    {channel.channel_name}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {formatNumber(channel.subscriber_count)} subscribers
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{
                    fontSize: 24,
                    fontWeight: 700,
                    background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    marginBottom: 4,
                  }}>
                    {channel.avg_punch_score}×
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {channel.breakout_count} breakout video{channel.breakout_count !== 1 ? 's' : ''}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Niche Breakdown */}
      {nicheBreakdown.length > 0 && (
        <div style={{
          background: '#1B1B1F',
          border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: 'var(--radius-lg)',
          padding: 16,
          marginBottom: 24,
        }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>
            Outliers by Niche
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
            {nicheBreakdown.map(niche => (
              <div key={niche.niche} style={{
                background: 'var(--bg-primary)',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: 'var(--radius-badge)',
                padding: 12,
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: getNicheColor(niche.niche),
                  }}>
                    {niche.niche}
                  </span>
                  <span style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>
                    {niche.count}
                  </span>
                </div>
                <div style={{
                  height: 4,
                  background: 'var(--bg-elevated)',
                  borderRadius: 2,
                  overflow: 'hidden',
                }}>
                  <div style={{
                    height: '100%',
                    background: getNicheColor(niche.niche),
                    width: `${Math.min(100, (niche.count / stats.total) * 100 * 10)}%`,
                    transition: 'width 0.3s ease',
                  }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Last Scanned */}
      <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: 12, marginTop: 32 }}>
        Last scanned: {new Date().toLocaleString()}
      </div>

      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}
      </style>
    </div>
  )
}

export default OutliersDashboard
