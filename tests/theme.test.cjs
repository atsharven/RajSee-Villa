const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = readFileSync(path.join(__dirname, "../src/viewer/theme.js"), "utf8");

function createTheme(savedTheme, storageThrows = false) {
  const attributes = {};
  const listeners = {};
  const root = { dataset: {} };
  const button = {
    textContent: "",
    setAttribute: (name, value) => { attributes[name] = value; },
    addEventListener: (name, listener) => { listeners[name] = listener; },
  };
  const themeColor = {};
  const writes = [];
  const storage = {
    getItem: () => {
      if (storageThrows) throw Error("storage unavailable");
      return savedTheme;
    },
    setItem: (...values) => {
      if (storageThrows) throw Error("storage unavailable");
      writes.push(values);
    },
  };
  const warnings = [];
  vm.runInNewContext(source, {
    document: {
      documentElement: root,
      getElementById: () => button,
      querySelector: () => themeColor,
    },
    localStorage: storage,
    console: { warn: (...values) => warnings.push(values) },
  });
  return { root, button, attributes, listeners, themeColor, writes, warnings };
}

test("The saved theme is applied and the toggle persists changes", () => {
  const state = createTheme("dark");
  assert.equal(state.root.dataset.theme, "dark");
  assert.equal(state.attributes["aria-checked"], "true");
  assert.equal(state.themeColor.content, "#141a18");

  state.listeners.click();
  assert.equal(state.root.dataset.theme, "light");
  assert.equal(state.attributes["aria-checked"], "false");
  assert.equal(state.themeColor.content, "#ebe7df");
  assert.deepEqual(state.writes, [["rajsee-theme", "light"]]);
});

test("Theme toggling still works when browser storage is unavailable", () => {
  const state = createTheme(undefined, true);
  assert.equal(state.attributes["aria-checked"], "false");
  assert.equal(state.root.dataset.theme, "light");
  state.listeners.click();
  assert.equal(state.root.dataset.theme, "dark");
  assert.equal(state.attributes["aria-checked"], "true");
  assert.equal(state.warnings.length, 2);
});
