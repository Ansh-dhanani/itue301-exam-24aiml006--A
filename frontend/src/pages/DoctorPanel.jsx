// Doctor Panel (route /doctor, doctor role only).
// Loaded lazily from App.jsx with React.lazy + Suspense (Task 2), so this
// code is in a separate bundle chunk downloaded only on visiting /doctor.
export default function DoctorPanel() {
  return (
    <div className="container">
      <h1>Doctor Panel</h1>
      <p>
        Welcome to the doctor tools. From here a doctor moves each appointment
        forward through its visit status: booked → checked-in → in-consultation
        → completed.
      </p>
      <p className="placeholder-box">
        Status update controls (advance appointment status) will appear here.
        Use PATCH /api/v1/appointments/:id/status with your doctor login token
        to move an appointment to its next status.
      </p>
    </div>
  );
}
