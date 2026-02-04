/** @jest-environment jsdom */
const { initTranscriptUI } = require('../components/transcript_ui');

describe('transcript UI', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <form id="yt-transcript-form">
        <input id="yt-url" />
        <button type="submit">Go</button>
      </form>
      <div id="yt-status"></div>
      <pre id="yt-transcript"></pre>
      <ul id="yt-titles"></ul>
    `;
  });

  it('fetches transcript and titles and renders them', async () => {
    // stub fetch for both endpoints
    global.fetch = jest.fn()
      // first call: /api/fetch-transcript
      .mockResolvedValueOnce({ json: async () => ({ video_id: 'abc123', transcript: [{start:0,dur:1,text:'hello world'}], cached: false }) })
      // second call: /api/transcript-to-title
      .mockResolvedValueOnce({ json: async () => ({ titles: [{ title: 'Hello World', score: 0.95 }] }) });

    initTranscriptUI();
    const form = document.getElementById('yt-transcript-form');
    const urlInput = document.getElementById('yt-url');
    urlInput.value = 'https://youtube.com/watch?v=abc123';

    // submit the form
    form.dispatchEvent(new Event('submit'));

    // wait for async handlers
    await new Promise(r => setTimeout(r, 0));

    const status = document.getElementById('yt-status').textContent;
    const transcript = document.getElementById('yt-transcript').textContent;
    const titles = Array.from(document.getElementById('yt-titles').children).map(li => li.textContent);

    expect(status).toBe('Done');
    expect(transcript).toContain('hello world');
    expect(titles.length).toBe(1);
    expect(titles[0]).toContain('Hello World');
  });
});
