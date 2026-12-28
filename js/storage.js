// storage.js - saves and loads the data in the browser (localStorage).

const Store = (() => {
  const KEY = "office-crew-v2";

  // Sample data. These are not real people.
  function sampleData() {
    return {
      employees: [
        { id: 1, name: "Ali Khan", job: "Video editor", basicSalary: 52000, overtimeHours: 6, absentDays: 1 },
        { id: 2, name: "Sana Malik", job: "Designer", basicSalary: 60000, overtimeHours: 0, absentDays: 0 }
      ],
      checkIns: {},
      tasks: [
        { id: 1, title: "Summer promo video", employeeId: 1, deadline: "2027-01-08", progress: 50 },
        { id: 2, title: "Product photo edit", employeeId: 1, deadline: "2027-01-12", progress: 0 },
        { id: 3, title: "Podcast cover", employeeId: 2, deadline: "2027-01-10", progress: 75 }
      ]
    };
  }

  // Saved data can be damaged or old, so its shape is checked before use.
  function isValid(data) {
    return Boolean(data) && Array.isArray(data.employees) && data.employees.length > 0
      && Array.isArray(data.tasks)
      && typeof data.checkIns === "object" && data.checkIns !== null
      && data.employees.every((e) => Number.isInteger(e?.id) && typeof e.name === "string"
        && typeof e.job === "string"
        && [e.basicSalary, e.overtimeHours, e.absentDays].every(Number.isFinite))
      && data.tasks.every((t) => Number.isInteger(t?.id) && typeof t.title === "string"
        && typeof t.deadline === "string" && Number.isFinite(t.progress)
        && data.employees.some((e) => e.id === t.employeeId));
  }

  function load(storage) {
    try {
      const text = storage.getItem(KEY);
      if (text === null) return { data: sampleData(), warning: "" };
      const data = JSON.parse(text);
      if (isValid(data)) return { data, warning: "" };
    } catch (error) {
      console.warn("Could not read saved data:", error.message);
    }
    return { data: sampleData(), warning: "Saved data was damaged, so sample data was loaded." };
  }

  // Returns false when the browser refuses to save (private mode, full storage).
  function save(storage, data) {
    try {
      storage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch (error) {
      console.warn("Could not save data:", error.message);
      return false;
    }
  }

  return { KEY, sampleData, isValid, load, save };
})();

if (typeof module !== "undefined") module.exports = Store;
