// Simple deterministic stub retriever for tests
// Exports a getTranscript(url) function that returns a fixed transcript

module.exports = {
  async getTranscript(url) {
    // Return a predictable, short transcript useful for unit tests
    return `This is a test transcript. It contains multiple sentences. Topic: testing. Topic: unit tests.`;
  }
};
