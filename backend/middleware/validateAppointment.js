const mongoose = require("mongoose");

const ALLOWED_TIME_SLOTS = ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "12:30"];

// validateAppointment: checks the POST /appointments body BEFORE any
// database call. Invalid input -> 400 immediately.
// Checks: doctorId is a valid ObjectId, date is a valid date that is
// not in the past, timeSlot is an allowed slot, visitType is allowed.
const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body || {};

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({
      success: false,
      message: "doctorId must be a valid id.",
    });
  }

  const parsedDate = new Date(date);
  if (!date || Number.isNaN(parsedDate.getTime())) {
    return res.status(400).json({
      success: false,
      message: "date must be a valid date.",
    });
  }

  // Compare at day level (UTC midnight), same normalisation used when saving,
  // so "today" is allowed but yesterday is rejected as a past date.
  const bookingDay = Date.UTC(parsedDate.getUTCFullYear(), parsedDate.getUTCMonth(), parsedDate.getUTCDate());
  const today = new Date();
  const todayUtc = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  if (bookingDay < todayUtc) {
    return res.status(400).json({
      success: false,
      message: "date cannot be in the past.",
    });
  }

  if (!ALLOWED_TIME_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `timeSlot must be one of: ${ALLOWED_TIME_SLOTS.join(", ")}.`,
    });
  }

  if (visitType !== undefined && !["in-person", "video"].includes(visitType)) {
    return res.status(400).json({
      success: false,
      message: "visitType must be 'in-person' or 'video'.",
    });
  }

  next();
};

module.exports = validateAppointment;
