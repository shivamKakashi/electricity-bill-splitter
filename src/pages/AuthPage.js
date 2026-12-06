import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import { Logo } from "../components/Brand";

function AuthPage({ mode }) {
  const isSignup = mode === "signup";
  const { user, login, signup } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from || "/dashboard";

  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={from} replace />;

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (isSignup) await signup(form.name, form.email, form.password);
      else await login(form.email, form.password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <main className="container auth">
      <header className="app-header auth-header">
        <Link to="/" className="plain-link"><Logo /></Link>
        <p>Split the electricity bill between the tenants on each floor of your house.</p>
      </header>

      <form className="card" onSubmit={submit}>
        <h2>{isSignup ? "Create your account" : "Log in"}</h2>

        {isSignup && (
          <label className="field">
            <span className="field-label">Your name</span>
            <input name="name" value={form.name} onChange={change} autoComplete="name" required />
          </label>
        )}
        <label className="field">
          <span className="field-label">Email</span>
          <input name="email" type="email" value={form.email} onChange={change} autoComplete="email" required />
        </label>
        <label className="field">
          <span className="field-label">Password</span>
          <input
            name="password"
            type="password"
            value={form.password}
            onChange={change}
            autoComplete={isSignup ? "new-password" : "current-password"}
            minLength={isSignup ? 8 : undefined}
            required
          />
          {isSignup && <span className="hint">At least 8 characters</span>}
        </label>

        {error && <div className="alert alert-error" role="alert">{error}</div>}

        <button className="btn btn-primary" disabled={busy}>
          {busy && <span className="spinner" aria-hidden="true" />}
          {isSignup ? "Create account" : "Log in"}
        </button>

        <p className="hint center switch-mode">
          {isSignup ? "Already have an account? " : "New here? "}
          <Link to={isSignup ? "/login" : "/signup"} state={{ from }}>
            {isSignup ? "Log in" : "Create an account"}
          </Link>
        </p>
      </form>
    </main>
  );
}

export default AuthPage;
