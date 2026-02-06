// Minimal test shim: export the Express app instance without starting the server
// Some tests import '../../src/app' expecting an Express app to exist.

const app = require('./server');

module.exports = app;
