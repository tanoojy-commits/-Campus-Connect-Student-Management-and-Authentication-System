// Read-only checks. This script never imports or changes records.
const fs = require("node:fs");
const path = require("node:path");
const mongoose = require("mongoose");
const { normalizeDepartment, departments } = require("../utils/departments");
const { isValidEmail, isValidYear } = require("../utils/validators");

async function check() {
  const file = path.join(__dirname, "..", "database-import", "students.profiles.json");
  const rows = JSON.parse(fs.readFileSync(file, "utf8"));
  const ids = new Set();
  const emails = new Set();
  const groups = new Map();
  let errors = 0;
  for (const row of rows) {
    const email = String(row.email || "").toLowerCase();
    const department = normalizeDepartment(row.department);
    if (!row.name || !isValidEmail(email) || !row.studentId || !department || !isValidYear(row.year)
      || row.role !== "student" || ids.has(row.studentId) || emails.has(email)) errors++;
    ids.add(row.studentId);
    emails.add(email);
    const key = department + ":" + row.year;
    groups.set(key, (groups.get(key) || 0) + 1);
  }
  for (const { name } of departments) {
    for (let year = 1; year <= 4; year++) if (groups.get(name + ":" + year) !== 10) errors++;
  }
  if (rows.length !== 240) errors++;
  console.log("Profiles:", rows.length, "Local validation errors:", errors);
  if (errors) { process.exitCode = 1; return; }
  if (process.argv.includes("--database")) {
    require("dotenv").config({ quiet: true });
    if (!process.env.MONGODB_URL) throw new Error("MONGODB_URL is missing");
    try {
      await mongoose.connect(process.env.MONGODB_URL, { autoIndex: false, autoCreate: false });
      const count = await mongoose.connection.collection("students").countDocuments({
        $or: [{ studentId: { $in: [...ids] } }, { email: { $in: [...emails] } }],
      });
      console.log("Existing matching database records:", count);
      if (count) process.exitCode = 1;
    } finally { await mongoose.disconnect(); }
  }
  console.log("No records were imported. Profiles do not contain passwords.");
}

check().catch((error) => {
  console.error("Unable to complete read-only import checks.", error.name, error.code || "");
  process.exitCode = 1;
});
