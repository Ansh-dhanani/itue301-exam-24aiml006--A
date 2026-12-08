const mongoose = require("mongoose");

// Connect to MongoDB using MONGO_URI from .env
const connectDB = async () => {
  try {
    // secureProtocol caps the TLS handshake at TLS 1.2: this Atlas cluster
    // rejects TLS 1.3 ClientHello with "tlsv1 alert internal error",
    // while TLS 1.2 connects successfully. Ignored for local MongoDB.
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      secureProtocol: "TLSv1_2_method",
    });
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection failed: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
