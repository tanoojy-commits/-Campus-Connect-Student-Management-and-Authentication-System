// Validate the local templates without connecting to MongoDB.
const fs = require("node:fs");
const path = require("node:path");
const mongoose = require("mongoose");
const { departments } = require("../utils/departments");
const dir = path.join(__dirname, "..", "database-import");
const users = JSON.parse(fs.readFileSync(path.join(dir, "users.template.json"), "utf8"));
const students = JSON.parse(fs.readFileSync(path.join(dir, "students.template.json"), "utf8"));
const userIds = new Set(users.map(row => row._id));
const emails = new Set(users.map(row => row.email.toLowerCase()));
const studentIds = new Set(students.map(row => row.studentId));
const linkedUsers = new Set(students.map(row => row.userId));
const errors = [];
if (users.length !== 240 || students.length !== 240 || userIds.size !== 240
  || emails.size !== 240 || studentIds.size !== 240 || linkedUsers.size !== 240) errors.push("Duplicate or missing records.");
for (const row of students) {
  if (!mongoose.isValidObjectId(row._id) || !userIds.has(row.userId)) errors.push("Invalid reference.");
}
for (const { name } of departments) {
  for (let year = 1; year <= 4; year++) {
    if (students.filter(row => row.department === name && row.year === year).length !== 10) errors.push("Incorrect group count.");
  }
}
for (let n = 8000; n <= 8239; n++) if (!studentIds.has("252U1R" + n)) errors.push("Missing registration number.");
console.log("Users:", users.length, "Students:", students.length, "Template errors:", errors.length);
console.log("Templates omit passwords and are not ready for import.");
if (errors.length) process.exitCode = 1;
