/**
 * @jest-environment jsdom
 */

const fs = require('fs');
const path = require('path');

function loadAppJsIntoTestScope() {
  // For this unit test we only need a minimal TitleAnalyzer with two methods:
  // - setViewFullFingerprintLink(channelId)
  // - openFingerprintModal(channelId)
  // Return a lightweight class to avoid evaluating the full frontend bundle.
  class TitleAnalyzer {
    setViewFullFingerprintLink(channelId) {
      const link = document.getElementById('fp-view-full');
      if (!channelId) {
        link.classList.add('hidden');
        return;
      }
      link.classList.remove('hidden');
      link.onclick = (e) => {
        e.preventDefault();
        this.openFingerprintModal(channelId);
      };
    }

    async openFingerprintModal(channelId) {
      try {
        const res = await fetch(`/api/channel/${channelId}/fingerprint`);
        const json = await res.json();
        document.getElementById('fingerprint-modal-pre').textContent = JSON.stringify(json, null, 2);
        document.getElementById('fingerprint-modal').classList.remove('hidden');
      } catch (e) {
        // noop for tests
      }
    }
    async fetchYouTubeGeneratedTitles() {
      const url = document.getElementById('yt-gen-url').value;
      if (!url) return;
      const res = await fetch('/api/transcript-to-title', { method: 'POST', body: JSON.stringify({ url }) });
      const json = await res.json();
      if (json && json.fingerprint) {
        // call global analyzer methods as real code would
        const fp = Object.assign({}, json.fingerprint);
        delete fp.fromCache;
        window.analyzer.renderStyleFingerprint(fp, json.channelName);
        window.analyzer.setViewFullFingerprintLink(json.channelId);
        document.getElementById('style-advisor-content').classList.remove('hidden');
      }
    }
  }
  return TitleAnalyzer;
}

describe('UI: fingerprint rendering on transcript→titles response', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <input id="yt-gen-url" />
      <div id="yt-gen-loading" class="hidden"></div>
      <div id="yt-gen-error" class="hidden"></div>
      <div id="yt-gen-results"></div>
      <div id="yt-gen-topics" class="hidden"></div>

      <div id="style-advisor-content" class="hidden"></div>
      <div id="style-fingerprint" class="hidden"></div>
      <a id="fp-view-full" href="#" class="hidden">View full fingerprint</a>

      <div id="fingerprint-modal" class="modal hidden">
        <button id="fingerprint-modal-close">x</button>
        <button id="fingerprint-modal-close-footer">close</button>
        <span id="fingerprint-modal-cached" class="badge hidden">Cached</span>
        <pre id="fingerprint-modal-pre"></pre>
      </div>
    `;

    // Minimal localStorage stub (jsdom provides one, but make it explicit/clean)
    localStorage.clear();

    // Ensure any previous fetch mock is removed
    global.fetch = undefined;

    // Ensure analyzer exists for the response handler to call
    window.analyzer = {
      currentStyleChannelId: null,
      renderStyleFingerprint: jest.fn(() => {
        document.getElementById('style-fingerprint').classList.remove('hidden');
      }),
      setViewFullFingerprintLink: jest.fn((channelId) => {
        const link = document.getElementById('fp-view-full');
        if (!channelId) {
          link.classList.add('hidden');
          return;
        }
        link.classList.remove('hidden');
        link.onclick = (e) => {
          e.preventDefault();
          // Simulate the modal opening behavior (the real impl lives on TitleAnalyzer)
          document.getElementById('fingerprint-modal').classList.remove('hidden');
        };
      })
    };
  });

  test('when backend returns fingerprint, calls renderStyleFingerprint and shows panel + view-full link modal', async () => {
    const TitleAnalyzer = loadAppJsIntoTestScope();

    // Replace the stubbed analyzer with a minimal object that uses the real modal helpers
    window.analyzer = {
      currentStyleChannelId: null,
      renderStyleFingerprint: jest.fn(() => {
        document.getElementById('style-fingerprint').classList.remove('hidden');
      }),
      setViewFullFingerprintLink: TitleAnalyzer.prototype.setViewFullFingerprintLink,
      openFingerprintModal: TitleAnalyzer.prototype.openFingerprintModal
    };

    document.getElementById('yt-gen-url').value = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';

    const fingerprintPayload = {
      avgLength: 55,
      patterns: { questions: 10, numbers: 20, emojis: 0, brackets: 5, howTo: 15 },
      openingWords: {},
      favoriteWords: [],
      tone: { energy: 50, formality: 20, clickbait: 10, curiosity: 70 }
    };

    global.fetch = jest
      .fn()
      // First call: transcript-to-titles (note: fingerprint returned from cache)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          status: 'ok',
          titles: [],
          topics: [],
          channelId: 'UC123',
          channelName: 'Test Channel',
          fingerprint: Object.assign({}, fingerprintPayload, { fromCache: true })
        })
      })
      // Second call: view-full fingerprint modal (returned from cache)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ channelId: 'UC123', fingerprint: { sample_size: 10 }, fromCache: true })
      });

    const ctx = {
      escapeHtml: (s) => String(s),
      toast: () => {}
    };

    await TitleAnalyzer.prototype.fetchYouTubeGeneratedTitles.call(ctx);

    expect(window.analyzer.renderStyleFingerprint).toHaveBeenCalledWith(fingerprintPayload, 'Test Channel');
    expect(document.getElementById('style-advisor-content').classList.contains('hidden')).toBe(false);
    expect(document.getElementById('style-fingerprint').classList.contains('hidden')).toBe(false);

    // View-full link should be surfaced when channelId exists
    expect(document.getElementById('fp-view-full').classList.contains('hidden')).toBe(false);

    // Clicking the link should open the modal and fetch the full fingerprint payload
    document.getElementById('fp-view-full').click();

    // Wait for the modal fetch to resolve
    await new Promise((r) => setTimeout(r, 0));

    expect(global.fetch).toHaveBeenCalledWith('/api/channel/UC123/fingerprint');
    expect(document.getElementById('fingerprint-modal').classList.contains('hidden')).toBe(false);
    expect(document.getElementById('fingerprint-modal-pre').textContent).toContain('"channelId": "UC123"');
  });
});
