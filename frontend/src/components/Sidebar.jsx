import { BookOpenText, LayoutDashboard, MessageCircle, MessageSquareText, Settings2, ShieldCheck, UserRound, X } from "lucide-react";
import { NavLink } from "react-router-dom";
import useAuth from "../hooks/useAuth";

export default function Sidebar({ open, onClose }) {
  const { user } = useAuth();
  const admin = user?.role === "admin";
  const links = admin
    ? [
      { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
      { to: "/admin/handbooks", label: "Handbooks", icon: BookOpenText },
    ]
    : [
      { to: "/dashboard", label: "Overview", icon: LayoutDashboard, end: true },
      { to: "/chat", label: "Ask UniGuide", icon: MessageCircle },
      { to: "/feedback", label: "Your feedback", icon: MessageSquareText },
      { to: "/profile", label: "My profile", icon: UserRound },
    ];
  return (
    <>
      {open && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={onClose} />}
      <aside className={`sidebar${open ? " sidebar-open" : ""}`}>
        <div className="brand-lockup">
          <div className="brand-mark"><BookOpenText size={21} strokeWidth={2.2} /></div>
          <div><strong>UniGuide</strong><span>STUDENT COMPANION</span></div>
          <button className="icon-button sidebar-close" aria-label="Close menu" onClick={onClose}><X size={19} /></button>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={onClose} className={({ isActive }) => `nav-link${isActive ? " nav-link-active" : ""}`}>
              <Icon size={19} strokeWidth={1.8} /><span>{label}</span>
              {label === "Ask UniGuide" && <span className="nav-live-dot" />}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon"><ShieldCheck size={18} /></div>
            <strong>{admin ? "Admin workspace" : "Here to help"}</strong>
            <p>{admin ? "Manage the resources students rely on." : "Answers grounded in your university handbook."}</p>
            {!admin && <span className="help-status"><i /> Handbook assistant ready</span>}
          </div>
          <div className="sidebar-foot"><Settings2 size={15} /><span>Made for your campus</span><span className="version">v1.0</span></div>
        </div>
      </aside>
    </>
  );
}
