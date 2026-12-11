import { BookOpen, ThumbsDown, ThumbsUp } from "lucide-react";

export default function ChatMessage({ message, onFeedback }) {
  const isUser = message.role === "user";
  return (
    <article className={`message-row${isUser ? " message-row-user" : ""}`}>
      {!isUser && <div className="assistant-avatar"><BookOpen size={16} /></div>}
      <div className={`message-content${isUser ? " message-content-user" : ""}`}>
        <div className="message-label">{isUser ? "You" : "UniGuide"} <span>{message.created_at ? new Date(message.created_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "Now"}</span></div>
        <div className={`message-bubble${isUser ? " message-bubble-user" : ""}`}>{message.content}</div>
        {!isUser && message.citations?.length > 0 && (
          <div className="citation-list">
            {message.citations.map((citation, index) => (
              <span className="citation-chip" key={`${citation.document_title || "source"}-${index}`}>
                <BookOpen size={13} /> {citation.document_title || "Handbook"}{citation.page_number ? ` · p. ${citation.page_number}` : ""}{citation.section ? ` · ${citation.section}` : ""}
              </span>
            ))}
          </div>
        )}
        {!isUser && message.id && onFeedback && (
          <div className="message-tools" aria-label="Rate this answer">
            <span>Was this helpful?</span>
            <button title="Helpful" onClick={() => onFeedback(message.id, "helpful")}><ThumbsUp size={14} /></button>
            <button title="Not helpful" onClick={() => onFeedback(message.id, "not_helpful")}><ThumbsDown size={14} /></button>
          </div>
        )}
      </div>
    </article>
  );
}
