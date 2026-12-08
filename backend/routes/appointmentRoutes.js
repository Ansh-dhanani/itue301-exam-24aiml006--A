const express = require("express");
const mongoose = require("mongoose");
const Doctor = require("../models/Doctor");
const Appointment = require("../models/Appointment");
const authGuard = require("../middleware/authGuard");
const authorize = require("../middleware/authorize");
const validateAppointment = require("../middleware/validateAppointment");
const appointmentEvents = require("../events/appointmentEvents");

const router = express.Router();

// Visit flow for PATCH /:id/status - appointments only move forward.
const STATUS_FLOW = ["booked", "checked-in", "in-consultation", "completed"];

// Store dates at UTC midnight so two bookings for the same day compare equal
// in the slot-clash check.
const toDayUtc = (date) => {
  const d = new Date(date);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

// POST /api/v1/appointments  (patient only, body validated by validateAppointment)
// Server-side rules: doctor must exist and be available (400), the same
// doctor+date+timeSlot must not already have a non-cancelled appointment
// (409), and the fee is computed here - any fee sent by the client is ignored.
router.post(
  "/",
  authGuard,
  authorize("patient"),
  validateAppointment,
  async (req, res, next) => {
    try {
      const { doctorId, date, timeSlot, visitType = "in-person" } = req.body;
      const day = toDayUtc(date);

      const doctor = await Doctor.findById(doctorId);
      if (!doctor) {
        return res.status(400).json({ success: false, message: "Doctor not found." });
      }
      if (!doctor.isAvailable) {
        return res.status(400).json({ success: false, message: "Doctor is not available." });
      }

      // Slot-clash check: same doctor, same date, same slot, not cancelled.
      const clash = await Appointment.findOne({
        doctorId,
        date: day,
        timeSlot,
        status: { $ne: "cancelled" },
      });
      if (clash) {
        return res.status(409).json({
          success: false,
          message: "This slot is already booked for the selected doctor. Please choose another time.",
        });
      }

      // Fee rule: full fee in-person, 80% rounded for a video visit.
      const fee =
        visitType === "video"
          ? Math.round(doctor.consultationFee * 0.8)
          : doctor.consultationFee;

      const appointmentNo = `MS${Date.now()}${Math.floor(100 + Math.random() * 900)}`;

      const appointment = await Appointment.create({
        appointmentNo,
        patientId: req.user.id,
        doctorId,
        date: day,
        timeSlot,
        visitType,
        fee,
        status: "booked",
      });

      await appointment.populate("doctorId", "name specialization consultationFee");

      // Background work (Task 5): emit the event and reply immediately.
      // The reminder listener takes ~2 seconds, but the patient does not
      // wait for it - the 201 response goes out first.
      appointmentEvents.emit("appointment-booked", {
        appointmentNo: appointment.appointmentNo,
        doctorName: doctor.name,
        date: day,
        timeSlot,
      });

      res.status(201).json({
        success: true,
        message: "Appointment booked successfully.",
        appointment,
      });
    } catch (error) {
      next(error);
    }
  }
);

// GET /api/v1/appointments/my  (patient only)
// The logged-in patient's appointments, newest date first.
router.get("/my", authGuard, authorize("patient"), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1 })
      .populate("doctorId", "name specialization consultationFee");

    res.status(200).json({ success: true, count: appointments.length, appointments });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/v1/appointments/:id/cancel  (owner only)
// Only the patient who booked can cancel, and only while status is "booked".
// Cancelling frees the slot again because the clash check ignores "cancelled".
router.patch("/:id/cancel", authGuard, async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({ success: false, message: "Appointment not found." });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You can only cancel your own appointments.",
      });
    }

    if (appointment.status !== "booked") {
      return res.status(400).json({
        success: false,
        message: "Only a booked appointment can be cancelled.",
      });
    }

    appointment.status = "cancelled";
    await appointment.save();
    await appointment.populate("doctorId", "name specialization consultationFee");

    res.status(200).json({
      success: true,
      message: "Appointment cancelled.",
      appointment,
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/v1/appointments/:id/status  (doctor only)
// Moves the appointment one step forward:
// booked -> checked-in -> in-consultation -> completed.
// A backward or skipped move (sent in the body as `status`) returns 400.
// :id may be the Mongo _id, or the appointmentNo (MS...) shown on the
// patient's AppointmentCard — the Doctor Panel accepts either.
router.patch("/:id/status", authGuard, authorize("doctor"), async (req, res, next) => {
  try {
    const appointment = mongoose.isValidObjectId(req.params.id)
      ? await Appointment.findById(req.params.id)
      : await Appointment.findOne({ appointmentNo: req.params.id });

    if (!appointment) {
      return res.status(404).json({ success: false, message: "Appointment not found." });
    }

    const currentIndex = STATUS_FLOW.indexOf(appointment.status);
    const nextStatus = STATUS_FLOW[currentIndex + 1];

    if (!nextStatus) {
      return res.status(400).json({
        success: false,
        message: "Appointment is already completed and cannot move further.",
      });
    }

    // If the client sends a status, it must be exactly the next one.
    if (req.body?.status !== undefined && req.body.status !== nextStatus) {
      return res.status(400).json({
        success: false,
        message: `Status can only move forward to '${nextStatus}'.`,
      });
    }

    appointment.status = nextStatus;
    await appointment.save();
    await appointment.populate("doctorId", "name specialization consultationFee");

    res.status(200).json({
      success: true,
      message: "Appointment status updated.",
      appointment,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
