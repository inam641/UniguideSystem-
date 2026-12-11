import { useEffect, useState } from "react";
import { ArrowRight, BookOpenText, Check, LogOut, Mail, Save, UserRound } from "lucide-react";
import { useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { authService } from "../services/authService";
import { getErrorMessage } from "../services/api";
import { notify } from "../components/Notification";

export default function Profile() {
  const { user, signOut, reloadProfile } = useAuth();
  const [name, setName] = useState(user?.full_name || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  useEffect(() => setName(user?.full_name || ""), [user]);

  async function saveProfile(event) {
    event.preventDefault();
    if (!name.trim()) {
      setError("Enter your name before saving your profile.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await authService.updateProfile({ full_name: name.trim() });
      await reloadProfile();
      notify("Your profile has been updated.");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await signOut();
    navigate("/", { replace: true });
  }

  const initials = (user?.full_name || user?.email || "U").slice(0, 1).toUpperCase();
  return (
    <div className="page-content profile-page">
      <div className="breadcrumb">YOUR SPACE <span>/</span> MY PROFILE</div><div className="page-heading-row"><div><h1>Your profile<span className="heading-period">.</span></h1><p className="page-subtitle">A few details about you and your UniGuide space.</p></div></div>
      <div className="profile-layout">
        <section className="profile-card profile-card-main"><div className="profile-card-head"><div className="profile-avatar">{initials}</div><div><h2>{user?.full_name || "Your name"}</h2><p>{user?.role === "admin" ? "Administrator" : "Student account"}</p></div><span className="account-badge"><Check size={13} /> Active</span></div>
          <div className="profile-divider" /><form className="profile-form" onSubmit={saveProfile}><div className="profile-section-title"><UserRound size={17} /><div><strong>Personal information</strong><span>Update how your details appear in UniGuide.</span></div></div>
            {error && <div className="form-error" role="alert">{error}</div>}
            <label>Full name<div className="input-wrap"><UserRound size={16} /><input value={name} onChange={(e) => setName(e.target.value)} required maxLength={150} /></div></label>
            <label>Email address<div className="input-wrap input-disabled"><Mail size={16} /><input value={user?.email || ""} readOnly /><span className="field-note">Can’t be changed</span></div></label>
            <button type="submit" className="button button-dark profile-save" disabled={busy || name.trim() === user?.full_name}>{busy ? "Saving changes…" : "Save changes"}<Save size={16} /></button>
          </form>
        </section>
        <aside className="profile-side"><div className="profile-info-card"><span className="profile-side-icon"><BookOpenText size={19} /></span><span className="section-kicker">YOUR UNIGUIDE SPACE</span><h3>Here whenever you need a hand.</h3><p>Your conversations are private to your account and saved so you can pick up where you left off.</p><span className="profile-since">Member since {user?.date_joined ? new Date(user.date_joined).toLocaleDateString(undefined, { month: "long", year: "numeric" }) : "today"}</span></div><button className="logout-card" onClick={logout}><span className="logout-icon"><LogOut size={17} /></span><span><strong>Sign out</strong><small>Sign out of this device</small></span><ArrowRight size={16} /></button></aside>
      </div>
    </div>
  );
}
