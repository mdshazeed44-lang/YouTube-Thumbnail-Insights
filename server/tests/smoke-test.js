const BASE = process.env.BASE_URL || 'http://localhost:3847';

const tests = [
  { name: 'Server alive', url: '/api/status', check: (r) => r !== null },
  { name: 'Outlier stats', url: '/api/outliers/stats', check: (r) => r && r.total > 0 },
  { name: 'Repeat winners', url: '/api/repeat-winners?min=2&limit=5', check: (r) => r && r.winners },
  { name: 'Title formulas', url: '/api/title-formulas?days=90', check: (r) => r && r.formulas },
  { name: 'Trending', url: '/api/trending', check: (r) => r && Array.isArray(r.videos) },
  { name: 'Niche health', url: '/api/niche-health', check: (r) => r && Array.isArray(r) },
  { name: 'API stats', url: '/api/api-stats', check: (r) => r !== null },
];

async function runTests() {
  let passed = 0, failed = 0;
  for (const t of tests) {
    try {
      const res = await fetch(BASE + t.url);
      const data = await res.json();
      if (t.check(data)) {
        console.log(`✅ ${t.name}`);
        passed++;
      } else {
        console.log(`❌ ${t.name} — check failed`);
        failed++;
      }
    } catch (err) {
      console.log(`❌ ${t.name} — ${err.message}`);
      failed++;
    }
  }
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

runTests();
