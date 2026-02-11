/**
 * Outlier Storage — writes to existing outlier-scanner.db tables:
 *   outliers, scan_runs, channels (median_views + last_scanned_at)
 */

const { getScannerDb } = require('./outlierEngine');
const crypto = require('crypto');

function makeId() {
  return crypto.randomUUID();
}

function db() {
  const d = getScannerDb();
  if (!d) throw new Error('outlier-scanner.db not available');
  return d;
}

// ── Upsert outliers ──

function upsertOutliers(outliers, scanRunId) {
  const stmt = db().prepare(`
    INSERT INTO outliers (
      video_id, channel_id, niche_id, title, views, channel_median,
      multiplier, tier, published_at, thumbnail_url, duration_seconds,
      scan_run_id, punch_score, subscriber_snapshot
    ) VALUES (
      @video_id, @channel_id, @niche_id, @title, @views, @channel_median,
      @multiplier, @tier, @published_at, @thumbnail_url, @duration_seconds,
      @scan_run_id, @punch_score, @subscriber_snapshot
    )
    ON CONFLICT(video_id) DO UPDATE SET
      views = @views,
      channel_median = @channel_median,
      multiplier = @multiplier,
      tier = @tier,
      punch_score = @punch_score,
      subscriber_snapshot = @subscriber_snapshot,
      last_seen_at = datetime('now'),
      scan_run_id = @scan_run_id
  `);

  const run = db().transaction((items) => {
    for (const o of items) {
      // Calculate punch score if we have subscriber count
      let punchScore = null;
      let subscriberSnapshot = null;
      
      if (o.subscriber_count && o.subscriber_count > 0) {
        punchScore = o.views / o.subscriber_count;
        subscriberSnapshot = o.subscriber_count;
      }

      stmt.run({
        video_id: o.video_id,
        channel_id: o.channel_id,
        niche_id: o.niche_id || 'unknown',
        title: o.title || 'Untitled',
        views: o.views,
        channel_median: o.channel_median,
        multiplier: o.multiplier,
        tier: o.tier,
        published_at: o.published_at || null,
        thumbnail_url: o.thumbnail_url || null,
        duration_seconds: o.duration_seconds || null,
        scan_run_id: scanRunId || null,
        punch_score: punchScore,
        subscriber_snapshot: subscriberSnapshot,
      });
    }
  });

  run(outliers);
}

// ── Update channel median ──

function updateChannelMedian(channelId, median, videoCount) {
  db().prepare(`
    UPDATE channels SET
      median_views = ?,
      total_videos_scanned = ?,
      last_scanned_at = datetime('now')
    WHERE id = ?
  `).run(median, videoCount, channelId);
}

// ── Scan runs ──

function createScanRun(nicheId) {
  const id = makeId();
  db().prepare(`
    INSERT INTO scan_runs (id, niche_id, status) VALUES (?, ?, 'running')
  `).run(id, nicheId || null);
  return id;
}

function completeScanRun(runId, channelsScanned, outliersFound, newOutliers, errors) {
  db().prepare(`
    UPDATE scan_runs SET
      completed_at = datetime('now'),
      channels_scanned = ?,
      outliers_found = ?,
      new_outliers = ?,
      errors = ?,
      status = 'completed'
    WHERE id = ?
  `).run(channelsScanned, outliersFound, newOutliers, errors, runId);
}

// ── Query outliers ──

function queryOutliers({ tier, nicheId, days = 30, limit = 50, sort = 'multiplier' } = {}) {
  const since = new Date(Date.now() - days * 24 * 3600 * 1000).toISOString();

  // Build dynamic query
  const conditions = [
    '(o.published_at IS NULL OR o.published_at >= ?)',
    'c.pipeline_status = \'ready\''  // PIPELINE FILTER: Only show outliers from ready channels
  ];
  const params = [since];

  if (tier) { conditions.push('o.tier = ?'); params.push(tier); }
  if (nicheId) { conditions.push('o.niche_id = ?'); params.push(nicheId); }

  const orderMap = {
    multiplier: 'o.multiplier DESC',
    views: 'o.views DESC',
    date: 'o.published_at DESC',
    punch: 'o.punch_score DESC',
  };
  const orderBy = orderMap[sort] || 'o.multiplier DESC';

  params.push(limit);

  const sql = `
    SELECT o.*, n.label as niche_label, c.name as channel_name
    FROM outliers o
    LEFT JOIN niches n ON o.niche_id = n.id
    LEFT JOIN channels c ON o.channel_id = c.id
    WHERE ${conditions.join(' AND ')}
    ORDER BY ${orderBy}
    LIMIT ?
  `;

  return db().prepare(sql).all(...params);
}

