/**
 * Seed niche definitions and channel lists into the outlier store.
 * Run once to initialize, then again to update/add channels.
 * 
 * Usage: node server/seedChannels.js
 */

const store = require('./outlierStore');
const path = require('path');

// ============================================
// Niche Definitions
// ============================================

const NICHES = [
  { id: 'tech_ai',           label: 'Tech & AI',           categoryIds: ['28'] },
  { id: 'business_finance',  label: 'Business & Finance',  categoryIds: ['22', '27'] },
  { id: 'self_improvement',  label: 'Self-Improvement',    categoryIds: ['22', '26', '27'] },
  { id: 'gaming',            label: 'Gaming',              categoryIds: ['20'] },
  { id: 'fitness',           label: 'Fitness',             categoryIds: ['17', '26'] },
];

// ============================================
// Channel Seed Lists
// Sweet spot: 50K-2M subs, posts 1-2x/week
// ============================================

const CHANNELS = {
  tech_ai: [
    // David's must-includes
    { id: 'UCzi5kcwU8aT4aLR7LcYhfWQ', name: 'Matthew Berman',        subs: '500K',  note: "David's pick — AI news/reviews" },
    { id: 'UCsBjURrPoezykLs9EqgamOA', name: 'Fireship',               subs: '2.8M',  note: "David's pick — fast tech explainers" },
    { id: 'UCBJycsmduvYEL83R_U4JriQ', name: 'MKBHD',                  subs: '19M',   note: "David's pick — tech reviews (large but useful baseline)" },
    // Core tech/AI channels
    { id: 'UCbfYPyITQ-7l4upoX8nvctg', name: 'Two Minute Papers',     subs: '1.5M',  note: 'AI research explainers' },
    { id: 'UCZHmQk67mSJgfCCTn7xBfew', name: 'Yannic Kilcher',        subs: '250K',  note: 'ML paper reviews' },
    { id: 'UC9x0AN7BWHpCDHSm9NiJFJQ', name: 'NetworkChuck',          subs: '4M',    note: 'Networking/IT tutorials' },
    { id: 'UCfzlCWGWYyJIQ0Uv2jSNcew', name: 'Matt Wolfe',            subs: '700K',  note: 'AI tools roundups' },
    { id: 'UCwAnu01qlnVg1Ai2AbtTMaA', name: 'Jeff Su',               subs: '900K',  note: 'Productivity/tech tips' },
    { id: 'UCRJFAp0rewx8kzdhEqDHIlA', name: 'The AI Advantage',      subs: '400K',  note: 'Practical AI tools' },
    { id: 'UCyR2Ct3pqOO62HTuCMbtTMg', name: 'AI Jason',              subs: '200K',  note: 'AI tutorials' },
    { id: 'UCqcbQf6yw5KzRoDDcZ_wBSw', name: 'Wes Roth',              subs: '350K',  note: 'AI commentary' },
    { id: 'UC6nSFpj9HTCZ5t-N3Rm3-HA', name: 'Vsauce',                subs: '21M',   note: 'Science/curiosity (reference)' },
    { id: 'UCYO_jab_esuFRV4b17AJtAw', name: '3Blue1Brown',           subs: '6M',    note: 'Math/ML visualizations' },
    { id: 'UCXZCJLvIGl9-TNvXR32GSQA', name: 'All About AI',          subs: '250K',  note: 'AI tool demos' },
    { id: 'UCZFipeZtQM5HzY86sWPnCRg', name: 'World of AI',           subs: '200K',  note: 'AI news roundups' },
    { id: 'UCfA0jbCBDAyLU0II8j7pf_A', name: 'Low Level Learning',    subs: '800K',  note: 'Systems programming' },
    { id: 'UC0RhatS1pyxInC00YKjjBqQ', name: 'Ben Vallack',           subs: '100K',  note: 'Productivity tech' },
    { id: 'UClcE-kVhqyiHCcjYwcpfj9w', name: 'LiveOverflow',          subs: '1M',    note: 'Security/hacking' },
    { id: 'UCVHFbqXqoYvEWM1Ddxl0QDg', name: 'Alex Ziskind',          subs: '100K',  note: 'AI dev tutorials' },
    { id: 'UC2WHjPDvbE6O328n17ZGcfg', name: 'ForrestKnight',         subs: '600K',  note: 'CS/tech career' },
  ],

  business_finance: [
    // David's must-includes
    { id: 'UCUyDOdBWhC1MCxEjC46d-zw', name: 'Alex Hormozi',          subs: '3M',    note: "David's pick — business/scaling" },
    { id: 'UCamLstJyCa-t5gfZegxsFMw', name: 'Colin and Samir',       subs: '1.5M',  note: "David's pick — creator economy" },
    // Core business channels
    { id: 'UCV6KDgJskWaEckne5aPA0aQ', name: 'Graham Stephan',        subs: '4.5M',  note: 'Personal finance' },
    { id: 'UCGy7SkBjcIAgTiwkXEtPnYg', name: 'Andrei Jikh',           subs: '2M',    note: 'Investing/crypto' },
    { id: 'UCGX7nGXpz-CmO_Arg-cgJ7A', name: 'Valuetainment',         subs: '5M',    note: 'Patrick Bet-David — entrepreneurship' },
    { id: 'UCJZ8lEnZmzQ5qOqF9joxIxQ', name: 'Codie Sanchez',         subs: '1M',    note: 'Boring businesses' },
    { id: 'UCIHdDJ0tjn_3j-FS7s_X1kQ', name: 'Simon Squibb',          subs: '1.5M',  note: 'Entrepreneurship advice' },
    { id: 'UC4xKdmAXFh4ACyhpiQ_3qBg', name: 'Think Media',           subs: '2.5M',  note: 'Creator business' },
    { id: 'UCIyNjtBUwMN1G4sGc7r38tA', name: 'Iman Gadzhi',           subs: '4M',    note: 'Agency/business' },
    { id: 'UCetfbdRhGSFaLEBaRHXyoMg', name: 'My First Million',      subs: '500K',  note: 'Business podcast clips' },
    { id: 'UCvKRFNawVcuz4b9ihUTApCg', name: 'Noah Kagan',             subs: '900K',  note: 'Entrepreneurship' },
    { id: 'UC8butISFwT-Wl7EV0hUK0BQ', name: 'freeCodeCamp',          subs: '10M',   note: 'Tech education (reference)' },
    { id: 'UCIgKGGJkt1MrNmhq3vSZOSQ', name: 'Lenny Rachitsky',       subs: '100K',  note: 'Product/startup' },
    { id: 'UCMIg3aOFsMdKagOeBOKpH_g', name: 'Mark Tilbury',          subs: '5M',    note: 'Finance education' },
    { id: 'UC70UHm_RQ2HvJnmHbAVkl6g', name: 'Ryan Daniel Moran',     subs: '200K',  note: 'Ecommerce/business' },
    { id: 'UCGtag0e_NT_jBSTILJr6nmw', name: 'I Will Teach You To Be Rich', subs: '500K', note: 'Ramit Sethi — personal finance' },
    { id: 'UCnMn36GT_H0X-w5_ckLtlgQ', name: 'Starter Story',         subs: '300K',  note: 'Business case studies' },
    { id: 'UCKiGRvJJ_3w6t9aoXmcQb3g', name: 'Slidebean',             subs: '1M',    note: 'Startup stories' },
    { id: 'UCRI-Ds5eY3VLHsLLzGIJJcg', name: 'Young and Investing',   subs: '300K',  note: 'Investing education' },
    { id: 'UCqW54i1EMBFmJA6kB7wQ1pw', name: 'Business Casual',       subs: '1.5M',  note: 'Business documentaries' },
  ],

  self_improvement: [
    // David's must-includes
    { id: 'UCoOae5nYA7VqaXzerajD0lg', name: 'Ali Abdaal',            subs: '5.5M',  note: "David's pick — productivity/creator" },
    // Core self-improvement channels
    { id: 'UCG-KntY7aVnIGXYEBQvmBAQ', name: 'Thomas Frank',          subs: '3M',    note: 'Productivity/study tips' },
    { id: 'UCJ24N4O0bP7LGLBDvye7oCA', name: 'Matt D\'Avella',        subs: '4M',    note: 'Minimalism/habits' },
    { id: 'UCfEwFIXAkYb1dN-0-uoTKeg', name: 'Hamza',                 subs: '3M',    note: 'Self-improvement for men' },
    { id: 'UCBIt1VN5j37PVGGjakJj56A', name: 'Improvement Pill',      subs: '3.5M',  note: 'Animated self-help' },
    { id: 'UCJ0O-2eIYhpfBOBBfJQEZJA', name: 'Better Ideas',          subs: '3M',    note: 'Lifestyle optimization' },
    { id: 'UCIAPghLDBfX5gakjS-oufMA', name: 'Nathaniel Drew',        subs: '1.5M',  note: 'Mindful living' },
    { id: 'UC5bBmR3kv1rBzUfaB1DWMHw', name: 'Andrew Kirby',          subs: '700K',  note: 'Productivity/deep work' },
    { id: 'UCNjPtOCvMrKY5eLwr_-7eUg', name: 'Cajun Koi Academy',     subs: '200K',  note: 'Social skills' },
    { id: 'UCOJgUDBIpMRJa8fD03XNAtQ', name: 'Freedom in Thought',    subs: '700K',  note: 'Philosophy/self-help' },
    { id: 'UC-lHJZR3Gqxm24_Vd_AJ5Yw', name: 'PewDiePie',            subs: '111M',  note: 'Reference only — creator insights' },
    { id: 'UCn2SbZWi4yTkmPUj5wnbfoA', name: 'Mike Shake',            subs: '200K',  note: 'Habits/routine' },
    { id: 'UCfbLDMh6uGOZePAfqqjVZ-g', name: 'Clark Kegley',          subs: '500K',  note: 'Personal development' },
    { id: 'UC_yIF-M6CXIFkVBpMnHwKnw', name: 'Struthless',            subs: '2M',    note: 'Creativity/productivity' },
    { id: 'UCCkRb-cxjrzGSyoMrG3IKfg', name: 'Mike and Matty',        subs: '200K',  note: 'Life advice' },
    { id: 'UCXGgrKt94gR6lmN4aN3mYTg', name: 'Psych2Go',              subs: '12M',   note: 'Psychology education' },
    { id: 'UCGq-a57w-aPwyi3pIPAXeVQ', name: 'Einzelgänger',          subs: '2M',    note: 'Philosophy/stoicism' },
    { id: 'UC-CSyyi47VX1lD9zyeABW3w', name: 'Aperture',              subs: '3M',    note: 'Human behavior essays' },
  ],

  gaming: [
    { id: 'UCsvn_Po0SmunchJYOWpOxMg', name: 'videogamedunkey',       subs: '7.5M',  note: 'Game reviews/comedy' },
    { id: 'UCZ7AeeVbyslLM_8-nVy2B8g', name: 'Skill Up',              subs: '2M',    note: 'Game reviews/analysis' },
    { id: 'UCPTthAhPSfZXmnBfiVOIrmA', name: 'The Act Man',           subs: '2M',    note: 'Game industry commentary' },
    { id: 'UCGPGluI-SVIQF4TkKlnEbRg', name: 'NakeyJakey',            subs: '2.5M',  note: 'Gaming essays' },
    { id: 'UCjTp7-GHpkqcFVEhXdMjuBQ', name: 'Upper Echelon Gaming',  subs: '400K',  note: 'Game industry analysis' },
    { id: 'UCxt9Pvye-9x_AIcb1UtmF1Q', name: 'Matthewmatosis',        subs: '400K',  note: 'Deep game analysis' },
    { id: 'UCLhnmcsqEBGFECh0dkz-lHQ', name: 'Jacob Geller',          subs: '900K',  note: 'Video game essays' },
    { id: 'UC0e3QhIYukixgh5VVpKHH9Q', name: 'Game Maker\'s Toolkit',  subs: '2M',    note: 'Game design analysis' },
    { id: 'UCPlWv88ZRMxCcK3BGjrX7ew', name: 'SomeOrdinaryGamers',    subs: '4M',    note: 'Gaming/tech commentary' },
    { id: 'UCqJ-Xo29CKyLTjn6z2XwYAw', name: 'GamingBolt',            subs: '2.5M',  note: 'Game news' },
    { id: 'UCCODtTcd5M1JavPCOr_Uydg', name: 'penguinz0',             subs: '14M',   note: 'MoistCr1TiKaL — gaming/commentary' },
    { id: 'UC9PBzalIcEQCsiIkq36PyUA', name: 'DigitalFoundry',         subs: '1.5M',  note: 'Tech analysis for games' },
    { id: 'UCWqr2tH3dPshNhPjV5h1xRw', name: 'Luke Stephens',         subs: '1M',    note: 'Gaming deep dives' },
    { id: 'UC3ltptWa0xfrDweghW94Acg', name: 'Raycevick',              subs: '900K',  note: 'Gaming retrospectives' },
    { id: 'UCb2PTRMqsBCTBVV5OZ7EkwQ', name: 'Bellular News',          subs: '800K',  note: 'Gaming industry' },
    { id: 'UCEW2Rl-kib1Au4cz0siBhtg', name: 'Gameranx',              subs: '8M',    note: 'Game news/reviews' },
    { id: 'UCnfrJaB3RCiIl0V6_rG3JZw', name: 'CleanPrinceGaming',     subs: '1.5M',  note: 'Gaming commentary' },
    { id: 'UC8aG3LDTDwNR1UQhSn9uVrw', name: 'Whitelight',            subs: '500K',  note: 'Game essays' },
  ],

  fitness: [
    { id: 'UC68TLK0mAEzUyHx5x5k-S1Q', name: 'Jeff Nippard',          subs: '5M',    note: 'Evidence-based training' },
    { id: 'UCERm5yFZ1SptUEU4wZ2vJvw', name: 'Jeremy Ethier',          subs: '6.5M',  note: 'Science-based fitness' },
    { id: 'UCe0TLA0EsQbE-MjuHXevj2A', name: 'Athlean-X',             subs: '14M',   note: 'Jeff Cavaliere — training science' },
    { id: 'UCKf0UqBiCQI4Ol0To9V0pKQ', name: 'Sean Nalewanyj',         subs: '1.5M',  note: 'No-BS fitness advice' },
    { id: 'UCfQgsKhHjSyRLOp9mnffqVg', name: 'Renaissance Periodization', subs: '1.5M', note: 'Dr. Mike — hypertrophy science' },
    { id: 'UCuLEClBX9v2KqOVj33exyVg', name: 'Omar Isuf',              subs: '900K',  note: 'Strength training' },
    { id: 'UCIJy-7epSra5s5cFM65EI2Q', name: 'PictureFit',             subs: '2M',    note: 'Animated fitness explainers' },
    { id: 'UC0CRYvGlWGlsGxBNgvkUbAg', name: 'Greg Doucette',          subs: '2M',    note: 'Fitness commentary' },
    { id: 'UCMjJGs6ParZd5DuLq_aWQGg', name: 'Will Tennyson',          subs: '3M',    note: 'Fitness challenges/food' },
    { id: 'UC38Ne-2aqqotMGTKIwdjMRw', name: 'Noel Deyzel',            subs: '3M',    note: 'Bodybuilding motivation' },
    { id: 'UCpBBSg-1VJG2YHbpMAmCo_A', name: 'MPMD',                   subs: '2.5M',  note: 'More Plates More Dates — fitness science' },
    { id: 'UCMo1aPouBfGL2v6xnstB0Hw', name: 'Bald Omni Man',          subs: '400K',  note: 'Fitness commentary' },
    { id: 'UChNqHCIPFBvxSBKMBGKEr0Q', name: 'Natural Hypertrophy',    subs: '300K',  note: 'Natural bodybuilding' },
    { id: 'UCWZmmDqEJv277G3pchXeBew', name: 'Eugene Teo',              subs: '500K',  note: 'Biomechanics/training' },
    { id: 'UCNyGbxoEo6CQvaRUjIJkb-w', name: 'Joe Delaney',            subs: '700K',  note: 'Fitness/diet reviews' },
    { id: 'UCaBqRxHEMomgFU-AkSfodCw', name: 'Buff Dudes',              subs: '3M',    note: 'Fitness education' },
    { id: 'UCpis3RcTw6t47XO0R_KY4WQ', name: 'Shredded Sports Science', subs: '300K', note: 'Sports science' },
  ],
};

