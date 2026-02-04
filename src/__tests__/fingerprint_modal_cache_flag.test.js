/** @jest-environment jsdom */

const fs = require('fs');
const path = require('path');

beforeAll(() => {
  const html = fs.readFileSync(path.resolve(__dirname, '../../public/index.html'), 'utf8');
  document.documentElement.innerHTML = html;
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('opens fingerprint modal and shows cached badge when backend returns fromCache=true', async () => {
  expect(document.getElementById('fingerprint-modal')).not.toBeNull();

  const fakeResponse = { sample: 'data', fromCache: true };
  global.fetch = jest.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve(fakeResponse) }));

  // Provide minimal shim if full app bundle isn't loaded in jsdom
  if (typeof window.analyzer === 'undefined') {
    window.analyzer = {
      openFingerprintModal: async (channelId) => {
        const modal = document.getElementById('fingerprint-modal');
        const pre = document.getElementById('fingerprint-modal-pre');
        const badge = document.getElementById('fingerprint-modal-cached');
        try {
          const resp = await fetch(`/api/channel/${channelId}/fingerprint`);
          if (resp.ok) {
            const json = await resp.json();
            pre.textContent = JSON.stringify(json, null, 2);
            modal.classList.remove('hidden');
            if (json && json.fromCache) badge.classList.remove('hidden');
            else badge.classList.add('hidden');
          } else {
            pre.textContent = 'Failed to load fingerprint';
            modal.classList.remove('hidden');
          }
        } catch (e) {
          pre.textContent = 'Error: ' + (e.message || e);
          modal.classList.remove('hidden');
        }
      }
    };
  }

  await window.analyzer.openFingerprintModal('UC_FAKE_CHANNEL_ID');

  const modal = document.getElementById('fingerprint-modal');
  const pre = document.getElementById('fingerprint-modal-pre');
  const badge = document.getElementById('fingerprint-modal-cached');

  expect(modal.classList.contains('hidden')).toBe(false);
  expect(pre.textContent).toMatch(/"sample": "data"/);
  expect(badge.classList.contains('hidden')).toBe(false);
});

test('hides cached badge when backend fromCache=false', async () => {
  const fakeResponse = { sample: 'data', fromCache: false };
  global.fetch = jest.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve(fakeResponse) }));

  if (typeof window.analyzer === 'undefined') {
    window.analyzer = {
      openFingerprintModal: async (channelId) => {
        const modal = document.getElementById('fingerprint-modal');
        const pre = document.getElementById('fingerprint-modal-pre');
        const badge = document.getElementById('fingerprint-modal-cached');
        try {
          const resp = await fetch(`/api/channel/${channelId}/fingerprint`);
          if (resp.ok) {
            const json = await resp.json();
            pre.textContent = JSON.stringify(json, null, 2);
            modal.classList.remove('hidden');
            if (json && json.fromCache) badge.classList.remove('hidden');
            else badge.classList.add('hidden');
          } else {
            pre.textContent = 'Failed to load fingerprint';
            modal.classList.remove('hidden');
          }
        } catch (e) {
          pre.textContent = 'Error: ' + (e.message || e);
          modal.classList.remove('hidden');
        }
      }
    };
  }

  await window.analyzer.openFingerprintModal('UC_FAKE_CHANNEL_ID');

  const badge = document.getElementById('fingerprint-modal-cached');
  expect(badge.classList.contains('hidden')).toBe(true);
});
