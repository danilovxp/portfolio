const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const project = file => path.join(__dirname, '..', file);

test('the menu button opens and closes every navigation item repeatedly', () => {
  const html = fs.readFileSync(project('src/index.html'), 'utf8');
  const elements = Array.from(html.matchAll(/class="([^"]+)"/g), match => {
    const classes = new Set(match[1].split(/\s+/));
    const listeners = new Map();
    return {
      classes,
      classList: {
        add: (...keys) => keys.forEach(key => classes.add(key)),
        remove: (...keys) => keys.forEach(key => classes.delete(key)),
        contains: key => classes.has(key),
        toggle(key, force = !classes.has(key)) {
          if (force) classes.add(key);
          else classes.delete(key);
          return force;
        }
      },
      addEventListener(type, listener) { listeners.set(type, listener); },
      click() {
        const handler = listeners.get('click') || this.onclick;
        assert.equal(typeof handler, 'function');
        handler.call(this, { type: 'click', target: this, currentTarget: this });
      }
    };
  });
  const all = selector => {
    assert.match(selector, /^\.[\w-]+$/, 'expected a simple class selector');
    return elements.filter(el => el.classes.has(selector.slice(1)));
  };
  const one = selector => all(selector)[0];
  vm.runInNewContext(fs.readFileSync(project('src/js/index.js'), 'utf8'), {
    document: { querySelector: one, querySelectorAll: all }
  });
  const button = one('.menu-btn');
  const items = all('.nav-item');
  assert.ok(items.length > 1);
  for (const selector of ['.menu-btn', '.menu', '.menu-nav', '.menu-branding', '.current']) {
    assert.ok(one(selector), selector);
  }
  const panels = [one('.menu'), one('.menu-nav'), one('.menu-branding'), ...items];
  for (const open of [true, false, true, false]) {
    button.click();
    assert.equal(button.classes.has('close'), open);
    for (const panel of panels) assert.equal(panel.classes.has('show'), open);
    assert.ok(one('.current').classes.has('nav-item'));
  }
});
