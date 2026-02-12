const express = require('express');
const Database = require('better-sqlite3');
const path = require('path');
const router = express.Router();
const DB_PATH = path.join(__dirname, '..', 'data', 'outlier-scanner.db');
function getDb() { return new Database(DB_PATH, { readonly: true }); }

router.get('/discovered', (req, res) => {
  const db = getDb();
  try {
    const sortBy = req.query.sort_by || 'score';
    const niche = req.query.niche;
    const confidence = req.query.confidence;
    const limit = Math.min(parseInt(req.query.limit) || 50, 200);
    const validSorts = { score: 'score', multiplier: 'avg_multiplier', punch_score: 'avg_punch_score', title_count: 'title_count' };
    const orderCol = validSorts[sortBy] || 'score';
    let rows = db.prepare('SELECT * FROM discovered_patterns ORDER BY ' + orderCol + ' DESC').all();
    rows = rows.map(r => ({ ...r, niche_ids: JSON.parse(r.niche_ids || '[]'), examples: JSON.parse(r.example_titles || '[]'), boolean_signals: JSON.parse(r.boolean_signals || '{}') }));
    if (niche) rows = rows.filter(r => r.niche_ids.includes(niche));
    if (confidence) rows = rows.filter(r => r.confidence === confidence);
    const total = rows.length;
    rows = rows.slice(0, limit);
    rows.forEach(r => { delete r.example_titles; delete r.example_video_ids; });
    const totalOutliers = db.prepare("SELECT COUNT(*) as c FROM outliers WHERE lang='en'").get().c;
    const matched = db.prepare('SELECT SUM(title_count) as c FROM discovered_patterns').get().c || 0;
    const matchRate = ((Math.min(matched, totalOutliers) / totalOutliers) * 100).toFixed(1) + '%';
    res.json({ patterns: rows, total, match_rate: matchRate });
  } catch (err) { res.status(500).json({ error: err.message }); }
  finally { db.close(); }
});

router.get('/signals', (req, res) => {
  const db = getDb();
  try {
    const signals = db.prepare('SELECT * FROM pattern_signals ORDER BY ABS(multiplier_lift) DESC').all();
    res.json({ signals });
  } catch (err) { res.status(500).json({ error: err.message }); }
  finally { db.close(); }
});

router.get('/gaps/:nicheId', (req, res) => {
  const db = getDb();
  try {
    const nicheId = req.params.nicheId;
    let rows = db.prepare('SELECT * FROM discovered_patterns WHERE niche_count >= 3 AND title_count >= 5 ORDER BY score DESC').all();
    const gaps = rows.map(r => ({ ...r, niche_ids: JSON.parse(r.niche_ids || '[]') })).filter(r => !r.niche_ids.includes(nicheId)).slice(0, 20).map(r => ({ label: r.label, score: r.score, avg_multiplier: r.avg_multiplier, avg_punch_score: r.avg_punch_score, title_count: r.title_count, niche_count: r.niche_count, proven_in: r.niche_ids }));
    res.json({ niche_id: nicheId, gaps });
  } catch (err) { res.status(500).json({ error: err.message }); }
  finally { db.close(); }
});

module.exports = router;
