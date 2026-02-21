#!/usr/bin/env node
/**
 * Rule-based strategy classifier for titles that don't match any regex formula.
 * Uses keyword signals + structural patterns to infer psychological strategy.
 * 
 * Much cheaper than LLM — runs instantly, no API calls.
 */

const path = require('path');
const Database = require('better-sqlite3');

const DB_PATH = path.join(__dirname, '..', 'data', 'outlier-scanner.db');
const db = new Database(DB_PATH);

// Strategy classification rules — ordered by specificity
// Each rule: [test function, strategy_id]
const RULES = [
  // ── Challenge/Experiment ─────────────────────────────
  [t => /(?:I|we)\s+(?:tried|tested|survived|lived|spent|ate|drank|used|did)\b/i.test(t) && /\d/.test(t), 'challenge_experiment'],
  [t => /(?:challenge|challenged|dared|bet|experiment)/i.test(t), 'challenge_experiment'],
  [t => /(?:I|we)\s+(?:built|made|created).+?(?:from|with|using|in)\s+\d/i.test(t), 'challenge_experiment'],

  // ── Curiosity Gap ───────────────────────────────────
  [t => /(?:you won'?t|you'?ll never|you didn'?t|nobody|no one)\s+(?:believe|expect|know|imagine|guess)/i.test(t), 'curiosity_gap'],
  [t => /(?:the\s+)?(?:secret|hidden|truth|mystery|real\s+reason|dark\s+side)/i.test(t), 'curiosity_gap'],
  [t => /(?:revealed|shocking|insane|mind[- ]?blow|unbelievable|incredible)\b/i.test(t), 'curiosity_gap'],
  [t => /(?:what|how|why)\s+.+\?$/i.test(t), 'curiosity_gap'],
  [t => /\.\.\./i.test(t) && t.length > 30, 'curiosity_gap'], // Ellipsis = curiosity gap

  // ── Authority/Social Proof ──────────────────────────
  [t => /(?:expert|doctor|scientist|engineer|chef|pro|professional|master|lawyer)\s+(?:reacts?|explains?|reviews?|shows?|reveals?|responds?)/i.test(t), 'authority_proof'],
  [t => /(?:reacts?\s+to|reaction\s+to|responds?\s+to)/i.test(t), 'authority_proof'],
  [t => /(?:interview|feat\.|featuring|with\s+@)/i.test(t), 'authority_proof'],
  [t => /(?:\d+\s+(?:people|experts|chefs|doctors|pros))/i.test(t), 'authority_proof'],

  // ── Contrarian/Pattern-Break ────────────────────────
  [t => /(?:stop|don'?t|never|quit|wrong|mistake|myth|lies|lying|overrated|overhyped)/i.test(t) && /(?:doing|using|buying|eating|watching|believe|think)/i.test(t), 'contrarian'],
  [t => /(?:I was wrong|we were wrong|everyone is wrong|you'?re doing.+?wrong)/i.test(t), 'contrarian'],
  [t => /(?:is\s+(?:a\s+)?(?:scam|lie|dead|overrated|ruined|garbage|trash|waste))/i.test(t), 'contrarian'],
  [t => /(?:unpopular opinion|hot take|controversial)/i.test(t), 'contrarian'],

  // ── Transformation/Results ──────────────────────────
  [t => /(?:in\s+\d+\s*(?:days?|weeks?|months?|hours?|minutes?|seconds?|years?))/i.test(t) && /(?:how|learn|master|build|grow|make|earn|lose|gain)/i.test(t), 'transformation'],
  [t => /(?:before\s+(?:and\s+)?after|transformation|glow\s*up|makeover|results?)/i.test(t), 'transformation'],
  [t => /\$[\d,.]+[KkMm]?\s+(?:in|per|a|every)/i.test(t), 'transformation'],
  [t => /(?:from\s+\$?\d+.+?to\s+\$?\d+|zero\s+to|0\s+to|beginner\s+to)/i.test(t), 'transformation'],
  [t => /(?:lost\s+\d+\s*(?:lbs?|kg|pounds?)|gained?\s+\d+\s*(?:lbs?|kg|pounds?|subscribers?|followers?))/i.test(t), 'transformation'],

  // ── How-To/Educational ──────────────────────────────
  [t => /^how\s+(?:to|I|we|do|does|did|can|could)\b/i.test(t), 'how_to'],
  [t => /(?:tutorial|guide|course|lesson|explained|beginner|step[- ]?by[- ]?step|walkthrough)/i.test(t), 'how_to'],
  [t => /(?:learn|master|understand)\s+.+?(?:in\s+\d|fast|easy|quick|today|now)/i.test(t), 'how_to'],
  [t => /(?:complete\s+guide|ultimate\s+guide|full\s+(?:course|tutorial|guide))/i.test(t), 'how_to'],
  [t => /(?:for\s+beginners?|basics?\s+(?:of|for)|introduction\s+to|intro\s+to)/i.test(t), 'how_to'],

  // ── Listicle/Ranking ────────────────────────────────
  [t => /^(?:top\s+)?\d+\s+(?:best|worst|ways|things|tips|tricks|reasons|mistakes|hacks|tools|apps|habits|rules|signs|foods?|exercises?)/i.test(t), 'listicle'],
  [t => /\d+\s+(?:things?|ways?|tips?|reasons?|mistakes?)\s+(?:you|that|to|every|I|we|about)/i.test(t), 'listicle'],
  [t => /(?:best|worst|top)\s+\d+/i.test(t), 'listicle'],
  [t => /(?:ranked|ranking|tier\s+list)/i.test(t), 'listicle'],

  // ── Comparison/Versus ───────────────────────────────
  [t => /\bvs\.?\b|\bversus\b/i.test(t), 'comparison'],
  [t => /(?:which\s+(?:is|one)|better\s+than|compared\s+to|difference\s+between)/i.test(t), 'comparison'],
  [t => /(?:cheap\s+vs|budget\s+vs|expensive\s+vs)/i.test(t), 'comparison'],

  // ── Personal Story/Narrative ────────────────────────
  [t => /^(?:I|my|we|our)\s+/i.test(t) && /(?:story|journey|experience|life|year|month|day|quit|left|moved|started|lost|found|discovered)/i.test(t), 'personal_story'],
  [t => /(?:I\s+(?:quit|left|lost|found|got|bought|sold|moved|started|built|made))\b/i.test(t), 'personal_story'],
  [t => /(?:my\s+(?:first|last|worst|best|biggest)\s)/i.test(t), 'personal_story'],
  [t => /(?:day\s+in\s+(?:the\s+)?(?:my|a)\s+life|vlog|behind\s+the\s+scenes)/i.test(t), 'personal_story'],

  // ── Urgency/FOMO ────────────────────────────────────
  [t => /(?:breaking|just\s+(?:announced|happened|released|dropped|leaked)|happening\s+now|right\s+now|update|urgent)/i.test(t), 'urgency_fomo'],
  [t => /\b20(?:2[4-9]|3\d)\b/i.test(t) && /(?:new|latest|updated|best)/i.test(t), 'urgency_fomo'],
  [t => /(?:before\s+(?:it'?s?\s+)?(?:too\s+late|gone|banned|deleted)|while\s+(?:you\s+)?(?:still\s+)?can|last\s+chance|limited)/i.test(t), 'urgency_fomo'],

  // ═══ CATCH-ALL ROUND 2 — broader patterns ═══════════

  // "I [verbed] ..." at start → personal story or challenge
  [t => /^I\s+(?:\w+ed|gave|built|made|spent|found|got|went|took|saw|met|ate|ran|flew|drove|cloned|rigged|proved|called|face\s?timed)\b/i.test(t), 'personal_story'],
  
  // "Meet ..." / "[Person] reveals/explains" → authority
  [t => /^(?:meet|introducing)\s+/i.test(t), 'authority_proof'],
  [t => /(?:reveals?|explains?|shows?|shares?|breaks?\s+down|exposes?)\s+(?:how|why|what|the|his|her|their)/i.test(t), 'authority_proof'],
  
  // Cooking patterns → how_to (recipes are educational)
  [t => /(?:only\s+\d+\s+ingredients?|no\s+(?:knead|oven|yeast)|recipe|at\s+home|homemade|from\s+scratch)/i.test(t), 'how_to'],
  [t => /(?:I\s+cook|fluffy|crispy|creamy|delicious|tasty).+?(?:easy|simple|fast|quick|cheap|minute|ingredient)/i.test(t), 'how_to'],
  
  // Fitness/workout → how_to
  [t => /(?:workout|exercise|stretch|yoga|hiit|abs?|cardio|burn\s+fat|lose\s+weight|belly\s+fat)/i.test(t), 'how_to'],
  
  // "[Thing] for the first time" → curiosity gap
  [t => /(?:for\s+the\s+first\s+time|first\s+time\s+(?:ever|seeing|trying|using|doing))/i.test(t), 'curiosity_gap'],
  
  // Confrontation/debate patterns → authority proof (reaction content)
  [t => /(?:flips?\s+|loses?\s+|goes?\s+|went\s+)(?:his|her|their|out|off|crazy|insane)/i.test(t), 'authority_proof'],
  [t => /(?:destroys?|demolishes?|obliterates?|owns?|grills?|confronts?|debates?|clashes?)\s+/i.test(t), 'authority_proof'],
  
  // Scale/spectacle patterns → curiosity gap  
  [t => /(?:world'?s?\s+(?:biggest|smallest|fastest|largest|most|first)|(?:\d+\s+)?(?:million|billion)\s+(?:views?|people|dollar))/i.test(t), 'curiosity_gap'],
  [t => /(?:ages?\s+\d+\s+(?:to|-)?\s*\d+|every\s+\w+\s+(?:in|on|from)\s+(?:the\s+)?(?:world|earth|america|europe))/i.test(t), 'curiosity_gap'],
  
  // Superlatives → curiosity gap
  [t => /(?:the\s+)?(?:most|best|worst|biggest|smallest|fastest|craziest|weirdest|scariest|hardest|easiest)\s+/i.test(t), 'curiosity_gap'],
  
  // Questions → curiosity gap
  [t => /\?$/i.test(t), 'curiosity_gap'],
  
  // ALL CAPS excitement words → urgency/fomo
  [t => /(?:JUST|NOW|NEW|FINALLY|CONFIRMED|OFFICIAL|LEAKED)\b/.test(t) && /[A-Z]{4,}/.test(t), 'urgency_fomo'],
];

function classifyTitle(title) {
  for (const [test, strategy] of RULES) {
    if (test(title)) return strategy;
  }
  return null;
}

// ── Main ─────────────────────────────────────────────

function main() {
  console.log('Rule-Based Strategy Classifier');
  console.log('==============================');
  
  const unclassified = db.prepare(`
    SELECT id, title, multiplier FROM outliers 
    WHERE lang = 'en' AND strategy IS NULL
    ORDER BY multiplier DESC
  `).all();
  
  console.log(`Unclassified titles: ${unclassified.length}`);
  
  const update = db.prepare('UPDATE outliers SET strategy = ? WHERE id = ?');
  let classified = 0;
  let remaining = 0;
  const hits = {};
  
  const txn = db.transaction(() => {
    for (const o of unclassified) {
      const strategy = classifyTitle(o.title);
      if (strategy) {
        update.run(strategy, o.id);
        classified++;
        hits[strategy] = (hits[strategy] || 0) + 1;
      } else {
        remaining++;
      }
    }
  });
  txn();
  
  console.log(`Classified: ${classified}`);
  console.log(`Still unmatched: ${remaining}`);
  
  console.log('\nRule hits:');
  Object.entries(hits).sort((a,b) => b[1]-a[1]).forEach(([s, n]) => console.log(`  ${n} - ${s}`));
  
  // Show remaining samples
  if (remaining > 0) {
    console.log('\nSample unmatched (top 15 by multiplier):');
    const samples = db.prepare(`
      SELECT title, multiplier, niche_id FROM outliers 
      WHERE lang = 'en' AND strategy IS NULL
      ORDER BY multiplier DESC LIMIT 15
    `).all();
    samples.forEach(s => console.log(`  ${s.multiplier.toFixed(1)}x [${s.niche_id}] ${s.title}`));
  }
  
  // Final stats
  const final = db.prepare(`
    SELECT strategy, count(*) as cnt 
    FROM outliers WHERE lang = 'en' AND strategy IS NOT NULL 
    GROUP BY strategy ORDER BY cnt DESC
  `).all();
  const total = db.prepare(`SELECT count(*) as n FROM outliers WHERE lang='en'`).get().n;
  const classifiedTotal = final.reduce((s, r) => s + r.cnt, 0);
  console.log(`\n═══ Final Distribution (${classifiedTotal}/${total} = ${(classifiedTotal/total*100).toFixed(1)}%) ═══`);
  final.forEach(r => console.log(`  ${r.cnt} - ${r.strategy}`));
}

main();
