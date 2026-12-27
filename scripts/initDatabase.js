require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const collections = require("../database/collectionModels");
const Timetable = require("../models/Timetable");

async function initialize() {
  try {
    await connectDB();
    const required = { ...collections, timetables: Timetable };
    for (const [name, model] of Object.entries(required)) {
      // createCollection is idempotent when the collection already exists.
      await model.createCollection();
      await model.createIndexes();
      console.log("Ready:", name);
    }
    const existing = await mongoose.connection.db.listCollections({}, { nameOnly: true }).toArray();
    const names = new Set(existing.map(item => item.name));
    if (!Object.keys(required).every(name => names.has(name))) throw new Error("Collection verification failed");
    console.log("Verified all seven collections in authentication_system_db.");
  } catch (error) {
    console.error("Database initialization failed.", error.name, error.code || "");
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

initialize();
