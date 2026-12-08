const appointmentEvents = require("../events/appointmentEvents");

// Listens for "appointment-booked" and simulates sending an SMS reminder.
// The simulated SMS takes 2 seconds, but it runs in the background:
// the API response is NOT delayed by this listener.
// Any error here is caught and logged - it must never crash the server.
//
// This file is required once from server.js, which registers the handler.
appointmentEvents.on("appointment-booked", async (payload) => {
  try {
    const { appointmentNo, doctorName, date, timeSlot } = payload;

    console.log(
      `[REMINDER] start ${new Date().toISOString()} appointmentNo=${appointmentNo} doctor=${doctorName} date=${date} timeSlot=${timeSlot}`
    );

    // Simulate the slow SMS-gateway call.
    await new Promise((resolve) => setTimeout(resolve, 2000));

    console.log(
      `[REMINDER] done ${new Date().toISOString()} SMS reminder sent for ${appointmentNo} with ${doctorName} at ${timeSlot}`
    );
  } catch (error) {
    console.error(`[REMINDER] failed: ${error.message}`);
  }
});

module.exports = appointmentEvents;
