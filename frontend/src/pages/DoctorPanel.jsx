// Doctor Panel (route /doctor, doctor role only).
// In this first version it is imported normally in App.jsx; Task 2 changes
// it to a lazy-loaded route (React.lazy + Suspense) with its own chunk.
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
