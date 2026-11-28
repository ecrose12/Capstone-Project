"use client";
import { useState, useEffect } from "react";
import "./support-inbox.css";

const SENT_TO_LABELS = { team: "Support Team", elizabeth: "To: Elizabeth", laura: "To: Laura" };

function sentToLabel(sentTo) {
  return SENT_TO_LABELS[sentTo] || SENT_TO_LABELS.team;
}

export default function SupportInboxPage() {
  const [requests, setRequests] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | unauthorized | error
  const [replyDrafts, setReplyDrafts] = useState({});
  const [sendingId, setSendingId] = useState(null);
  const [sentIds, setSentIds] = useState(new Set());
  const [me, setMe] = useState(null); // { key, label, email } or null
  const [noteDrafts, setNoteDrafts] = useState({}); // id -> text being edited
  const [savingNoteId, setSavingNoteId] = useState(null);
  const [noteStatus, setNoteStatus] = useState({}); // id -> "saved" | error text

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/support/requests");
        if (res.status === 403) {
          setStatus("unauthorized");
          return;
        }
        if (!res.ok) {
          setStatus("error");
          return;
        }
        const data = await res.json();
        setRequests(data.requests || []);
        setMe(data.me || null);
        setStatus("ready");
      } catch {
        setStatus("error");
      }
    }
    load();
  }, []);

  function updateDraft(id, value) {
    setReplyDrafts((prev) => ({ ...prev, [id]: value }));
  }

  function updateNoteDraft(id, value) {
    setNoteDrafts((prev) => ({ ...prev, [id]: value }));
    setNoteStatus((prev) => ({ ...prev, [id]: undefined }));
  }

  async function saveNotes(id) {
    const notes = noteDrafts[id] ?? "";
    setSavingNoteId(id);
    try {
      const res = await fetch(`/api/support/requests/${id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes }),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNoteStatus((prev) => ({ ...prev, [id]: result.error || "Couldn't save notes." }));
        return;
      }
      setRequests((prev) =>
        prev.map((r) =>
          r.id === id
            ? {
                ...r,
                admin_notes: result.admin_notes,
                notes_updated_at: result.notes_updated_at,
                notes_updated_by: result.notes_updated_by,
              }
            : r
        )
      );
      setNoteDrafts((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      setNoteStatus((prev) => ({ ...prev, [id]: "saved" }));
    } catch {
      setNoteStatus((prev) => ({ ...prev, [id]: "Couldn't reach the server. Please try again." }));
    } finally {
      setSavingNoteId(null);
    }
  }

  async function sendReply(id) {
    const message = replyDrafts[id]?.trim();
    if (!message) return;

    setSendingId(id);
    try {
      const res = await fetch(`/api/support/requests/${id}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });

      if (!res.ok) {
        const result = await res.json().catch(() => ({}));
        alert(result.error || "Failed to send reply.");
        setSendingId(null);
        return;
      }

      setSentIds((prev) => new Set(prev).add(id));
      setRequests((prev) =>
        prev.map((r) =>
          r.id === id
            ? { ...r, status: "resolved", reply_message: message, replied_by: me?.label || r.replied_by }
            : r
        )
      );
    } finally {
      setSendingId(null);
    }
  }

  if (status === "loading") return null;

  if (status === "unauthorized") {
    return (
      <main className="support-inbox">
        <h1>Support Inbox</h1>
        <p role="alert">You're not authorized to view this page.</p>
      </main>
    );
  }

  if (status === "error") {
    return (
      <main className="support-inbox">
        <h1>Support Inbox</h1>
        <p role="alert">Something went wrong loading requests. Please try again.</p>
      </main>
    );
  }

  return (
    <main className="support-inbox">
      <h1>Support Inbox</h1>
      <p className="support-inbox__intro">
        {me
          ? `Showing Support Team requests and requests sent to you (${me.label}). Your replies are sent from ${me.email}.`
          : "Showing Support Team requests. Replies are sent from support@mywordsmatter.app."}
      </p>

      {requests.length === 0 ? (
        <p>No support requests yet.</p>
      ) : (
        <ul className="support-inbox__list">
          {requests.map((req) => (
            <li key={req.id} className="support-inbox__item">
              <div className="support-inbox__meta">
                <strong>{req.name}</strong> ({req.email}) —{" "}
                {new Date(req.created_at).toLocaleString()}
                <span
                  className={
                    "support-inbox__sent-to" +
                    (req.sent_to && req.sent_to !== "team" ? " support-inbox__sent-to--personal" : "")
                  }
                >
                  {sentToLabel(req.sent_to)}
                </span>
                {req.status === "resolved" && (
                  <span className="support-inbox__resolved-badge">Replied</span>
                )}
              </div>
              <p className="support-inbox__message">{req.message}</p>

              {req.reply_message && (
                <div className="support-inbox__previous-reply">
                  <strong>{req.replied_by ? `Reply from ${req.replied_by}:` : "Reply:"}</strong>{" "}
                  {req.reply_message}
                </div>
              )}

              <div className="support-inbox__notes">
                <label htmlFor={`notes-${req.id}`}>Notes:</label>
                <p className="support-inbox__notes-hint">
                  Only visible to the team on this page. Never sent to the customer.
                </p>
                <textarea
                  id={`notes-${req.id}`}
                  rows={3}
                  value={noteDrafts[req.id] ?? req.admin_notes ?? ""}
                  onChange={(e) => updateNoteDraft(req.id, e.target.value)}
                  placeholder="Updates needed, comments for the team, details to remember…"
                />
                <div className="support-inbox__notes-actions">
                  <button
                    type="button"
                    onClick={() => saveNotes(req.id)}
                    disabled={
                      savingNoteId === req.id ||
                      noteDrafts[req.id] === undefined ||
                      noteDrafts[req.id] === (req.admin_notes ?? "")
                    }
                  >
                    {savingNoteId === req.id ? "Saving…" : "Save Notes"}
                  </button>
                  {noteStatus[req.id] === "saved" ? (
                    <span role="status">Notes saved.</span>
                  ) : noteStatus[req.id] ? (
                    <span role="alert">{noteStatus[req.id]}</span>
                  ) : null}
                </div>
                {req.notes_updated_at && (
                  <p className="support-inbox__notes-meta">
                    Last saved{req.notes_updated_by ? ` by ${req.notes_updated_by}` : ""} on{" "}
                    {new Date(req.notes_updated_at).toLocaleString()}
                  </p>
                )}
              </div>

              {!sentIds.has(req.id) && req.status !== "resolved" && (
                <div className="support-inbox__reply-box">
                  <label htmlFor={`reply-${req.id}`}>Reply</label>
                  <textarea
                    id={`reply-${req.id}`}
                    rows={4}
                    value={replyDrafts[req.id] || ""}
                    onChange={(e) => updateDraft(req.id, e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => sendReply(req.id)}
                    disabled={sendingId === req.id || !replyDrafts[req.id]?.trim()}
                  >
                    {sendingId === req.id ? "Sending…" : "Send Reply"}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
