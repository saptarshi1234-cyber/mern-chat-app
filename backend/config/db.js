const mongoose = require("mongoose");
const colors = require("colors");

const connectDB = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is not defined in .env");
    }

    const conn = await mongoose.connect(process.env.MONGO_URI, {
      tls: true, // MongoDB Atlas requires TLS
    });

    console.log(
      `🗄️ MongoDB Connected: ${conn.connection.host}`.cyan.underline
    );
  } catch (error) {
    console.error(`❌ MongoDB Error: ${error.message}`.red.bold);
    process.exit(1);
  }
};

module.exports = connectDB;
