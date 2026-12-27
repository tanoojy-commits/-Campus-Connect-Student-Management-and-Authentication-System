const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const Assessment = require("../models/Assessment");
const Student = require("../models/Student");
const ActivityLog = require("../models/ActivityLog");
const controller = require("../controllers/assessmentController");

function response() {
  return { code: 200, body: null, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } };
}

test("assessment create, publish and delete with synthetic model responses", async (t) => {
  const studentId = new mongoose.Types.ObjectId();
  const id = new mongoose.Types.ObjectId();
  const actor = new mongoose.Types.ObjectId();
  const values = { studentId: String(studentId), department: "AIDE", year: 1,
    subject: "Linear Algebra", assessmentName: "Test", assessmentDate: "2026-12-27", maximumMarks: 20, obtainedMarks: 12 };
  const document = { ...values, _id: id, studentId, published: false,
    toObject() { return { ...this }; }, async save() { return this; } };
  const logs = [];
  t.mock.method(Student, "findOne", () => ({ select: async () => ({ _id: studentId }) }));
  t.mock.method(Assessment, "create", async () => document);
  t.mock.method(Assessment, "findById", async () => document);
  t.mock.method(Assessment, "findByIdAndDelete", async () => document);
  t.mock.method(ActivityLog, "create", async (entry) => { logs.push(entry); });
  const req = { user: { id: actor, role: "admin" }, params: { id: String(id) }, body: values };
  const next = (error) => { throw error; };
  let res = response();
  await controller.createAssessment(req, res, next);
  assert.equal(res.code, 201);
  req.body = { published: true };
  res = response();
  await controller.updateAssessment(req, res, next);
  assert.equal(res.body.data.published, true);
  res = response();
  await controller.deleteAssessment(req, res, next);
  assert.equal(res.body.success, true);
  assert.deepEqual(logs.map(entry => entry.action), ["create", "publish", "delete"]);
});

test("invalid marks do not create an assessment", async () => {
  const res = response();
  await controller.createAssessment({ body: { maximumMarks: 5, obtainedMarks: 6 } }, res, (error) => { throw error; });
  assert.equal(res.code, 400);
});
