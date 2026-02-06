const fs = require('fs').promises
const path = require('path')

async function readJSON(relativePath) {
  const abs = path.isAbsolute(relativePath) ? relativePath : path.join(process.cwd(), relativePath)
  const raw = await fs.readFile(abs, 'utf8')
  return JSON.parse(raw)
}

module.exports = {
  readJSON
}
