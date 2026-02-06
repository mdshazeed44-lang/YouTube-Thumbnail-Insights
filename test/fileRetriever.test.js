const { readJSON } = require('../src/services/fileRetriever')
const path = require('path')

describe('fileRetriever', () => {
  test('reads existing JSON file and parses it', async () => {
    const fixture = path.join(__dirname, '..', 'tmp_tracked_channels_smoke.json')
    const obj = await readJSON(fixture)
    expect(obj).toBeTruthy()
    expect(typeof obj).toBe('object')
  })

  test('throws on missing file', async () => {
    await expect(readJSON('nonexistent-xyz.json')).rejects.toBeTruthy()
  })
})
