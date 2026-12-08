const path = require("path");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const dotenv = require("dotenv");

// Load .env from this folder so `npm run seed` works from backend/
dotenv.config({ path: path.join(__dirname, ".env") });

const connectDB = require("./config/db");
const Doctor = require("./models/Doctor");
const User = require("./models/User");
const Appointment = require("./models/Appointment");

// Seeds demo data for MediSlot:
// - 4 doctors (one unavailable)
// - a doctor login (role is set directly here, because /auth/register
//   always creates patients only - see the Task 3 hint)
// - a patient login for quick testing
//
// Run with:  npm run seed   (from the backend folder)
const seed = async () => {
  await connectDB();

  await Appointment.deleteMany();
  await Doctor.deleteMany();
  await User.deleteMany({
    email: { $in: ["doctor@medislot.com", "patient@medislot.com"] },
  });

  await Doctor.create([
    { name: "Dr. Meera Shah", specialization: "General Physician", consultationFee: 500, isAvailable: true },
    { name: "Dr. Arjun Patel", specialization: "Dermatologist", consultationFee: 600, isAvailable: true },
    { name: "Dr. Kavya Rao", specialization: "Cardiologist", consultationFee: 800, isAvailable: false },
    { name: "Dr. Rohan Desai", specialization: "Pediatrician", consultationFee: 400, isAvailable: true },
  ]);

  await User.create([
    {
      name: "Dr. Meera Shah",
      email: "doctor@medislot.com",
      password: await bcrypt.hash("doctor123", 10),
      phone: "9876543210",
      role: "doctor",
    },
    {
      name: "Demo Patient",
      email: "patient@medislot.com",
      password: await bcrypt.hash("patient123", 10),
      phone: "9876501234",
      role: "patient",
    },
  ]);

  console.log("Seed data inserted:");
  console.log("- 4 doctors (Dr. Kavya Rao is unavailable)");
  console.log("- Doctor login:  doctor@medislot.com / doctor123");
  console.log("- Patient login: patient@medislot.com / patient123");

  await mongoose.disconnect();
};

seed().catch(async (error) => {
  console.error(`Seeding failed: ${error.message}`);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
