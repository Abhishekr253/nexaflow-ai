
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Users,
  Zap,
  Clock3,
  CircleAlert,
  Activity,
  Sparkles,
  RefreshCw,
} from "lucide-react";

import { getLeads, getLeadStats } from "../services/api";

import StatCard from "../components/dashboard/StatCard";
import RecentLeads from "../components/dashboard/RecentLeads";
import { getSystemHealth } from "../services/systemService";
import ReminderExecutionHistory from "../components/dashboard/ReminderExecutionHistory";

import ReminderMonitoring from "../components/dashboard/ReminderMonitoring";

function Dashboard() {
  const navigate = useNavigate();

  const [leads, setLeads] = useState([]);
  const [stats, setStats] = useState({
    totalLeads: 0,
    high: 0,
    medium: 0,
    low: 0,
    unclassified: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [systemHealth, setSystemHealth] = useState(null);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError("");

      const [leadsResponse, statsResponse, healthResponse] = await Promise.all([
        getLeads(),
        getLeadStats(),
        getSystemHealth(),
      ]);

      setLeads(leadsResponse.leads || []);
      setStats(statsResponse.stats);
      setSystemHealth(healthResponse.services);
    } catch (err) {
      console.error("Dashboard error:", err);

      setError(
        "Unable to load dashboard data. Please check your backend connection."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
  fetchDashboardData();

  const healthInterval = setInterval(async () => {
    try {
      const response = await getSystemHealth();
      setSystemHealth(response.services);
    } catch (error) {
      console.error("System health check failed:", error);

      setSystemHealth({
        backend: "offline",
        mongodb: "unknown",
        n8n: "unknown",
      });
    }
  }, 30000);

  return () => clearInterval(healthInterval);
}, []);

  const statCards = [
    {
      title: "Total Leads",
      value: stats.totalLeads,
      description: "All received leads",
      icon: Users,
      color: "blue",
    },
    {
      title: "High Priority",
      value: stats.high,
      description: "Needs immediate attention",
      icon: Zap,
      color: "red",
    },
    {
      title: "Medium Priority",
      value: stats.medium,
      description: "Requires follow-up",
      icon: Clock3,
      color: "amber",
    },
    {
      title: "Low Priority",
      value: stats.low,
      description: "Lower urgency leads",
      icon: CircleAlert,
      color: "green",
    },
  ];

  return (
    <div className="space-y-8">

      {/* Page Heading */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-sm font-semibold text-blue-600">
            WORKSPACE OVERVIEW
          </p>

          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Welcome to NexaFlow AI
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Monitor your leads, track performance and manage your business.
          </p>
        </div>

        <button
          onClick={fetchDashboardData}
          disabled={loading}
          className="flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh Data
        </button>
      </section>

      {/* Error Message */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Statistics */}
      <section>
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900">
              Lead Performance
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Overview of your incoming leads
            </p>
          </div>

          <span className="flex items-center gap-2 text-xs font-medium text-green-600">
            <span className="h-2 w-2 rounded-full bg-green-500" />
            API Connected
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map((card) => (
            <StatCard
              key={card.title}
              {...card}
              value={loading ? "—" : card.value}
            />
          ))}
        </div>
      </section>

      {/* Secondary Overview */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">

        {/* AI Overview */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-700 p-6 text-white shadow-lg shadow-blue-100 xl:col-span-2">
          <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-20 right-24 h-48 w-48 rounded-full bg-indigo-300/20 blur-3xl" />

          <div className="relative">
            <div className="mb-5 flex items-center gap-2">
              <div className="rounded-xl bg-white/15 p-2">
                <Sparkles size={20} />
              </div>

              <span className="text-sm font-semibold">
                NexaFlow AI Intelligence
              </span>
            </div>

            <h3 className="text-xl font-bold">
              Your leads, intelligently classified.
            </h3>

            <p className="mt-2 max-w-lg text-sm leading-relaxed text-blue-100">
              Your automation workflow receives leads, analyzes customer
              requirements, identifies buying intent and assigns priority
              using AI.
            </p>

            <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-white/15 bg-white/10 p-4">
                <p className="text-2xl font-bold">
                  {loading ? "—" : stats.high}
                </p>
                <p className="mt-1 text-xs text-blue-100">
                  High priority
                </p>
              </div>

              <div className="rounded-xl border border-white/15 bg-white/10 p-4">
                <p className="text-2xl font-bold">
                  {loading ? "—" : stats.medium}
                </p>
                <p className="mt-1 text-xs text-blue-100">
                  Medium priority
                </p>
              </div>

              <div className="col-span-2 rounded-xl border border-white/15 bg-white/10 p-4 sm:col-span-1">
                <p className="text-2xl font-bold">
                  {loading ? "—" : stats.unclassified}
                </p>
                <p className="mt-1 text-xs text-blue-100">
                  Awaiting classification
                </p>
              </div>
            </div>
          </div>
        </div>


{/* System Overview */}
<div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
  <div className="mb-5 flex items-center gap-3">
    <div className="rounded-xl bg-green-50 p-3 text-green-600">
      <Activity size={21} />
    </div>

    <div>
      <h3 className="font-bold text-slate-900">
        System Overview
      </h3>
      <p className="text-xs text-slate-400">
        Live application status
      </p>
    </div>
  </div>

  <div className="space-y-5">
    {[
      {
        name: "Backend API",
        status: systemHealth?.backend || "checking",
      },
      {
        name: "Lead Database",
        status: systemHealth?.mongodb || "checking",
      },
      {
        name: "n8n Automation",
        status: systemHealth?.n8n || "checking",
      },
    ].map((service) => {
      const isOnline = ["online", "connected"].includes(
        service.status
      );

      const isChecking = service.status === "checking";

      return (
        <div
          key={service.name}
          className="flex items-center justify-between"
        >
          <span className="text-sm text-slate-500">
            {service.name}
          </span>

          <span
            className={`flex items-center gap-2 text-xs font-semibold ${
              isOnline
                ? "text-green-600"
                : isChecking
                ? "text-slate-500"
                : "text-red-600"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isOnline
                  ? "bg-green-500"
                  : isChecking
                  ? "bg-slate-400"
                  : "bg-red-500"
              }`}
            />
            {service.status}
          </span>
        </div>
      );
    })}

    <div className="flex items-center justify-between">
      <span className="text-sm text-slate-500">
        Total Records
      </span>
      <span className="text-sm font-bold text-slate-900">
        {loading ? "—" : stats.totalLeads}
      </span>
    </div>
  </div>

  <div className="mt-7 rounded-xl bg-green-50 p-3">
    <p className="text-xs font-semibold text-green-700">
      System health monitoring enabled.
    </p>
    <p className="mt-1 text-xs text-green-600">
      Service availability is checked through your Node API.
    </p>
  </div>
</div>

      </section>

      {/* Reminder Monitoring */}
<ReminderMonitoring />

<ReminderExecutionHistory />

      {/* Recent Leads */}
      <RecentLeads
        leads={leads}
        loading={loading}
        onViewAll={() => navigate("/leads")}
      />

    </div>
  );
}

export default Dashboard;
