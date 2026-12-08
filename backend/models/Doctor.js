const mongoose = require("mongoose");

// Doctor collection: the clinic's doctor list shown on the booking page.
// Appointment.doctorId refers to this collection.
const doctorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Doctor name is required"],
      trim: true,
    },
    specialization: {
      type: String,
      required: [true, "Specialization is required"],
      trim: true,
    },
    consultationFee: {
      type: Number,
      required: [true, "Consultation fee is required"],
      min: [100, "Consultation fee must be at least 100"],
      max: [5000, "Consultation fee must be at most 5000"],
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Doctor", doctorSchema);
