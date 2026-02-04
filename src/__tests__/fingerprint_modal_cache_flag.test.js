/** @jest-environment jsdom */

const fs = require('fs');
const path = require('path');

// Load the HTML fixture
const html = fs.readFileSync(path.resolve(__dirname, '../../public/index.html'), 'utf8');

describe('Fingerprint modal cache flag', () => {
  let appJs;
  let TitleAnalyzer;

  beforeAll(() => {
    document.documentElement.innerHTML = html;

    // Load app.js into the JSDOM environment
    appJs = fs.readFileSync(path.resolve(__dirname, '../../public/app.js'), 'utf8');
    // Evaluate the script in the current context
    eval(appJs);
    // TitleAnalyzer should be available as a global class
    TitleAnalyzer = global.TitleAnalyzer || window.TitleAnalyzer || globalThis.TitleAnalyzer;
  });

  afterEach(() => {
    // Clear fetch mock
    if (global.fetch && global.fetch.mockReset) global.fetch.mockReset();
    // Cleanup any modal state
    const modal = document.getElementById('fingerprint-modal');
    if (modal) modal.classList.add('hidden');
  });

  test('shows cached badge when fingerprint.fromCache is true', async () => {
    expect(TitleAnalyzer).toBeDefined();

    // Create instance
    const app = new TitleAnalyzer();

    // Ensure modal elements exist
    const modal = document.getElementById('fingerprint-modal');
    const pre = document.getElementById('fingerprint-modal-pre');
    const cachedBadge = document.getElementById('fingerprint-modal-cached');
    expect(modal).toBeTruthy();
    expect(pre).toBeTruthy();
    expect(cachedBadge).toBeTruthy();

    // Mock fetch to return a fromCache payload
    const fakeResponse = { some: 'payload', fromCache: true };
    global.fetch = jest.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve(fakeResponse) }));

    await app.openFingerprintModal('UC_FAKE_CHANNEL');

    // After loading, cached badge should not have 'hidden' class
    expect(cachedBadge.classList.contains('hidden')).toBe(false);

    // And the pre text should contain the NOTE comment added by the UI
    expect(pre.textContent).toMatch(/returned from cache/i);
  });

  test('hides cached badge when fingerprint.fromCache is false', async () => {
    const app = new TitleAnalyzer();
    const cachedBadge = document.getElementById('fingerprint-modal-cached');

    const fakeResponse = { some: 'payload', fromCache: false };
    global.fetch = jest.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve(fakeResponse) }));

    await app.openFingerprintModal('UC_FAKE_CHANNEL');

    expect(cachedBadge.classList.contains('hidden')).toBe(true);
  });
});
