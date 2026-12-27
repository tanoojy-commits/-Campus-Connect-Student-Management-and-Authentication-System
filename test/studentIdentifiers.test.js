const { test } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const Student = require("../models/Student");
const Attendance = require("../models/Attendance");
const LeaveRequest = require("../models/LeaveRequest");
const ActivityLog = require("../models/ActivityLog");
const { getStudentById, updateStudentById, deleteStudentById } = require("../controllers/studentController");

async function request(handler, id, body = {}) {
  const res = {
    code: 200,
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; return this; },
  };
  await handler({ params: { id }, body, user: { id: new mongoose.Types.ObjectId(), role: "admin" } },
    res, error => { throw error; });
  return res;
}

test("student CRUD accepts registration numbers and MongoDB IDs", async t => {
  const objectId = new mongoose.Types.ObjectId();
  const student = { _id: objectId, studentId: "252U1R8008", name: "Example", role: "student" };
  const calls = [];
  t.mock.method(Student, "findOne", filter => {
    calls.push(["find", filter]);
    const result = Promise.resolve(student);
    result.select = () => result;
    return result;
  });
  t.mock.method(Student, "findOneAndUpdate", filter => {
    calls.push(["update", filter]);
    return { select: async () => ({ ...student, name: "Updated" }) };
  });
  t.mock.method(Student, "findOneAndDelete", async filter => {
    calls.push(["delete", filter]);
    return student;
  });
  t.mock.method(Attendance, "exists", async filter => { assert.equal(filter.studentId, objectId); return null; });
  t.mock.method(LeaveRequest, "exists", async filter => { assert.equal(filter.studentId, objectId); return null; });
  t.mock.method(ActivityLog, "create", async () => {});

  for (const [id, filter] of [["252U1R8008", { studentId: "252U1R8008" }], [String(objectId), { _id: String(objectId) }]]) {
    calls.length = 0;
    assert.equal((await request(getStudentById, id)).code, 200);
    assert.equal((await request(updateStudentById, id, { name: "Updated" })).code, 200);
    assert.equal((await request(deleteStudentById, id)).code, 200);
    assert.deepEqual(calls, [
      ["find", filter], ["find", filter], ["update", filter], ["find", filter],
      ["delete", { ...filter, _id: objectId }],
    ]);
  }
});

test("missing students return 404", async t => {
  t.mock.method(Student, "findOne", () => {
    const result = Promise.resolve(null);
    result.select = () => result;
    return result;
  });
  t.mock.method(Student, "findOneAndUpdate", () => ({ select: async () => null }));
  for (const handler of [getStudentById, updateStudentById, deleteStudentById]) {
    assert.equal((await request(handler, "252U1R8008", { name: "Updated" })).code, 404);
  }
});
