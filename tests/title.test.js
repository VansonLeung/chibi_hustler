const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('title waits for complete images before caching any animation layers', () => {
  const images = {};
  const source = fs.readFileSync(require.resolve('../title.js'), 'utf8');
  const scene = vm.runInNewContext(source + '\ntitleScene', {
    img(name) {
      return (images[name] = { complete: true, naturalWidth: 1672 });
    },
    canvas: {},
    window: { addEventListener() {} },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    document: {
      createElement() {
        assert.fail('Created a layer before all title images were drawable');
      },
    },
  });

  for (const name of ['portrait', 'title', 'rooftop']) {
    // The header has arrived but the rest of the WebP is still in flight.
    const image = images[name];
    image.complete = false;
    scene.frame(0);
    // A failed download also reports complete, but has no intrinsic width.
    image.complete = true;
    image.naturalWidth = 0;
    scene.frame(1);
    image.naturalWidth = 1672;
  }
});
