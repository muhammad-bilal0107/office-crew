const test = require("node:test");
const assert = require("node:assert/strict");
const Store = require("../js/storage.js");

// A small stand-in for the browser's localStorage
function fakeStorage(text = null) {
  return { text, getItem() { return this.text; }, setItem(_, value) { this.text = value; } };
}

test("first run loads sample data without a warning", () => {
  const { data, warning } = Store.load(fakeStorage());
  assert.ok(Store.isValid(data)); assert.equal(warning, "");
});
test("saved data can be loaded again", () => {
  const storage = fakeStorage(), data = Store.sampleData();
  data.employees[0].name = "Changed";
  assert.equal(Store.save(storage, data), true);
  assert.equal(Store.load(storage).data.employees[0].name, "Changed");
});
test("damaged data does not crash the app", () => {
  for (const bad of ["{}", "null", "not json", '{"employees":[],"tasks":[],"checkIns":{}}']) {
    const { data, warning } = Store.load(fakeStorage(bad));
    assert.ok(Store.isValid(data)); assert.match(warning, /damaged/);
  }
});
test("save reports failure when storage is blocked", () => {
  const blocked = { setItem() { throw new Error("blocked"); } };
  assert.equal(Store.save(blocked, Store.sampleData()), false);
});
