const { departments, normalizeDepartment } = require("./departments");

// Accept grouped department/year counts, never individual account records.
function buildPopulationPlan(rows, target = 10) {
  const counts = Object.fromEntries(departments.map(({ name }) => [name, [0, 0, 0, 0]]));
  const unmapped = [];
  const mappings = new Map();
  for (const { _id, count } of rows) {
    const name = normalizeDepartment(_id.department);
    const year = Number(_id.year);
    if (!name || ![1, 2, 3, 4].includes(year)) {
      unmapped.push({ department: _id.department, year: _id.year, count });
      continue;
    }
    counts[name][year - 1] += count;
    const source = String(_id.department);
    mappings.set(source, { current: source, proposed: name, count: (mappings.get(source)?.count || 0) + count });
  }
  const groups = departments.flatMap(({ name }) => [1, 2, 3, 4].map((year) => {
    const existing = counts[name][year - 1];
    return { department: name, year, existing, needed: Math.max(0, target - existing), expected: Math.max(target, existing) };
  }));
  const years = [1, 2, 3, 4].map((year) => {
    const entries = groups.filter((group) => group.year === year);
    return {
      year,
      existing: entries.reduce((sum, group) => sum + group.existing, 0),
      needed: entries.reduce((sum, group) => sum + group.needed, 0),
      expected: entries.reduce((sum, group) => sum + group.expected, 0),
    };
  });
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  const needed = groups.reduce((sum, group) => sum + group.needed, 0);
  return { groups, years, mappings: [...mappings.values()], unmapped, total, needed, expected: total + needed };
}

module.exports = { buildPopulationPlan };
