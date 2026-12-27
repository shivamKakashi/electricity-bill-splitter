import { useEffect, useState } from "react";
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { setRetryHandler } from "./api";
import { AuthProvider, useAuth } from "./auth";
import { Logo, ThemePicker } from "./components/Brand";
import AuthPage from "./pages/AuthPage";
import Dashboard from "./pages/Dashboard";
import Landing from "./pages/Landing";
import PropertyForm from "./pages/PropertyForm";
import PropertyPage from "./pages/PropertyPage";
import BillPage from "./pages/BillPage";
import SharePage from "./pages/SharePage";

function BusyNotice() {
  const [retrying, setRetrying] = useState(0);
  useEffect(() => {
    setRetryHandler(setRetrying);
    return () => setRetryHandler(() => {});
  }, []);
  return (
    <div className="busy-notice" role="status">
      {retrying > 0 && (
        <p className="alert alert-info">
          <span className="spinner" aria-hidden="true" /> The server is busy. Trying again automatically, please keep this page open.
        </p>
      )}
    </div>
  );
}

function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/dashboard" className="plain-link"><Logo /></Link>
          <span className="topbar-user">
            <ThemePicker />
            <span className="muted topbar-name">{user.name}</span>
            <button
              type="button"
              className="link-button"
              onClick={() => {
                logout();
                navigate("/");
              }}
            >
              Log out
            </button>
          </span>
        </div>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </>
  );
}

function RequireAuth({ children }) {
  const { user, checking } = useAuth();
  const location = useLocation();
  if (checking) return <p className="container muted center">Loading…</p>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}

// Logged-in owners go straight to their dashboard; everyone else sees the landing page.
function Home() {
  const { user, checking } = useAuth();
  if (checking) return <p className="container muted center">Loading…</p>;
  return user ? <Navigate to="/dashboard" replace /> : <Landing />;
}

function NotFound() {
  return (
    <main className="container">
      <div className="card">
        <h2>Page not found</h2>
        <Link to="/">Go to the home page</Link>
      </div>
    </main>
  );
}

function App() {
  return (
    <BrowserRouter>
      <BusyNotice />
      <AuthProvider>
        <Routes>
          <Route index element={<Home />} />
          <Route path="/s/:token" element={<SharePage />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/signup" element={<AuthPage mode="signup" />} />
          <Route element={<RequireAuth><Layout /></RequireAuth>}>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="houses/new" element={<PropertyForm />} />
            <Route path="houses/:propertyId" element={<PropertyPage />} />
            <Route path="houses/:propertyId/edit" element={<PropertyForm />} />
            <Route path="houses/:propertyId/bills/new" element={<BillPage />} />
            <Route path="houses/:propertyId/bills/:billIso" element={<BillPage />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