/**
 * Get cached outliers for a specific channel.
 */
function getOutliersByChannel(channelId) {
  const sql = `
    SELECT o.*, n.label as niche_label, c.name as channel_name
    FROM outliers o
    LEFT JOIN niches n ON o.niche_id = n.id
    LEFT JOIN channels c ON o.channel_id = c.id
    WHERE o.channel_id = ?
    ORDER BY o.multiplier DESC
  `;
  return db().prepare(sql).all(channelId);
}

// ── Stats ──

function getStats() {
  const d = db();
  const totals = d.prepare(`
    SELECT
      COUNT(*) as total,
      SUM(CASE WHEN tier = 'notable' THEN 1 ELSE 0 END) as notable,
      SUM(CASE WHEN tier = 'strong' THEN 1 ELSE 0 END) as strong,
      SUM(CASE WHEN tier = 'viral' THEN 1 ELSE 0 END) as viral,
      SUM(CASE WHEN tier = 'mega-viral' THEN 1 ELSE 0 END) as mega_viral
    FROM outliers o
    JOIN channels c ON o.channel_id = c.id
    WHERE c.pipeline_status = 'ready'
  `).get();

  const channelCount = d.prepare(`
    SELECT COUNT(*) as count FROM channels WHERE is_active = 1 AND pipeline_status = 'ready'
  `).get().count;

  const topVideos = d.prepare(`
    SELECT o.*, c.name as channel_name, n.label as niche_label
    FROM outliers o
    LEFT JOIN channels c ON o.channel_id = c.id
    LEFT JOIN niches n ON o.niche_id = n.id
    WHERE c.pipeline_status = 'ready'
    ORDER BY o.multiplier DESC LIMIT 10
  `).all();

  const topNiches = d.prepare(`
    SELECT n.label as niche, COUNT(*) as count
    FROM outliers o
    JOIN niches n ON o.niche_id = n.id
    JOIN channels c ON o.channel_id = c.id
    WHERE c.pipeline_status = 'ready'
    GROUP BY o.niche_id ORDER BY count DESC LIMIT 5
  `).all();

  return { totals, channelCount, topVideos, topNiches };
}

// ── Repeat Winners with avg punch score ──

function getRepeatWinners({ minOutliers = 2, limit = 50, sort = 'multiplier' } = {}) {
  const orderMap = {
    multiplier: 'avg_multiplier DESC',
    punch: 'avg_punch_score DESC',
    count: 'outlier_count DESC',
  };
  const orderBy = orderMap[sort] || 'avg_multiplier DESC';

  const sql = `
    SELECT 
      c.id as channel_id,
      c.name as channel_name,
      c.subscriber_count,
      n.label as niche_label,
      COUNT(*) as outlier_count,
      ROUND(AVG(o.multiplier), 2) as avg_multiplier,
      ROUND(AVG(o.punch_score), 2) as avg_punch_score,
      MAX(o.multiplier) as max_multiplier,
      MAX(o.punch_score) as max_punch_score
    FROM outliers o
    JOIN channels c ON o.channel_id = c.id
    LEFT JOIN niches n ON c.niche_id = n.id
    WHERE o.tier IN ('viral', 'mega-viral', 'strong')
      AND c.pipeline_status = 'ready'
    GROUP BY c.id
    HAVING COUNT(*) >= ?
    ORDER BY ${orderBy}
    LIMIT ?
  `;

  return db().prepare(sql).all(minOutliers, limit);
}

// ── Breakout Channels (small channels punching above their weight) ──

function getBreakoutChannels({ limit = 10 } = {}) {
  const sql = `
    SELECT 
      c.id as channel_id,
      c.name as channel_name,
      c.subscriber_count,
      COUNT(*) as breakout_count,
      ROUND(AVG(o.punch_score), 2) as avg_punch_score,
      MAX(o.punch_score) as max_punch_score
    FROM outliers o
    JOIN channels c ON o.channel_id = c.id
    WHERE c.subscriber_count < 100000
      AND c.subscriber_count > 0
      AND o.punch_score > 5
      AND c.pipeline_status = 'ready'
    GROUP BY c.id
    HAVING COUNT(*) >= 2
    ORDER BY avg_punch_score DESC
    LIMIT ?
  `;

  return db().prepare(sql).all(limit);
}

module.exports = {
  upsertOutliers,
  updateChannelMedian,
  createScanRun,
  completeScanRun,
  queryOutliers,
  getOutliersByChannel,
  getStats,
  getRepeatWinners,
  getBreakoutChannels,
};
