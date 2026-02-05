const fs = require('fs');
const os = require('os');
const path = require('path');

const { loadEnv, requireYouTubeApiKey } = require('../server/env');

describe('environment loading (.env.local)', () => {
  const ORIGINAL_ENV = process.env;

  beforeEach(() => {
    process.env = { ...ORIGINAL_ENV };
    delete process.env.YOUTUBE_API_KEY;
    delete process.env.YTA_TEST_STUB;
  });

  afterAll(() => {
    process.env = ORIGINAL_ENV;
  });

  test('loadEnv reads YOUTUBE_API_KEY from a provided envPath', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'yta-env-'));
    const envPath = path.join(dir, '.env.local');

    fs.writeFileSync(envPath, 'YOUTUBE_API_KEY=test_key_123\n', 'utf8');

    const out = loadEnv({ envPath });

    expect(out.envPath).toBe(envPath);
    expect(out.error).toBeUndefined();
    expect(process.env.YOUTUBE_API_KEY).toBe('test_key_123');
  });

  test('requireYouTubeApiKey exits with a clear error when missing', () => {
    const errSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const exitSpy = jest.spyOn(process, 'exit').mockImplementation((code) => {
      throw new Error(`process.exit:${code}`);
    });

    expect(() => requireYouTubeApiKey()).toThrow(/process\.exit:1/);
    expect(exitSpy).toHaveBeenCalledWith(1);
    expect(errSpy).toHaveBeenCalled();

    errSpy.mockRestore();
    exitSpy.mockRestore();
  });

  test('requireYouTubeApiKey does not exit when YTA_TEST_STUB=1', () => {
    process.env.YTA_TEST_STUB = '1';

    expect(() => requireYouTubeApiKey()).not.toThrow();
  });
});
