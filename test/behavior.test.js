const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('the menu button opens and closes every navigation item repeatedly', () => {
  const html = fs.readFileSync('src/index.html', 'utf8');
  const elements = Array.from(html.matchAll(/class="([^"]+)"/g), match => {
    const classes = new Set(match[1].split(/\s+/));
    return {
      classes,
      classList: { add: key => classes.add(key), remove: key => classes.delete(key) },
      addEventListener(type, listener) { this[type] = listener; }
    };
  });
  const all = selector => elements.filter(el => el.classes.has(selector.slice(1)));
  const one = selector => all(selector)[0];
  vm.runInNewContext(fs.readFileSync('src/js/index.js', 'utf8'), {
    document: { querySelector: one, querySelectorAll: all }
  });
  const button = one('.menu-btn');
  const items = all('.nav-item');
  assert.ok(items.length > 1);
  const panels = [one('.menu'), one('.menu-nav'), one('.menu-branding'), ...items];
  for (const open of [true, false, true, false]) {
    button.click();
    assert.equal(button.classes.has('close'), open);
    for (const panel of panels) assert.equal(panel.classes.has('show'), open);
    assert.ok(one('.current').classes.has('nav-item'));
  }
});
