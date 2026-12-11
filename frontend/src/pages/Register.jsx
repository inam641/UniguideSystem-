import { useState } from "react";
import { ArrowLeft, ArrowRight, BookOpenText, Eye, EyeOff, LockKeyhole, Mail, UserRound } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { authService } from "../services/authService";
import { getErrorMessage } from "../services/api";
import useAuth from "../hooks/useAuth";

export default function Register() {
  const [form, setForm] = useState({ full_name: "", email: "", password: "", password_confirm: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { signIn } = useAuth();
  const navigate = useNavigate();

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (form.password !== form.password_confirm) {
      setError("Those passwords don’t match yet. Try entering them again.");
      return;
    }
    setBusy(true);
    try {
      await authService.register({
        ...form,
        full_name: form.full_name.trim(),
        email: form.email.trim().toLowerCase(),
      });
      const { data } = await authService.login({ email: form.email.trim().toLowerCase(), password: form.password });
      signIn(data);
      navigate("/dashboard", { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError, "We couldn’t create your account. Please check the details and try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-aside register-aside">
        <Link to="/" className="brand-lockup auth-brand"><div className="brand-mark"><BookOpenText size={21} /></div><div><strong>UniGuide</strong><span>YOUR CAMPUS, CLEARLY</span></div></Link>
        <div className="auth-aside-content"><div className="eyebrow auth-eyebrow"><span className="eyebrow-dot" /> THE CAMPUS COMPANION</div><h1>Make room for<br /><em>what’s next.</em></h1><p>Less time looking for answers. More time for the things you came here to do.</p><div className="register-note"><BookOpenText size={19} /><span>Your university handbook,<br />with a little more humanity.</span></div></div>
        <div className="auth-aside-foot">A student companion, made for campus life.</div>
      </div>
      <section className="auth-main">
        <Link to="/" className="back-home"><ArrowLeft size={15} /> Back to home</Link>
        <div className="auth-form-wrap register-form-wrap">
          <span className="form-eyebrow">LET’S GET YOU STARTED</span><h2>Create your account</h2><p className="auth-subtitle">A little more clarity is just around the corner.</p>
          {error && <div className="form-error" role="alert">{error}</div>}
          <form onSubmit={submit} className="auth-form">
            <label>Full name<div className="input-wrap"><UserRound size={17} /><input type="text" autoComplete="name" required maxLength={150} placeholder="What should we call you?" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div></label>
            <label>Email address<div className="input-wrap"><Mail size={17} /><input type="email" autoComplete="email" required placeholder="you@university.edu" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div></label>
            <label>Password<div className="input-wrap"><LockKeyhole size={17} /><input type={showPassword ? "text" : "password"} autoComplete="new-password" minLength={8} required placeholder="Create a strong password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /><button type="button" className="input-action" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
            <label>Confirm password<div className="input-wrap"><LockKeyhole size={17} /><input type={showPassword ? "text" : "password"} autoComplete="new-password" required placeholder="Enter your password again" value={form.password_confirm} onChange={(e) => setForm({ ...form, password_confirm: e.target.value })} /></div></label>
            <button type="submit" className="button button-dark button-submit" disabled={busy}>{busy ? "Creating your account…" : "Create account"} {!busy && <ArrowRight size={17} />}</button>
          </form>
          <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
        </div>
        <div className="auth-main-foot"><span>© {new Date().getFullYear()} UniGuide</span><span>Made for your campus <BookOpenText size={14} /></span></div>
      </section>
    </main>
  );
}
