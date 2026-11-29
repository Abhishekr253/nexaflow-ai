
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Users,
  Filter,
  RefreshCw,
  ArrowUpDown,
  Download,
  Trash2,
  AlertTriangle,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { getLeads, updateLead, deleteLead } from "../services/api";
import LeadTable from "../components/leads/LeadTable";
import EditLeadModal from "../components/leads/EditLeadModal";

function Leads() {
  const navigate = useNavigate();

  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("All");
  const [category, setCategory] = useState("All");
  const [sortOrder, setSortOrder] = useState("newest");
  const [assignedTo, setAssignedTo] = useState("All");

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Edit Lead states
  const [editingLead, setEditingLead] = useState(null);
  const [savingLead, setSavingLead] = useState(false);
  const [editError, setEditError] = useState("");

  // Delete Lead states
const [deletingLead, setDeletingLead] = useState(null);
const [deleting, setDeleting] = useState(false);
const [deleteError, setDeleteError] = useState("");
const [deleteSuccess, setDeleteSuccess] = useState("");
const [bulkDeleteIds, setBulkDeleteIds] = useState([]);
const [bulkDeleting, setBulkDeleting] = useState(false);



  const fetchLeads = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getLeads();
      setLeads(response.leads || []);
    } catch (err) {
      console.error("Leads API error:", err);
      setError("Unable to fetch leads. Please check your backend.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, []);

  // Open Edit Lead modal
  const handleEditLead = (lead) => {
    setEditingLead(lead);
    setEditError("");
  };

  // Save edited lead
  const handleSaveLead = async (leadData) => {
    if (!editingLead) return;

    try {
      setSavingLead(true);
      setEditError("");

      const response = await updateLead(editingLead._id, leadData);

      if (!response.success) {
        throw new Error("Unable to update lead details.");
      }

      setLeads((previousLeads) =>
        previousLeads.map((lead) =>
          lead._id === response.lead._id ? response.lead : lead
        )
      );

      setEditingLead(null);
    } catch (err) {
      console.error("Edit lead error:", err);

      setEditError(
        err.response?.data?.message ||
          err.message ||
          "Failed to update lead. Please try again."
      );
    } finally {
      setSavingLead(false);
    }
  };

  // Open delete confirmation
const handleDeleteLead = (lead) => {
  setDeletingLead(lead);
  setDeleteError("");
};

// Confirm and delete lead
const handleConfirmDelete = async () => {
  if (!deletingLead) return;

  try {
    setDeleting(true);
    setDeleteError("");
    setDeleteSuccess("");

    const response = await deleteLead(deletingLead._id);

    if (!response.success) {
      throw new Error("Unable to delete lead.");
    }

    setLeads((previousLeads) =>
      previousLeads.filter(
        (lead) => lead._id !== deletingLead._id
      )
    );

    // Keep pagination on a valid page after deletion
    const remainingCount = filteredLeads.length - 1;
    const maxPage = Math.max(
      1,
      Math.ceil(remainingCount / pageSize)
    );

    setCurrentPage((previousPage) =>
      Math.min(previousPage, maxPage)
    );

    setDeleteSuccess("Lead deleted successfully.");
    setDeletingLead(null);
  } catch (err) {
    console.error("Delete lead error:", err);

    setDeleteError(
      err.response?.data?.message ||
        err.message ||
        "Failed to delete lead. Please try again."
    );
  } finally {
    setDeleting(false);
  }
};

// Open bulk delete confirmation
const handleDeleteSelectedLeads = (leadIds) => {
  if (!leadIds.length) return;

  setBulkDeleteIds(leadIds);
  setDeleteError("");
  setDeleteSuccess("");
};

// Confirm and delete selected leads
const handleConfirmBulkDelete = async () => {
  if (bulkDeleteIds.length === 0) return;

  try {
    setBulkDeleting(true);
    setDeleteError("");
    setDeleteSuccess("");

    const results = await Promise.allSettled(
      bulkDeleteIds.map((id) => deleteLead(id))
    );

    const successfulIds = [];

    results.forEach((result, index) => {
      if (
        result.status === "fulfilled" &&
        result.value?.success
      ) {
        successfulIds.push(bulkDeleteIds[index]);
      }
    });

    const failedCount = bulkDeleteIds.length - successfulIds.length;

    if (successfulIds.length > 0) {
      setLeads((previousLeads) =>
        previousLeads.filter(
          (lead) => !successfulIds.includes(lead._id)
        )
      );

      const remainingCount = Math.max(
        0,
        filteredLeads.length - successfulIds.length
      );

      const maxPage = Math.max(
        1,
        Math.ceil(remainingCount / pageSize)
      );

      setCurrentPage((previousPage) =>
        Math.min(previousPage, maxPage)
      );
    }

    if (failedCount === 0) {
      setDeleteSuccess(
        `${successfulIds.length} leads deleted successfully.`
      );
    } else {
      setDeleteSuccess(
        `${successfulIds.length} deleted successfully. ${failedCount} failed.`
      );
    }

    setBulkDeleteIds([]);
  } catch (error) {
    console.error("Bulk delete error:", error);
    setDeleteError("Unable to delete selected leads.");
    setBulkDeleteIds([]);
  } finally {
    setBulkDeleting(false);
  }
};

  const categories = useMemo(() => {
    return [
      "All",
      ...new Set(leads.map((lead) => lead.category).filter(Boolean)),
    ];
  }, [leads]);

  const assignees = useMemo(() => {
  return [
    "All",
    ...new Set(
      leads
        .map((lead) => lead.assignedTo?.trim())
        .filter(Boolean)
    ),
  ];
}, [leads]);

  const filteredLeads = useMemo(() => {
    let result = [...leads];

    if (search.trim()) {
      const term = search.toLowerCase();

      result = result.filter((lead) =>
        [
          lead.customerName,
          lead.email,
          lead.phone,
          lead.requirement,
          lead.category,
        ].some((value) => String(value || "").toLowerCase().includes(term))
      );
    }

    if (priority !== "All") {
      result = result.filter((lead) => lead.priority === priority);
    }

    if (category !== "All") {
      result = result.filter((lead) => lead.category === category);
    }

    if (assignedTo === "__unassigned__") {
  result = result.filter(
    (lead) => !lead.assignedTo?.trim()
  );
} else if (assignedTo !== "All") {
  result = result.filter(
    (lead) => lead.assignedTo?.trim() === assignedTo
  );
}

    result.sort((a, b) => {
      const dateA = new Date(a.createdAt || a.timestamp || 0).getTime();
      const dateB = new Date(b.createdAt || b.timestamp || 0).getTime();

      return sortOrder === "newest" ? dateB - dateA : dateA - dateB;
    });

    return result;
  }, [leads, search, priority, category, assignedTo, sortOrder]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredLeads.length / pageSize)
  );

  const paginatedLeads = filteredLeads.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

useEffect(() => {
  setCurrentPage(1);
}, [search, priority, category, assignedTo, sortOrder]);

  const exportCSV = () => {
    const headers = [
      "Customer Name",
      "Email",
      "Phone",
      "Requirement",
      "Category",
      "Priority",
      "Lead Type",
      "Customer Intent",
      "Summary",
      "Assigned To"
    ];

    const escapeCSV = (value) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const rows = filteredLeads.map((lead) =>
      [
        lead.customerName,
        lead.email,
        lead.phone,
        lead.requirement,
        lead.category,
        lead.priority,
        lead.leadType,
        lead.customerIntent,
        lead.summary,
        lead.assignedTo || "Unassigned",
      ]
        .map(escapeCSV)
        .join(",")
    );

    const csv = [
      headers.map(escapeCSV).join(","),
      ...rows,
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "nexaflow-leads.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-7">

      {/* Page Heading */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-sm font-semibold text-blue-600">
            CUSTOMER MANAGEMENT
          </p>

          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Leads Management
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Manage, filter and track all your incoming business leads.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={fetchLeads}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            onClick={exportCSV}
            disabled={filteredLeads.length === 0}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </section>

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Edit Error */}
      {editError && !editingLead && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {editError}
        </div>
      )}

      {/* Delete Success */}
{deleteSuccess && (
  <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
    {deleteSuccess}
  </div>
)}

      {/* Summary */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Total Leads</p>
            <Users size={20} className="text-blue-600" />
          </div>

          <h3 className="mt-3 text-3xl font-bold text-slate-900">
            {loading ? "—" : leads.length}
          </h3>

          <p className="mt-1 text-xs text-slate-400">
            All database records
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">High Priority</p>

          <h3 className="mt-3 text-3xl font-bold text-red-600">
            {loading
              ? "—"
              : leads.filter((lead) => lead.priority === "High").length}
          </h3>

          <p className="mt-1 text-xs text-slate-400">
            Requires immediate attention
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Filtered Results</p>

          <h3 className="mt-3 text-3xl font-bold text-blue-600">
            {loading ? "—" : filteredLeads.length}
          </h3>

          <p className="mt-1 text-xs text-slate-400">
            Matching your filters
          </p>
        </div>
      </section>

      {/* Filters */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <Filter size={18} className="text-slate-500" />
          <h3 className="font-semibold text-slate-800">
            Search & Filters
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customers..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-blue-400"
          >
            <option value="All">All priorities</option>
            <option value="High">High priority</option>
            <option value="Medium">Medium priority</option>
            <option value="Low">Low priority</option>
            <option value="Pending">Pending classification</option>
          </select>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-blue-400"
          >
            {categories.map((item) => (
              <option key={item} value={item}>
                {item === "All" ? "All categories" : item}
              </option>
            ))}
          </select>

          <select
  value={assignedTo}
  onChange={(e) => setAssignedTo(e.target.value)}
  className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-blue-400"
>
  <option value="All">All team members</option>
  <option value="__unassigned__">Unassigned leads</option>

  {assignees
    .filter((member) => member !== "All")
    .map((member) => (
      <option key={member} value={member}>
        {member}
      </option>
    ))}
</select>

          <button
            onClick={() =>
              setSortOrder((prev) =>
                prev === "newest" ? "oldest" : "newest"
              )
            }
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
          >
            <ArrowUpDown size={16} />
            {sortOrder === "newest" ? "Newest first" : "Oldest first"}
          </button>
        </div>
      </section>

      {/* Leads Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5 sm:p-6">
          <h3 className="font-bold text-slate-900">All Leads</h3>

          <p className="mt-1 text-xs text-slate-400">
            Showing {paginatedLeads.length} of {filteredLeads.length} matching leads
          </p>
        </div>

        <LeadTable
          leads={paginatedLeads}
          loading={loading}
          onViewLead={(lead) => navigate(`/leads/${lead._id}`)}
          onEditLead={handleEditLead}
          onDeleteLead={handleDeleteLead}
          onDeleteSelectedLeads={handleDeleteSelectedLeads}
          onStatusUpdated={(updatedLead) => {
            setLeads((previousLeads) =>
              previousLeads.map((lead) =>
                lead._id === updatedLead._id ? updatedLead : lead
              )
            );
          }}
        />

        {/* Pagination */}
        {!loading && filteredLeads.length > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row">
            <p className="text-xs text-slate-400">
              Page {currentPage} of {totalPages}
            </p>

            <div className="flex items-center gap-2">
              <button
                onClick={() =>
                  setCurrentPage((prev) => Math.max(1, prev - 1))
                }
                disabled={currentPage === 1}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <button
                onClick={() =>
                  setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                }
                disabled={currentPage === totalPages}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

{/* Delete Confirmation Modal */}
{(deletingLead || bulkDeleteIds.length > 0) && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-red-50 p-3 text-red-600">
            <AlertTriangle size={22} />
          </div>

          <div>
            <h3 className="font-bold text-slate-900">
              {bulkDeleteIds.length > 0
                ? "Delete Selected Leads"
                : "Delete Lead"}
            </h3>

            <p className="mt-1 text-xs text-slate-400">
              Permanent action
            </p>
          </div>
        </div>

        <button 
          type="button"
          onClick={() => {
            if (!deleting && !bulkDeleting) {
              setDeletingLead(null);
              setBulkDeleteIds([]);
              setDeleteError("");
            }
          }}
          disabled={deleting || bulkDeleting}
          className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 disabled:opacity-40"
        >
          <X size={18} />
        </button>
      </div>

      <p className="mt-6 text-sm leading-6 text-slate-600">
        {bulkDeleteIds.length > 0 ? (
          <>
            Are you sure you want to permanently delete{" "}
            <span className="font-bold text-slate-900">
              {bulkDeleteIds.length} selected leads
            </span>
            ?
          </>
        ) : (
          <>
            Are you sure you want to permanently delete{" "}
            <span className="font-bold text-slate-900">
              {deletingLead?.customerName || "this lead"}
            </span>
            ?
          </>
        )}
      </p>

      <p className="mt-2 text-xs leading-5 text-red-500">
        This will also permanently delete the associated notes and
        activity history. This action cannot be undone.
      </p>

      {deleteError && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
          {deleteError}
        </div>
      )}

      <div className="mt-7 flex justify-end gap-3">
        <button
          type="button"
          disabled={deleting || bulkDeleting}
          onClick={() => {
            setDeletingLead(null);
            setBulkDeleteIds([]);
            setDeleteError("");
          }}
          className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={
            bulkDeleteIds.length > 0
              ? handleConfirmBulkDelete
              : handleConfirmDelete
          }
          disabled={deleting || bulkDeleting}
          className="flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {deleting || bulkDeleting ? (
            <RefreshCw size={15} className="animate-spin" />
          ) : (
            <Trash2 size={15} />
          )}

          {bulkDeleting
            ? "Deleting Leads..."
            : deleting
              ? "Deleting..."
              : bulkDeleteIds.length > 0
                ? `Delete ${bulkDeleteIds.length} Leads`
                : "Delete Lead"}
        </button>
      </div>
    </div>
  </div>
)}

      {/* Edit Lead Modal */}
      {editingLead && (
        <EditLeadModal
          lead={editingLead}
          onClose={() => {
            if (!savingLead) {
              setEditingLead(null);
              setEditError("");
            }
          }}
          onSave={handleSaveLead}
          saving={savingLead}
          error={editError}
        />
      )}
    </div>
  );
}

export default Leads;
