const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Types } = require("mongoose");
const Student = require("../models/Student");
const Attendance = require("../models/Attendance");
const { studentAttendance } = require("../controllers/attendanceController");

async function request(id) {
  const res = {
    code: 200,
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; return this; },
  };
  await studentAttendance({ params: { id } }, res, error => { throw error; });
  return res;
}

test("attendance lookup resolves registration numbers and returns 404 for unknown ones", async t => {
  const student = { _id: new Types.ObjectId(), studentId: "252U1R8020", name: "Example" };
  const records = [{ studentId: student._id, status: "present" }];
  t.mock.method(Student, "findOne", filter => ({
    select: async () => filter.studentId === student.studentId && filter.role === "student" ? student : null,
  }));
  const find = t.mock.method(Attendance, "find", filter => {
    assert.equal(filter.studentId, student._id);
    return { sort: async () => records };
  });
  const found = await request("252U1R8020");
  assert.equal(found.code, 200);
  assert.deepEqual(found.body.data, records);
  assert.equal(found.body.student.studentId, student.studentId);
  const missing = await request("252U1R9999");
  assert.equal(missing.code, 404);
  assert.equal(find.mock.callCount(), 1);
});
