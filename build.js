// Bundle the same local game as one offline HTML file for sharing.
const fs = require('node:fs');
process.chdir(__dirname);
const read = (name) => fs.readFileSync(name, 'utf8');
const data = (name) => {
  const mime = { webp: 'image/webp', png: 'image/png', woff2: 'font/woff2' }[name.split('.').pop()];
  return 'data:' + mime + ';base64,' + fs.readFileSync('assets/' + name).toString('base64');
};
const sprites = Object.fromEntries(
  [
    'title',
    'rooftop',
    'portrait',
    'harbor',
    'shrine',
    'palace',
    'boss0',
    'boss1',
    'boss2',
    'boss3',
    'arena',
    'head0',
    'head1',
    'head2',
    'head3',
    'head4',
    'head5',
    'head6',
    'head7',
  ].map((id) => [id, data(id + '.webp')]),
);
const style = read('style.css').replace(
  /url\(["']?assets\/([\w.-]+)["']?\)/g,
  (_, name) => 'url(' + data(name) + ')',
);
const scripts = ['combat', 'art', 'scenery', 'title', 'title-music', 'rock-music', 'game']
  .map((name) => read(name + '.js'))
  .join('\n');
const licenses = ['nunito', 'lilita-one']
  .map((name) => read('assets/' + name + '-LICENSE.txt'))
  .join('\n');
const html = read('index.html')
  .replace(/^ *<link rel="(?:preload|manifest)"[^>]+>\n/gm, '')
  .replace(/href="assets\/([\w-]+\.png)"/g, (_, name) => 'href="' + data(name) + '"')
  .replace('<link rel="stylesheet" href="style.css" />', () => '<style>' + style + '</style>')
  .replace(
    /<script src="combat.js">[\s\S]*?<\/body>/,
    () =>
      '<script>window.embeddedImages=' +
      JSON.stringify(sprites) +
      ';\n' +
      scripts +
      '\n</script>\n</body>',
  )
  .replace('</html>', () => '<!--\n' + licenses + '\n-->\n</html>');
fs.writeFileSync('Chibi Hustler.html', html);
