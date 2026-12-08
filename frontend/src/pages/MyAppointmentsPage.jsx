import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { API_URL } from "../utils/api";
import AppointmentCard from "../components/AppointmentCard";

// My bookings (route /my-appointments, protected).
// Appointments come from GET /api/v1/appointments/my - nothing is hardcoded.
export default function MyAppointmentsPage() {
  const { token } = useAuth();

  // The three required data states:
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadAppointments = async () => {
      try {
        const res = await fetch(`${API_URL}/appointments/my`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Request failed.");
        setAppointments(data.appointments || []);
      } catch (err) {
        setError("Unable to load your appointments. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    loadAppointments();
  }, [token]);

  // AppointmentCard calls onCancel(appointmentNo); the API needs the _id,
  // so we look the appointment up by its appointmentNo here.
  const handleCancel = async (appointmentNo) => {
    const appointment = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (!appointment) return;

    try {
      const res = await fetch(`${API_URL}/appointments/${appointment._id}/cancel`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Cancel failed.");

      // Update state from the PATCH response - no full re-fetch.
      setAppointments((prev) =>
        prev.map((a) => (a._id === appointment._id ? data.appointment : a))
      );
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="container">
        <h1>My Appointments</h1>
        <p>Loading your appointments...</p>
      </div>
    );
  }

  return (
    <div className="container">
      <h1>My Appointments</h1>

      {error && <p className="alert error">{error}</p>}

      {!error && appointments.length === 0 && (
        <p>No appointments yet. Book one from the Book Appointment page.</p>
      )}

      {appointments.map((a) => (
        <AppointmentCard
          key={a._id}
          appointmentNo={a.appointmentNo}
          doctorName={a.doctorId?.name || "Doctor"}
          date={a.date}
          timeSlot={a.timeSlot}
          visitType={a.visitType}
          status={a.status}
          fee={a.fee}
          onCancel={handleCancel}
        />
      ))}
    </div>
  );
}
