// Deterministic retriever stub for tests
// Exports fetchTranscript(url) -> Promise<string>

module.exports = {
  async fetchTranscript(url) {
    // Return a simple deterministic transcript suitable for unit tests
    return `This is a test transcript. Topic: baking bread. Steps: mix ingredients, knead dough, let rise, bake at 220C. Duration: 45 minutes. Tip: use a Dutch oven.`;
  }
};
