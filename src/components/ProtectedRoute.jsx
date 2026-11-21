import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children }) {
  const { client, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <main className="page-loader" aria-busy="true">
        <span className="page-loader__spinner" aria-hidden="true" />
        <span>Проверяем вход…</span>
      </main>
    );
  }

  if (!client) {
    const next = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/login?next=${next}`} replace />;
  }

  return children;
}