// ============================================
// Seed function
// ============================================

function seed() {
  console.log('🌱 Seeding outlier scanner database...\n');

  // Seed niches
  for (const niche of NICHES) {
    store.seedNiche(niche.id, niche.label, niche.categoryIds);
    console.log(`  ✅ Niche: ${niche.label}`);
  }
  console.log('');

  // Seed channels
  let totalChannels = 0;
  for (const [nicheId, channels] of Object.entries(CHANNELS)) {
    const niche = NICHES.find(n => n.id === nicheId);
    console.log(`  📺 ${niche?.label || nicheId}:`);
    for (const channel of channels) {
      const subCount = parseSubs(channel.subs);
      store.seedChannel(channel.id, channel.name, nicheId, subCount, channel.note || '');
      console.log(`     + ${channel.name} (${channel.subs})`);
      totalChannels++;
    }
    console.log(`     → ${channels.length} channels\n`);
  }

  console.log(`\n✅ Seeded ${NICHES.length} niches, ${totalChannels} channels total`);

  // Print stats
  const stats = store.getStats();
  console.log(`\n📊 Database stats:`);
  console.log(`   Channels: ${stats.channelCount}`);
  console.log(`   Outliers: ${stats.totalOutliers}`);
  console.log(`   Patterns: ${stats.patternCount}`);
  console.log(`   DB path: ${path.resolve(DB_PATH)}`);
}

function parseSubs(subsStr) {
  if (!subsStr) return null;
  const match = subsStr.match(/([\d.]+)\s*(K|M|B)?/i);
  if (!match) return null;
  const num = parseFloat(match[1]);
  const unit = (match[2] || '').toUpperCase();
  if (unit === 'K') return Math.round(num * 1_000);
  if (unit === 'M') return Math.round(num * 1_000_000);
  if (unit === 'B') return Math.round(num * 1_000_000_000);
  return Math.round(num);
}

// Export for use as module or run directly
module.exports = { seed, NICHES, CHANNELS };

if (require.main === module) {
  seed();
  store.close();
}
