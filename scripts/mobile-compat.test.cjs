const { createRequire } = require("node:module");
const assert = require("node:assert/strict");
const test = require("node:test");
const mobile = createRequire(require.resolve("../packages/mobile/package.json"));
const dependency = name => createRequire(mobile.resolve(name));
test("Expo Router decodes invite parameters with the patched URI decoder", () => {
  const query = dependency("expo-router")("query-string");
  assert.equal(query.parse("room=AB%43DEF").room, "ABCDEF");
  assert.doesNotThrow(() => query.parse("ref=%E0%A4%A"));
});
test("native SVG selectors compile", () => {
  const css = dependency("react-native-svg")("css-select");
  assert.equal(typeof css.compile("svg > path.card"), "function");
  const svg = { type: "tag", name: "svg", attribs: {}, children: [] };
  const path = { type: "tag", name: "path", attribs: { class: "card" }, parent: svg, children: [] };
  svg.children.push(path);
  assert.equal(css.is(path, "svg > path.card"), true);
  assert.equal(css.is(path, "svg > rect.card"), false);
});
test("legacy glob callback and synchronous API agree", async () => {
  const glob = require("../packages/glob-compat");
  const pattern = "packages/mobile/app.json";
  const paths = await require("node:util").promisify(glob)(pattern);
  assert.deepEqual(paths, [pattern]);
  assert.deepEqual(paths, glob.sync(pattern));
});
