
import { useEffect, useState } from "react";
import { X, ClipboardList, CalendarDays } from "lucide-react";

import { getLeads, updateTask } from "../../services/api";

const initialForm = {
  title: "",
  description: "",
  lead: "",
  assignedTo: "",
  dueDate: "",
  priority: "Medium",
  status: "Pending",
};

function formatDateTimeLocal(date) {
  if (!date) return "";

  const value = new Date(date);
  const offset = value.getTimezoneOffset() * 60000;

  return new Date(value.getTime() - offset)
    .toISOString()
    .slice(0, 16);
}

function EditTaskModal({ isOpen, onClose, task, onTaskUpdated }) {
  const [form, setForm] = useState(initialForm);
  const [leads, setLeads] = useState([]);
  const [loadingLeads, setLoadingLeads] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen || !task) return;

    setForm({
      title: task.title || "",
      description: task.description || "",
      lead: task.lead?._id || task.lead || "",
      assignedTo: task.assignedTo || "",
      dueDate: formatDateTimeLocal(task.dueDate),
      priority: task.priority || "Medium",
      status: task.status || "Pending",
    });

    const fetchLeads = async () => {
      try {
        setLoadingLeads(true);
        setError("");

        const response = await getLeads();
        setLeads(response.leads || []);
      } catch (err) {
        console.error("Fetch leads error:", err);
        setError("Unable to load leads.");
      } finally {
        setLoadingLeads(false);
      }
    };

    fetchLeads();
  }, [isOpen, task]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!task?._id) return;

    try {
      setSaving(true);
      setError("");

      await updateTask(task._id, {
        ...form,
        dueDate: new Date(form.dueDate).toISOString(),
      });

      onTaskUpdated();
      onClose();
    } catch (err) {
      console.error("Update task error:", err);
      setError(
        err.response?.data?.message || "Unable to update task."
      );
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen || !task) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm">
      <div className="max-h-[85vh] w-[600px] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl bg-white shadow-xl">

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
              <ClipboardList size={20} />
            </div>

            <div>
              <h2 className="text-base font-bold text-slate-900">
                Edit Follow-up Task
              </h2>
              <p className="text-xs text-slate-500">
                Update task details and assignment.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
          >
            <X size={19} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 p-5">

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Title */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Task Title *
            </label>

            <input
              type="text"
              name="title"
              value={form.title}
              onChange={handleChange}
              required
              maxLength={150}
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* Description */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Description
            </label>

            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={2}
              className="w-full resize-none rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* Lead */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Select Lead *
            </label>

            <select
              name="lead"
              value={form.lead}
              onChange={handleChange}
              required
              disabled={loadingLeads}
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 disabled:bg-slate-50"
            >
              <option value="">
                {loadingLeads ? "Loading leads..." : "Choose a lead"}
              </option>

              {leads.map((lead) => (
                <option key={lead._id} value={lead._id}>
                  {lead.customerName} — {lead.email}
                </option>
              ))}
            </select>
          </div>

          {/* Assignment and Priority */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Assigned To
              </label>

              <input
                type="text"
                name="assignedTo"
                value={form.assignedTo}
                onChange={handleChange}
                placeholder="Team member name"
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Priority
              </label>

              <select
                name="priority"
                value={form.priority}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
          </div>

          {/* Status */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Status
            </label>

            <select
              name="status"
              value={form.status}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            >
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          {/* Due Date */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Due Date & Time *
            </label>

            <div className="relative">
              <CalendarDays
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="datetime-local"
                name="dueDate"
                value={form.dueDate}
                onChange={handleChange}
                required
                className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving || loadingLeads}
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditTaskModal;
