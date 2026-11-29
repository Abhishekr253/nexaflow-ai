
import { ArrowUpRight, Users } from "lucide-react";

function RecentLeads({ leads = [], loading = false, onViewAll }) {
  const getPriorityStyle = (priority) => {
    switch (priority) {
      case "High":
        return "bg-red-50 text-red-600";
      case "Medium":
        return "bg-amber-50 text-amber-700";
      case "Low":
        return "bg-green-50 text-green-700";
      default:
        return "bg-slate-100 text-slate-600";
    }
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

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

      {/* Header */}
      <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:p-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Recent Leads
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Latest customers received through your automation
          </p>
        </div>

        <button
          onClick={onViewAll}
          className="flex items-center gap-2 text-sm font-semibold text-blue-600 transition hover:text-blue-800"
        >
          View all leads
          <ArrowUpRight size={16} />
        </button>
      </div>

      {/* Table */}
      {loading ? (
        <div className="p-12 text-center text-sm text-slate-400">
          Loading recent leads...
        </div>
      ) : leads.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <div className="mb-3 rounded-2xl bg-slate-100 p-4 text-slate-400">
            <Users size={26} />
          </div>

          <h3 className="font-semibold text-slate-800">
            No leads available
          </h3>

          <p className="mt-1 text-sm text-slate-400">
            New leads will appear here when received.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">

            <thead className="bg-slate-50">
              <tr className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                <th className="px-6 py-4">Customer</th>
                <th className="px-6 py-4">Requirement</th>
                <th className="px-6 py-4">Category</th>
                <th className="px-6 py-4">Priority</th>
                <th className="px-6 py-4">Received</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {leads.slice(0, 5).map((lead) => (
                <tr
                  key={lead._id}
                  className="transition hover:bg-slate-50/70"
                >
                  <td className="px-6 py-4">
                    <p className="font-semibold text-slate-800">
                      {lead.customerName || "Unknown"}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {lead.email || "No email"}
                    </p>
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

                  <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-500">
                    {formatDate(lead.createdAt || lead.timestamp)}
                  </td>
                </tr>
              ))}
            </tbody>

          </table>
        </div>
      )}

      {/* Footer */}
      {!loading && leads.length > 0 && (
        <div className="border-t border-slate-100 px-6 py-4 text-xs text-slate-400">
          Showing {Math.min(leads.length, 5)} of {leads.length} recent leads
        </div>
      )}

    </section>
  );
}

export default RecentLeads;
