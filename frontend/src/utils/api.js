// Base URL of the Express backend, from the Vite env variable.
// Copy .env.example to .env and adjust if the backend runs elsewhere.
export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";
