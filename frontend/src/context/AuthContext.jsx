import { createContext, useContext, useState } from "react";

// Global auth state (Task 1): { user, token, role } + login() / logout().
// Saved in localStorage so a page refresh does not log the user out.
const AuthContext = createContext(null);

const STORAGE_KEY = "medislot_auth";

function loadStoredAuth() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : { user: null, token: null, role: null };
  } catch {
    return { user: null, token: null, role: null };
  }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(loadStoredAuth);
  const { user, token, role } = auth;

  // Login API returns { token, user } - store user, token and user.role.
  const login = (data) => {
    const nextAuth = {
      user: data.user,
      token: data.token,
      role: data.user.role,
    };
    setAuth(nextAuth);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextAuth));
  };

  const logout = () => {
    setAuth({ user: null, token: null, role: null });
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <AuthContext.Provider value={{ user, token, role, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// Convenient hook: const { user, token, role, login, logout } = useAuth();
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return context;
}
