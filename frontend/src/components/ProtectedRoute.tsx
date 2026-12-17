import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Loading() {
  return <div className="flex min-h-screen items-center justify-center text-sm text-teal-deep/60">Loading…</div>;
}

// Signed-out visitors are sent to the login page
export function ProtectedRoute() {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}

// Signed-in users don't need to see login/signup again
export function GuestRoute() {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (user) return <Navigate to="/" replace />;
  return <Outlet />;
}