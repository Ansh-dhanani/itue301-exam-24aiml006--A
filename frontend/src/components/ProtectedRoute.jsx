import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Route guard (Task 1): without a token, redirect to the login page (/).
// With a `role` prop, logged-in users of a different role are redirected
// to their appointments page (used for the doctor-only Doctor Panel).
export default function ProtectedRoute({ children, role }) {
  const { token, user } = useAuth();

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (role && user?.role !== role) {
    return <Navigate to="/my-appointments" replace />;
  }

  return children;
}
