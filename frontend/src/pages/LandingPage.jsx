import { ArrowDownRight, ArrowRight, BookOpenCheck, BookOpenText, Check, CircleHelp, Compass, GraduationCap, ShieldCheck, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import Footer from "../components/Footer";

const benefits = [
  { icon: BookOpenCheck, title: "Grounded in your handbook", text: "Get clear guidance shaped by the official university resources—not guesswork." },
  { icon: Compass, title: "Find your way, faster", text: "From attendance to academic policies, the details you need are easier to find." },
  { icon: ShieldCheck, title: "Built for student life", text: "A private, focused space designed around the questions students actually ask." },
];

export default function LandingPage() {
  const { user } = useAuth();
  const home = user?.role === "admin" ? "/admin" : "/dashboard";
  return (
    <div className="landing-page">
      <header className="landing-nav">
        <Link to="/" className="brand-lockup landing-brand">
          <div className="brand-mark"><BookOpenText size={21} /></div>
          <div><strong>UniGuide</strong><span>YOUR CAMPUS, CLEARLY</span></div>
        </Link>
        <nav className="landing-nav-links">
          <a href="#how-it-works">How it works</a><a href="#why-uniguide">Why UniGuide</a>
        </nav>
        <div className="landing-nav-actions">
          {user ? <Link to={home} className="button button-dark button-small">Open workspace <ArrowRight size={15} /></Link> : <>
            <Link to="/login" className="nav-login">Log in</Link>
            <Link to="/register" className="button button-dark button-small">Get started <ArrowRight size={15} /></Link>
          </>}
        </div>
      </header>
      <main>
        <section className="hero-section">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot" /> YOUR UNIVERSITY, IN YOUR CORNER</div>
            <h1>Campus questions,<br /><em>meet clear answers.</em></h1>
            <p className="hero-description">The university handbook is full of answers. UniGuide helps you find the ones you need—so you can spend less time searching and more time moving forward.</p>
            <div className="hero-actions">
              <Link to={user ? home : "/register"} className="button button-dark button-large">Ask UniGuide <ArrowRight size={17} /></Link>
              <a className="text-link" href="#how-it-works">See how it works <ArrowDownRight size={16} /></a>
            </div>
            <div className="hero-proof"><div className="proof-avatars"><span>U</span><span>G</span><span>+</span></div><p><strong>A calmer way to campus.</strong><br />Guidance for the questions big and small.</p></div>
          </div>
          <div className="hero-visual">
            <div className="visual-orbit orbit-one" /><div className="visual-orbit orbit-two" />
            <div className="hero-sticker sticker-top"><Sparkles size={15} /> A little less searching</div>
            <div className="book-art">
              <div className="book-shadow" />
              <div className="book-cover"><div className="book-cover-top">THE STUDENT EDITION</div><div className="book-cover-symbol"><BookOpenText size={51} strokeWidth={1.2} /></div><div className="book-cover-title">Your campus.<br /><i>Made clear.</i></div><div className="book-cover-rule" /><div className="book-cover-bottom">UNI GUIDE · EST. FOR STUDENTS</div></div>
              <div className="book-pages" />
            </div>
            <div className="hero-sticker sticker-bottom"><span className="sticker-check"><Check size={14} /></span> Handbooks, made human.</div>
            <div className="decorative-star">✳</div>
          </div>
        </section>
        <div className="landing-ribbon"><span>Less digging</span><i>✳</i><span>More knowing</span><i>✳</i><span>More time for what matters</span><i>✳</i><span>Made for student life</span></div>
        <section id="how-it-works" className="intro-section">
          <div className="section-kicker">YOUR HANDBOOK, WITH A HUMAN TOUCH</div>
          <div className="intro-heading"><h2>All the answers are in there.<br /><em>Let’s make them easier to find.</em></h2><p>University handbooks can be a lot to navigate. UniGuide gives you a simpler place to start—with an assistant that helps you find your way through the official guidance.</p></div>
          <div className="feature-grid" id="why-uniguide">
            {benefits.map(({ icon: Icon, title, text }, index) => <article className="feature-card" key={title}><span className="feature-number">0{index + 1}</span><div className="feature-icon"><Icon size={21} /></div><h3>{title}</h3><p>{text}</p></article>)}
          </div>
        </section>
        <section className="landing-cta"><div className="cta-pattern" /><div className="cta-content"><span className="cta-kicker"><GraduationCap size={16} /> THE NEXT CHAPTER STARTS HERE</span><h2>One less thing<br />to figure out alone.</h2><p>Ask what’s on your mind. UniGuide will help you find your way to the handbook guidance that matters.</p><Link to={user ? home : "/register"} className="button button-cream">Get started with UniGuide <ArrowRight size={16} /></Link></div><div className="cta-mark"><BookOpenText size={150} strokeWidth={0.8} /></div></section>
        <section className="landing-note"><CircleHelp size={17} /><p>UniGuide helps you explore university handbook information. Always refer to official university offices for individual or urgent guidance.</p></section>
      </main>
      <Footer />
    </div>
  );
}
