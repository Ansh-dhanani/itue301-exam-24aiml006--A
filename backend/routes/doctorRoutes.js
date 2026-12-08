const express = require("express");
const Doctor = require("../models/Doctor");
const authGuard = require("../middleware/authGuard");
const authorize = require("../middleware/authorize");
const cache = require("../utils/cache");

const router = express.Router();

// Single cache key for the doctor list, so invalidation is one cache.del().
const CACHE_KEY = "doctors:all";

// GET /api/v1/doctors  (public)
// Lists all doctors with their fees - the booking page form uses this.
// Cached in memory for 60 seconds (Task 5): the X-Cache header tells
// whether the response was a MISS (served from MongoDB) or HIT (from cache).
router.get("/", async (req, res, next) => {
  try {
    const cached = cache.get(CACHE_KEY);
    if (cached) {
      res.set("X-Cache", "HIT");
      return res.status(200).json({ success: true, count: cached.length, doctors: cached });
    }

    const doctors = await Doctor.find().sort({ name: 1 });
    cache.set(CACHE_KEY, doctors);

    res.set("X-Cache", "MISS");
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

    // Availability changed - drop the cache so the next GET /doctors
    // is a MISS and shows the updated data.
    cache.del(CACHE_KEY);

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
