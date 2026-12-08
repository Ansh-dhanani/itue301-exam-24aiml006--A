const { EventEmitter } = require("events");

// Custom EventEmitter class for appointment-related background events.
class AppointmentEvents extends EventEmitter {}

// Export a SINGLE shared instance - routes emit on it, listeners listen on it.
const appointmentEvents = new AppointmentEvents();

module.exports = appointmentEvents;
