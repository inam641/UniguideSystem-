import { BookOpenText } from "lucide-react";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="site-footer">
      <a className="footer-brand" href="/"><BookOpenText size={19} /> UniGuide</a>
      <nav className="footer-links" aria-label="Footer navigation"><a href="/#how-it-works">How it works</a><Link to="/login">Log in</Link><Link to="/register">Get started</Link></nav>
      <span>© {new Date().getFullYear()} UniGuide</span>
    </footer>
  );
}
