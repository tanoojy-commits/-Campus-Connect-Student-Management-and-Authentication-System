const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const Timetable = require("../models/Timetable");
const Student = require("../models/Student");
const ActivityLog = require("../models/ActivityLog");
const controller = require("../controllers/timetableController");

test("timetable persistence and activity records in a temporary database", {
  skip: process.env.RUN_TIMETABLE_INTEGRATION !== "1",
}, async () => {
  require("dotenv").config({ quiet: true });
  const uri = process.env.MONGODB_URL;
  assert.equal(decodeURIComponent(new URL(uri).pathname.slice(1)), "authentication_system_db");
  const database = "cc_test_" + crypto.randomBytes(12).toString("hex");
  let disposable = false;
  const response = () => ({
    code: 200, status(code) { this.code = code; return this; },
    json(body) { this.body = body; return this; },
  });
  const next = error => { throw error; };
  try {
    await mongoose.connect(uri, { dbName: database, autoCreate: false, autoIndex: false });
    assert.equal(mongoose.connection.name, database);
    const existing = await mongoose.connection.db.listCollections({}, { nameOnly: true }).toArray();
    assert.equal(existing.length, 0, "Refusing to use a database containing collections");
    disposable = true;
    await Timetable.createCollection();
    await Timetable.createIndexes();
    await ActivityLog.createCollection();
    const studentId = new mongoose.Types.ObjectId();
    const adminId = new mongoose.Types.ObjectId();
    await Student.collection.insertOne({ _id: studentId, role: "student", department: "AIDE", year: 1 });
    const body = { department: "AIDE", year: 1, day: "Monday", subject: "Linear Algebra",
      facultyName: "Test Faculty", startTime: "09:00", endTime: "10:00", roomNumber: "R101" };
    const user = { id: adminId, role: "admin" };
    let res = response();
    await controller.createTimetable({ user, body }, res, next);
    assert.equal(res.code, 201);
    const id = String(res.body.data._id);
    res = response();
    await controller.createTimetable({ user, body: { ...body, startTime: "09:30", endTime: "10:30" } }, res, next);
    assert.equal(res.code, 409);
    res = response();
    await controller.updateTimetable({ user, params: { id }, body: { roomNumber: "R102" } }, res, next);
    assert.equal(res.body.success, true);
    res = response();
    await controller.myTimetable({ user: { id: studentId } }, res, next);
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.data[0].roomNumber, "R102");
    const saved = await Timetable.findById(id);
    assert.equal(saved.roomNumber, "R102");
    res = response();
    await controller.deleteTimetable({ user, params: { id } }, res, next);
    assert.equal(await Timetable.countDocuments({}), 0);
    const logs = await ActivityLog.find({ module: "timetable", targetId: id }).sort({ createdAt: 1, _id: 1 });
    assert.deepEqual(logs.map(log => log.action), ["create", "update", "delete"]);
    assert.equal(logs[1].previousValue.roomNumber, "R101");
    assert.equal(logs[1].newValue.roomNumber, "R102");
  } finally {
    // Only the uniquely named, previously empty database created by this test.
    if (disposable && mongoose.connection.name === database && /^cc_test_[a-f0-9]{24}$/.test(database)) {
      await mongoose.connection.dropDatabase();
    }
    await mongoose.disconnect();
  }
});
