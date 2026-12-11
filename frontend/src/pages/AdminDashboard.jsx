import { useEffect, useState } from "react";
import { Activity, ArrowRight, BookOpenText, FileText, MessageCircle, MessageSquareText, UsersRound } from "lucide-react";
import { Link } from "react-router-dom";
import { dashboardService } from "../services/dashboardService";
import { feedbackService } from "../services/feedbackService";
import { getErrorMessage } from "../services/api";
import LoadingSpinner from "../components/LoadingSpinner";

const metricCards = [
  { key: "total_users", title: "Registered users", icon: UsersRound, tint: "blue", help: "Across all account types" },
  { key: "total_documents", title: "Handbook records", icon: BookOpenText, tint: "amber", helpKey: "active_documents" },
  { key: "total_conversations", title: "Conversations", icon: MessageCircle, tint: "green", help: "Started by students" },
  { key: "total_feedback", title: "Feedback notes", icon: MessageSquareText, tint: "purple", help: "Shared by students" },
];

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [feedback, setFeedback] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      dashboardService.admin().then(({ data }) => data),
      feedbackService.listAdmin({ page_size: 5 }).then(({ data }) => data.results || data),
    ]).then(([dashboard, recentFeedback]) => {
      setStats(dashboard);
      setFeedback(recentFeedback);
    }).catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="page-content admin-page">
      <div className="breadcrumb">ADMINISTRATION <span>/</span> OVERVIEW</div>
      <div className="page-heading-row"><div><h1>Campus at a glance<span className="heading-period">.</span></h1><p className="page-subtitle">A little overview of your UniGuide community.</p></div><Link to="/admin/handbooks" className="button button-dark button-small"><BookOpenText size={15} /> Manage handbooks</Link></div>
      {loading ? <LoadingSpinner label="Gathering your overview" /> : error ? <div className="form-error" role="alert">{error}</div> : <>
        <section className="admin-metrics">
          {metricCards.map(({ key, title, icon: Icon, tint, help, helpKey }) => <article className="metric-card" key={key}><div className={`metric-icon metric-${tint}`}><Icon size={19} /></div><span className="metric-label">{title}</span><strong className="metric-number">{stats?.[key] ?? 0}</strong><span className="metric-help">{helpKey ? `${stats?.[helpKey] ?? 0} currently active` : help}</span></article>)}
        </section>
        <div className="admin-content-grid">
          <section className="admin-panel activity-panel"><div className="panel-heading"><div><span className="section-kicker">WHAT’S HAPPENING</span><h2>Recent activity</h2></div><Activity size={18} /></div>
            {stats?.recent_activity?.length ? <div className="activity-list">{stats.recent_activity.map((item) => <article className="activity-item" key={item.id}><span className="activity-dot" /><div><strong>{item.description}</strong><span>{item.user_email || "System"} · {new Date(item.created_at).toLocaleString()}</span></div></article>)}</div> : <div className="admin-empty"><Activity size={20} /><p>New campus activity will show up here.</p></div>}
          </section>
          <section className="admin-panel feedback-panel"><div className="panel-heading"><div><span className="section-kicker">STUDENT VOICES</span><h2>Recent feedback</h2></div><MessageSquareText size={18} /></div>
            {feedback.length ? <div className="admin-feedback-list">{feedback.map((item) => <article className="admin-feedback-item" key={item.id}><span className={`feedback-rating-icon ${item.rating === "helpful" ? "rating-good" : "rating-bad"}`}>{item.rating === "helpful" ? "↑" : "↓"}</span><div><strong>{item.user_email}</strong><p>{item.comment || (item.rating === "helpful" ? "Found an answer helpful" : "Marked an answer as not helpful")}</p><span>{new Date(item.created_at).toLocaleDateString()}</span></div></article>)}</div> : <div className="admin-empty"><FileText size={20} /><p>Student feedback will show up here.</p></div>}
            <Link to="/admin/handbooks" className="panel-link">Review handbook records <ArrowRight size={14} /></Link>
          </section>
        </div>
        <div className="admin-footnote"><span className="footnote-mark">✳</span><span>Numbers come straight from your UniGuide database and update each time you visit.</span><span className="admin-updated">Updated {new Date(stats?.last_updated).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span></div>
      </>}
    </div>
  );
}
