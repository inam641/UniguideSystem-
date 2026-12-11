import { useEffect, useState } from "react";
import { ArrowRight, BookOpenText, Clock3, MessageCircle, MessageSquareText, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { chatService } from "../services/chatService";
import { getErrorMessage } from "../services/api";
import LoadingSpinner from "../components/LoadingSpinner";

export default function StudentDashboard() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    chatService.listConversations()
      .then(({ data }) => setConversations(data.results || data))
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="page-content dashboard-page">
      <div className="page-heading-row"><div><div className="breadcrumb">YOUR SPACE <span>/</span> OVERVIEW</div><h1>Good day, {user?.full_name?.split(" ")[0] || "there"}<span className="heading-period">.</span></h1><p className="page-subtitle">A little more clarity for whatever campus brings today.</p></div><div className="today-date"><Clock3 size={15} /> {new Date().toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}</div></div>
      <section className="welcome-card">
        <div className="welcome-copy"><span className="welcome-eyebrow"><Sparkles size={14} /> YOUR HANDBOOK COMPANION</span><h2>What’s on your mind?</h2><p>From policies to campus life, start with a question. We’ll help you find your way.</p><Link to="/chat" className="button button-cream">Ask UniGuide <ArrowRight size={16} /></Link></div>
        <div className="welcome-art"><div className="welcome-sun" /><div className="welcome-circle"><BookOpenText size={76} strokeWidth={1.1} /></div><span className="welcome-spark spark-a">✳</span><span className="welcome-spark spark-b">✳</span><div className="welcome-note">Your campus,<br /><i>made clearer.</i></div></div>
      </section>
      <div className="dashboard-section-head"><div><span className="section-kicker">PICK UP WHERE YOU LEFT OFF</span><h2>Your recent conversations</h2></div><Link to="/chat" className="inline-link">New conversation <ArrowRight size={15} /></Link></div>
      {loading ? <LoadingSpinner label="Finding your recent conversations" compact /> : error ? <div className="inline-error">{error}</div> : conversations.length ? (
        <div className="conversation-list">{conversations.slice(0, 4).map((conversation) => <Link className="conversation-item" key={conversation.id} to={`/chat/${conversation.id}`}><div className="conversation-icon"><MessageCircle size={18} /></div><div className="conversation-copy"><strong>{conversation.title || "New conversation"}</strong><span>{conversation.language || "English"} · {new Date(conversation.updated_at).toLocaleDateString()}</span></div><ArrowRight className="conversation-arrow" size={17} /></Link>)}</div>
      ) : <div className="empty-conversations"><div className="empty-icon"><MessageSquareText size={20} /></div><div><strong>A fresh page</strong><p>Your conversations will be waiting here when you need them.</p></div><Link to="/chat" className="button button-outline button-small">Start a conversation <ArrowRight size={15} /></Link></div>}
      <div className="dashboard-bottom-grid"><article className="tip-card"><div className="tip-icon"><BookOpenText size={18} /></div><div><span className="section-kicker">A GOOD PLACE TO START</span><h3>Not sure what to ask?</h3><p>Try questions about attendance, assessments, academic policies, or university services.</p><Link to="/chat" className="inline-link">Explore a question <ArrowRight size={14} /></Link></div></article><article className="dashboard-note"><span className="note-mark">✳</span><div><span className="section-kicker">A QUICK REMINDER</span><p>UniGuide helps you find handbook information. For advice about your individual circumstances, your university team is always the best place to turn.</p></div></article></div>
    </div>
  );
}
