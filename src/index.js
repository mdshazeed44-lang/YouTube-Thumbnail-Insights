const app = require('./server');

const PORT = process.env.PORT || 3847;

if (require.main === module) {
  app.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`YouTube Title Analyzer running at http://localhost:${PORT}`);
  });
}

module.exports = app;
