import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowUp, BookOpenText, ChevronDown, MessageCircle, Plus, Sparkles } from "lucide-react";
import ChatMessage from "../components/ChatMessage";
import LoadingSpinner from "../components/LoadingSpinner";
import { notify } from "../components/Notification";
import { chatService } from "../services/chatService";
import { feedbackService } from "../services/feedbackService";
import { getErrorMessage } from "../services/api";

const suggestions = [
  "What’s the attendance policy?",
  "How do I request an extension?",
  "Where can I find academic support?",
];

export default function Chat() {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState("");
  const [language, setLanguage] = useState("English");
  const [loading, setLoading] = useState(Boolean(conversationId));
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef(null);

  function openConversation(id) {
    setError("");
    navigate(`/chat/${id}`);
  }

  function startConversation() {
    setError("");
    navigate("/chat");
  }

  useEffect(() => {
    chatService.listConversations()
      .then(({ data }) => setConversations(data.results || data))
      .catch((requestError) => setError(getErrorMessage(requestError)));
  }, []);

  useEffect(() => {
    if (!conversationId) {
      setMessages([]);
      setLoading(false);
      setError("");
      return;
    }
    let active = true;
    setLoading(true);
    chatService.getConversation(conversationId)
      .then(({ data }) => {
        if (active) {
          setMessages(data.messages || []);
          setLanguage(data.language || "English");
        }
      })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [conversationId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending]);

  async function sendMessage(value = question) {
    const text = value.trim();
    if (!text || sending) return;
    setQuestion("");
    setError("");
    setSending(true);
    const draft = { role: "user", content: text, language, created_at: new Date().toISOString(), draft: true };
    setMessages((current) => [...current, draft]);
    let activeConversationId = conversationId;
    try {
      const isNewConversation = !activeConversationId;
      if (!activeConversationId) {
        const { data } = await chatService.createConversation({ language });
        activeConversationId = data.id;
        setConversations((current) => [data, ...current]);
      }
      const { data } = await chatService.sendMessage(activeConversationId, { question: text, language });
      setMessages((current) => [...current.filter((message) => !message.draft), data.user_message, data.assistant_message]);
      if (isNewConversation) navigate(`/chat/${activeConversationId}`, { replace: true });
      chatService.getConversation(activeConversationId).then(({ data: updated }) => {
        setConversations((current) => [updated, ...current.filter((item) => item.id !== activeConversationId)]);
      }).catch(() => {});
    } catch (requestError) {
      setMessages((current) => current.map((message) => message.draft ? { ...message, draft: false } : message));
      setError(getErrorMessage(requestError, "Your question couldn’t be sent. Please try again."));
      if (!conversationId && activeConversationId) navigate(`/chat/${activeConversationId}`, { replace: true });
      if (activeConversationId) {
        chatService.getConversation(activeConversationId).then(({ data: conversation }) => {
          setMessages(conversation.messages || []);
          setConversations((current) => [conversation, ...current.filter((item) => item.id !== activeConversationId)]);
        }).catch(() => {});
      } else {
        chatService.listConversations().then(({ data }) => setConversations(data.results || data)).catch(() => {});
      }
    } finally {
      setSending(false);
    }
  }

  async function rateMessage(messageId, rating) {
    try {
      await feedbackService.submit({ message: messageId, rating });
      notify("Thanks for helping us improve UniGuide.");
    } catch (requestError) {
      notify(getErrorMessage(requestError, "We couldn’t save your feedback."), "error");
    }
  }

  return (
    <div className="chat-page">
      <aside className="chat-history">
        <div className="chat-history-top"><div><span className="section-kicker">YOUR SPACE</span><h2>Conversations</h2></div><button className="icon-button history-new" aria-label="New conversation" onClick={startConversation}><Plus size={19} /></button></div>
        <button className={`new-chat-button${!conversationId ? " new-chat-selected" : ""}`} onClick={startConversation}><Plus size={16} /> New conversation</button>
        <div className="history-group-label">RECENT</div>
        <div className="history-items">
          {conversations.map((item) => <button key={item.id} className={`history-item${item.id === conversationId ? " history-item-active" : ""}`} onClick={() => openConversation(item.id)}><MessageCircle size={16} /><span>{item.title || "New conversation"}</span></button>)}
          {!conversations.length && <p className="history-empty">Your conversation history will appear here.</p>}
        </div>
        <div className="history-foot"><BookOpenText size={17} /><span>Answers from your handbook</span></div>
      </aside>
      <section className="chat-main">
        <div className="chat-topline"><div className="chat-current-title"><span className="chat-title-icon"><BookOpenText size={16} /></span><span>{conversations.find((item) => item.id === conversationId)?.title || "New conversation"}</span><ChevronDown size={15} /></div><div className="chat-language"><span className="language-dot" /><select aria-label="Response language" value={language} onChange={(event) => setLanguage(event.target.value)}><option>English</option><option>Urdu</option><option>Roman Urdu</option></select></div></div>
        <div className="chat-scroll-area">
          {loading ? <LoadingSpinner label="Opening your conversation" /> : error && !messages.length ? <div className="chat-empty-state"><div className="empty-icon"><MessageCircle size={21} /></div><h2>We couldn’t open this conversation</h2><p>{error}</p><button className="button button-outline" onClick={startConversation}><ArrowLeft size={15} /> Start a new conversation</button></div> : messages.length ? (
            <div className="messages-wrap">
              <div className="conversation-date"><span /> THIS CONVERSATION <span /></div>
              {messages.map((message, index) => <ChatMessage key={message.id || `${message.created_at}-${index}`} message={message} onFeedback={rateMessage} />)}
              {sending && <div className="assistant-typing"><span className="assistant-avatar"><BookOpenText size={15} /></span><div className="typing-indicator"><i /><i /><i /></div><span>Looking through your handbook…</span></div>}
              <div ref={endRef} />
            </div>
          ) : (
            <div className="chat-welcome">
              <div className="chat-welcome-icon"><BookOpenText size={29} /></div>
              <span className="section-kicker">A CLEARER WAY TO FIND YOUR WAY</span>
              <h1>What can we help<br />you figure out?</h1>
              <p>Ask a question about your university handbook, campus policies, or student services.</p>
              <div className="suggestion-list">{suggestions.map((item) => <button key={item} onClick={() => sendMessage(item)}>{item}<ArrowUp size={14} /></button>)}</div>
            </div>
          )}
        </div>
        <div className="chat-composer-wrap">
          {error && messages.length > 0 && <div className="chat-error" role="alert"><Sparkles size={16} /><div><strong>We couldn’t reach the handbook assistant.</strong><span>{error} Your question is saved in this conversation. You can try again in a moment.</span></div></div>}
          <form className="chat-composer" onSubmit={(event) => { event.preventDefault(); sendMessage(); }}>
            <textarea aria-label="Ask your question" placeholder="Ask a question about your university…" rows={1} value={question} onChange={(event) => setQuestion(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); sendMessage(); } }} />
            <div className="composer-bottom"><span>Shift + Enter for a new line</span><button type="submit" className="send-button" disabled={!question.trim() || sending} aria-label="Send message">{sending ? <span className="spinner spinner-light" /> : <ArrowUp size={18} />}</button></div>
          </form>
          <p className="chat-disclaimer">UniGuide shares handbook information. For personal guidance, please contact your university.</p>
        </div>
      </section>
    </div>
  );
}
