import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { API_URL } from "../utils/api";
import AppointmentCard from "../components/AppointmentCard";

// My bookings (route /my-appointments, protected).
// Appointments come from GET /api/v1/appointments/my - nothing is hardcoded.
export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  // The three required data states:
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Client-side filters (Task 2): applied to the already-fetched array,
  // without any new API request.
  const [statusFilter, setStatusFilter] = useState("All");
  const [visitTypeFilter, setVisitTypeFilter] = useState("All");

  useEffect(() => {
    const loadAppointments = async () => {
      try {
        const res = await fetch(`${API_URL}/appointments/my`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        // Expired token: clear auth state and go back to the login page.
        if (res.status === 401) {
          logout();
          navigate("/");
          return;
        }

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

  // Both filters combine on the already-fetched array (no new request):
  const filteredAppointments = appointments.filter(
    (a) =>
      (statusFilter === "All" || a.status === statusFilter) &&
      (visitTypeFilter === "All" || a.visitType === visitTypeFilter)
  );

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

      {appointments.length > 0 && (
        <div className="filters">
          <label>
            Status
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="All">All</option>
              <option value="booked">booked</option>
              <option value="checked-in">checked-in</option>
              <option value="in-consultation">in-consultation</option>
              <option value="completed">completed</option>
              <option value="cancelled">cancelled</option>
            </select>
          </label>

          <label>
            Visit type
            <select
              value={visitTypeFilter}
              onChange={(e) => setVisitTypeFilter(e.target.value)}
            >
              <option value="All">All</option>
              <option value="in-person">in-person</option>
              <option value="video">video</option>
            </select>
          </label>
        </div>
      )}

      {appointments.length > 0 && filteredAppointments.length === 0 && (
        <p>No appointments match the selected filters.</p>
      )}

      {filteredAppointments.map((a) => (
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
