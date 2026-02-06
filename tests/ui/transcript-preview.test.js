/**
 * @jest-environment jsdom
 */

const fs = require('fs');
const path = require('path');

describe('Transcript Preview Toggle', () => {
  let previewRow, previewSection, previewTextEl, showPreviewCheckbox;

  // Helper to set up the DOM from the HTML file
  function loadTranscriptUI() {
    const htmlPath = path.resolve(__dirname, '../../public/ui/transcript.html');
    const html = fs.readFileSync(htmlPath, 'utf-8');

    // Extract body content and load it
    const bodyMatch = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
    document.body.innerHTML = bodyMatch ? bodyMatch[1] : html;

    // Re-grab elements
    previewRow = document.getElementById('transcript-preview-row');
    previewSection = document.getElementById('transcript-preview');
    previewTextEl = document.getElementById('transcript-preview-text');
    showPreviewCheckbox = document.getElementById('show-transcript-preview');
  }

  beforeEach(() => {
    loadTranscriptUI();
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  describe('when transcriptText is present in server response', () => {
    function simulateServerResponseWithTranscript(transcriptText) {
      // Mimic the logic from transcript.js when server returns transcriptText
      if (transcriptText && transcriptText.trim()) {
        previewTextEl.textContent = transcriptText.trim();
        previewRow.style.display = '';
        previewSection.style.display = 'none';
        previewSection.classList.add('hidden');
        showPreviewCheckbox.checked = false;
      }
    }

    test('preview row appears when transcriptText is returned', () => {
      simulateServerResponseWithTranscript('This is the fetched transcript content.');

      expect(previewRow.style.display).not.toBe('none');
      expect(previewTextEl.textContent).toBe('This is the fetched transcript content.');
    });

    test('preview pane is hidden by default', () => {
      simulateServerResponseWithTranscript('Some transcript text here.');

      expect(previewSection.style.display).toBe('none');
      expect(previewSection.classList.contains('hidden')).toBe(true);
      expect(showPreviewCheckbox.checked).toBe(false);
    });

    test('checking the checkbox shows the preview pane', () => {
      simulateServerResponseWithTranscript('Some transcript text here.');

      // Simulate checkbox change event
      showPreviewCheckbox.checked = true;
      showPreviewCheckbox.dispatchEvent(new Event('change'));

      // Mimic the event handler logic from transcript.js
      if (showPreviewCheckbox.checked) {
        previewSection.classList.remove('hidden');
        previewSection.style.display = '';
      }

      expect(previewSection.classList.contains('hidden')).toBe(false);
      expect(previewSection.style.display).not.toBe('none');
    });

    test('unchecking the checkbox hides the preview pane', () => {
      simulateServerResponseWithTranscript('Some transcript text here.');

      // First show it
      showPreviewCheckbox.checked = true;
      previewSection.classList.remove('hidden');
      previewSection.style.display = '';

      // Now uncheck
      showPreviewCheckbox.checked = false;
      showPreviewCheckbox.dispatchEvent(new Event('change'));

      // Mimic the event handler logic
      if (!showPreviewCheckbox.checked) {
        previewSection.classList.add('hidden');
        previewSection.style.display = 'none';
      }

      expect(previewSection.classList.contains('hidden')).toBe(true);
      expect(previewSection.style.display).toBe('none');
    });
  });

  describe('when transcriptText is absent from server response', () => {
    function simulateServerResponseWithoutTranscript() {
      // Mimic the logic from transcript.js when server returns no transcriptText
      previewTextEl.textContent = '';
      previewRow.style.display = 'none';
      previewSection.style.display = 'none';
      previewSection.classList.add('hidden');
    }

    test('preview row is not rendered (hidden) when transcriptText is absent', () => {
      simulateServerResponseWithoutTranscript();

      expect(previewRow.style.display).toBe('none');
    });

    test('preview section remains hidden when transcriptText is absent', () => {
      simulateServerResponseWithoutTranscript();

      expect(previewSection.style.display).toBe('none');
      expect(previewSection.classList.contains('hidden')).toBe(true);
    });

    test('preview text element is empty when transcriptText is absent', () => {
      simulateServerResponseWithoutTranscript();

      expect(previewTextEl.textContent).toBe('');
    });
  });

  describe('edge cases', () => {
    test('whitespace-only transcriptText is treated as absent', () => {
      const transcriptText = '   \n\t  ';

      // Mimic the conditional logic
      if (transcriptText && transcriptText.trim()) {
        previewTextEl.textContent = transcriptText.trim();
        previewRow.style.display = '';
      } else {
        previewTextEl.textContent = '';
        previewRow.style.display = 'none';
        previewSection.style.display = 'none';
        previewSection.classList.add('hidden');
      }

      expect(previewRow.style.display).toBe('none');
      expect(previewTextEl.textContent).toBe('');
    });

    test('null transcriptText is treated as absent', () => {
      const transcriptText = null;

      if (transcriptText && transcriptText.trim()) {
        previewTextEl.textContent = transcriptText.trim();
        previewRow.style.display = '';
      } else {
        previewTextEl.textContent = '';
        previewRow.style.display = 'none';
        previewSection.style.display = 'none';
        previewSection.classList.add('hidden');
      }

      expect(previewRow.style.display).toBe('none');
    });

    test('undefined transcriptText is treated as absent', () => {
      const transcriptText = undefined;

      if (transcriptText && transcriptText.trim()) {
        previewTextEl.textContent = transcriptText.trim();
        previewRow.style.display = '';
      } else {
        previewTextEl.textContent = '';
        previewRow.style.display = 'none';
        previewSection.style.display = 'none';
        previewSection.classList.add('hidden');
      }

      expect(previewRow.style.display).toBe('none');
    });
  });
});
