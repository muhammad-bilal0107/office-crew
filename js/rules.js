// rules.js - office rules and input validation.
// This file never touches the page, so every function can be unit tested.

const Rules = (() => {
  const SHIFT_START = 10 * 60;      // 10:00 AM, in minutes after midnight
  const WORK_DAYS = 26;             // working days in a month
  const HOURS_PER_DAY = 8;
  const MAX_OVERTIME = 100;         // hours in a month
  const DECISIONS = ["present", "late", "rejected"];

  // Raised when the USER types something wrong. The message is shown on the form.
  class ValidationError extends Error {}

  // Raised when the PROGRAM is used wrongly (a bug, not a user mistake).
  function assert(condition, message) {
    if (!condition) throw new Error("Assertion failed: " + message);
  }

  // ----- Input validation -----
  function requireText(value, label, maxLength) {
    const text = String(value ?? "").trim();
    if (!text) throw new ValidationError(`${label} is required.`);
    if (text.length > maxLength) throw new ValidationError(`${label} can have at most ${maxLength} letters.`);
    return text;
  }

  function requireNumber(value, label, min, max) {
    const text = String(value ?? "").trim();
    const number = Number(text);
    if (text === "" || !Number.isFinite(number)) throw new ValidationError(`${label} must be a number.`);
    if (number < min || number > max) throw new ValidationError(`${label} must be from ${min} to ${max}.`);
    return number;
  }

  // Dates are "YYYY-MM-DD" text, so they can be compared directly.
  function requireDeadline(value, today) {
    const text = String(value ?? "").trim();
    const date = new Date(text + "T00:00:00Z");
    const isReal = /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(date.getTime())
      && date.toISOString().slice(0, 10) === text;      // refuses 2026-02-31
    if (!isReal) throw new ValidationError("Deadline must be a real date.");
    if (text < today) throw new ValidationError("Deadline cannot be in the past.");
    return text;
  }

  function nextId(list) {
    return list.reduce((highest, item) => Math.max(highest, item.id), 0) + 1;
  }

  // ----- Employees -----
  function createEmployee(input, employees) {
    const name = requireText(input.name, "Name", 40);
    if (employees.some((e) => e.name.toLowerCase() === name.toLowerCase())) {
      throw new ValidationError("An employee with this name already exists.");
    }
    return {
      id: nextId(employees), name,
      job: requireText(input.job, "Job", 40),
      basicSalary: requireNumber(input.basicSalary, "Basic salary", 1, 10000000),
      overtimeHours: 0, absentDays: 0
    };
  }

  // ----- Attendance -----
  function attendanceStatus(network, minutes) {
    assert(["office", "other"].includes(network), "unknown network");
    assert(Number.isInteger(minutes) && minutes >= 0 && minutes < 1440, "minutes must be within one day");
    if (network === "other") return "pending";          // the boss decides
    return minutes <= SHIFT_START ? "present" : "late";
  }

  // A check-in belongs to one day only. Yesterday's record is ignored.
  function todaysCheckIn(checkIns, employeeId, today) {
    const record = checkIns[employeeId];
    return record && record.date === today ? record : null;
  }

  function canCheckIn(record) {
    return !record || record.status === "rejected";
  }

  function decide(record, decision) {
    assert(record && record.status === "pending", "only a pending request can be decided");
    assert(DECISIONS.includes(decision), "unknown decision");
    return { ...record, status: decision };
  }

  // ----- Tasks -----
  function createTask(input, tasks, employees, today) {
    const employeeId = Number(input.employeeId);
    if (!employees.some((e) => e.id === employeeId)) throw new ValidationError("Choose an employee.");
    return {
      id: nextId(tasks), employeeId,
      title: requireText(input.title, "Task name", 60),
      deadline: requireDeadline(input.deadline, today),
      progress: 0
    };
  }

  function addProgress(progress) {
    return Math.min(progress + 25, 100);
  }

  // ----- Salary -----
  function calculateSalary(employee) {
    const perDay = employee.basicSalary / WORK_DAYS;
    const overtime = employee.overtimeHours * (perDay / HOURS_PER_DAY);
    const absent = employee.absentDays * perDay;
    return { overtime, absent, net: employee.basicSalary + overtime - absent };
  }

  function updateMonth(employee, input) {
    return {
      ...employee,
      overtimeHours: requireNumber(input.overtimeHours, "Overtime hours", 0, MAX_OVERTIME),
      absentDays: requireNumber(input.absentDays, "Absent days", 0, WORK_DAYS)
    };
  }

  return {
    ValidationError, requireText, requireNumber, requireDeadline, createEmployee,
    attendanceStatus, todaysCheckIn, canCheckIn, decide, createTask, addProgress,
    calculateSalary, updateMonth
  };
})();

if (typeof module !== "undefined") module.exports = Rules;   // for the unit tests
