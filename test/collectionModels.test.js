const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const models = require("../database/collectionModels");

test("collection names are explicit", () => {
  for (const [name, model] of Object.entries(models)) assert.equal(model.collection.name, name);
  assert.equal(Object.keys(models).length, 6);
});

test("student department and year are validated", async () => {
  const userId = new mongoose.Types.ObjectId();
  const student = { userId, studentId: "252U1R8000", department: "AIDE", year: 1 };
  await new models.students(student).validate();
  await assert.rejects(new models.students({ ...student, department: "Civil" }).validate());
  await assert.rejects(new models.students({ ...student, year: 5 }).validate());
});

test("leave dates must be ordered", async () => {
  const studentId = new mongoose.Types.ObjectId();
  const leave = { studentId, fromDate: "2026-12-27", toDate: "2026-12-28", reason: "Example" };
  await new models.leaves(leave).validate();
  await assert.rejects(new models.leaves({ ...leave, toDate: "2026-12-26" }).validate());
});
