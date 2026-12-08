
const mongoose = require("mongoose");

async function connectDB() {
  try {
    console.log("Connecting to MongoDB...");

    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 15000
    });

    console.log("MongoDB Connected Successfully!");
  } catch (error) {
    console.error("MongoDB Error:", error.message);
    throw error;
  }
}

module.exports = connectDB;
