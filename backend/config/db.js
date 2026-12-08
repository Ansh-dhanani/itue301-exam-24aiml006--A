const mongoose = require("mongoose");

// Connect to MongoDB using MONGO_URI from .env.
// secureProtocol caps the TLS handshake at TLS 1.2: this Atlas cluster
// often rejects TLS 1.3 ClientHello with "tlsv1 alert internal error".
// The handshake is also intermittent, so we retry a few times instead
// of giving up on the first failure.
const connectDB = async () => {
  const MAX_ATTEMPTS = 5;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const conn = await mongoose.connect(process.env.MONGO_URI, {
        secureProtocol: "TLSv1_2_method",
        serverSelectionTimeoutMS: 8000,
      });
      console.log(`MongoDB connected: ${conn.connection.host}`);
      return conn;
    } catch (error) {
      console.error(`MongoDB connection attempt ${attempt}/${MAX_ATTEMPTS} failed: ${error.message}`);
      await mongoose.disconnect().catch(() => {});

      if (attempt === MAX_ATTEMPTS) {
        console.error("MongoDB connection failed after all retries. Exiting.");
        process.exit(1);
      }

      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
};

module.exports = connectDB;
