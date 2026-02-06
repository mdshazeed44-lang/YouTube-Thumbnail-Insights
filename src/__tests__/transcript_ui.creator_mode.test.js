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
    const fetchMock = jest.spyOn(global, 'fetch')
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

    // The second fetch call should include X-YTA-CREATOR-MODE header
    expect(fetchMock).toHaveBeenCalled();
    const calls = fetchMock.mock.calls;
    // Find the call to /api/transcript-to-title
    const ttCall = calls.find(c => typeof c[0] === 'string' && c[0].includes('/api/transcript-to-title'));
    expect(ttCall).toBeDefined();
    const opts = ttCall[1] || {};
    expect(opts.headers).toBeDefined();
    expect(opts.headers['X-YTA-CREATOR-MODE'] === '1' || opts.headers['x-yta-creator-mode'] === '1').toBeTruthy();
  });
});
