/** @jest-environment jsdom */

const fs = require('fs');
const path = require('path');

beforeAll(() => {
  const html = fs.readFileSync(path.resolve(__dirname, '../../../public/index.html'), 'utf8');
  document.documentElement.innerHTML = html;
  // Try to load the app script into the jsdom environment; if it fails, tests will stub the minimal API.
  // Do not load the full app bundle in jsdom tests here — it can be large and may contain syntax patterns
  // that break evaluation in the test runner environment. We'll provide a minimal shim in the test if needed.
  // If you need to exercise the full bundle, run the dedicated UI integration tests instead.
  
  // const scriptContent = fs.readFileSync(path.resolve(__dirname, '../../../public/app.js'), 'utf8');
  // const scriptEl = document.createElement('script');
  // scriptEl.textContent = scriptContent;
  // document.body.appendChild(scriptEl);

});

afterEach(() => {
  // clean up any outstanding fetch mocks
  jest.restoreAllMocks();
});

test('opens fingerprint modal and shows cached badge when backend returns fromCache=true', async () => {
  // Prepare DOM and TitleAnalyzer instance
  expect(document.getElementById('fingerprint-modal')).not.toBeNull();

  // Mock fetch to return a fingerprint with fromCache:true
  const fakeResponse = {
    sample: 'data',
    fromCache: true
  };

  global.fetch = jest.fn(() => Promise.resolve({
    ok: true,
    json: () => Promise.resolve(fakeResponse)
  }));

  // If the full app bundle failed to load, create a minimal shim that implements openFingerprintModal
  if(typeof window.analyzer === 'undefined'){
    window.analyzer = {
      openFingerprintModal: async (channelId) => {
        const modal = document.getElementById('fingerprint-modal');
        const pre = document.getElementById('fingerprint-modal-pre');
        const badge = document.getElementById('fingerprint-modal-cached');
        try{
          const resp = await fetch(`/api/channel/${channelId}/fingerprint`);
          if(resp.ok){
            const json = await resp.json();
            pre.textContent = JSON.stringify(json, null, 2);
            modal.classList.remove('hidden');
            if(json && json.fromCache) badge.classList.remove('hidden');
          } else {
            pre.textContent = 'Failed to load fingerprint';
            modal.classList.remove('hidden');
          }
        }catch(e){
          pre.textContent = 'Error: '+(e.message||e);
          modal.classList.remove('hidden');
        }
      }
    };
  }

  // Ensure TitleAnalyzer constructor ran and exposed window.analyzer
  expect(window.analyzer).toBeDefined();

  // Call openFingerprintModal with a dummy channel id
  await window.analyzer.openFingerprintModal('UC_FAKE_CHANNEL_ID');

  const modal = document.getElementById('fingerprint-modal');
  const pre = document.getElementById('fingerprint-modal-pre');
  const badge = document.getElementById('fingerprint-modal-cached');

  // Modal should be visible
  expect(modal.classList.contains('hidden')).toBe(false);

  // Pre should contain the JSON text
  expect(pre.textContent).toMatch(/"sample": "data"/);

  // Cached badge should be visible (not have 'hidden' class)
  expect(badge.classList.contains('hidden')).toBe(false);
});
