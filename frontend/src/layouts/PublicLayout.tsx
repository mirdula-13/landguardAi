import { Link, Outlet } from "react-router-dom";
import { Shield } from "lucide-react";

export function PublicLayout() {
  return (
    <div className="min-h-screen bg-command-bg text-command-text">
      <header className="flex items-center justify-between border-b border-command-border px-6 py-4">
        <Link to="/" className="flex items-center gap-2">
          <Shield size={22} className="text-blue-500" />
          <span className="font-bold tracking-wide">LANDGUARD AI</span>
        </Link>
        <Link
          to="/login"
          className="rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-500"
        >
          Official Login
        </Link>
      </header>
      <Outlet />
    </div>
  );
}
