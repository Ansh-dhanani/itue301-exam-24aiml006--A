const express = require("express");
const Doctor = require("../models/Doctor");
const authGuard = require("../middleware/authGuard");
const authorize = require("../middleware/authorize");

const router = express.Router();

// GET /api/v1/doctors  (public)
// Lists all doctors with their fees - the booking page form uses this.
// (Caching with an X-Cache header is added in Task 5.)
router.get("/", async (req, res, next) => {
  try {
    const doctors = await Doctor.find().sort({ name: 1 });
    res.status(200).json({ success: true, count: doctors.length, doctors });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/v1/doctors/:id  (doctor only)
// Toggles isAvailable. If the body contains a boolean isAvailable it is
// used directly, otherwise the current value is flipped.
router.patch("/:id", authGuard, authorize("doctor"), async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);

    if (!doctor) {
      return res.status(404).json({ success: false, message: "Doctor not found." });
    }

    if (typeof req.body?.isAvailable === "boolean") {
      doctor.isAvailable = req.body.isAvailable;
    } else {
      doctor.isAvailable = !doctor.isAvailable;
    }

    await doctor.save();

    res.status(200).json({
      success: true,
      message: "Doctor availability updated.",
      doctor,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
