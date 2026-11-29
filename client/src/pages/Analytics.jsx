
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Users,
  TrendingUp,
  AlertCircle,
  RefreshCw,
  Sparkles,
  Target,
  BrainCircuit,
  CalendarDays,
} from "lucide-react";

import { getLeadAnalytics } from "../services/analyticsService";

function Analytics() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getLeadAnalytics();

      setAnalytics(response.analytics);
    } catch (err) {
      console.error("Analytics error:", err);
      setError("Unable to load analytics data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const totalLeads = analytics?.totalLeads || 0;
  const priority = analytics?.priorityDistribution || {};
  const classification = analytics?.classification || {};

  const highPercentage = totalLeads
    ? Math.round(((priority.High || 0) / totalLeads) * 100)
    : 0;

  const classificationPercentage = totalLeads
    ? Math.round(((classification.classified || 0) / totalLeads) * 100)
    : 0;

  const categoryData = useMemo(() => {
    return Object.entries(analytics?.categoryDistribution || {})
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [analytics]);

  const priorityData = [
    { name: "High", count: priority.High || 0, color: "bg-red-500" },
    { name: "Medium", count: priority.Medium || 0, color: "bg-amber-500" },
    { name: "Low", count: priority.Low || 0, color: "bg-green-500" },
    {
      name: "Unclassified",
      count: priority.Unclassified || 0,
      color: "bg-slate-400",
    },
  ];

  const intentData = [
    {
      name: "Ready to discuss",
      count: analytics?.intentDistribution?.["Ready to discuss"] || 0,
      color: "bg-green-500",
    },
    {
      name: "Researching",
      count: analytics?.intentDistribution?.Researching || 0,
      color: "bg-blue-500",
    },
    {
      name: "Unclear",
      count: analytics?.intentDistribution?.Unclear || 0,
      color: "bg-amber-500",
    },
  ];

  const leadTrends = analytics?.leadTrends || [];

  const maxPriority = Math.max(
    1,
    ...priorityData.map((item) => item.count)
  );

  const maxCategory = Math.max(
    1,
    ...categoryData.map((item) => item.count)
  );

  const maxIntent = Math.max(
    1,
    ...intentData.map((item) => item.count)
  );

  const maxTrend = Math.max(
    1,
    ...leadTrends.map((item) => item.count)
  );

  const formatDate = (dateString) => {
    const [year, month, day] = dateString.split("-").map(Number);

    return new Date(year, month - 1, day).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    });
  };

  const kpiCards = [
    {
      title: "Total Leads",
      value: totalLeads,
      icon: Users,
      color: "bg-blue-50 text-blue-600",
      description: "All received leads",
    },
    {
      title: "High Priority",
      value: priority.High || 0,
      icon: AlertCircle,
      color: "bg-red-50 text-red-600",
      description: "Requires attention",
    },
    {
      title: "Medium Priority",
      value: priority.Medium || 0,
      icon: Activity,
      color: "bg-amber-50 text-amber-600",
      description: "Needs follow-up",
    },
    {
      title: "High Priority Rate",
      value: `${highPercentage}%`,
      icon: TrendingUp,
      color: "bg-green-50 text-green-600",
      description: "Share of all leads",
    },
  ];

  const renderDistribution = (items, maxValue) => (
    <div className="mt-8 space-y-6">
      {items.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-400">
          No data available.
        </p>
      ) : (
        items.map((item) => (
          <div key={item.name}>
            <div className="mb-2 flex justify-between text-sm">
              <span className="font-medium text-slate-600">
                {item.name}
              </span>
              <span className="font-bold text-slate-800">
                {item.count}
              </span>
            </div>

            <div className="h-3 overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all duration-700 ${item.color}`}
                style={{
                  width: `${(item.count / maxValue) * 100}%`,
                }}
              />
            </div>
          </div>
        ))
      )}
    </div>
  );

  return (
    <div className="space-y-7">
      {/* Heading */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-sm font-semibold text-blue-600">
            BUSINESS INTELLIGENCE
          </p>

          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Analytics Overview
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Understand your lead pipeline and AI classification performance.
          </p>
        </div>

        <button
          onClick={fetchAnalytics}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh Analytics
        </button>
      </section>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                  {item.title}
                </p>

                <div className={`rounded-xl p-3 ${item.color}`}>
                  <Icon size={20} />
                </div>
              </div>

              <h3 className="mt-4 text-3xl font-bold text-slate-900">
                {loading ? "—" : item.value}
              </h3>

              <p className="mt-2 text-xs text-slate-400">
                {item.description}
              </p>
            </div>
          );
        })}
      </section>

      {/* Priority and Category Distribution */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="font-bold text-slate-900">
            Priority Distribution
          </h3>

          <p className="mt-1 text-xs text-slate-400">
            AI-classified lead priorities
          </p>

          {loading ? (
            <p className="py-12 text-center text-sm text-slate-400">
              Loading analytics...
            </p>
          ) : (
            renderDistribution(priorityData, maxPriority)
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="font-bold text-slate-900">
            Lead Categories
          </h3>

          <p className="mt-1 text-xs text-slate-400">
            Distribution by customer requirement
          </p>

          {loading ? (
            <p className="py-12 text-center text-sm text-slate-400">
              Loading categories...
            </p>
          ) : (
            renderDistribution(
              categoryData.map((item) => ({
                ...item,
                color: "bg-blue-500",
              })),
              maxCategory
            )
          )}
        </div>
      </section>

      {/* Customer Intent and Lead Trends */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Customer Intent */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-green-50 p-3 text-green-600">
              <Target size={20} />
            </div>

            <div>
              <h3 className="font-bold text-slate-900">
                Customer Intent
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Understanding customer buying interest
              </p>
            </div>
          </div>

          {loading ? (
            <p className="py-12 text-center text-sm text-slate-400">
              Loading customer intent...
            </p>
          ) : (
            renderDistribution(intentData, maxIntent)
          )}
        </div>

        {/* Lead Trends */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
              <CalendarDays size={20} />
            </div>

            <div>
              <h3 className="font-bold text-slate-900">
                Lead Creation Trends
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Daily lead volume over the last seven days
              </p>
            </div>
          </div>

          {loading ? (
            <p className="py-12 text-center text-sm text-slate-400">
              Loading lead trends...
            </p>
          ) : leadTrends.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-400">
              No trend data available.
            </p>
          ) : (
            <div className="mt-8 flex h-48 items-end justify-around gap-3 border-b border-slate-100 pb-2">
              {leadTrends.map((item) => (
                <div
                  key={item.date}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                >
                  <span className="text-xs font-semibold text-slate-600">
                    {item.count}
                  </span>

                  <div
                    className="w-full max-w-10 rounded-t-lg bg-blue-500 transition-all duration-700"
                    style={{
                      height: `${Math.max(
                        item.count > 0 ? 8 : 0,
                        (item.count / maxTrend) * 100
                      )}%`,
                    }}
                    title={`${item.count} leads`}
                  />

                  <span className="whitespace-nowrap text-[10px] text-slate-400 sm:text-xs">
                    {formatDate(item.date)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Classification Performance */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-purple-50 p-3 text-purple-600">
              <BrainCircuit size={21} />
            </div>

            <div>
              <h3 className="font-bold text-slate-900">
                AI Classification Performance
              </h3>

              <p className="mt-1 text-xs text-slate-400">
                Classification coverage across your lead database
              </p>
            </div>
          </div>

          <p className="text-2xl font-bold text-blue-600">
            {loading ? "—" : `${classificationPercentage}%`}
          </p>
        </div>

        <div className="mt-6 h-4 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-blue-500 transition-all duration-700"
            style={{
              width: `${classificationPercentage}%`,
            }}
          />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-slate-400">
              Classified Leads
            </p>
            <p className="mt-1 text-xl font-bold text-green-600">
              {loading ? "—" : classification.classified || 0}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-400">
              Unclassified Leads
            </p>
            <p className="mt-1 text-xl font-bold text-amber-600">
              {loading ? "—" : classification.unclassified || 0}
            </p>
          </div>
        </div>
      </section>

      {/* AI Insights */}
      <section className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white p-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-600 p-3 text-white">
            <Sparkles size={21} />
          </div>

          <div>
            <h3 className="font-bold text-slate-900">
              NexaFlow AI Insights
            </h3>

            <p className="text-xs text-slate-500">
              Current pipeline observations
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-blue-100 bg-white p-4">
            <p className="text-sm font-semibold text-slate-800">
              Priority Overview
            </p>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              {loading
                ? "Calculating lead distribution..."
                : `${highPercentage}% of your current leads are classified as high priority.`}
            </p>
          </div>

          <div className="rounded-xl border border-blue-100 bg-white p-4">
            <p className="text-sm font-semibold text-slate-800">
              Classification Status
            </p>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              {loading
                ? "Checking classification..."
                : `${classificationPercentage}% of your leads have been classified.`}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Analytics;
