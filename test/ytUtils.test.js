const { extractVideoId } = require('../server/ytUtils');

test('extract from simple id', () => {
  expect(extractVideoId('dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
});

test('extract from youtube watch URL', () => {
  expect(extractVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
});

test('extract from youtu.be short link', () => {
  expect(extractVideoId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
});

test('extract from shorts URL', () => {
  expect(extractVideoId('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
});

test('extract from messy string containing id', () => {
  expect(extractVideoId('watch?v=dQw4w9WgXcQ&t=30s')).toBe('dQw4w9WgXcQ');
});

test('returns null for invalid input', () => {
  expect(extractVideoId('not a video')).toBeNull();
});
