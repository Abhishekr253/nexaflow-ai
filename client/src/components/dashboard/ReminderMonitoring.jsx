
import { useCallback, useEffect, useState } from "react";
import {
  CalendarClock,
  Clock,
  AlertTriangle,
  RefreshCw,
  Bell,
} from "lucide-react";

import { getReminderStats } from "../../services/api";

function ReminderMonitoring() {
  const [stats, setStats] = useState({
    upcoming: 0,
    dueInOneHour: 0,
    overdue: 0,
    totalPending: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchStats = useCallback(async () => {
    try {
      setError("");

      const response = await getReminderStats();

      setStats(response.stats);
    } catch (err) {
      console.error("Reminder monitoring error:", err);
      setError("Unable to load reminder statistics.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();

    const interval = setInterval(fetchStats, 30000);

    return () => clearInterval(interval);
  }, [fetchStats]);

  const cards = [
    {
      title: "Upcoming (24 Hours)",
      value: stats.upcoming,
      icon: CalendarClock,
      color: "blue",
      description: "Tasks approaching their due date",
    },
    {
      title: "Due Within 1 Hour",
      value: stats.dueInOneHour,
      icon: Clock,
      color: "amber",
      description: "Tasks requiring urgent attention",
    },
    {
      title: "Overdue Tasks",
      value: stats.overdue,
      icon: AlertTriangle,
      color: "red",
      description: "Tasks past their due date",
    },
  ];

  const colorStyles = {
    blue: "bg-blue-50 text-blue-600",
    amber: "bg-amber-50 text-amber-600",
    red: "bg-red-50 text-red-600",
  };

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-900">
            Reminder Monitoring
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Pending task reminder overview
          </p>
        </div>

        <button
          onClick={fetchStats}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            size={14}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="rounded-xl bg-slate-100 p-3 text-slate-600">
              <Bell size={20} />
            </div>

            <span className="text-xs font-semibold text-slate-400">
              TOTAL
            </span>
          </div>

          <p className="mt-5 text-3xl font-bold text-slate-900">
            {loading ? "—" : stats.totalPending}
          </p>

          <p className="mt-1 text-sm font-medium text-slate-600">
            Pending Reminders
          </p>

          <p className="mt-1 text-xs text-slate-400">
            All eligible task reminders
          </p>
        </div>

        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div className={`rounded-xl p-3 ${colorStyles[card.color]}`}>
                  <Icon size={20} />
                </div>
              </div>

              <p className="mt-5 text-3xl font-bold text-slate-900">
                {loading ? "—" : card.value}
              </p>

              <p className="mt-1 text-sm font-semibold text-slate-700">
                {card.title}
              </p>

              <p className="mt-1 text-xs text-slate-400">
                {card.description}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default ReminderMonitoring;
