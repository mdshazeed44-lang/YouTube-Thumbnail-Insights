const cache = require('../server/transcriptCache');
const assert = require('assert');

describe('transcriptCache', ()=>{
  beforeEach(()=> cache.clear());

  it('stores and retrieves values', ()=>{
    cache.put('a','hello', 1000);
    const v = cache.get('a');
    assert.strictEqual(v,'hello');
  });

  it('expires entries', (done)=>{
    cache.put('x','bye', 10);
    setTimeout(()=>{
      const v = cache.get('x');
      try {
        assert.strictEqual(v, null);
        done();
      } catch (e) { done(e); }
    }, 30);
  });
});
