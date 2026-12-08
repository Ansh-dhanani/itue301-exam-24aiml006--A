import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { API_URL } from "../utils/api";

// Login page (route /). Also offers patient registration, because
// POST /api/v1/auth/register always creates a patient account.
export default function LoginPage() {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("patient@medislot.com");
  const [password, setPassword] = useState("patient123");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);

    try {
      if (mode === "register") {
        const res = await fetch(`${API_URL}/auth/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password, phone }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Registration failed.");

        setMessage("Registered successfully. Please login.");
        setMode("login");
        return;
      }

      const res = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Login failed.");

      login(data);
      navigate(data.user.role === "doctor" ? "/doctor" : "/my-appointments");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container narrow">
      <h1>MediSlot</h1>
      <p>Clinic Appointment Booking System</p>

      <h2>{mode === "login" ? "Login" : "Register as Patient"}</h2>

      {error && <p className="alert error">{error}</p>}
      {message && <p className="alert success">{message}</p>}

      <form onSubmit={handleSubmit}>
        {mode === "register" && (
          <>
            <label>
              Name
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </label>
            <label>
              Phone (10 digits)
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                pattern="[0-9]{10}"
                required
              />
            </label>
          </>
        )}

        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>

        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>

        <button type="submit" className="btn" disabled={submitting}>
          {submitting ? "Please wait..." : mode === "login" ? "Login" : "Register"}
        </button>
      </form>

      <p>
        {mode === "login" ? (
          <>
            New patient?{" "}
            <button type="button" className="link-btn" onClick={() => setMode("register")}>
              Register
            </button>
          </>
        ) : (
          <>
            Already registered?{" "}
            <button type="button" className="link-btn" onClick={() => setMode("login")}>
              Login
            </button>
          </>
        )}
      </p>

      <p className="hint">
        Demo logins (after `npm run seed` in backend): patient@medislot.com / patient123 ·
        doctor@medislot.com / doctor123
      </p>
    </div>
  );
}
