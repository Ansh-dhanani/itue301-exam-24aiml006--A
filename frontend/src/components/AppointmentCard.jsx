// Presentational component (Task 1): receives appointment data + an
// onCancel callback as props, displays them, and never calls the API itself.
const STATUS_COLOURS = {
  booked: "#2563eb", // blue
  "checked-in": "#0d9488", // teal
  "in-consultation": "#ea580c", // orange
  completed: "#16a34a", // green
  cancelled: "#6b7280", // grey
};

function formatDate(date) {
  // en-GB locale gives DD/MM/YYYY, e.g. 09/12/2026
  return new Date(date).toLocaleDateString("en-GB");
}

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  return (
    <div className="card">
      <div className="card-top">
        <strong>{appointmentNo}</strong>
        <span
          className="status-pill"
          style={{ backgroundColor: STATUS_COLOURS[status] || "#374151" }}
        >
          {status}
        </span>
        {visitType === "video" && <span className="video-tag">VIDEO</span>}
      </div>

      <p>Doctor: {doctorName}</p>
      <p>Date: {formatDate(date)}</p>
      <p>Time slot: {timeSlot}</p>
      <p>Visit type: {visitType}</p>
      <p>Fee: ₹{fee}</p>

      {status === "booked" && (
        <button
          type="button"
          className="cancel-btn"
          onClick={() => onCancel(appointmentNo)}
        >
          Cancel
        </button>
      )}
    </div>
  );
}
