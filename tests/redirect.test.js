// The tracker moved to https://www.nstsapp.com (2026-12-01). Every page on
// this site is now a redirect there, and the old offline worker retires
// itself. This check keeps it that way: run with `npm test`.
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const root = path.join(__dirname, '..');
const TARGET = 'https://www.nstsapp.com/';

function htmlFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return ['.git', 'node_modules'].includes(e.name) ? [] : htmlFiles(p);
    return e.name.endsWith('.html') ? [p] : [];
  });
}

const pages = htmlFiles(root);
assert(pages.length > 0, 'no pages found');
for (const required of ['index.html', '404.html']) {
  assert(pages.includes(path.join(root, required)), `${required} is missing`);
}

for (const file of pages) {
  const html = fs.readFileSync(file, 'utf8');
  const name = path.relative(root, file);
  assert(html.includes(`<meta http-equiv="refresh" content="2; url=${TARGET}">`), `${name}: no meta refresh to ${TARGET} after 2 seconds`);
  // The notice stays up 2 seconds so it can be read; the cleanup still gets at most 400 ms of that.
  assert(html.includes('Promise.all([Promise.race([Promise.all(tasks), wait(400)]), wait(2000)]).then(go, go);'), `${name}: script must wait 2 seconds before going`);
  assert(html.includes('location.replace(target)') && html.includes(`var target = "${TARGET}"`), `${name}: no script redirect`);
  assert(html.includes(`<link rel="canonical" href="${TARGET}">`), `${name}: no canonical link`);
  assert(html.includes(`<a href="${TARGET}">`), `${name}: no visible link`);
  assert(!/<script[^>]+src=/.test(html), `${name}: still loads the old app's scripts`);
}

const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
assert(sw.includes('self.registration.unregister()'), 'sw.js must unregister itself');
assert(sw.includes('caches.delete'), 'sw.js must clear its caches');
assert(!/addEventListener\(\s*['"]fetch['"]/.test(sw), 'sw.js must not handle fetch');

console.log(`ok: ${pages.length} pages redirect to ${TARGET}; sw.js retires itself`);
