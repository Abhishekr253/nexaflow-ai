import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Mail,
  Phone,
  User,
  BriefcaseBusiness,
  Sparkles,
  CalendarDays,
  AlertCircle,
  RefreshCw,
  StickyNote,
  Plus,
  Clock,
  LoaderCircle,
  Activity,
  CheckCircle2,
  MessageSquare,
  CircleDot,
  Copy,
  Check,
} from "lucide-react";

import {
  getLeadById,
  getLeadNotes,
  addLeadNote,
  getLeadActivities,
  sendLeadReply,
} from "../services/api";

function LeadDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [lead, setLead] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Notes state
  const [notes, setNotes] = useState([]);
  const [notesLoading, setNotesLoading] = useState(true);
  const [noteContent, setNoteContent] = useState("");
  const [addingNote, setAddingNote] = useState(false);
  const [notesError, setNotesError] = useState("");
  const [notesSuccess, setNotesSuccess] = useState("");

  // Activity timeline state
  const [activities, setActivities] = useState([]);
  const [activitiesLoading, setActivitiesLoading] = useState(true);
  const [activitiesError, setActivitiesError] = useState("");

  const [replyCopied, setReplyCopied] = useState(false);

  const [sendingReply, setSendingReply] = useState(false);
  const [replyMessage, setReplyMessage] = useState("");
  const [replyError, setReplyError] = useState("");

  const fetchLead = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getLeadById(id);
      setLead(response.lead);
    } catch (err) {
      console.error("Lead details error:", err);
      setError(err.response?.data?.message || "Unable to load lead details.");
    } finally {
      setLoading(false);
    }
  };

  const fetchNotes = useCallback(async () => {
    try {
      setNotesLoading(true);
      setNotesError("");

      const response = await getLeadNotes(id);
      setNotes(response.notes || []);
    } catch (err) {
      console.error("Lead notes error:", err);
      setNotesError(
        err.response?.data?.message || "Unable to load lead notes.",
      );
    } finally {
      setNotesLoading(false);
    }
  }, [id]);

  const fetchActivities = useCallback(async () => {
    try {
      setActivitiesLoading(true);
      setActivitiesError("");

      const response = await getLeadActivities(id);
      setActivities(response.activities || []);
    } catch (err) {
      console.error("Lead activities error:", err);
      setActivitiesError(
        err.response?.data?.message || "Unable to load lead activity history.",
      );
    } finally {
      setActivitiesLoading(false);
    }
  }, [id]);

  const handleAddNote = async (event) => {
    event.preventDefault();

    if (!noteContent.trim()) {
      setNotesError("Please enter a note.");
      return;
    }

    try {
      setAddingNote(true);
      setNotesError("");
      setNotesSuccess("");

      const response = await addLeadNote(id, noteContent.trim());

      setNotes(response.notes || []);
      setNoteContent("");
      setNotesSuccess("Note added successfully.");

      // Refresh activity timeline after adding a note
      await fetchActivities();

      setTimeout(() => {
        setNotesSuccess("");
      }, 3000);
    } catch (err) {
      console.error("Add note error:", err);
      setNotesError(err.response?.data?.message || "Unable to add note.");
    } finally {
      setAddingNote(false);
    }
  };

  const handleCopyReply = async () => {
    if (!lead?.aiReply) return;

    try {
      await navigator.clipboard.writeText(lead.aiReply);

      setReplyCopied(true);

      setTimeout(() => {
        setReplyCopied(false);
      }, 2000);
    } catch (error) {
      console.error("Unable to copy AI reply:", error);
    }
  };

  const handleSendReply = async () => {
    if (!lead?.email || !lead?.aiReply) return;

    const confirmed = window.confirm(
      `Send the AI-generated reply to ${lead.email}?`,
    );

    if (!confirmed) return;

    try {
      setSendingReply(true);
      setReplyMessage("");
      setReplyError("");

      const response = await sendLeadReply(id);

setReplyMessage(response.message || "Email sent successfully.");

// Refresh lead data to get aiReplySentAt
await fetchLead();

// Refresh activity timeline
await fetchActivities();
    } catch (error) {
      console.error("Send AI reply error:", error);

      setReplyError(
        error.response?.data?.message ||
          "Unable to send the email. Please try again.",
      );
    } finally {
      setSendingReply(false);
    }
  };

  useEffect(() => {
    fetchLead();
    fetchNotes();
    fetchActivities();
  }, [id, fetchNotes, fetchActivities]);

  const priorityStyles = {
    High: "bg-red-50 text-red-700 border-red-200",
    Medium: "bg-amber-50 text-amber-700 border-amber-200",
    Low: "bg-green-50 text-green-700 border-green-200",
  };

  const formatDate = (value) => {
    if (!value) return "Not available";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Not available";

    return date.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const getActivityIcon = (type) => {
    switch (type) {
      case "status_changed":
        return <CheckCircle2 size={17} />;

      case "note_added":
        return <MessageSquare size={17} />;

      case "details_updated":
        return <User size={17} />;

      case "email_sent":
        return <Mail size={17} />;

      default:
        return <CircleDot size={17} />;
    }
  };

  const getActivityColor = (type) => {
    switch (type) {
      case "status_changed":
        return "bg-green-50 text-green-600";

      case "note_added":
        return "bg-amber-50 text-amber-600";

      case "details_updated":
        return "bg-blue-50 text-blue-600";

      case "email_sent":
        return "bg-blue-50 text-blue-600";

      default:
        return "bg-slate-100 text-slate-600";
    }
  };

  const getActivityTitle = (type) => {
    switch (type) {
      case "status_changed":
        return "Status Updated";

      case "note_added":
        return "Note Added";

      case "details_updated":
        return "Lead Details Updated";

      case "email_sent":
        return "Email Sent";

      default:
        return "Lead Activity";
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <RefreshCw className="mx-auto animate-spin text-blue-600" size={28} />
          <p className="mt-3 text-sm text-slate-500">Loading lead details...</p>
        </div>
      </div>
    );
  }

  if (error || !lead) {
    return (
      <div className="rounded-2xl border border-red-200 bg-white p-10 text-center">
        <AlertCircle className="mx-auto text-red-500" size={32} />
        <h2 className="mt-4 text-lg font-bold text-slate-900">
          Lead not found
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          {error || "This lead may have been removed."}
        </p>
        <button
          onClick={() => navigate("/leads")}
          className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Back to Leads
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Back Button */}
      <button
        onClick={() => navigate("/leads")}
        className="flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-blue-600"
      >
        <ArrowLeft size={17} />
        Back to Leads
      </button>

      {/* Heading */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-sm font-semibold text-blue-600">
            LEAD PROFILE
          </p>
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            {lead.customerName || "Unknown Customer"}
          </h2>
          <p className="mt-2 text-sm text-slate-500">Lead ID: {lead._id}</p>
        </div>

        <span
          className={`w-fit rounded-full border px-4 py-2 text-sm font-bold ${
            priorityStyles[lead.priority] ||
            "border-slate-200 bg-slate-100 text-slate-600"
          }`}
        >
          {lead.priority || "Pending Classification"} Priority
        </span>
      </section>

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Customer Information */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-1">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
              <User size={21} />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Customer Information</h3>
              <p className="text-xs text-slate-400">Contact details</p>
            </div>
          </div>

          <div className="mt-7 space-y-5">
            <div>
              <p className="text-xs font-medium text-slate-400">Full Name</p>
              <p className="mt-1 font-semibold text-slate-800">
                {lead.customerName || "Not provided"}
              </p>
            </div>

            <div>
              <p className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <Mail size={14} /> Email Address
              </p>
              <p className="mt-1 break-all text-sm font-medium text-slate-800">
                {lead.email || "Not provided"}
              </p>
            </div>

            <div>
              <p className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <Phone size={14} /> Phone Number
              </p>
              <p className="mt-1 text-sm font-medium text-slate-800">
                {lead.phone || "Not provided"}
              </p>
            </div>

            <div>
              <p className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <CalendarDays size={14} /> Received
              </p>
              <p className="mt-1 text-sm font-medium text-slate-800">
                {formatDate(lead.createdAt || lead.timestamp)}
              </p>
            </div>
          </div>
        </section>

        {/* Requirement */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-purple-50 p-3 text-purple-600">
              <BriefcaseBusiness size={21} />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Project Requirement</h3>
              <p className="text-xs text-slate-400">
                Customer's business needs
              </p>
            </div>
          </div>

          <div className="mt-7">
            <p className="text-xs font-medium text-slate-400">Requirement</p>
            <p className="mt-2 text-lg font-semibold leading-relaxed text-slate-800">
              {lead.requirement || "No requirement provided"}
            </p>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-5 border-t border-slate-100 pt-6 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-slate-400">Category</p>
              <p className="mt-2 font-semibold text-slate-800">
                {lead.category || "Unclassified"}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-400">Lead Type</p>
              <p className="mt-2 font-semibold text-slate-800">
                {lead.leadType || "Not classified"}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-400">
                Customer Intent
              </p>
              <p className="mt-2 font-semibold text-slate-800">
                {lead.customerIntent || "Not classified"}
              </p>
            </div>
          </div>
        </section>

        {/* AI Intelligence */}
        <section className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-6 shadow-sm xl:col-span-3">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-600 p-3 text-white shadow-lg shadow-blue-200">
              <Sparkles size={21} />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">AI Lead Intelligence</h3>
              <p className="text-xs text-slate-500">
                Analysis generated by NexaFlow AI
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-blue-100 bg-white/80 p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
              AI Summary
            </p>
            <p className="mt-3 text-sm leading-7 text-slate-700">
              {lead.summary ||
                "AI classification has not been completed for this lead yet."}
            </p>
          </div>

          {/* AI Generated Customer Reply */}
          <div className="mt-5 rounded-xl border border-purple-100 bg-white/90 p-5">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-purple-600">
                  <MessageSquare size={15} />
                  AI Generated Customer Reply
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Personalized response generated for the customer
                </p>
              </div>

              {lead.aiReply && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleCopyReply}
                    className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                      replyCopied
                        ? "bg-green-50 text-green-700"
                        : "bg-purple-50 text-purple-700 hover:bg-purple-100"
                    }`}
                  >
                    {replyCopied ? <Check size={16} /> : <Copy size={16} />}
                    {replyCopied ? "Copied!" : "Copy Reply"}
                  </button>

                  <button
                    type="button"
                    onClick={handleSendReply}
                    disabled={sendingReply || !lead.email || !!lead.aiReplySentAt}
                    className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {sendingReply ? (
                      <LoaderCircle size={16} className="animate-spin" />
                    ) : (
                      <Mail size={16} />
                    )}

                    {sendingReply
  ? "Sending..."
  : lead.aiReplySentAt
    ? "Email Sent"
    : "Send Email"}
                  </button>
                </div>
              )}

              {lead.aiReplySentAt && (
  <p className="mt-3 text-xs font-medium text-green-700">
    Email sent on {formatDate(lead.aiReplySentAt)}
  </p>
)}
            </div>

            <div className="mt-5 rounded-lg border border-slate-100 bg-slate-50 p-4">
              {lead.aiReply ? (
                <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">
                  {lead.aiReply}
                </p>
              ) : (
                <p className="text-sm text-slate-400">
                  AI-generated customer reply is not available for this lead
                  yet.
                </p>
              )}
            </div>

            {/* Send Email Feedback */}
            {replyMessage && (
              <div className="mt-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                {replyMessage}
              </div>
            )}

            {replyError && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                {replyError}
              </div>
            )}
          </div>
        </section>

        {/* Lead Notes */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-3">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
                <StickyNote size={21} />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">Lead Notes</h3>
                <p className="text-xs text-slate-400">
                  Record calls, meetings and customer updates
                </p>
              </div>
            </div>

            <span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              {notes.length} {notes.length === 1 ? "Note" : "Notes"}
            </span>
          </div>

          {/* Add Note Form */}
          <form onSubmit={handleAddNote} className="mt-6">
            <label
              htmlFor="lead-note"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Add a new note
            </label>

            <textarea
              id="lead-note"
              rows={4}
              value={noteContent}
              onChange={(event) => setNoteContent(event.target.value)}
              placeholder="Write your call summary, meeting discussion or customer update..."
              maxLength={3000}
              disabled={addingNote}
              className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100 disabled:opacity-60"
            />

            <div className="mt-2 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <p className="text-xs text-slate-400">
                {noteContent.length}/3000 characters
              </p>

              <button
                type="submit"
                disabled={addingNote || !noteContent.trim()}
                className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {addingNote ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  <Plus size={16} />
                )}
                {addingNote ? "Adding Note..." : "Add Note"}
              </button>
            </div>
          </form>

          {/* Feedback */}
          {notesError && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {notesError}
            </div>
          )}

          {notesSuccess && (
            <div className="mt-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
              {notesSuccess}
            </div>
          )}

          {/* Notes List */}
          <div className="mt-7 border-t border-slate-100 pt-6">
            <h4 className="mb-5 text-sm font-bold text-slate-800">
              Previous Notes
            </h4>

            {notesLoading ? (
              <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
                <RefreshCw size={17} className="animate-spin" />
                Loading notes...
              </div>
            ) : notes.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center">
                <StickyNote size={28} className="mx-auto text-slate-300" />
                <p className="mt-3 text-sm font-semibold text-slate-600">
                  No notes yet
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Your customer interactions will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {[...notes].reverse().map((note) => (
                  <div
                    key={note._id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">
                      {note.content}
                    </p>

                    <div className="mt-3 flex items-center gap-2 border-t border-slate-200 pt-3 text-xs text-slate-400">
                      <Clock size={13} />
                      {formatDate(note.createdAt)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Activity Timeline */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-3">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                <Activity size={21} />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">Activity Timeline</h3>
                <p className="text-xs text-slate-400">
                  Track changes and interactions for this lead
                </p>
              </div>
            </div>

            <span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              {activities.length}{" "}
              {activities.length === 1 ? "Activity" : "Activities"}
            </span>
          </div>

          <div className="mt-7 border-t border-slate-100 pt-6">
            {activitiesLoading ? (
              <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
                <RefreshCw size={17} className="animate-spin" />
                Loading activity history...
              </div>
            ) : activitiesError ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-600">
                {activitiesError}
                <button
                  onClick={fetchActivities}
                  className="ml-2 font-semibold underline"
                >
                  Retry
                </button>
              </div>
            ) : activities.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center">
                <Activity size={28} className="mx-auto text-slate-300" />
                <p className="mt-3 text-sm font-semibold text-slate-600">
                  No activity recorded yet
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Status changes and customer interactions will appear here.
                </p>
              </div>
            ) : (
              <div className="relative space-y-6">
                {activities.map((item, index) => (
                  <div key={item._id} className="relative flex gap-4">
                    {/* Timeline connector */}
                    {index !== activities.length - 1 && (
                      <div className="absolute left-[17px] top-10 h-[calc(100%+8px)] w-px bg-slate-200" />
                    )}

                    {/* Activity icon */}
                    <div
                      className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${getActivityColor(
                        item.type,
                      )}`}
                    >
                      {getActivityIcon(item.type)}
                    </div>

                    {/* Activity content */}
                    <div className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                        <h4 className="text-sm font-bold text-slate-800">
                          {getActivityTitle(item.type)}
                        </h4>

                        <span className="flex items-center gap-1.5 text-xs text-slate-400">
                          <Clock size={13} />
                          {formatDate(item.createdAt)}
                        </span>
                      </div>

                      <p className="mt-2 break-words text-sm leading-6 text-slate-600">
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default LeadDetailsPage;
