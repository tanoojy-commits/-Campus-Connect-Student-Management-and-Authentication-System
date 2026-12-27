const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const Assessment = require("../models/Assessment");
const subjects = require("../shared/subjects.json");
const { departments } = require("../utils/departments");
const { snapshot } = require("../utils/activityLog");

const valid = {
  studentId: new mongoose.Types.ObjectId(), department: "AIDE", year: 1,
  subject: subjects[0], assessmentName: "Assignment 1", assessmentDate: "2026-12-27",
  recordedBy: new mongoose.Types.ObjectId(),
  maximumMarks: 20, obtainedMarks: 15,
};

test("department and subject lists match the requested scope", () => {
  assert.deepEqual(departments.map(d => d.name), ["AIDE", "AIML", "AIDS", "AIQE", "AIAGA", "CSE CORE"]);
  assert.equal(subjects.length, 4);
});
test("assessment accepts valid marks and rejects out-of-range marks", async () => {
  await new Assessment(valid).validate();
  await assert.rejects(new Assessment({ ...valid, obtainedMarks: 21 }).validate());
  await assert.rejects(new Assessment({ ...valid, obtainedMarks: -1 }).validate());
  await assert.rejects(new Assessment({ ...valid, year: 5 }).validate());
  await assert.rejects(new Assessment({ ...valid, subject: "Other" }).validate());
});
test("student activity snapshots omit credential fields", () => {
  assert.deepEqual(snapshot("students", { name: "Example", password: "excluded", token: "excluded" }), { name: "Example" });
});
