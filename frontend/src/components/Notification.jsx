import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";

export function notify(message, type = "success") {
  window.dispatchEvent(new CustomEvent("uniguide:notification", { detail: { message, type } }));
}

export default function Notification() {
  const [notice, setNotice] = useState(null);
  useEffect(() => {
    const show = (event) => {
      setNotice(event.detail);
      window.setTimeout(() => setNotice(null), 4200);
    };
    window.addEventListener("uniguide:notification", show);
    return () => window.removeEventListener("uniguide:notification", show);
  }, []);
  if (!notice) return null;
  const Icon = notice.type === "error" ? AlertCircle : CheckCircle2;
  return (
    <div className={`toast toast-${notice.type}`} role="status">
      <Icon size={18} />
      <span>{notice.message}</span>
      <button className="icon-button" aria-label="Dismiss notification" onClick={() => setNotice(null)}><X size={16} /></button>
    </div>
  );
}
