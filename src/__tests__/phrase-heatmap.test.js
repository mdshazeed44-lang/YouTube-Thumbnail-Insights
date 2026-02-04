const heatmap = require('../routes/api/phrase-heatmap');
const httpMocks = require('node-mocks-http');

test('phrase heatmap returns phrases from transcript', async () => {
  const req = httpMocks.createRequest({method:'POST', body:{transcript:'How to bake a cake quickly. Bake cake recipe. Quick cake.'}});
  const res = httpMocks.createResponse();
  await heatmap(req,res);
  const data = res._getJSONData();
  expect(Array.isArray(data.phrases)).toBe(true);
  expect(data.phrases.length).toBeGreaterThan(0);
  const phrases = data.phrases.map(p=>p.phrase);
  expect(phrases).toContain('cake');
});
