/** @jest-environment jsdom */

const fs = require('fs');
const path = require('path');

beforeAll(() => {
  const html = fs.readFileSync(path.resolve(__dirname, '../../../public/index.html'), 'utf8');
  document.documentElement.innerHTML = html;
  // Load the app script into the jsdom environment
  const scriptContent = fs.readFileSync(path.resolve(__dirname, '../../../public/app.js'), 'utf8');
  const scriptEl = document.createElement('script');
  scriptEl.textContent = scriptContent;
  document.body.appendChild(scriptEl);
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
