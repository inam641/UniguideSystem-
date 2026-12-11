import { useEffect, useState } from "react";
import { ArrowRight, Heart, MessageSquareText, ThumbsDown, ThumbsUp } from "lucide-react";
import { feedbackService } from "../services/feedbackService";
import { chatService } from "../services/chatService";
import { getErrorMessage } from "../services/api";
import { notify } from "../components/Notification";
import LoadingSpinner from "../components/LoadingSpinner";

export default function Feedback() {
  const [messages, setMessages] = useState([]);
  const [selected, setSelected] = useState("");
  const [rating, setRating] = useState("");
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadMessages() {
      try {
        const { data } = await chatService.listConversations({ page_size: 50 });
        const items = data.results || data;
        const details = await Promise.all(items.map((item) => chatService.getConversation(item.id).then((response) => response.data)));
        const assistantMessages = details.flatMap((item) => (item.messages || []).filter((message) => message.role === "assistant").map((message) => ({ ...message, conversationTitle: item.title })));
        if (active) setMessages(assistantMessages);
      } catch (requestError) {
        if (active) setError(getErrorMessage(requestError));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadMessages();
    return () => { active = false; };
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (!selected || !rating) {
      setError("Choose an answer and a rating before submitting.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await feedbackService.submit({ message: Number(selected), rating, comment: comment.trim() });
      setSubmitted(true);
      notify("Thank you — your feedback has been shared.");
    } catch (requestError) {
      setError(getErrorMessage(requestError, "We couldn’t submit your feedback."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-content feedback-page">
      <div className="breadcrumb">YOUR SPACE <span>/</span> FEEDBACK</div>
      <div className="page-heading-row"><div><h1>A note from you<span className="heading-period">.</span></h1><p className="page-subtitle">Your feedback helps make UniGuide a better companion.</p></div><div className="feedback-heading-icon"><MessageSquareText size={21} /></div></div>
      <div className="feedback-layout">
        <section className="feedback-form-card">
          {submitted ? <div className="feedback-success"><span><Heart size={24} /></span><span className="section-kicker">THANK YOU FOR SHARING</span><h2>That means a lot.</h2><p>Your feedback has been sent to the UniGuide team. It helps us make the experience more useful for students.</p><button className="button button-outline" onClick={() => { setSubmitted(false); setRating(""); setComment(""); setSelected(""); }}>Share more feedback <ArrowRight size={15} /></button></div> : <>
            <span className="section-kicker">TELL US HOW WE DID</span><h2>How was your answer?</h2><p className="feedback-intro">Select one of your UniGuide answers and let us know if it helped.</p>
            {error && <div className="form-error" role="alert">{error}</div>}
            {loading ? <LoadingSpinner label="Loading your answers" compact /> : !messages.length ? <div className="feedback-no-messages"><MessageSquareText size={19} /><p>Once you’ve had a conversation, you can leave feedback on an answer here.</p></div> : <form onSubmit={submit} className="feedback-form">
              <label>Choose an answer<div className="select-wrap"><select value={selected} onChange={(event) => setSelected(event.target.value)}><option value="">Select a recent answer…</option>{messages.map((message) => <option key={message.id} value={message.id}>{message.conversationTitle || "Conversation"} — {message.content.slice(0, 72)}{message.content.length > 72 ? "…" : ""}</option>)}</select></div></label>
              <fieldset><legend>Did this answer help?</legend><div className="rating-options"><button type="button" className={`rating-option${rating === "helpful" ? " rating-selected" : ""}`} onClick={() => setRating("helpful")}><ThumbsUp size={18} /><span><strong>Yes, it helped</strong><small>Clear and useful</small></span></button><button type="button" className={`rating-option${rating === "not_helpful" ? " rating-selected" : ""}`} onClick={() => setRating("not_helpful")}><ThumbsDown size={18} /><span><strong>Not quite</strong><small>Could be better</small></span></button></div></fieldset>
              <label>Anything else you’d like us to know? <span className="optional-label">OPTIONAL</span><textarea rows={4} maxLength={2000} placeholder="Share a thought, suggestion, or something we could improve…" value={comment} onChange={(event) => setComment(event.target.value)} /></label>
              <button type="submit" className="button button-dark button-submit" disabled={busy}>{busy ? "Sending your feedback…" : "Send feedback"} <ArrowRight size={16} /></button>
            </form>}
          </>}
        </section>
        <aside className="feedback-aside"><div className="feedback-aside-mark">“</div><h3>Every little bit<br />helps us get better.</h3><p>We read your feedback and use it to shape a more helpful experience for the whole student community.</p><div className="feedback-aside-foot"><span className="feedback-aside-dot" /> Thoughtful feedback, real impact</div></aside>
      </div>
    </div>
  );
}
