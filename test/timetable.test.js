const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const Timetable = require("../models/Timetable");
const ActivityLog = require("../models/ActivityLog");
const { students: StudentProfile } = require("../database/collectionModels");
const controller = require("../controllers/timetableController");

const id = () => new mongoose.Types.ObjectId();
const classValues = () => ({
  department: "AIDE", year: 1, day: "Monday", subject: "Linear Algebra",
  facultyName: "Example Faculty", startTime: "09:00", endTime: "10:00", roomNumber: "R101",
});
function response() {
  return { code: 200, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } };
}
const next = (error) => { throw error; };

test("schema validates times and computes occupied minutes", async () => {
  const row = new Timetable({ ...classValues(), createdBy: id() });
  await row.validate();
  assert.equal(row.occupiedMinutes.length, 60);
  assert.equal(row.occupiedMinutes[0], 540);
  assert.equal(row.occupiedMinutes[59], 599);
  assert.equal(row.toJSON().occupiedMinutes, undefined);
  await assert.rejects(new Timetable({ ...classValues(), endTime: "08:59", createdBy: id() }).validate());
  await assert.rejects(new Timetable({ ...classValues(), day: "Sunday", createdBy: id() }).validate());
});

test("create, update and delete record individual activity entries with synthetic storage", async (t) => {
  const actor = id(), entryId = id();
  const row = { ...classValues(), _id: entryId, toObject() { return { ...this }; },
    set(values) { Object.assign(this, values); }, async save() { return this; } };
  const logs = [];
  t.mock.method(Timetable, "exists", async () => null);
  t.mock.method(Timetable, "create", async () => row);
  t.mock.method(Timetable, "findById", async () => row);
  t.mock.method(Timetable, "findByIdAndDelete", async () => row);
  t.mock.method(ActivityLog, "create", async entry => { logs.push(entry); });
  const req = { user: { id: actor, role: "admin" }, params: { id: String(entryId) }, body: classValues() };
  let res = response();
  await controller.createTimetable(req, res, next);
  assert.equal(res.code, 201);
  req.body = { roomNumber: "R102" };
  res = response(); await controller.updateTimetable(req, res, next);
  assert.equal(row.roomNumber, "R102");
  res = response(); await controller.deleteTimetable(req, res, next);
  assert.deepEqual(logs.map(log => log.action), ["create", "update", "delete"]);
  assert.ok(logs.every(log => log.module === "timetable"));
  assert.equal(logs[1].previousValue.roomNumber, "R101");
  assert.equal(logs[1].newValue.roomNumber, "R102");
});

test("overlap and reversed times are rejected before saving", async (t) => {
  t.mock.method(Timetable, "exists", async (query) => {
    assert.deepEqual(query.startTime, { $lt: "10:00" });
    assert.deepEqual(query.endTime, { $gt: "09:00" });
    return { _id: id() };
  });
  const req = { user: { id: id() }, body: classValues() };
  let res = response(); await controller.createTimetable(req, res, next);
  assert.equal(res.code, 409);
  req.body.endTime = "08:00";
  res = response(); await controller.createTimetable(req, res, next);
  assert.equal(res.code, 400);
});

test("assigned group is loaded from the student profile", async (t) => {
  const userId = id();
  t.mock.method(StudentProfile, "findOne", query => {
    assert.equal(query.userId, userId);
    return { select: async () => ({ department: "AIQE", year: 3 }) };
  });
  t.mock.method(Timetable, "find", query => {
    assert.deepEqual(query, { department: "AIQE", year: 3 });
    return { sort: async () => [] };
  });
  const res = response();
  await controller.myTimetable({ user: { id: userId } }, res, next);
  assert.equal(res.body.department, "AIQE");
  assert.equal(res.body.year, 3);
});

test("a concurrent overlap rejected by the database returns a conflict", async (t) => {
  t.mock.method(Timetable, "exists", async () => null);
  t.mock.method(Timetable, "create", async () => { throw Object.assign(new Error("duplicate"), { code: 11000 }); });
  const res = response();
  await controller.createTimetable({ user: { id: id() }, body: classValues() }, res, next);
  assert.equal(res.code, 409);
});

test("a saved class reports a warning if its activity entry fails", async (t) => {
  t.mock.method(Timetable, "exists", async () => null);
  t.mock.method(Timetable, "create", async () => ({ ...classValues(), _id: id() }));
  t.mock.method(ActivityLog, "create", async () => { throw new Error("Storage unavailable"); });
  t.mock.method(console, "error", () => {});
  const res = response();
  await controller.createTimetable({ user: { id: id(), role: "admin" }, body: classValues() }, res, next);
  assert.equal(res.code, 201);
  assert.match(res.body.warning, /activity log could not be recorded/);
});
