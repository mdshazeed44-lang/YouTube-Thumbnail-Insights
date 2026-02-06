/**
 * @jest-environment jsdom
 */
const fs = require('fs');
const path = require('path');

/**
 * Helper to load HTML fixture.
 */
function loadFixture(relativePath) {
  const html = fs.readFileSync(path.resolve(__dirname, relativePath), 'utf8');
  document.documentElement.innerHTML = html;
}

/**
 * Wait for async DOM updates (microtasks + macrotasks).
 */
async function flushPromises() {
  await new Promise(resolve => setTimeout(resolve, 0));
}

/**
 * Create a mock response for fetch.
 */
function createMockResponse(data, status = 200) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(data)
  });
}

describe('Transcript Preview UI', () => {
  beforeEach(() => {
    // Load the HTML fixture
    loadFixture('../../public/ui/transcript.html');
    
    // Mock fetch
    global.fetch = jest.fn();
    
    // Mock clipboard
    Object.assign(navigator, {
      clipboard: { writeText: jest.fn().mockResolvedValue() }
    });
    
    // Load the UI script fresh for each test
    jest.isolateModules(() => {
      require('../../public/ui/transcript.js');
    });
  });

  afterEach(() => {
    jest.resetModules();
    delete global.fetch;
  });

  describe('when transcriptText is present in response', () => {
    const mockResponse = {
      titles: [{ title: 'Test Title', score: 85, confidence: 'high' }],
      transcriptText: 'Hello world\nThis is a sample transcript.'
    };

    beforeEach(() => {
      global.fetch.mockReturnValueOnce(createMockResponse(mockResponse));
    });

    test('shows the "Show fetched transcript preview" row after generate', async () => {
      const generateBtn = document.getElementById('generate-btn');
      const previewRow = document.getElementById('transcript-preview-row');

      // Sanity: row starts hidden
      expect(previewRow.style.display).toBe('none');

      generateBtn.click();
      await flushPromises();

      // Row should now be visible
      expect(previewRow.style.display).toBe('');
    });

    test('preview pane is hidden by default', async () => {
      const generateBtn = document.getElementById('generate-btn');
      generateBtn.click();
      await flushPromises();

      const previewSection = document.getElementById('transcript-preview');
      const checkbox = document.getElementById('show-transcript-preview');

      expect(previewSection.style.display).toBe('none');
      expect(previewSection.classList.contains('hidden')).toBe(true);
      expect(checkbox.checked).toBe(false);
    });

    test('checking the checkbox shows the preview pane', async () => {
      const generateBtn = document.getElementById('generate-btn');
      generateBtn.click();
      await flushPromises();

      const previewSection = document.getElementById('transcript-preview');
      const checkbox = document.getElementById('show-transcript-preview');

      // Toggle on
      checkbox.checked = true;
      checkbox.dispatchEvent(new Event('change'));

      expect(previewSection.style.display).toBe('');
      expect(previewSection.classList.contains('hidden')).toBe(false);
    });

    test('unchecking the checkbox hides the preview pane', async () => {
      const generateBtn = document.getElementById('generate-btn');
      generateBtn.click();
      await flushPromises();

      const previewSection = document.getElementById('transcript-preview');
      const checkbox = document.getElementById('show-transcript-preview');

      // Toggle on
      checkbox.checked = true;
      checkbox.dispatchEvent(new Event('change'));
      expect(previewSection.style.display).toBe('');

      // Toggle off
      checkbox.checked = false;
      checkbox.dispatchEvent(new Event('change'));
      expect(previewSection.style.display).toBe('none');
      expect(previewSection.classList.contains('hidden')).toBe(true);
    });

    test('preview text content contains the transcriptText', async () => {
      const generateBtn = document.getElementById('generate-btn');
      generateBtn.click();
      await flushPromises();

      const previewText = document.getElementById('transcript-preview-text');
      expect(previewText.textContent).toContain('Hello world');
      expect(previewText.textContent).toContain('sample transcript');
    });
  });

  describe('when transcriptText is absent from response', () => {
    const mockResponse = {
      titles: [{ title: 'Another Title', score: 90 }]
    };

    beforeEach(() => {
      global.fetch.mockReturnValueOnce(createMockResponse(mockResponse));
    });

    test('preview row is not rendered (stays hidden)', async () => {
      const generateBtn = document.getElementById('generate-btn');
      const previewRow = document.getElementById('transcript-preview-row');

      generateBtn.click();
      await flushPromises();

      expect(previewRow.style.display).toBe('none');
    });

    test('preview section remains hidden', async () => {
      const generateBtn = document.getElementById('generate-btn');
      generateBtn.click();
      await flushPromises();

      const previewSection = document.getElementById('transcript-preview');
      expect(previewSection.classList.contains('hidden')).toBe(true);
      expect(previewSection.style.display).toBe('none');
    });

    test('preview text is empty', async () => {
      const generateBtn = document.getElementById('generate-btn');
      generateBtn.click();
      await flushPromises();

      const previewText = document.getElementById('transcript-preview-text');
      expect(previewText.textContent).toBe('');
    });
  });

  describe('smoke tests', () => {
    test('DOM elements exist after fixture load', () => {
      expect(document.getElementById('generate-btn')).not.toBeNull();
      expect(document.getElementById('transcript-preview-row')).not.toBeNull();
      expect(document.getElementById('transcript-preview')).not.toBeNull();
      expect(document.getElementById('show-transcript-preview')).not.toBeNull();
      expect(document.getElementById('transcript-preview-text')).not.toBeNull();
    });

    test('fetch is called when generate button is clicked', async () => {
      global.fetch.mockReturnValueOnce(createMockResponse({ titles: [] }));

      const generateBtn = document.getElementById('generate-btn');
      generateBtn.click();
      await flushPromises();

      expect(global.fetch).toHaveBeenCalledWith('/api/generate-titles', expect.any(Object));
    });
  });
});
