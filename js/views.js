// views.js - turns data into HTML. Views only read data, they never change it.

const Views = (() => {
  const ICONS = {
    home: "M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z",
    attendance: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v5l3 2",
    tasks: "M4 6l2 2l3-4M4 16l2 2l3-4M12 7h8M12 17h8",
    staff: "M9 11a4 4 0 1 0 0-8a4 4 0 0 0 0 8M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M19 8v6M16 11h6",
    salary: "M3 6h18v13H3zM3 10h18M15 15h3"
  };
  const NAMES = { home: "Dashboard", attendance: "Attendance", tasks: "Tasks", staff: "Staff", salary: "Salary" };
  const STATUS = {
    present: ["Present, on time", "good"], late: ["Present, late", "warn"],
    pending: ["Waiting for the boss", "warn"], rejected: ["Rejected by the boss", "bad"]
  };

  // Makes typed text safe, so it cannot run as HTML (prevents script injection)
  function safe(text) {
    return String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  }
  const rupees = (n) => "Rs. " + Math.round(n).toLocaleString("en-US");

  // ----- Reusable parts -----
  function statusPill(record) {
    if (!record) return `<span class="pill muted">Not checked in</span>`;
    const [text, colour] = STATUS[record.status];
    return `<span class="pill ${colour}">${text}</span>`;
  }
  const field = (label, name, attributes = "") => `<label>${label} <input name="${name}" ${attributes}></label>`;
  const stat = (label, value) => `<div class="card"><p class="muted">${label}</p><p class="big">${value}</p></div>`;
  const options = (employees) => employees.map((e) => `<option value="${e.id}">${safe(e.name)}</option>`).join("");

  function menu(pages, current) {
    return pages.map((p) => `
      <button data-page="${p}" ${p === current ? 'aria-current="page"' : ""}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[p]}"/></svg>${NAMES[p]}
      </button>`).join("");
  }

  // ----- Pages. "s" holds: data, role, user, today -----
  const recordOf = (s, e) => Rules.todaysCheckIn(s.data.checkIns, e.id, s.today);

  function home(s) {
    const people = s.role === "boss" ? s.data.employees : [s.user];
    const records = people.map((e) => recordOf(s, e));
    const count = (...names) => records.filter((r) => r && names.includes(r.status)).length;
    const ids = people.map((e) => e.id);
    const open = s.data.tasks.filter((t) => ids.includes(t.employeeId) && t.progress < 100).length;
    return `
      <div class="grid">
        ${stat("Present today", `${count("present", "late")} of ${people.length}`)}
        ${stat("Waiting for the boss", count("pending"))}
        ${stat("Open tasks", open)}
      </div>
      <div class="card"><h3>Today</h3>
        ${people.map((e) => `<div class="row"><span><strong>${safe(e.name)}</strong><br><span class="muted">${safe(e.job)}</span></span>${statusPill(recordOf(s, e))}</div>`).join("")}
      </div>
      <div class="card"><h3>Sample week</h3>
        <canvas id="bars" width="640" height="190" role="img" aria-label="Bar chart: people on time and late, Monday to Friday"></canvas>
        <p class="muted">Sample figures. Lower part: on time. Upper part: late.</p>
      </div>`;
  }

  function attendance(s) {
    if (s.role === "boss") {
      const waiting = s.data.employees.filter((e) => recordOf(s, e)?.status === "pending");
      return `<div class="card"><h3>Requests from another Wi-Fi</h3>
        ${waiting.length ? "" : `<p class="muted">No requests are waiting.</p>`}
        ${waiting.map((e) => `<div class="row">
          <span><strong>${safe(e.name)}</strong><br><span class="muted">Checked in at ${safe(recordOf(s, e).time)}</span></span>
          <span class="actions">
            <button class="btn primary" data-decide="present" data-id="${e.id}">Accept as present</button>
            <button class="btn" data-decide="late" data-id="${e.id}">Accept as late</button>
            <button class="btn" data-decide="rejected" data-id="${e.id}">Reject</button>
          </span></div>`).join("")}</div>`;
    }
    const record = recordOf(s, s.user);
    const locked = Rules.canCheckIn(record) ? "" : "disabled";
    return `<div class="card">
        <canvas id="ring" width="200" height="200" role="img" aria-label="Check-in ring"></canvas>
        <p>${statusPill(record)}</p>
        <label>Wi-Fi network (simulated)
          <select id="network" ${locked}><option value="office">Office Wi-Fi</option><option value="other">Another Wi-Fi</option></select>
        </label>
        <button class="btn primary wide" id="checkInBtn" ${locked}>Check in</button>
      </div>`;
  }

  function tasks(s) {
    const list = s.role === "boss" ? s.data.tasks : s.data.tasks.filter((t) => t.employeeId === s.user.id);
    const nameOf = (id) => s.data.employees.find((e) => e.id === id).name;
    const form = s.role !== "boss" ? "" : `
      <form class="card" data-form="task" novalidate><h3>Assign a task</h3>
        ${field("Task name", "title")}
        <div class="two"><label>Employee <select name="employeeId">${options(s.data.employees)}</select></label>
        ${field("Deadline", "deadline", `type="date" min="${s.today}"`)}</div>
        <p class="form-error" role="alert"></p><button class="btn primary">Assign task</button>
      </form>`;
    return form + (list.length ? "" : `<p class="muted">No tasks yet.</p>`) + list.map((t) => `
      <div class="card">
        <div class="row"><strong>${safe(t.title)}</strong><span class="muted">${safe(nameOf(t.employeeId))} | due ${safe(t.deadline)}</span></div>
        <div class="bar"><div style="transform: scaleX(${t.progress / 100})"></div></div>
        <div class="row"><span>${t.progress === 100 ? "Done" : t.progress + "% complete"}</span>
          ${s.role === "employee" && t.progress < 100 ? `<button class="btn" data-progress="${t.id}">Add 25%</button>` : ""}</div>
      </div>`).join("");
  }

  function staff(s) {
    return `
      <form class="card" data-form="employee" novalidate><h3>Add an employee</h3>
        <div class="two">${field("Name", "name")}${field("Job", "job")}${field("Basic salary (Rs.)", "basicSalary", 'inputmode="numeric"')}</div>
        <p class="form-error" role="alert"></p><button class="btn primary">Add employee</button>
      </form>
      <div class="card"><h3>All staff</h3>${s.data.employees.map((e) =>
        `<div class="row"><span><strong>${safe(e.name)}</strong><br><span class="muted">${safe(e.job)}</span></span><span>${rupees(e.basicSalary)}</span></div>`).join("")}</div>`;
  }

  function salary(s) {
    const people = s.role === "boss" ? s.data.employees : [s.user];
    return people.map((e) => {
      const r = Rules.calculateSalary(e);
      return `<div class="card"><h3>${safe(e.name)}</h3>
        <div class="row"><span>Basic salary</span><span>${rupees(e.basicSalary)}</span></div>
        <div class="row"><span>Overtime (${e.overtimeHours} hours)</span><span class="good">+ ${rupees(r.overtime)}</span></div>
        <div class="row"><span>Absent (${e.absentDays} days)</span><span class="bad">− ${rupees(r.absent)}</span></div>
        <div class="row"><strong>Net salary</strong><strong>${rupees(r.net)}</strong></div>
        ${s.role !== "boss" ? "" : `<form data-form="month" data-id="${e.id}" novalidate>
          <div class="two">${field("Overtime hours", "overtimeHours", `value="${e.overtimeHours}"`)}${field("Absent days", "absentDays", `value="${e.absentDays}"`)}</div>
          <p class="form-error" role="alert"></p><button class="btn">Update salary</button></form>`}
      </div>`;
    }).join("");
  }

  return { NAMES, menu, options, pages: { home, attendance, tasks, staff, salary } };
})();
