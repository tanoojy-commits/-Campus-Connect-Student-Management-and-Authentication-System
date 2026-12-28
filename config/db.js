const mongoose = require("mongoose");
const dns = require("node:dns");

/**
 * Connect to MongoDB Atlas using the MONGODB_URL environment variable.
 * Throws an error if the variable is missing or connection fails.
 */
const connectDB = async () => {
  const mongoUrl = process.env.MONGODB_URL;

  if (!mongoUrl || !mongoUrl.trim()) {
    throw new Error("MONGODB_URL is not set in environment variables");
  }

  // Resolve Atlas SRV records using these DNS servers before connecting.
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
  await mongoose.connect(mongoUrl);
  console.log("Connected to MongoDB Atlas");
};

module.exports = connectDB;
