
import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  CheckCheck,
  AlertCircle,
  Clock3,
  Info,
  RefreshCw,
  Filter,
  User,
  Mail,
} from "lucide-react";

import { getLeads } from "../services/api";

function Notifications() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");
  const [readIds, setReadIds] = useState([]);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getLeads();
      setLeads(response.leads || []);
    } catch (err) {
      console.error("Notification error:", err);
      setError("Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const notifications = useMemo(() => {
    return leads.map((lead) => {
      const priority = lead.priority || "Pending";

      let title = "New lead received";
      let description = `${lead.customerName || "A customer"} submitted a new requirement.`;
      let icon = User;
      let color = "bg-blue-50 text-blue-600";

      if (priority === "High") {
        title = "High-priority lead identified";
        description = `${lead.customerName || "A customer"} requires attention: ${lead.requirement || "Requirement not specified"}.`;
        icon = AlertCircle;
        color = "bg-red-50 text-red-600";
      } else if (priority === "Medium") {
        title = "Medium-priority lead identified";
        description = `${lead.customerName || "A customer"} may need follow-up.`;
        icon = Clock3;
        color = "bg-amber-50 text-amber-600";
      } else if (priority === "Low") {
        title = "Low-priority lead identified";
        description = `${lead.customerName || "A customer"} is currently classified as low priority.`;
        icon = Info;
        color = "bg-green-50 text-green-600";
      }

      return {
        id: lead._id,
        lead,
        priority,
        title,
        description,
        icon,
        color,
        date: lead.createdAt || lead.timestamp,
      };
    });
  }, [leads]);

  const filteredNotifications = notifications.filter((item) => {
    if (filter === "All") return true;
    if (filter === "Unread") return !readIds.includes(item.id);
    return item.priority === filter;
  });

  const unreadCount = notifications.filter(
    (item) => !readIds.includes(item.id)
  ).length;

  const markAsRead = (id) => {
    setReadIds((previous) =>
      previous.includes(id) ? previous : [...previous, id]
    );
  };

  const markAllAsRead = () => {
    setReadIds(notifications.map((item) => item.id));
  };

  const formatDate = (value) => {
    if (!value) return "Date unavailable";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Date unavailable";

    return date.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  return (
    <div className="space-y-7">

      {/* Heading */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-sm font-semibold text-blue-600">
            ACTIVITY CENTER
          </p>

          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Notifications
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Stay updated with your incoming leads and AI classifications.
          </p>
        </div>

        <button
          onClick={fetchNotifications}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </section>

      {/* Summary */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Total Notifications</p>
          <h3 className="mt-3 text-3xl font-bold text-slate-900">
            {loading ? "—" : notifications.length}
          </h3>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Unread</p>
          <h3 className="mt-3 text-3xl font-bold text-blue-600">
            {loading ? "—" : unreadCount}
          </h3>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">High Priority</p>
          <h3 className="mt-3 text-3xl font-bold text-red-600">
            {loading
              ? "—"
              : notifications.filter((item) => item.priority === "High").length}
          </h3>
        </div>
      </section>

      {/* Notification List */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:p-6">
          <div>
            <h3 className="font-bold text-slate-900">
              Recent Activity
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Notifications generated from your lead records
            </p>
          </div>

          <button
            onClick={markAllAsRead}
            disabled={unreadCount === 0}
            className="flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-800 disabled:opacity-40"
          >
            <CheckCheck size={17} />
            Mark all as read
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-5 py-4">
          <Filter size={16} className="mr-1 text-slate-400" />

          {["All", "Unread", "High", "Medium", "Low", "Pending"].map((item) => (
            <button
              key={item}
              onClick={() => setFilter(item)}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                filter === item
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        {error && (
          <div className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="p-12 text-center text-sm text-slate-400">
            Loading notifications...
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <Bell size={30} className="mx-auto text-slate-300" />
            <h4 className="mt-4 font-semibold text-slate-800">
              No notifications found
            </h4>
            <p className="mt-1 text-sm text-slate-400">
              There are no notifications matching this filter.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredNotifications.map((item) => {
              const Icon = item.icon;
              const isRead = readIds.includes(item.id);

              return (
                <div
                  key={item.id}
                  className={`flex gap-4 p-5 transition hover:bg-slate-50 ${
                    !isRead ? "bg-blue-50/30" : ""
                  }`}
                >
                  <div className={`h-fit rounded-xl p-3 ${item.color}`}>
                    <Icon size={20} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-bold text-slate-800">
                        {item.title}
                      </h4>

                      {!isRead && (
                        <span className="h-2 w-2 rounded-full bg-blue-600" />
                      )}
                    </div>

                    <p className="mt-1 text-sm leading-6 text-slate-500">
                      {item.description}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-400">
                      <span className="flex items-center gap-1">
                        <Mail size={13} />
                        {item.lead.email || "No email"}
                      </span>

                      <span>{formatDate(item.date)}</span>
                    </div>
                  </div>

                  {!isRead && (
                    <button
                      onClick={() => markAsRead(item.id)}
                      className="shrink-0 self-start rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-500 hover:border-blue-200 hover:text-blue-600"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <p className="text-xs leading-5 text-slate-400">
        These notifications are currently derived from lead records. They
        are not a history of actual email delivery or n8n execution events.
        Read status is temporary and resets when this page is reloaded.
      </p>

    </div>
  );
}

export default Notifications;
