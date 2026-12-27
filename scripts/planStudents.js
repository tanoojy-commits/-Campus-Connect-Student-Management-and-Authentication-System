// Read-only department/year planning. This script never writes student records.
require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");
const { buildPopulationPlan } = require("../utils/studentPopulationPlan");

async function plan() {
  try {
    if (!process.env.MONGODB_URL) throw new Error("Missing configuration");
    await mongoose.connect(process.env.MONGODB_URL, { autoIndex: false, autoCreate: false });
    const collection = mongoose.connection.collection("students");
    const [rows, admins] = await Promise.all([
      collection.aggregate([
        { $match: { role: "student" } },
        { $group: { _id: { department: "$department", year: "$year" }, count: { $sum: 1 } } },
      ]).toArray(),
      collection.countDocuments({ role: "admin" }),
    ]);

    const { groups, years, mappings, unmapped, total, needed, expected } = buildPopulationPlan(rows);
    console.log("Proposed department mappings:");
    console.table(mappings);
    console.log("Department and year plan:");
    console.table(groups);
    if (unmapped.length) console.log("Unmapped groups requiring review:", JSON.stringify(unmapped));
    console.log("Academic year totals (approved departments):");
    console.table(years);
    console.log("Existing students:", total);
    console.log("Existing administrators:", admins);
    console.log("Additional students needed:", needed);
    console.log("Expected total including unmapped students:", expected);
    console.log("No database changes made.");
  } catch {
    console.error("Unable to read population counts. Check the backend database configuration.");
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

plan();
