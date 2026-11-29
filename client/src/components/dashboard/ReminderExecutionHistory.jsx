
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  AlertCircle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import { getReminderExecutions, getExecutionById, } from "../../services/api";

function ReminderExecutionHistory() {
  const [executions, setExecutions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const [executionDetails, setExecutionDetails] = useState({});
  const [detailsLoading, setDetailsLoading] = useState(null);

  const fetchExecutions = useCallback(async () => {
    try {
      setError("");

      const response = await getReminderExecutions();
      setExecutions(response.executions || []);
    } catch (err) {
      console.error("Reminder execution history error:", err);
      setError("Unable to load reminder execution history.");
    } finally {
      setLoading(false);
    }
  }, []);

  const toggleExecutionDetails = async (id) => {
    if (expandedId === id) {
      setExpandedId(null);
      return;
    }

    setExpandedId(id);

    if (executionDetails[id]) return;

    try {
      setDetailsLoading(id);

      const response = await getExecutionById(id);

      setExecutionDetails((prev) => ({
        ...prev,
        [id]: response.execution,
      }));
    } catch (err) {
      console.error("Execution details error:", err);

      setExecutionDetails((prev) => ({
        ...prev,
        [id]: { detailError: "Unable to load execution details." },
      }));
    } finally {
      setDetailsLoading(null);
    }
  };

  useEffect(() => {
    fetchExecutions();

    const interval = setInterval(fetchExecutions, 30000);

    return () => clearInterval(interval);
  }, [fetchExecutions]);

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const getDuration = (execution) => {
    if (!execution.startedAt || !execution.stoppedAt) {
      return "Running";
    }

    const duration =
      new Date(execution.stoppedAt) -
      new Date(execution.startedAt);

    return `${(duration / 1000).toFixed(1)}s`;
  };

  const getStatus = (execution) => {
    if (execution.status === "success" || execution.finished) {
      return {
        label: "Success",
        icon: CheckCircle2,
        style: "bg-green-50 text-green-700",
      };
    }

    if (execution.status === "error") {
      return {
        label: "Failed",
        icon: XCircle,
        style: "bg-red-50 text-red-700",
      };
    }

    return {
      label: "Running",
      icon: Clock,
      style: "bg-amber-50 text-amber-700",
    };
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Activity size={18} className="text-slate-600" />
            <h3 className="font-bold text-slate-900">
              Reminder Execution History
            </h3>
          </div>

          <p className="mt-1 text-xs text-slate-400">
            Recent task reminder automation runs
          </p>
        </div>

        <button
          onClick={fetchExecutions}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-600">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {loading ? (
        <p className="py-8 text-center text-sm text-slate-400">
          Loading execution history...
        </p>
      ) : executions.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-400">
          No reminder executions found.
        </p>
      ) : (
        <div className="space-y-3">
          {executions.map((execution) => {
            const status = getStatus(execution);
            const StatusIcon = status.icon;

            return (

              <div
                key={execution.id}
                className="rounded-lg border border-slate-100 p-4"
              >
                <button
                  type="button"
                  onClick={() => toggleExecutionDetails(execution.id)}
                  className="flex w-full flex-col gap-3 text-left sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800">
                      Task Reminder Workflow
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Execution #{execution.id}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      {formatDate(execution.startedAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-xs text-slate-500">
                      Duration: {getDuration(execution)}
                    </div>

                    <span
                      className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold ${status.style}`}
                    >
                      <StatusIcon size={14} />
                      {status.label}
                    </span>

                    {expandedId === execution.id ? (
                      <ChevronUp size={16} />
                    ) : (
                      <ChevronDown size={16} />
                    )}
                  </div>
                </button>

                {expandedId === execution.id && (
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    {detailsLoading === execution.id ? (
                      <p className="text-sm text-slate-400">
                        Loading execution details...
                      </p>
                    ) : executionDetails[execution.id]?.detailError ? (
                      <p className="text-sm text-red-600">
                        {executionDetails[execution.id].detailError}
                      </p>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Execution Details
                        </p>

                        <p className="text-xs text-slate-600">
                          Status: {executionDetails[execution.id]?.status || execution.status}
                        </p>

                        {executionDetails[execution.id]?.data?.resultData?.error ? (
                          <div className="rounded-lg border border-red-200 bg-red-50 p-3">
                            <p className="mb-2 text-sm font-semibold text-red-700">
                              Execution Error
                            </p>

                            <p className="whitespace-pre-wrap text-xs text-red-600">
                              {executionDetails[execution.id].data.resultData.error.message ||
                                "An execution error occurred."}
                            </p>

                            {executionDetails[execution.id].data.resultData.error.node && (
                              <p className="mt-2 text-xs font-medium text-red-700">
                                Failed node:{" "}
                                {executionDetails[execution.id].data.resultData.error.node.name}
                              </p>
                            )}
                          </div>
                        ) : (
                          <p className="text-xs text-green-700">
                            No execution-level error reported.
                          </p>
                        )}

                        <p className="text-xs text-slate-400">
                          Click again to collapse.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

            );
          })}
        </div>
      )}
    </section>
  );
}

export default ReminderExecutionHistory;
