const fs = require('fs').promises
const path = require('path')

const DATA_DIR = process.env.RETRIEVER_DATA_DIR || path.join(process.cwd(), 'data', 'retriever')

async function ensureDir(dir) {
  try {
    await fs.mkdir(dir, { recursive: true })
  } catch (e) {
    // ignore if exists
  }
}

function getFilePath(creatorId) {
  const safe = String(creatorId).replace(/[^a-zA-Z0-9_-]/g, '_')
  return path.join(DATA_DIR, `${safe}.json`)
}

async function readJSON(relativePath) {
  const abs = path.isAbsolute(relativePath) ? relativePath : path.join(process.cwd(), relativePath)
  const raw = await fs.readFile(abs, 'utf8')
  return JSON.parse(raw)
}

// Load titles for a creator from file storage
async function load(creatorId) {
  try {
    const filePath = getFilePath(creatorId)
    const raw = await fs.readFile(filePath, 'utf8')
    return JSON.parse(raw)
  } catch (e) {
    // File doesn't exist or invalid JSON - return empty array
    return []
  }
}

// Append a title entry for a creator
async function append(creatorId, entry) {
  await ensureDir(DATA_DIR)
  const filePath = getFilePath(creatorId)
  const existing = await load(creatorId)
  existing.push(entry)
  await fs.writeFile(filePath, JSON.stringify(existing, null, 2))
}

module.exports = {
  readJSON,
  load,
  append
}
