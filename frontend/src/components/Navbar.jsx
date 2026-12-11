import { Menu, Search } from "lucide-react";
import { Link } from "react-router-dom";
import useAuth from "../hooks/useAuth";

export default function Navbar({ onMenuClick }) {
  const { user } = useAuth();
  const initials = (user?.full_name || user?.email || "U").slice(0, 1).toUpperCase();
  return (
    <header className="topbar">
      <button className="icon-button mobile-menu" aria-label="Open navigation" onClick={onMenuClick}><Menu size={20} /></button>
      <Link to={user?.role === "admin" ? "/admin/handbooks" : "/chat"} className="topbar-search">
        <Search size={17} />
        <span>{user?.role === "admin" ? "Manage handbooks" : "Ask your handbook"}</span>
      </Link>
      <div className="topbar-actions">
        <div className="topbar-user">
          <div className="avatar">{initials}</div>
          <div className="topbar-user-copy"><strong>{user?.full_name || "Student"}</strong><span>{user?.role === "admin" ? "Administrator" : "Student"}</span></div>
        </div>
      </div>
    </header>
  );
}
