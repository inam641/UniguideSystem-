import { useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowDownToLine, BookOpenText, Check, FileText, Plus, RefreshCw, Trash2, UploadCloud, X } from "lucide-react";
import { documentService } from "../services/documentService";
import { getErrorMessage } from "../services/api";
import { notify } from "../components/Notification";
import LoadingSpinner from "../components/LoadingSpinner";

const statusNames = { pending: "Pending", processing: "Processing", completed: "Ready", failed: "Needs attention" };

export default function HandbookManagement() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [version, setVersion] = useState("");
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [rowBusy, setRowBusy] = useState("");
  const fileRef = useRef(null);

  async function loadDocuments() {
    setError("");
    try {
      const { data } = await documentService.list();
      setDocuments(data.results || data);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { loadDocuments(); }, []);

  async function upload(event) {
    event.preventDefault();
    if (!file) {
      setError("Choose a PDF file to upload.");
      return;
    }
    setUploading(true);
    setError("");
    const body = new FormData();
    body.append("title", title.trim());
    body.append("description", description.trim());
    body.append("document_version", version.trim());
    body.append("document_file", file);
    try {
      await documentService.upload(body);
      notify("Handbook record uploaded.");
      setTitle("");
      setDescription("");
      setVersion("");
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
      setFormOpen(false);
      await loadDocuments();
    } catch (requestError) {
      setError(getErrorMessage(requestError, "We couldn’t upload this handbook."));
      await loadDocuments();
    } finally {
      setUploading(false);
    }
  }

  async function refresh(documentId) {
    setRowBusy(`refresh-${documentId}`);
    try {
      const { data } = await documentService.refreshStatus(documentId);
      setDocuments((current) => current.map((item) => item.id === documentId ? data : item));
      notify("Handbook status refreshed.");
    } catch (requestError) {
      notify(getErrorMessage(requestError, "Couldn’t refresh the handbook status."), "error");
    } finally {
      setRowBusy("");
    }
  }

  async function remove(document) {
    if (!window.confirm(`Remove “${document.title}” (version ${document.document_version})?`)) return;
    setRowBusy(`delete-${document.id}`);
    try {
      await documentService.remove(document.id);
      setDocuments((current) => current.filter((item) => item.id !== document.id));
      notify("Handbook record removed.");
    } catch (requestError) {
      notify(getErrorMessage(requestError, "Couldn’t remove this handbook."), "error");
    } finally {
      setRowBusy("");
    }
  }

  return (
    <div className="page-content handbook-page">
      <div className="breadcrumb">ADMINISTRATION <span>/</span> HANDBOOKS</div>
      <div className="page-heading-row"><div><h1>Handbook library<span className="heading-period">.</span></h1><p className="page-subtitle">Manage the resources students use to find their way.</p></div><button className="button button-dark button-small" onClick={() => { setFormOpen(!formOpen); setError(""); }}><Plus size={16} /> Add a handbook</button></div>
      <div className="handbook-note"><span className="handbook-note-icon"><BookOpenText size={17} /></span><p>Uploaded PDFs are sent to the connected handbook service. Processing and readiness statuses are supplied by that service—UniGuide doesn’t process or index files itself.</p></div>
      {error && <div className="form-error handbook-error" role="alert"><AlertCircle size={16} /> {error}</div>}
      {formOpen && <section className="upload-panel"><div className="upload-panel-heading"><div><span className="section-kicker">ADD A RESOURCE</span><h2>Upload a handbook</h2></div><button className="icon-button" aria-label="Close upload form" onClick={() => setFormOpen(false)}><X size={18} /></button></div><form onSubmit={upload} className="upload-form">
        <div className="upload-fields"><label>Document title<input required maxLength={200} placeholder="e.g. Undergraduate Student Handbook" value={title} onChange={(event) => setTitle(event.target.value)} /></label><label>Version<input required maxLength={80} placeholder="e.g. 2025–26" value={version} onChange={(event) => setVersion(event.target.value)} /></label></div>
          <label className="upload-description">Description<textarea required maxLength={2000} rows={3} placeholder="Briefly describe what this handbook covers…" value={description} onChange={(event) => setDescription(event.target.value)} /></label>
        <button type="button" className={`file-drop${file ? " file-drop-selected" : ""}`} onClick={() => fileRef.current?.click()}><input ref={fileRef} type="file" accept=".pdf,application/pdf" hidden onChange={(event) => setFile(event.target.files?.[0] || null)} />{file ? <><span className="file-selected-icon"><Check size={18} /></span><span><strong>{file.name}</strong><small>{(file.size / (1024 * 1024)).toFixed(2)} MB · Ready to upload</small></span></> : <><span className="file-upload-icon"><UploadCloud size={20} /></span><span><strong>Choose a PDF to upload</strong><small>PDF format only · Maximum size 20 MB</small></span><ArrowDownToLine className="file-drop-arrow" size={17} /></>}</button>
        <div className="upload-actions"><span>PDF files only · Up to 20 MB</span><button type="submit" className="button button-dark" disabled={uploading}>{uploading ? "Uploading…" : "Upload handbook"} <UploadCloud size={16} /></button></div>
      </form></section>}
      <section className="handbook-table-card"><div className="handbook-table-heading"><div><span className="section-kicker">YOUR RESOURCES</span><h2>Uploaded handbooks <span className="record-count">{documents.length}</span></h2></div><button className="button button-outline button-small" onClick={loadDocuments}><RefreshCw size={14} /> Refresh list</button></div>
        {loading ? <LoadingSpinner label="Loading handbook records" compact /> : documents.length ? <div className="table-scroll"><table className="handbook-table"><thead><tr><th>HANDBOOK</th><th>VERSION</th><th>STATUS</th><th>UPLOADED</th><th aria-label="Actions" /></tr></thead><tbody>{documents.map((document) => <tr key={document.id}><td><div className="document-cell"><span className="document-icon"><FileText size={17} /></span><span><strong>{document.title}</strong><small title={document.description}>{document.description || document.original_filename || "PDF document"}</small></span></div></td><td><span className="version-pill">{document.document_version}</span></td><td><span className={`status-pill status-${document.status}`}><i />{statusNames[document.status] || document.status}</span></td><td>{new Date(document.uploaded_at).toLocaleDateString()}</td><td><div className="row-actions">{document.status !== "completed" && <button className="icon-button" title="Refresh processing status" aria-label="Refresh processing status" disabled={rowBusy !== ""} onClick={() => refresh(document.id)}>{rowBusy === `refresh-${document.id}` ? <span className="spinner spinner-small" /> : <RefreshCw size={15} />}</button>}<button className="icon-button delete-action" title="Remove handbook" aria-label="Remove handbook" disabled={rowBusy !== ""} onClick={() => remove(document)}>{rowBusy === `delete-${document.id}` ? <span className="spinner spinner-small" /> : <Trash2 size={15} />}</button></div></td></tr>)}</tbody></table></div> : <div className="documents-empty"><div className="empty-icon"><BookOpenText size={20} /></div><h3>No handbooks here yet</h3><p>Upload an official handbook to make it available to your connected assistant.</p><button className="button button-outline button-small" onClick={() => setFormOpen(true)}><Plus size={15} /> Add first handbook</button></div>}
      </section>
      <div className="handbook-footnote"><span>✳</span><p>PDF uploads are stored as records and forwarded through the configured integration. Only the external service can report processing status.</p></div>
    </div>
  );
}
