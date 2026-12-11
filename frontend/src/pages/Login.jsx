import { useState } from "react";
import { ArrowLeft, ArrowRight, BookOpenText, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { authService } from "../services/authService";
import { getErrorMessage } from "../services/api";
import useAuth from "../hooks/useAuth";

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { data } = await authService.login({ ...form, email: form.email.trim().toLowerCase() });
      signIn(data);
      const fallback = data.user.role === "admin" ? "/admin" : "/dashboard";
      const destination = location.state?.from?.pathname;
      navigate(destination?.startsWith("/admin") && data.user.role !== "admin" ? fallback : destination || fallback, { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError, "We couldn’t log you in. Check your details and try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-aside">
        <Link to="/" className="brand-lockup auth-brand"><div className="brand-mark"><BookOpenText size={21} /></div><div><strong>UniGuide</strong><span>YOUR CAMPUS, CLEARLY</span></div></Link>
        <div className="auth-aside-content"><div className="eyebrow auth-eyebrow"><span className="eyebrow-dot" /> A LITTLE MORE CLARITY</div><h1>Good to have<br /><em>you back.</em></h1><p>Your university handbook is a little easier to navigate from here.</p><div className="auth-quote"><span>“</span><p>A calmer way to find the things you need to know.</p></div></div>
        <div className="auth-aside-foot">A student companion, made for campus life.</div>
      </div>
      <section className="auth-main">
        <Link to="/" className="back-home"><ArrowLeft size={15} /> Back to home</Link>
        <div className="auth-form-wrap">
          <span className="form-eyebrow">WELCOME BACK</span><h2>Sign in to UniGuide</h2><p className="auth-subtitle">Pick up right where you left off.</p>
          {error && <div className="form-error" role="alert">{error}</div>}
          <form onSubmit={submit} className="auth-form">
            <label>Email address<div className="input-wrap"><Mail size={17} /><input type="email" autoComplete="email" required placeholder="you@university.edu" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div></label>
            <label>Password<div className="input-wrap"><LockKeyhole size={17} /><input type={showPassword ? "text" : "password"} autoComplete="current-password" required placeholder="Enter your password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /><button type="button" className="input-action" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
            <button type="submit" className="button button-dark button-submit" disabled={busy}>{busy ? "Signing you in…" : "Sign in"} {!busy && <ArrowRight size={17} />}</button>
          </form>
          <p className="auth-switch">New to UniGuide? <Link to="/register">Create an account</Link></p>
        </div>
        <div className="auth-main-foot"><span>© {new Date().getFullYear()} UniGuide</span><span>Made for your campus <BookOpenText size={14} /></span></div>
      </section>
    </main>
  );
}
