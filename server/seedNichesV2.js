/**
 * Add 3 new niches: Finance/Investing, Marketing/Creator Economy, AI/Programming
 * Also move some channels from existing niches into more specific ones.
 * 
 * Usage: node server/seedNichesV2.js
 */

const store = require('./outlierStore');

// New niche definitions
const NEW_NICHES = [
  { id: 'finance_investing',    label: 'Finance & Investing',       categoryIds: ['22', '27'] },
  { id: 'marketing_creator',    label: 'Marketing & Creator Economy', categoryIds: ['22', '24', '27'] },
  { id: 'ai_programming',       label: 'AI & Programming',          categoryIds: ['28', '27'] },
];

// New channel seeds — need to look up IDs
const NEW_CHANNELS = {
  finance_investing: [
    // Some moved from business_finance (they're more specifically finance/investing)
    { id: 'UCV6KDgJskWaEckne5aPA0aQ', name: 'Graham Stephan',        subs: '4.5M',  note: 'Personal finance/RE investing' },
    { id: 'UCGy7SkBjcIAgTiwkXEtPnYg', name: 'Andrei Jikh',           subs: '2M',    note: 'Investing/crypto education' },
    { id: 'UCMIg3aOFsMdKagOeBOKpH_g', name: 'Mark Tilbury',          subs: '5M',    note: 'Finance education' },
    // New additions
    { id: 'UCT3EznhW_6O0anaXIb-5CYg', name: 'Humphrey Yang',         subs: '1M',    note: 'Finance explainers' },
    { id: 'UCuxBHCcGEf93M7hq5LEz4Ow', name: 'Nischa',                subs: '500K',  note: 'Finance/tech career' },
    { id: 'UCRI-Ds5eY3VLHsLLzGIJJcg', name: 'Young and Investing',   subs: '300K',  note: 'Investing education' },
    { id: 'UCGtag0e_NT_jBSTILJr6nmw', name: 'I Will Teach You To Be Rich', subs: '500K', note: 'Ramit Sethi' },
    { id: 'UCnMn36GT_H0X-w5_ckLtlgQ', name: 'Starter Story',         subs: '300K',  note: 'Business case studies' },
    { id: 'UC4a-Gbdw7vOaccHmFo40b9g', name: 'Khan Academy',          subs: '8M',    note: 'Finance education (reference)' },
    { id: 'UCL_v4tStRFByb2VBR0y7VEA', name: 'The Plain Bagel',       subs: '800K',  note: 'Finance explainers' },
    { id: 'UCbta1dGAPXz3JgOnas5kk5g', name: 'Ben Felix',              subs: '500K',  note: 'Evidence-based investing' },
    { id: 'UCGENKMIdebXjJGlKy3FFHuQ', name: 'Minority Mindset',      subs: '1.5M',  note: 'Financial literacy' },
    { id: 'UCnKu1MZ8yEMA3HSJiEkIdZg', name: 'Nate O\'Brien',         subs: '1.2M',  note: 'Personal finance' },
    { id: 'UCY6gBM78PnSMaBfltEDJRCw', name: 'Everything Money',       subs: '500K',  note: 'Stock analysis' },
    { id: 'UCpvmS_d4Naf9SI7VBH7RMCA', name: 'Rose Han',              subs: '200K',  note: 'Finance for women' },
  ],

  marketing_creator: [
    { id: 'UCamLstJyCa-t5gfZegxsFMw', name: 'Colin and Samir',       subs: '1.5M',  note: "David's pick — creator economy" },
    { id: 'UC4xKdmAXFh4ACyhpiQ_3qBg', name: 'Think Media',           subs: '2.5M',  note: 'YouTube growth strategy' },
    { id: 'UCkQO3QsgTpNTsOw6ujimT5Q', name: 'vidIQ',                  subs: '1.5M',  note: 'YouTube SEO/growth tools' },
    { id: 'UCwVhBgb_-oW__xz-rBTiNig', name: 'Film Booth',            subs: '400K',  note: 'YouTube growth strategies' },
    { id: 'UC7gB0lJMVyPa3Bk2kex0Ekg', name: 'Paddy Galloway',        subs: '400K',  note: 'YouTube strategy consulting' },
    { id: 'UC70Dib4MvFfT1tU6MqeyHpQ', name: 'Channel Makers',        subs: '600K',  note: 'YouTube channel growth' },
    { id: 'UCvK8tvMEif3mNSr7OtxDhXQ', name: 'Creator Booth',         subs: '200K',  note: 'YouTube production' },
    { id: 'UCN7dywl5wDxTu1CM3jAtP7A', name: 'Vanity Fair (Creator)',  subs: '200K',  note: 'Creator interviews' },
    { id: 'UCQ2Zk4UubmN2r46ChRswMOg', name: 'VidSummit',             subs: '50K',   note: 'YouTube conference/tips' },
    { id: 'UCbBi9tnEdCVMxKk2jYcGwQg', name: 'Jay Clouse',            subs: '100K',  note: 'Creator science' },
    { id: 'UC4rlAVgAK0SGk-yTfe48Qpw', name: 'Justin Moore',          subs: '100K',  note: 'Creator sponsorships' },
    { id: 'UCDrekHmOnkfRSDF2NC4SNag', name: 'Roberto Blake',          subs: '600K',  note: 'Creator economy/marketing' },
    { id: 'UCVLbzhxVTiTLiVB28dEXZzA', name: 'SpawnPoiint',            subs: '300K',  note: 'YouTube growth' },
    { id: 'UC8sJSFEOkcNbrIoKRB5oDKA', name: 'Sean Cannell',           subs: '500K',  note: 'YouTube coaching' },
    { id: 'UCG8rbF3g2AMX70yOd8vqIZg', name: 'Jake Thomas',            subs: '100K',  note: 'YouTube thumbnails/titles' },
  ],

  ai_programming: [
    // Core AI/programming (some overlap with tech_ai but more code-focused)
    { id: 'UCsBjURrPoezykLs9EqgamOA', name: 'Fireship',               subs: '2.8M',  note: 'Fast tech/code explainers' },
    { id: 'UC9x0AN7BWHpCDHSm9NiJFJQ', name: 'NetworkChuck',          subs: '4M',    note: 'Networking/IT/AI' },
    { id: 'UCUyeluBRhGPCW4dMZV0caQA', name: 'ThePrimeagen',           subs: '800K',  note: 'Programming/opinions' },
    { id: 'UCfzlCWGWYyIQ0aLC5w48gBQ', name: 'sentdex',               subs: '1.3M',  note: 'Python/ML tutorials' },
    { id: 'UCYO_jab_esuFRV4b17AJtAw', name: '3Blue1Brown',           subs: '6M',    note: 'Math/ML visualization' },
    { id: 'UCVhQ2NnY5Rskt6UjCUkJ_DA', name: 'Arjan Codes',           subs: '500K',  note: 'Python/software design' },
    { id: 'UCfA0jbCBDAyLU0II8j7pf_A', name: 'Low Level Learning',    subs: '800K',  note: 'Systems/low-level coding' },
    { id: 'UCsBjURrPoezykLs9EqgamOA', name: 'Fireship',               subs: '2.8M',  note: 'Duplicate check' }, // will be deduped by DB
    { id: 'UCZHmQk67mSJgfCCTn7xBfew', name: 'Yannic Kilcher',        subs: '250K',  note: 'ML paper reviews' },
    { id: 'UCzi5kcwU8aT4aLR7LcYhfWQ', name: 'Matthew Berman',        subs: '500K',  note: 'AI news — also in tech_ai' },
    { id: 'UCRJFAp0rewx8kzdhEqDHIlA', name: 'The AI Advantage',      subs: '400K',  note: 'Practical AI tools' },
    { id: 'UCR9j1jqqB5Rse69wjUnbYwA', name: 'All About AI',          subs: '250K',  note: 'AI tool demos' },
    { id: 'UCWv7vMbMWH4-V0ZXdmDpPBA', name: 'Programming with Mosh', subs: '4M',    note: 'Code tutorials' },
    { id: 'UC8butISFwT-Wl7EV0hUK0BQ', name: 'freeCodeCamp',          subs: '10M',   note: 'Code education' },
    { id: 'UC-CSyyi47VX1lD9zyeABW3w', name: 'Traversy Media',        subs: '2.2M',  note: 'Web dev tutorials' },
    { id: 'UC29ju8bIPH5as8OGnQzwJyA', name: 'Traversy Media',        subs: '2.2M',  note: 'Alt ID check' },
    { id: 'UCJoS8wONbN1zKh2oKn1RbEw', name: 'Corey Schafer',         subs: '1.2M',  note: 'Python tutorials' },
    { id: 'UCIfiSGCj1APhdEkVCGYXM_g', name: 'Jeremy Howard',         subs: '100K',  note: 'fast.ai — ML education' },
    { id: 'UC9-y-6csu5WGm29I7JiwpnA', name: 'Computerphile',         subs: '2.5M',  note: 'CS/AI explainers' },
    { id: 'UCnxrdFPXJMeLuhF47UYYduw', name: 'Code With Antonio',     subs: '400K',  note: 'Full-stack AI builds' },
  ],
};

function seed() {
  console.log('🌱 Seeding 3 new niches...\n');

  for (const niche of NEW_NICHES) {
    store.seedNiche(niche.id, niche.label, niche.categoryIds);
    console.log(`  ✅ Niche: ${niche.label}`);
  }
  console.log('');

  let totalAdded = 0;
  for (const [nicheId, channels] of Object.entries(NEW_CHANNELS)) {
    const niche = NEW_NICHES.find(n => n.id === nicheId);
    console.log(`  📺 ${niche?.label || nicheId}:`);
    for (const ch of channels) {
      const subCount = parseSubs(ch.subs);
      store.seedChannel(ch.id, ch.name, nicheId, subCount, ch.note || '');
      console.log(`     + ${ch.name} (${ch.subs})`);
      totalAdded++;
    }
    console.log(`     → ${channels.length} channels\n`);
  }

  const stats = store.getStats();
  console.log(`\n✅ Added ${totalAdded} channel entries across 3 new niches`);
  console.log(`📊 Total: ${stats.nicheCount} niches, ${stats.channelCount} channels`);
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

if (require.main === module) {
  seed();
  store.close();
}

module.exports = { seed, NEW_NICHES, NEW_CHANNELS };
