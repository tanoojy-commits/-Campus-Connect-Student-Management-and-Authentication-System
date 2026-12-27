const departments = require("../shared/departments.json");

function normalizeDepartment(value) {
  if (typeof value !== "string") return null;
  const key = value.trim().replace(/\s+/g, " ").toLowerCase();
  return departments.find(({ name, aliases }) =>
    [name, ...aliases].some((entry) => entry.toLowerCase() === key)
  )?.name || null;
}

function departmentPattern(value) {
  const name = normalizeDepartment(value);
  if (!name) return null;
  const entry = departments.find((department) => department.name === name);
  const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+");
  return new RegExp(`^\\s*(?:${[entry.name, ...entry.aliases].map(escape).join("|")})\\s*$`, "i");
}

module.exports = { departments, normalizeDepartment, departmentPattern };
