const test = require("node:test");
const assert = require("node:assert/strict");
const { buildPopulationPlan } = require("../utils/studentPopulationPlan");

test("combines recognized aliases within each year", () => {
  const plan = buildPopulationPlan([
    { _id: { department: "cse", year: 2 }, count: 2 },
    { _id: { department: "Computer Science", year: 2 }, count: 1 },
    { _id: { department: "CSE", year: 1 }, count: 4 },
  ]);
  const secondYear = plan.groups.find((group) => group.department === "Computer Science Engineering" && group.year === 2);
  assert.equal(secondYear.existing, 3);
  assert.equal(secondYear.needed, 7);
  assert.equal(plan.years[0].existing, 4);
  assert.equal(plan.years[1].expected, 60);
});

test("preserves groups above target and reports unmapped groups", () => {
  const plan = buildPopulationPlan([
    { _id: { department: "Data Science", year: 3 }, count: 12 },
    { _id: { department: "Unlisted", year: 1 }, count: 2 },
    { _id: { department: "Civil", year: 9 }, count: 1 },
  ]);
  const group = plan.groups.find((entry) => entry.department === "Data Science" && entry.year === 3);
  assert.equal(group.needed, 0);
  assert.equal(group.expected, 12);
  assert.equal(plan.unmapped.length, 2);
  assert.equal(plan.total, 15);
  assert.equal(plan.expected, 245);
});

test("empty input plans ten students for each of 24 groups", () => {
  const plan = buildPopulationPlan([]);
  assert.equal(plan.groups.length, 24);
  assert.equal(plan.needed, 240);
  assert.deepEqual(plan.years.map((year) => year.expected), [60, 60, 60, 60]);
});
