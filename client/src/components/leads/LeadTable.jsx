
import { useState, useEffect } from "react";
import {
  Eye,
  Mail,
  Phone,
  LoaderCircle,
  Pencil,
  Trash2,
  UserRound,
} from "lucide-react";

import {
  updateLeadStatus,
  getLeadById,
  assignLead,
} from "../../services/api";

function LeadTable({
  leads = [],
  loading = false,
  onViewLead,
  onStatusUpdated,
  onEditLead,
  onDeleteLead,
  onDeleteSelectedLeads,
}) {
  const [updatingLeadId, setUpdatingLeadId] = useState(null);
  const [statusError, setStatusError] = useState("");
  const [selectedLeadIds, setSelectedLeadIds] = useState([]);

  const [bulkStatus, setBulkStatus] = useState("Contacted");
  const [bulkUpdating, setBulkUpdating] = useState(false);
  const [bulkMessage, setBulkMessage] = useState("");

  // Assignment states
  const [assigneeInputs, setAssigneeInputs] = useState({});
  const [assigningLeadId, setAssigningLeadId] = useState(null);
  const [assignmentError, setAssignmentError] = useState("");

  // Remove selections that are no longer on the current page
  useEffect(() => {
    const visibleIds = leads.map((lead) => lead._id);

    setSelectedLeadIds((previousIds) =>
      previousIds.filter((id) => visibleIds.includes(id))
    );
  }, [leads]);

  const allSelected =
    leads.length > 0 &&
    leads.every((lead) => selectedLeadIds.includes(lead._id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedLeadIds([]);
    } else {
      setSelectedLeadIds(leads.map((lead) => lead._id));
    }
  };

  const toggleLeadSelection = (leadId) => {
    setSelectedLeadIds((previousIds) =>
      previousIds.includes(leadId)
        ? previousIds.filter((id) => id !== leadId)
        : [...previousIds, leadId]
    );
  };

  const getPriorityStyle = (priority) => {
    const styles = {
      High: "bg-red-50 text-red-700",
      Medium: "bg-amber-50 text-amber-700",
      Low: "bg-green-50 text-green-700",
    };

    return styles[priority] || "bg-slate-100 text-slate-600";
  };

  const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Update individual lead status
  const handleStatusChange = async (leadId, status) => {
    try {
      setUpdatingLeadId(leadId);
      setStatusError("");

      const response = await updateLeadStatus(leadId, status);

      if (!response.success) {
        throw new Error(response.message || "Unable to update lead status.");
      }

      const updatedResponse = await getLeadById(leadId);

      if (!updatedResponse.success || !updatedResponse.lead) {
        throw new Error("Status updated, but unable to refresh lead data.");
      }

      onStatusUpdated?.(updatedResponse.lead);
    } catch (error) {
      console.error("Lead status update error:", error);

      setStatusError(
        error.response?.data?.message ||
          error.message ||
          "Failed to update lead status."
      );
    } finally {
      setUpdatingLeadId(null);
    }
  };

  // Bulk status update
  const handleBulkStatusUpdate = async () => {
    if (selectedLeadIds.length === 0) return;

    try {
      setBulkUpdating(true);
      setBulkMessage("");

      const results = await Promise.allSettled(
        selectedLeadIds.map((leadId) =>
          updateLeadStatus(leadId, bulkStatus)
        )
      );

      const successfulResults = results.filter(
        (result) =>
          result.status === "fulfilled" &&
          result.value?.success &&
          result.value?.lead
      );

      const failedCount = results.length - successfulResults.length;

      successfulResults.forEach((result) => {
        onStatusUpdated?.(result.value.lead);
      });

      setSelectedLeadIds([]);

      if (failedCount === 0) {
        setBulkMessage(
          `${successfulResults.length} leads updated successfully.`
        );
      } else {
        setBulkMessage(
          `${successfulResults.length} updated successfully. ${failedCount} failed.`
        );
      }
    } catch (error) {
      console.error("Bulk status update error:", error);
      setBulkMessage("Unable to update selected leads.");
    } finally {
      setBulkUpdating(false);
    }
  };

  // Bulk delete
  const handleBulkDeleteClick = () => {
    if (selectedLeadIds.length === 0) return;

    onDeleteSelectedLeads?.([...selectedLeadIds]);
  };

  // Assign or reassign a lead
  const handleAssignLead = async (lead) => {
    const newAssignee =
      assigneeInputs[lead._id] ?? lead.assignedTo ?? "";

    const previousAssignee = lead.assignedTo || "";

    if (newAssignee.trim() === previousAssignee) return;

    try {
      setAssigningLeadId(lead._id);
      setAssignmentError("");

      const response = await assignLead(
        lead._id,
        newAssignee.trim()
      );

      if (!response.success || !response.lead) {
        throw new Error(
          response.message || "Unable to assign lead."
        );
      }

      setAssigneeInputs((previous) => ({
        ...previous,
        [lead._id]: response.lead.assignedTo || "",
      }));

      onStatusUpdated?.(response.lead);
    } catch (error) {
      console.error("Lead assignment error:", error);

      setAssigneeInputs((previous) => ({
        ...previous,
        [lead._id]: previousAssignee,
      }));

      setAssignmentError(
        error.response?.data?.message ||
          error.message ||
          "Failed to assign lead."
      );
    } finally {
      setAssigningLeadId(null);
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-sm text-slate-400">
        Loading leads...
      </div>
    );
  }

  return (
    <>
      {selectedLeadIds.length > 0 && (
        <div className="flex flex-col justify-between gap-3 border-b border-blue-100 bg-blue-50 px-6 py-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-blue-700">
              {selectedLeadIds.length} leads selected
            </p>

            <p className="mt-1 text-xs text-blue-500">
              Apply an action to all selected leads.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value)}
              disabled={bulkUpdating}
              className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-400 disabled:opacity-50"
            >
              <option value="New">New</option>
              <option value="Contacted">Contacted</option>
              <option value="Qualified">Qualified</option>
              <option value="Proposal">Proposal</option>
              <option value="Won">Won</option>
              <option value="Lost">Lost</option>
            </select>

            <button
              type="button"
              onClick={handleBulkStatusUpdate}
              disabled={bulkUpdating}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
            >
              {bulkUpdating ? "Updating..." : "Apply Status"}
            </button>

            <button
              type="button"
              onClick={handleBulkDeleteClick}
              disabled={bulkUpdating}
              className="flex items-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
            >
              <Trash2 size={15} />
              Delete Selected
            </button>

            <button
              type="button"
              onClick={() => setSelectedLeadIds([])}
              disabled={bulkUpdating}
              className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm font-semibold text-blue-600 hover:bg-blue-100 disabled:opacity-50"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {bulkMessage && (
        <div className="m-5 rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">
          {bulkMessage}
        </div>
      )}

      {statusError && (
        <div className="m-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {statusError}
        </div>
      )}

      {assignmentError && (
        <div className="m-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {assignmentError}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1350px] text-left">
          <thead className="bg-slate-50">
            <tr className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              <th className="w-12 px-6 py-4">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleSelectAll}
                  aria-label="Select all leads on this page"
                  className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-blue-600"
                />
              </th>

              <th className="px-6 py-4">Customer</th>
              <th className="px-6 py-4">Contact</th>
              <th className="px-6 py-4">Requirement</th>
              <th className="px-6 py-4">Category</th>
              <th className="px-6 py-4">Priority</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Assigned To</th>
              <th className="px-6 py-4">Date</th>
              <th className="px-6 py-4">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {leads.map((lead) => {
              const isSelected = selectedLeadIds.includes(lead._id);

              return (
                <tr
                  key={lead._id}
                  className={`transition ${
                    isSelected ? "bg-blue-50/60" : "hover:bg-slate-50"
                  }`}
                >
                  <td className="px-6 py-4">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleLeadSelection(lead._id)}
                      aria-label={`Select ${lead.customerName || "lead"}`}
                      className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-blue-600"
                    />
                  </td>

                  <td className="px-6 py-4">
                    <p className="font-semibold text-slate-800">
                      {lead.customerName || "Unknown"}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      ID: {lead._id?.slice(-8) || "—"}
                    </p>
                  </td>

                  <td className="px-6 py-4">
                    <div className="space-y-1">
                      <p className="flex items-center gap-2 text-xs text-slate-600">
                        <Mail size={13} />
                        {lead.email || "No email"}
                      </p>

                      <p className="flex items-center gap-2 text-xs text-slate-400">
                        <Phone size={13} />
                        {lead.phone || "No phone"}
                      </p>
                    </div>
                  </td>

                  <td className="max-w-xs px-6 py-4">
                    <p className="truncate text-sm text-slate-600">
                      {lead.requirement || "Not specified"}
                    </p>
                  </td>

                  <td className="px-6 py-4">
                    <span className="text-sm text-slate-600">
                      {lead.category || "Unclassified"}
                    </span>
                  </td>

                  <td className="px-6 py-4">
                    <span
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold ${getPriorityStyle(
                        lead.priority
                      )}`}
                    >
                      {lead.priority || "Pending"}
                    </span>
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <select
                        value={lead.status || "New"}
                        onChange={(e) =>
                          handleStatusChange(lead._id, e.target.value)
                        }
                        disabled={updatingLeadId === lead._id}
                        className="min-w-[125px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none transition focus:border-blue-400 disabled:opacity-50"
                      >
                        <option value="New">New</option>
                        <option value="Contacted">Contacted</option>
                        <option value="Qualified">Qualified</option>
                        <option value="Proposal">Proposal</option>
                        <option value="Won">Won</option>
                        <option value="Lost">Lost</option>
                      </select>

                      {updatingLeadId === lead._id && (
                        <LoaderCircle
                          size={15}
                          className="animate-spin text-blue-600"
                        />
                      )}
                    </div>
                  </td>

                  {/* Lead assignment */}
                  <td className="px-6 py-4">
                    <div className="flex min-w-[180px] items-center gap-2">
                      <UserRound
                        size={15}
                        className="shrink-0 text-slate-400"
                      />

                      <input
                        type="text"
                        value={
                          assigneeInputs[lead._id] ??
                          lead.assignedTo ??
                          ""
                        }
                        onChange={(e) =>
                          setAssigneeInputs((previous) => ({
                            ...previous,
                            [lead._id]: e.target.value,
                          }))
                        }
                        onBlur={() => handleAssignLead(lead)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.currentTarget.blur();
                          }
                        }}
                        disabled={assigningLeadId === lead._id}
                        placeholder="Assign member"
                        aria-label={`Assign ${lead.customerName || "lead"} to a team member`}
                        maxLength={80}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 disabled:opacity-50"
                      />

                      {assigningLeadId === lead._id && (
                        <LoaderCircle
                          size={15}
                          className="shrink-0 animate-spin text-blue-600"
                        />
                      )}
                    </div>

                    {!lead.assignedTo && assigningLeadId !== lead._id && (
                      <p className="mt-1 text-[10px] text-slate-400">
                        Unassigned
                      </p>
                    )}
                  </td>

                  <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-500">
                    {formatDate(lead.createdAt || lead.timestamp)}
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onEditLead?.(lead)}
                        className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-amber-200 hover:bg-amber-50 hover:text-amber-600"
                        title="Edit lead"
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        type="button"
                        onClick={() => onViewLead?.(lead)}
                        className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                        title="View lead"
                      >
                        <Eye size={17} />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteLead?.(lead)}
                        className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                        title="Delete lead"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}

            {leads.length === 0 && (
              <tr>
                <td
                  colSpan="10"
                  className="px-6 py-14 text-center text-sm text-slate-400"
                >
                  No leads found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default LeadTable;
