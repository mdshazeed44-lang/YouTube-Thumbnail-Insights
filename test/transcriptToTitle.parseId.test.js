const { parseYouTubeId } = require('../server/transcriptToTitle');

test('parse direct id', () => {
  expect(parseYouTubeId('dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
});

test('parse watch url', () => {
  expect(parseYouTubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
});

test('parse youtu.be short url with time param', () => {
  expect(parseYouTubeId('https://youtu.be/dQw4w9WgXcQ?t=43')).toBe('dQw4w9WgXcQ');
});

test('parse embed url', () => {
  expect(parseYouTubeId('https://www.youtube.com/embed/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
});

test('parse shorts url', () => {
  expect(parseYouTubeId('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
});

test('invalid urls return null', () => {
  expect(parseYouTubeId('https://example.com/watch?v=abcdefg')).toBe(null);
  expect(parseYouTubeId(null)).toBeNull();
  expect(parseYouTubeId('')).toBeNull();
});
