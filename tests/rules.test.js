// Run with: npm test
const test = require("node:test");
const assert = require("node:assert/strict");
const Rules = require("../js/rules.js");

const TODAY = "2026-12-28";
const staff = [{ id: 1, name: "Ali Khan" }];
const invalid = (action) => assert.throws(action, Rules.ValidationError);

test("office check-in at exactly 10:00 is on time", () => assert.equal(Rules.attendanceStatus("office", 600), "present"));
test("office check-in at 10:01 is late", () => assert.equal(Rules.attendanceStatus("office", 601), "late"));
test("check-in from another Wi-Fi waits for the boss", () => assert.equal(Rules.attendanceStatus("other", 540), "pending"));
test("unknown network fails the assertion", () => assert.throws(() => Rules.attendanceStatus("cafe", 540), /Assertion failed/));

test("yesterday's check-in does not count today", () => {
  const checkIns = { 1: { date: "2026-12-27", status: "present" } };
  assert.equal(Rules.todaysCheckIn(checkIns, 1, TODAY), null);
});
test("a person cannot check in twice, but can retry after a rejection", () => {
  assert.equal(Rules.canCheckIn({ status: "present" }), false);
  assert.equal(Rules.canCheckIn({ status: "rejected" }), true);
});
test("the boss can only decide a pending request", () => {
  assert.equal(Rules.decide({ status: "pending" }, "late").status, "late");
  assert.throws(() => Rules.decide({ status: "present" }, "late"), /Assertion failed/);
});

test("salary adds overtime and subtracts absence", () => {
  const r = Rules.calculateSalary({ basicSalary: 52000, overtimeHours: 6, absentDays: 1 });
  assert.deepEqual(r, { overtime: 1500, absent: 2000, net: 51500 });
});
test("overtime must be a number from 0 to 100", () => {
  for (const bad of ["", "abc", "-1", "101"]) invalid(() => Rules.updateMonth({}, { overtimeHours: bad, absentDays: 0 }));
  assert.equal(Rules.updateMonth({}, { overtimeHours: "100", absentDays: "0" }).overtimeHours, 100);
});

test("a valid employee is created with the next id", () => {
  const e = Rules.createEmployee({ name: " Sana ", job: "Designer", basicSalary: "60000" }, staff);
  assert.equal(e.id, 2); assert.equal(e.name, "Sana"); assert.equal(e.basicSalary, 60000);
});
test("empty name, repeated name and bad salary are refused", () => {
  invalid(() => Rules.createEmployee({ name: "  ", job: "x", basicSalary: 1 }, staff));
  invalid(() => Rules.createEmployee({ name: "ali khan", job: "x", basicSalary: 1 }, staff));
  invalid(() => Rules.createEmployee({ name: "New", job: "x", basicSalary: "-5" }, staff));
});

test("a valid task is created", () => {
  const t = Rules.createTask({ title: "Edit", employeeId: "1", deadline: TODAY }, [], staff, TODAY);
  assert.deepEqual(t, { id: 1, employeeId: 1, title: "Edit", deadline: TODAY, progress: 0 });
});
test("past dates, impossible dates and unknown employees are refused", () => {
  const make = (deadline, employeeId = 1) => () => Rules.createTask({ title: "Edit", employeeId, deadline }, [], staff, TODAY);
  invalid(make("2026-12-27")); invalid(make("2027-02-31")); invalid(make("")); invalid(make(TODAY, 9));
});
test("progress stops at 100", () => {
  assert.equal(Rules.addProgress(50), 75); assert.equal(Rules.addProgress(100), 100);
});
