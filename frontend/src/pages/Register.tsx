import { useState, FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export function Register() {
  const { register, loading, error } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("PUBLIC_USER");

  const navigate = useNavigate();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    try {
      await register(name, email, phoneNumber, password, role);
      navigate(role === "PUBLIC_USER" ? "/" : "/dashboard");
    } catch {
      // surfaced via error
    }
  }

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-6">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded border border-command-border bg-command-panel p-6"
      >
        <h1 className="text-lg font-semibold">Create Account</h1>

        <div className="mt-4 flex flex-col gap-3">

          <input
            placeholder="Full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded border border-command-border bg-command-bg px-3 py-2 text-sm outline-none focus:border-blue-600"
            required
          />

          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded border border-command-border bg-command-bg px-3 py-2 text-sm outline-none focus:border-blue-600"
            required
          />

          <input
            type="tel"
            placeholder="Phone number"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            className="rounded border border-command-border bg-command-bg px-3 py-2 text-sm outline-none focus:border-blue-600"
            required
            pattern="[0-9]{10}"
            maxLength={10}
            title="Enter a valid 10-digit phone number"
          />

          <input
            type="password"
            placeholder="Password (min 6 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded border border-command-border bg-command-bg px-3 py-2 text-sm outline-none focus:border-blue-600"
            required
            minLength={6}
          />

          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="rounded border border-command-border bg-command-bg px-3 py-2 text-sm outline-none focus:border-blue-600"
          >
            <option value="PUBLIC_USER">Public User</option>
            <option value="GOVERNMENT_OFFICER">Government Officer</option>
            <option value="EMERGENCY_RESPONDER">Emergency Responder</option>
            <option value="ADMIN">Admin</option>
          </select>

        </div>

        {error && (
          <div className="mt-3 text-xs text-red-400">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-4 w-full rounded bg-blue-600 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
        >
          {loading ? "Creating account…" : "Register"}
        </button>

        <p className="mt-3 text-center text-xs text-command-muted">
          Already have an account?{" "}
          <Link to="/login" className="text-blue-400">
            Sign in
          </Link>
        </p>
      </form>
    </div>
  );
}