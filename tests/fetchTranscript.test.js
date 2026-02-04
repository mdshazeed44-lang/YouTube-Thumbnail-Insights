const { extractVideoId } = require('../server/api/fetchTranscript');
const assert = require('assert');

describe('fetchTranscript utils', () => {
  it('extracts id from full youtube url', () => {
    const id = extractVideoId('https://www.youtube.com/watch?v=ABCDEFGHIJK');
    assert.strictEqual(id, 'ABCDEFGHIJK');
  });

  it('extracts id from short youtu.be url', () => {
    const id = extractVideoId('https://youtu.be/ABCDEFGHIJK');
    assert.strictEqual(id, 'ABCDEFGHIJK');
  });

  it('accepts raw id', () => {
    const id = extractVideoId('ABCDEFGHIJK');
    assert.strictEqual(id, 'ABCDEFGHIJK');
  });

  it('returns null for invalid input', () => {
    const id = extractVideoId('https://example.com');
    assert.strictEqual(id, null);
  });
});
