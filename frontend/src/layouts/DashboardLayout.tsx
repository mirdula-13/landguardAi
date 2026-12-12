import { NavLink, Outlet } from "react-router-dom";
import { Shield, Map, AlertTriangle, LogOut } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { SystemStatusBar } from "../components/SystemStatusBar";

export function DashboardLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="flex h-screen flex-col bg-command-bg text-command-text">
      <header className="flex items-center justify-between border-b border-command-border bg-command-panel px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Shield size={20} className="text-blue-500" />
          <div>
            <div className="text-sm font-bold tracking-wide">LANDGUARD AI</div>
            <div className="text-[10px] text-command-muted">LIVE MONITORING</div>
          </div>
        </div>
        <SystemStatusBar />
        <div className="flex items-center gap-3 text-xs">
          <NavLink to="/dashboard" className={({ isActive }) => (isActive ? "text-blue-400" : "text-command-muted")}>
            <span className="flex items-center gap-1"><Map size={14} /> Dashboard</span>
          </NavLink>
          <NavLink to="/dashboard/alerts" className={({ isActive }) => (isActive ? "text-blue-400" : "text-command-muted")}>
            <span className="flex items-center gap-1"><AlertTriangle size={14} /> Alerts</span>
          </NavLink>
          <span className="text-command-muted">{user?.name} · {user?.role?.replace("_", " ")}</span>
          <button onClick={logout} className="flex items-center gap-1 text-command-muted hover:text-red-400">
            <LogOut size={14} /> Logout
          </button>
        </div>
      </header>
      <main className="flex-1 overflow-hidden">
        <Outlet />
      </main>
    </div>
  );
}
