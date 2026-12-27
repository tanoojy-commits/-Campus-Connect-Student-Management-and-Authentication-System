const mongoose = require("mongoose");

/**
 * Connect to MongoDB Atlas using the MONGODB_URL environment variable.
 * Throws an error if the variable is missing or connection fails.
 */
const connectDB = async () => {
  const mongoUrl = process.env.MONGODB_URL;

  if (!mongoUrl || !mongoUrl.trim()) {
    throw new Error("MONGODB_URL is not set in environment variables");
  }

  // Require the intended database in the URI before opening a connection.
  // This prevents accidentally using the previous CampusConnect database.
  let databaseName;
  try {
    databaseName = decodeURIComponent(new URL(mongoUrl).pathname.replace(/^\//, ""));
  } catch {
    throw new Error("MONGODB_URL must contain the database name");
  }
  if (databaseName !== "authentication_system_db") {
    const error = new Error("MONGODB_URL must select authentication_system_db");
    error.code = "DATABASE_NAME_MISMATCH";
    throw error;
  }
  await mongoose.connect(mongoUrl, { dbName: "authentication_system_db", autoCreate: false, autoIndex: false });
  console.log("Connected to MongoDB Atlas");
};

module.exports = connectDB;
