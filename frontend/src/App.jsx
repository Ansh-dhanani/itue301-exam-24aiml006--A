import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import NavBar from "./components/NavBar";
import ProtectedRoute from "./components/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import BookAppointmentPage from "./pages/BookAppointmentPage";
import MyAppointmentsPage from "./pages/MyAppointmentsPage";
import "./App.css";

// DoctorPanel is lazy-loaded (Task 2): Vite splits it into a separate
// chunk that is downloaded only when the /doctor route is first opened.
const DoctorPanel = lazy(() => import("./pages/DoctorPanel"));

// Route table (Task 1):
//   /               -> LoginPage
//   /book           -> BookAppointmentPage (protected)
//   /my-appointments-> MyAppointmentsPage (protected)
//   /doctor         -> DoctorPanel (doctor only, lazy-loaded)
export default function App() {
  return (
    <>
      <NavBar />
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route
          path="/book"
          element={
            <ProtectedRoute>
              <BookAppointmentPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-appointments"
          element={
            <ProtectedRoute>
              <MyAppointmentsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor"
          element={
            <ProtectedRoute role="doctor">
              <Suspense
                fallback={
                  <div className="container">
                    <p>Loading doctor tools…</p>
                  </div>
                }
              >
                <DoctorPanel />
              </Suspense>
            </ProtectedRoute>
          }
        />
      </Routes>
    </>
  );
}
