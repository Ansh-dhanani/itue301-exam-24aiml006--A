import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { API_URL } from "../utils/api";

const TIME_SLOTS = ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "12:30"];

function todayLocal() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Booking page (route /book, protected). The payable fee is DERIVED during
// render from the selected doctor + visit type - it is not stored in state:
// full fee for in-person, 80% (rounded) for video. The server recomputes
// the same fee and ignores any fee sent by the client.
export default function BookAppointmentPage() {
  const { token } = useAuth();

  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState("");
  const [date, setDate] = useState(todayLocal());
  const [timeSlot, setTimeSlot] = useState("09:00");
  const [visitType, setVisitType] = useState("in-person");

  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successNo, setSuccessNo] = useState("");

  // Doctor list (with fees) for the form, from the public GET /doctors API.
  useEffect(() => {
    const loadDoctors = async () => {
      try {
        const res = await fetch(`${API_URL}/doctors`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Could not load doctors.");
        setDoctors(data.doctors || []);
        const firstAvailable = (data.doctors || []).find((d) => d.isAvailable);
        if (firstAvailable) setDoctorId(firstAvailable._id);
        else if (data.doctors?.length) setDoctorId(data.doctors[0]._id);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoadingDoctors(false);
      }
    };

    loadDoctors();
  }, []);

  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === "video"
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessNo("");
    setSubmitting(true);

    try {
      const res = await fetch(`${API_URL}/appointments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ doctorId, date, timeSlot, visitType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Booking failed.");

      setSuccessNo(data.appointment.appointmentNo);
    } catch (err) {
      // e.g. the 409 "slot already booked" message from the server
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container">
      <h1>Book Appointment</h1>

      {error && <p className="alert error">{error}</p>}
      {successNo && (
        <p className="alert success">
          Appointment booked successfully! Appointment No: <strong>{successNo}</strong>
        </p>
      )}

      {loadingDoctors ? (
        <p>Loading doctors...</p>
      ) : (
        <form onSubmit={handleSubmit}>
          <label>
            Doctor
            <select
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
              required
            >
              {doctors.map((doctor) => (
                <option key={doctor._id} value={doctor._id} disabled={!doctor.isAvailable}>
                  {doctor.name} — {doctor.specialization} (₹{doctor.consultationFee})
                  {!doctor.isAvailable ? " — unavailable" : ""}
                </option>
              ))}
            </select>
          </label>

          <label>
            Date
            <input
              type="date"
              value={date}
              min={todayLocal()}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </label>

          <label>
            Time slot
            <select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)} required>
              {TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </label>

          <label>
            Visit type
            <select value={visitType} onChange={(e) => setVisitType(e.target.value)}>
              <option value="in-person">In-person</option>
              <option value="video">Video</option>
            </select>
          </label>

          <p className="payable">
            Payable fee: ₹{payableFee === null ? "___" : payableFee}
          </p>

          <button type="submit" className="btn" disabled={submitting || !doctorId}>
            {submitting ? "Booking..." : "Book Appointment"}
          </button>
        </form>
      )}
    </div>
  );
}
