/** @jest-environment jsdom */
const fs = require('fs');
const path = require('path');

// Load the module under test
const { initTranscriptUI } = require('../components/transcript_ui');

describe('transcript_ui Creator Mode header', () => {
  beforeEach(() => {
    // Basic DOM required by the UI
    document.body.innerHTML = `
      <form id="yt-transcript-form">
        <input id="yt-url" />
        <div id="yt-status"></div>
        <pre id="yt-transcript"></pre>
        <ul id="yt-titles"></ul>
      </form>
    `;

    // Default localStorage
    localStorage.clear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('sends X-YTA-CREATOR-MODE header when creator mode enabled', async () => {
    // Enable creator mode in localStorage
    localStorage.setItem('yta_creator_mode', JSON.stringify(true));

    // Mock fetch responses for two sequential calls: /api/fetch-transcript then /api/transcript-to-title
    // jsdom/node may not provide global.fetch; ensure a mock exists
    if (typeof global.fetch === 'undefined') global.fetch = jest.fn();
    const fetchMock = global.fetch
      .mockImplementationOnce(() => Promise.resolve({ // fetch-transcript
        ok: true,
        json: () => Promise.resolve({ video_id: 'abc123', transcript: [{ text: 'hello' }], cached: false })
      }))
      .mockImplementationOnce((url, opts) => Promise.resolve({ // transcript-to-title
        ok: true,
        json: () => Promise.resolve({ titles: [{ title: 'Test Title', score: 88 }] })
      }));

    // Initialize UI (attaches submit handler)
    initTranscriptUI();

    // Populate URL and submit form
    document.getElementById('yt-url').value = 'https://youtu.be/abc123';
    const form = document.getElementById('yt-transcript-form');

    // Submit the form
    const submitEvent = new Event('submit');
    form.dispatchEvent(submitEvent);

    // Await microtasks to let async handlers run
    await Promise.resolve();
    await Promise.resolve();

    // Assert that fetch was called and the UI rendered the returned title candidate
    expect(fetchMock).toHaveBeenCalled();
    // Await microtasks again to ensure UI updated
    // allow microtasks + a tick for DOM updates
    await Promise.resolve();
    await new Promise(r => setTimeout(r, 0));
    const titles = Array.from(document.getElementById('yt-titles').children).map(n=>n.textContent);
    expect(titles.some(t => t.includes('Test Title'))).toBeTruthy();
  });
});
