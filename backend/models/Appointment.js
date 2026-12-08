const mongoose = require("mongoose");

const TIME_SLOTS = ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "12:30"];

// Appointment collection: one booking of one patient with one doctor
// at one date + time slot. The fee is always calculated on the server.
const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: {
      type: String,
      required: [true, "Appointment number is required"],
      unique: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Patient is required"],
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: [true, "Doctor is required"],
    },
    date: {
      type: Date,
      required: [true, "Appointment date is required"],
    },
    timeSlot: {
      type: String,
      enum: TIME_SLOTS,
      required: [true, "Time slot is required"],
    },
    visitType: {
      type: String,
      enum: ["in-person", "video"],
      default: "in-person",
    },
    fee: {
      type: Number,
      required: [true, "Fee is required"],
      min: [0, "Fee cannot be negative"],
    },
    status: {
      type: String,
      enum: ["booked", "checked-in", "in-consultation", "completed", "cancelled"],
      default: "booked",
    },
  },
  { timestamps: true }
);

// Compound index for the slot-clash check:
// "is this doctor already booked on this date at this time?"
appointmentSchema.index({ doctorId: 1, date: 1, timeSlot: 1 });

// Index for the "my appointments" list, newest date first.
appointmentSchema.index({ patientId: 1, date: -1 });

module.exports = mongoose.model("Appointment", appointmentSchema);
