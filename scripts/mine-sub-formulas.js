#!/usr/bin/env node
/**
 * Mine Sub-Formulas — Phrase-Based Approach
 * 
 * Instead of normalizing entire titles, extract recurring PHRASES
 * (2-4 word sequences) that appear across multiple titles within
 * a formula. These phrases are the qualifiers that make sub-formulas
 * more specific than their parent.
 * 
 * Example: Within "How to [Verb] [Thing]", the phrase "for free" 
 * appears in 6 titles from 5 channels → "How to [Verb] [Thing] for Free"
 * 
 * Usage: node scripts/mine-sub-formulas.js [--dry-run]
 */

const path = require('path');
const Database = require('better-sqlite3');
const { TITLE_FORMULAS } = require('../server/formulaDetector');

const DB_PATH = path.join(__dirname, '..', 'data', 'outlier-scanner.db');
const db = new Database(DB_PATH);

const DRY_RUN = process.argv.includes('--dry-run');

// ── Qualifier phrases to detect ──────────────────────────────────────────
// These are the structural additions that turn a broad formula into a specific one.
// Each has: pattern (regex on title), qualifier name, position (where it attaches)

const QUALIFIER_PATTERNS = [
  // Speed/Duration qualifiers
  { re: /in\s+(?:just\s+)?\d+\s*(?:min|minute|second)/i, name: 'in [Minutes]', pos: 'end' },
  { re: /in\s+(?:just\s+)?\d+\s*(?:hour|hr)/i, name: 'in [Hours]', pos: 'end' },
  { re: /in\s+(?:just\s+)?\d+\s*(?:day)/i, name: 'in [Days]', pos: 'end' },
  { re: /in\s+(?:just\s+)?\d+\s*(?:week|month|year)/i, name: 'in [Duration]', pos: 'end' },
  
  // Ease/Access qualifiers
  { re: /for\s+free\b/i, name: 'for Free', pos: 'end' },
  { re: /at\s+home\b/i, name: 'at Home', pos: 'end' },
  { re: /from\s+scratch\b/i, name: 'from Scratch', pos: 'end' },
  { re: /without\s+\w+/i, name: 'Without [Thing]', pos: 'end' },
  { re: /no\s+(?:experience|skills?|tools?|money|coding|degree)\s+(?:needed|required|necessary)/i, name: 'No [Experience] Needed', pos: 'end' },
  { re: /step[\s-]+by[\s-]+step/i, name: '(Step-by-Step)', pos: 'end' },
  { re: /(?:the\s+)?(?:easy|simple|fast|quick|lazy|stupid)\s+way/i, name: 'the Easy Way', pos: 'end' },
  
  // Audience qualifiers
  { re: /for\s+beginners?\b/i, name: 'for Beginners', pos: 'end' },
  { re: /for\s+(?:men|women|guys|girls|kids|teens|seniors|students|developers|programmers|creators)/i, name: 'for [Audience]', pos: 'end' },
  { re: /like\s+(?:a\s+)?(?:pro|expert|boss|chef|master|native|millionaire)/i, name: 'Like a [Pro]', pos: 'end' },
  { re: /as\s+a\s+(?:beginner|noob|student|developer)/i, name: 'as a Beginner', pos: 'end' },
  
  // Platform/Tool qualifiers
  { re: /on\s+(?:iphone|android|mac|pc|windows|linux)/i, name: 'on [Device]', pos: 'end' },
  { re: /on\s+(?:youtube|instagram|tiktok|twitter|linkedin|shopify|amazon|etsy)/i, name: 'on [Platform]', pos: 'end' },
  { re: /(?:with|using)\s+(?:ai|chatgpt|python|javascript|react|notion|excel|canva|figma|blender)/i, name: 'with [Tool]', pos: 'end' },
  { re: /(?:with|using)\s+(?:no|zero|only)\s+(?:code|coding|experience|money|budget|investment)/i, name: 'with No [Resource]', pos: 'end' },
  
  // Outcome/Proof qualifiers
  { re: /(?:here'?s?\s+)?(?:what|how)\s+(?:happened|it\s+went|i\s+(?:learned|found|discovered))/i, name: "Here's What Happened", pos: 'end' },
  { re: /(?:the\s+)?results?\s+(?:were|are|will)/i, name: '(The Results)', pos: 'end' },
  { re: /(?:it\s+)?(?:changed|ruined|saved|transformed)\s+(?:my|everything|the)/i, name: 'It Changed Everything', pos: 'end' },
  { re: /(?:is\s+it\s+)?(?:still\s+)?worth\s+it/i, name: 'Worth It?', pos: 'end' },
  { re: /(?:not\s+)?(?:clickbait|what\s+you\s+think)/i, name: '(Not Clickbait)', pos: 'end' },
  { re: /you\s+(?:need|should|must)\s+(?:to\s+)?(?:know|see|watch|hear|try)/i, name: 'You Need to Know', pos: 'end' },
  { re: /(?:you'?re|you\s+are)\s+(?:doing\s+(?:it\s+)?wrong|missing)/i, name: "(You're Doing It Wrong)", pos: 'end' },
  { re: /so\s+you\s+don'?t\s+have\s+to/i, name: "So You Don't Have To", pos: 'end' },
  { re: /(?:and\s+)?(?:it'?s?\s+)?(?:not\s+)?(?:even\s+)?(?:close|hard|difficult|expensive)/i, name: "It's Not Even Close", pos: 'end' },
  
  // Temporal qualifiers
  { re: /(?:in|for)\s+20[2-3]\d\b/i, name: 'in [Year]', pos: 'end' },
  { re: /(?:before|while)\s+(?:it'?s?\s+)?(?:too\s+late|you\s+(?:still\s+)?can)/i, name: "Before It's Too Late", pos: 'end' },
  { re: /(?:right\s+)?now\b/i, name: '(Right Now)', pos: 'end' },
  { re: /(?:if\s+i\s+(?:had\s+to\s+)?(?:started?|were|could)\s+(?:over|again|from))/i, name: 'If I Started Over', pos: 'end' },
  
  // Scale/Scope qualifiers
  { re: /in\s+the\s+(?:world|universe|country|history)/i, name: 'in the World', pos: 'end' },
  { re: /\bever\b(?!\s+(?:since|after|before))/i, name: 'Ever', pos: 'end' },
  { re: /(?:i'?ve|i|we)\s+(?:ever\s+)?(?:seen|made|tried|eaten|built|used|tested|had|found|done|tasted|owned)/i, name: "I've Ever [Verb]", pos: 'end' },
  { re: /of\s+all\s+time/i, name: 'of All Time', pos: 'end' },
  
  // Contrarian qualifiers
  { re: /(?:do\s+)?this\s+instead/i, name: 'Do This Instead', pos: 'end' },
  { re: /(?:nobody|no\s+one)\s+(?:knows?|tells?|talks?\s+about)/i, name: 'Nobody Knows', pos: 'start' },
  { re: /(?:they|experts?|gurus?)\s+don'?t\s+(?:want|tell)/i, name: "They Don't Want You to Know", pos: 'end' },
  
  // Personal stake qualifiers
  { re: /(?:I|we)\s+(?:tried|tested|spent|did|quit|survived|lived)/i, name: 'I [Tried]', pos: 'start' },
  { re: /for\s+\d+\s*(?:days?|weeks?|months?|years?|hours?)/i, name: 'for [Duration]', pos: 'mid' },
  { re: /\$[\d,.]+[KkMm]?/i, name: '$[Amount]', pos: 'mid' },
  
  // Social proof
  { re: /\d[\d,]*\s+(?:people|subscribers|viewers|students)/i, name: '[Number] People', pos: 'mid' },
  { re: /(?:real|actual)\s+(?:\w+\s+)?(?:reacts?|review|responds?)/i, name: 'Real [Expert] Reacts', pos: 'start' },
  
  // Comparison
  { re: /(?:cheap|budget|\$\d+)\s+vs\.?\s+(?:expensive|premium|\$\d+)/i, name: 'Cheap vs Expensive', pos: 'full' },
  { re: /\bvs\.?\b.*\bvs\.?\b/i, name: '[A] vs [B] vs [C]', pos: 'full' },
  { re: /which\s+(?:is|one\s+is)\s+(?:better|best|worse|worth)/i, name: 'Which Is Better?', pos: 'end' },
];

// ── Mining Engine ────────────────────────────────────────────────────────

function mineSubFormulas() {
  console.log('Sub-Formula Mining Engine (Phrase-Based)');
  console.log('========================================');
  if (DRY_RUN) console.log('[DRY RUN]\n');

  const outliers = db.prepare(`
    SELECT video_id, title, multiplier, niche_id, channel_id, thumbnail_url, views
    FROM outliers WHERE lang = 'en'
  `).all();

  // Match each outlier to its first formula
  const formulaBuckets = new Map();
  for (const o of outliers) {
    for (const f of TITLE_FORMULAS) {
      if (f.pattern && f.pattern.test(o.title)) {
        if (!formulaBuckets.has(f.id)) {
          formulaBuckets.set(f.id, { formula: f, outliers: [] });
        }
        formulaBuckets.get(f.id).outliers.push(o);
        break;
      }
    }
  }

  console.log(`Matched ${formulaBuckets.size} formulas\n`);

  const allSubFormulas = [];

  for (const [formulaId, { formula, outliers: matched }] of formulaBuckets) {
    if (matched.length < 3) continue;

    // Test each qualifier pattern against all matched titles
    for (const qp of QUALIFIER_PATTERNS) {
      const hits = matched.filter(o => qp.re.test(o.title));
      if (hits.length < 2) continue;

      const channels = new Set(hits.map(h => h.channel_id));
      const niches = new Set(hits.map(h => h.niche_id));
      if (channels.size < 2) continue;

      // Build the sub-formula name: parent + qualifier
      let subName;
      if (qp.pos === 'start') {
        subName = `${qp.name} + ${formula.name}`;
      } else if (qp.pos === 'full') {
        subName = `${formula.name} (${qp.name})`;
      } else {
        subName = `${formula.name} ${qp.name}`;
      }

      // Skip if this is essentially the same as the parent
      if (subName === formula.name) continue;

      const avgMult = hits.reduce((s, h) => s + h.multiplier, 0) / hits.length;
      const maxMult = Math.max(...hits.map(h => h.multiplier));

      allSubFormulas.push({
        parentId: formulaId,
        parentName: formula.name,
        qualifierName: qp.name,
        template: subName,
        videoCount: hits.length,
        channelCount: channels.size,
        nicheCount: niches.size,
        niches: [...niches],
        avgMultiplier: avgMult,
        maxMultiplier: maxMult,
        exampleTitles: hits.sort((a, b) => b.multiplier - a.multiplier).slice(0, 5).map(h => h.title),
        exampleVideoIds: hits.map(h => h.video_id),  // Store ALL video IDs for detail view
      });
    }

    // Also detect COMBINATION qualifiers (2 qualifiers in same title)
    for (let i = 0; i < QUALIFIER_PATTERNS.length; i++) {
      for (let j = i + 1; j < QUALIFIER_PATTERNS.length; j++) {
        const qp1 = QUALIFIER_PATTERNS[i];
        const qp2 = QUALIFIER_PATTERNS[j];
        const hits = matched.filter(o => qp1.re.test(o.title) && qp2.re.test(o.title));
        if (hits.length < 2) continue;
        const channels = new Set(hits.map(h => h.channel_id));
        if (channels.size < 2) continue;
        const niches = new Set(hits.map(h => h.niche_id));

        const subName = `${formula.name} ${qp1.name} + ${qp2.name}`;
        const avgMult = hits.reduce((s, h) => s + h.multiplier, 0) / hits.length;

        allSubFormulas.push({
          parentId: formulaId,
          parentName: formula.name,
          qualifierName: `${qp1.name} + ${qp2.name}`,
          template: subName,
          videoCount: hits.length,
          channelCount: channels.size,
          nicheCount: niches.size,
          niches: [...niches],
          avgMultiplier: avgMult,
          maxMultiplier: Math.max(...hits.map(h => h.multiplier)),
          exampleTitles: hits.sort((a, b) => b.multiplier - a.multiplier).slice(0, 5).map(h => h.title),
          exampleVideoIds: hits.map(h => h.video_id),  // Store ALL video IDs
        });
      }
    }
  }

  // Deduplicate: same parent + same qualifier → keep highest video count
  const deduped = new Map();
  for (const sf of allSubFormulas) {
    const key = `${sf.parentId}::${sf.qualifierName}`;
    if (!deduped.has(key) || deduped.get(key).videoCount < sf.videoCount) {
      deduped.set(key, sf);
    }
  }
  
  // Clean up tautological/redundant names
  const cleaned = [...deduped.values()].filter(sf => {
    // Remove tautological names like "for Beginners for Beginners"
    if (/(\b\w{4,}\b).*\1/i.test(sf.template) && sf.qualifierName === sf.parentName.split(']').pop()?.trim()) return false;
    
    // Remove combination sub-formulas that are just "A + B" with identical video sets
    // (keep single-qualifier sub-formulas, skip combos unless they add signal)
    if (sf.qualifierName.includes(' + ') && sf.videoCount <= 3) return false;
    
    return true;
  });
  
  // Also remove sub-formulas where the template repeats the qualifier phrase  
  // e.g., "[Topic] for Beginners for Beginners" or "[Thing] in [Year] in [Year]"
  const finalResults = cleaned.filter(sf => {
    const parts = sf.template.split(sf.parentName);
    const suffix = parts.length > 1 ? parts[1].trim() : '';
    // Check if the parent name already contains the qualifier
    if (sf.parentName.toLowerCase().includes(sf.qualifierName.toLowerCase().replace(/[[\]]/g, ''))) return false;
    return true;
  });
  
  const results = finalResults.sort((a, b) => b.videoCount - a.videoCount);

  console.log(`Found ${results.length} sub-formulas\n`);

  // Display
  console.log('Sub-formulas by video count:');
  results.forEach(sf => {
    console.log(`  ${sf.videoCount}v / ${sf.channelCount}ch / ${sf.nicheCount}ni / ${sf.avgMultiplier.toFixed(1)}x — ${sf.template}`);
    sf.exampleTitles.slice(0, 2).forEach(t => console.log(`    "${t}"`));
  });

  // Distribution by parent
  const byParent = {};
  results.forEach(sf => {
    byParent[sf.parentName] = (byParent[sf.parentName] || 0) + 1;
  });
  console.log('\nSub-formulas per parent:');
  Object.entries(byParent).sort((a, b) => b[1] - a[1]).forEach(([name, count]) => {
    console.log(`  ${count} — ${name}`);
  });

  // Persist
  if (!DRY_RUN) {
    console.log('\nPersisting...');
    db.prepare('DELETE FROM sub_formulas').run();
    const insert = db.prepare(`
      INSERT OR REPLACE INTO sub_formulas 
      (parent_formula_id, parent_formula_name, template, video_count, channel_count, niche_count, niches, avg_multiplier, max_multiplier, example_titles, example_video_ids)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const txn = db.transaction(() => {
      for (const sf of results) {
        insert.run(sf.parentId, sf.parentName, sf.template,
          sf.videoCount, sf.channelCount, sf.nicheCount,
          JSON.stringify(sf.niches), sf.avgMultiplier, sf.maxMultiplier,
          JSON.stringify(sf.exampleTitles), JSON.stringify(sf.exampleVideoIds));
      }
    });
    txn();
    console.log(`Persisted ${results.length} sub-formulas`);
  }
}

mineSubFormulas();
