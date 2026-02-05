const fs = require('fs')
const path = require('path')
const nock = require('nock')
const { parseCaptionsBody, stripCaptionText } = require('../../../server/transcriptToTitle')

describe('Caption format parsing and stripCaptionText', () => {
  const fixturesDir = path.resolve(__dirname, '../../../test/fixtures/captions')
  const srt = fs.readFileSync(path.join(fixturesDir, 'sample_en.srt'), 'utf8')
  const xml = fs.readFileSync(path.join(fixturesDir, 'sample_en.xml'), 'utf8')

  test('stripCaptionText should normalize SRT to plain text', () => {
    const stripped = stripCaptionText(srt)
    expect(typeof stripped).toBe('string')
    expect(stripped.length).toBeGreaterThan(20)
    expect(stripped).toMatch(/capybara/i)
  })

  test('stripCaptionText should normalize XML timedtext to plain text', () => {
    const stripped = stripCaptionText(xml)
    expect(typeof stripped).toBe('string')
    expect(stripped.length).toBeGreaterThan(20)
    expect(stripped).toMatch(/capybara/i)
  })

  test('parseCaptionsBody fallback handles both SRT and XML', () => {
    const srtParsed = parseCaptionsBody(srt)
    const xmlParsed = parseCaptionsBody(xml)
    expect(srtParsed.trim().length).toBeGreaterThan(20)
    expect(xmlParsed.trim().length).toBeGreaterThan(20)
    expect(srtParsed).toMatch(/capybara/i)
    expect(xmlParsed).toMatch(/capybara/i)
  })
})
