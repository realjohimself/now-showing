import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./AuthContext";
import { Layout } from "./Layout";
import { Login } from "./pages/Login";
import { NowWatching } from "./pages/NowWatching";
import { History } from "./pages/History";
import { CastPage } from "./pages/CastPage";

function ProtectedArea() {
  const { user, loading } = useAuth();

  if (loading) return <p className="empty-state">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<NowWatching />} />
        <Route path="/history" element={<History />} />
        <Route path="/cast/:itemId" element={<CastPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function AppRoutes() {
  const { user, loading } = useAuth();

  return (
    <Routes>
      <Route
        path="/login"
        element={!loading && user ? <Navigate to="/" replace /> : <Login />}
      />
      <Route path="/*" element={<ProtectedArea />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
