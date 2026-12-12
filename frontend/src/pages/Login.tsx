import { useState, FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export function Login() {
  const { login, loading, error } = useAuth();
  const [email, setEmail] = useState("officer@landguard.demo");
  const [password, setPassword] = useState("Demo@1234");
  const navigate = useNavigate();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    try {
      await login(email, password);
      navigate("/dashboard");
    } catch {
      // error is surfaced via useAuth().error
    }
  }

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-6">
      <form onSubmit={handleSubmit} className="w-full max-w-sm rounded border border-command-border bg-command-panel p-6">
        <h1 className="text-lg font-semibold">Official Login</h1>
        <p className="mt-1 text-xs text-command-muted">Government officers, emergency responders, and admins.</p>

        <div className="mt-4 flex flex-col gap-3">
          <div>
            <label className="text-xs text-command-muted">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded border border-command-border bg-command-bg px-3 py-2 text-sm outline-none focus:border-blue-600"
              required
            />
          </div>
          <div>
            <label className="text-xs text-command-muted">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded border border-command-border bg-command-bg px-3 py-2 text-sm outline-none focus:border-blue-600"
              required
            />
          </div>
        </div>

        {error && <div className="mt-3 text-xs text-red-400">{error}</div>}

        <button
          type="submit"
          disabled={loading}
          className="mt-4 w-full rounded bg-blue-600 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>

        <p className="mt-3 text-center text-xs text-command-muted">
          No account? <Link to="/register" className="text-blue-400">Register</Link>
        </p>
        <p className="mt-3 rounded bg-white/5 px-2 py-1.5 text-[11px] text-command-muted">
          Demo credentials: any of admin@landguard.demo / officer@landguard.demo / responder@landguard.demo — password Demo@1234
        </p>
      </form>
    </div>
  );
}
