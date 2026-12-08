import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Top navigation using React Router <Link> (no full-page reloads).
// The Doctor Panel link is shown only to users with the doctor role.
export default function NavBar() {
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <nav className="navbar">
      <Link to="/" className="brand">
        MediSlot
      </Link>

      <div className="nav-links">
        {!token && <Link to="/">Login</Link>}

        {token && (
          <>
            <Link to="/book">Book Appointment</Link>
            <Link to="/my-appointments">My Appointments</Link>
            {user?.role === "doctor" && <Link to="/doctor">Doctor Panel</Link>}
            <span className="nav-user">
              {user?.name} ({user?.role})
            </span>
            <button type="button" onClick={handleLogout}>
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
