import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

const LoadingState = () => (
  <div className="flex min-h-[60vh] items-center justify-center px-4">
    <div className="rounded-2xl border border-white/[0.08] bg-brand-bg-panel/50 px-6 py-5 text-center shadow-glass backdrop-blur-sm">
      <div
        className="mx-auto mb-3 h-10 w-10 animate-spin rounded-full border-2 border-white/[0.12] border-t-brand-cyan"
        aria-hidden
      />
      <p className="text-sm text-brand-ink-secondary">Validating session...</p>
    </div>
  </div>
);

export const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <LoadingState />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }

  return children;
};

export default ProtectedRoute;
