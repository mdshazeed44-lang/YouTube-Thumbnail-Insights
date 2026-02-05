const { scanChannelBackCatalog } = require('./scanner');

async function scanBackCatalog(channelUrlOrId, opts = {}) {
  return scanChannelBackCatalog(channelUrlOrId, opts);
}

module.exports = {
  scanBackCatalog
};
