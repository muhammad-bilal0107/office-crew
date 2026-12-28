// app.js - controller. Connects buttons and forms with the rules, storage and views.

(() => {
  const PAGES = { boss: ["home", "attendance", "tasks", "staff", "salary"], employee: ["home", "attendance", "tasks", "salary"] };
  const SAMPLE_WEEK = [
    { day: "Mon", onTime: 11, late: 1 }, { day: "Tue", onTime: 10, late: 2 }, { day: "Wed", onTime: 12, late: 0 },
    { day: "Thu", onTime: 9, late: 3 }, { day: "Fri", onTime: 11, late: 1 }
  ];

  const $ = (id) => document.getElementById(id);
  const loaded = Store.load(localStorage);
  let data = loaded.data;
  let role = null;          // "employee" or "boss"
  let userId = null;
  let page = "home";
  let undoCopy = null;      // data before the last change
  let toastTimer = null;

  // Local date as YYYY-MM-DD
  function today() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  // ----- Messages -----
  function toast(message, canUndo = false) {
    $("toastText").textContent = message;
    $("undoBtn").hidden = !canUndo;
    $("toast").hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { $("toast").hidden = true; }, 6000);
  }

  // All changes go through this one function, so saving and Undo always work.
  // If action() throws, nothing is saved and the old data is put back.
  function change(message, action) {
    const before = JSON.stringify(data);
    try {
      action();
    } catch (error) {
      data = JSON.parse(before);
      throw error;
    }
    undoCopy = before;
    const saved = Store.save(localStorage, data);
    render();
    toast(saved ? message : message + " (not saved: browser storage is off)", true);
  }

  // ----- Screen -----
  function render() {
    $("login").hidden = role !== null;
    $("app").hidden = role === null;
    if (!role) { $("loginEmployee").innerHTML = Views.options(data.employees); return; }

    const state = { data, role, user: data.employees.find((e) => e.id === userId), today: today() };
    $("menu").innerHTML = Views.menu(PAGES[role], page);
    $("pageTitle").textContent = `${Views.NAMES[page]} (${role === "boss" ? "Boss" : state.user.name})`;
    $("page").innerHTML = Views.pages[page](state);

    if ($("bars")) drawBars($("bars"), SAMPLE_WEEK);
    if ($("ring")) {
      const record = Rules.todaysCheckIn(data.checkIns, userId, state.today);
      const amount = Rules.canCheckIn(record) ? 0 : record.status === "pending" ? 0.5 : 1;
      animateRing($("ring"), amount, record ? record.time : "Not in");
    }
  }

  function login(newRole, id) {
    role = newRole; userId = id; page = "home"; undoCopy = null;
    render();
  }

  // ----- Actions -----
  function checkIn() {
    const now = new Date(), network = $("network").value;
    const status = Rules.attendanceStatus(network, now.getHours() * 60 + now.getMinutes());
    const time = now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    change(status === "pending" ? "Sent to the boss for approval" : `Checked in at ${time}`, () => {
      data.checkIns[userId] = { date: today(), time, network, status };
    });
  }

  function undo() {
    if (!undoCopy) return;
    data = JSON.parse(undoCopy);
    undoCopy = null;
    Store.save(localStorage, data);
    render();
    toast("Change undone");
  }

  function switchTheme(button) {
    const root = document.documentElement, light = root.dataset.theme === "light";
    root.dataset.theme = light ? "dark" : "light";
    button.textContent = light ? "Light theme" : "Dark theme";
    render();
  }

  const FORMS = {
    task: (input) => change("Task assigned", () => data.tasks.unshift(Rules.createTask(input, data.tasks, data.employees, today()))),
    employee: (input) => change("Employee added", () => data.employees.push(Rules.createEmployee(input, data.employees))),
    month: (input, id) => change("Salary updated", () => {
      data.employees = data.employees.map((e) => (e.id === id ? Rules.updateMonth(e, input) : e));
    })
  };

  // ----- Events -----
  function handleClick(b) {
    if (b.id === "employeeLogin") login("employee", Number($("loginEmployee").value));
    else if (b.id === "bossLogin") login("boss", null);
    else if (b.id === "logoutBtn") { $("toast").hidden = true; login(null, null); }
    else if (b.id === "themeBtn") switchTheme(b);
    else if (b.id === "undoBtn") undo();
    else if (b.id === "checkInBtn") checkIn();
    else if (b.dataset.page) { page = b.dataset.page; render(); }
    else if (b.dataset.decide) {
      const id = Number(b.dataset.id);
      change("Decision saved", () => { data.checkIns[id] = Rules.decide(data.checkIns[id], b.dataset.decide); });
    }
    else if (b.dataset.progress) {
      const task = data.tasks.find((t) => t.id === Number(b.dataset.progress));
      change("Progress updated", () => { task.progress = Rules.addProgress(task.progress); });
    }
  }

  document.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    try {
      handleClick(button);
    } catch (error) {
      console.error(error);
      toast("Something went wrong. Nothing was changed.");
    }
  });

  document.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.target;
    try {
      FORMS[form.dataset.form](Object.fromEntries(new FormData(form)), Number(form.dataset.id));
    } catch (error) {
      const isUserMistake = error instanceof Rules.ValidationError;
      if (!isUserMistake) console.error(error);
      form.querySelector(".form-error").textContent = isUserMistake ? error.message : "Something went wrong. Nothing was changed.";
    }
  });

  render();
  if (loaded.warning) toast(loaded.warning);
})();
