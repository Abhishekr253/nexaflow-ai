import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  Workflow,
  ExternalLink,
  RefreshCw,
  Activity,
  Clock3,
  CheckCircle2,
  XCircle,
  PlayCircle,
  Zap,
  AlertCircle,
  BrainCircuit,
  Mail,
  ChevronRight,
  X,
  LoaderCircle,
  Filter,
  CircleCheck,
  CircleX,
  TrendingUp,
  Timer,
  BarChart3,
} from "lucide-react";

import {
  getN8nWorkflows,
  getN8nExecutions,
  getN8nExecutionById,
} from "../services/n8nService";

/* ----------------------------- Constants ----------------------------- */

const N8N_URL = "http://localhost:5678";
const REFRESH_INTERVAL_MS = 30000;
const RUNNING_STATUSES = ["running", "waiting", "new"];

const COLOR_STYLES = {
  blue: "bg-blue-50 text-blue-600",
  green: "bg-green-50 text-green-600",
  red: "bg-red-50 text-red-600",
  purple: "bg-purple-50 text-purple-600",
};

/* ------------------------------ Helpers ------------------------------ */

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Not available";

const getExecutionStatus = (execution) => {
  if (execution.status) return execution.status.toLowerCase();
  return execution.finished ? "success" : "running";
};

const getDurationInMs = (execution) => {
  if (!execution?.startedAt || !execution?.stoppedAt) return null;

  const duration =
    new Date(execution.stoppedAt).getTime() -
    new Date(execution.startedAt).getTime();

  return duration >= 0 ? duration : null;
};

const formatDuration = (ms, fallback = "In progress") => {
  if (ms === null || !Number.isFinite(ms)) return fallback;
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(2)} sec`;
};

const getStatusStyle = (status) => {
  const normalized = status?.toLowerCase();

  if (["success", "active"].includes(normalized)) {
    return "bg-green-50 text-green-700";
  }
  if (["error", "inactive"].includes(normalized)) {
    return "bg-red-50 text-red-700";
  }
  if (RUNNING_STATUSES.includes(normalized)) {
    return "bg-amber-50 text-amber-700";
  }
  return "bg-slate-100 text-slate-600";
};

const getNodeError = (nodeRun) => {
  const error = nodeRun?.error;
  if (!error) return "";

  return (
    error.message ||
    error.description ||
    error.name ||
    "An unknown node error occurred."
  );
};

// Extract executed nodes from n8n execution data
const getExecutedNodes = (execution) => {
  let executionData = execution?.data;

  if (typeof executionData === "string") {
    try {
      executionData = JSON.parse(executionData);
    } catch {
      return [];
    }
  }

  const runData = executionData?.resultData?.runData || {};

  return Object.entries(runData).map(([name, runs]) => {
    const nodeRuns = Array.isArray(runs) ? runs : [];
    const errorMessage = getNodeError(nodeRuns[nodeRuns.length - 1]);

    return {
      name,
      runs: nodeRuns.length,
      failed: Boolean(errorMessage),
      errorMessage,
    };
  });
};

/* ---------------------------- Small components ---------------------------- */

function StatCard({
  title,
  value,
  icon: Icon,
  color,
  valueClass = "text-slate-900",
  note,
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className={`rounded-xl p-3 ${COLOR_STYLES[color]}`}>
          <Icon size={20} />
        </div>
      </div>

      <p className={`mt-4 text-3xl font-bold ${valueClass}`}>{value}</p>

      {note && <p className="mt-2 text-xs text-slate-400">{note}</p>}
    </div>
  );
}

function InfoCard({ icon: Icon, color, title, children }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6">
      <div className="flex items-center gap-3">
        <div className={`rounded-xl p-3 ${COLOR_STYLES[color]}`}>
          <Icon size={21} />
        </div>
        <h3 className="font-bold text-slate-900">{title}</h3>
      </div>

      <p className="mt-4 text-sm leading-6 text-slate-500">{children}</p>
    </div>
  );
}

const Percent = ({ value, loading }) =>
  loading ? "—" : `${value.toFixed(1)}%`;

/* ------------------------------- Component ------------------------------- */

function Automation() {
  const [workflows, setWorkflows] = useState([]);
  const [executions, setExecutions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const [selectedExecutionId, setSelectedExecutionId] = useState(null);
  const [executionDetails, setExecutionDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");
  const latestRequestId = useRef(null); // ignores stale detail responses

  const [activeFilter, setActiveFilter] = useState("all");

  const [nextCursor, setNextCursor] = useState(null);
  const [hasMoreExecutions, setHasMoreExecutions] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState("");

  const [executionLimit, setExecutionLimit] = useState(20);

  const [failedNodeAnalysis, setFailedNodeAnalysis] = useState([]);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState("");
  const [analysisProgress, setAnalysisProgress] = useState({
    current: 0,
    total: 0,
  });
  const [analysisCompleted, setAnalysisCompleted] = useState(false);

  const fetchAutomationData = useCallback(async (isInitial = false) => {
    try {
      if (isInitial) setLoading(true);
      else setRefreshing(true);

      setError("");
      setLoadMoreError("");

      const [workflowResponse, executionResponse] = await Promise.all([
        getN8nWorkflows(),
        getN8nExecutions(executionLimit),
      ]);

      setWorkflows(workflowResponse.workflows || []);

      // Refresh starts again from the newest 20 executions.
      setExecutions(executionResponse.executions || []);
      setNextCursor(executionResponse.nextCursor || null);
      setHasMoreExecutions(Boolean(executionResponse.hasMore));

      setLastUpdated(new Date());
    } catch (err) {
      console.error("Automation data error:", err);
      setError(
        "Unable to retrieve automation data. Check your backend and n8n connection.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [executionLimit]);

  const handleLoadMore = async () => {
    if (!nextCursor || loadingMore || !hasMoreExecutions) return;

    try {
      setLoadingMore(true);
      setLoadMoreError("");

      const response = await getN8nExecutions(executionLimit, nextCursor);

      if (!response.success) {
        throw new Error("Unable to retrieve more executions.");
      }

      // Append older executions without duplicating existing IDs.
      setExecutions((previousExecutions) => {
        const existingIds = new Set(
          previousExecutions.map((execution) => execution.id),
        );

        const newExecutions = (response.executions || []).filter(
          (execution) => !existingIds.has(execution.id),
        );

        return [...previousExecutions, ...newExecutions];
      });

      setNextCursor(response.nextCursor || null);
      setHasMoreExecutions(Boolean(response.hasMore));
    } catch (err) {
      console.error("Load more executions error:", err);
      setLoadMoreError(
        err.message || "Unable to load more executions. Please try again.",
      );
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    fetchAutomationData(true);

    const interval = setInterval(
      () => fetchAutomationData(false),
      REFRESH_INTERVAL_MS,
    );

    return () => clearInterval(interval);
  }, [fetchAutomationData]);

  const handleExecutionClick = async (executionId) => {
    latestRequestId.current = executionId;

    setSelectedExecutionId(executionId);
    setExecutionDetails(null);
    setDetailsError("");
    setDetailsLoading(true);

    try {
      const response = await getN8nExecutionById(executionId);

      if (!response.success || !response.execution) {
        throw new Error("Execution details were not returned.");
      }

      if (latestRequestId.current !== executionId) return;
      setExecutionDetails(response.execution);
    } catch (err) {
      if (latestRequestId.current !== executionId) return;
      console.error("Execution details error:", err);
      setDetailsError("Unable to load execution details. Please try again.");
    } finally {
      if (latestRequestId.current === executionId) setDetailsLoading(false);
    }
  };

  const closeExecutionDetails = () => {
    latestRequestId.current = null;
    setSelectedExecutionId(null);
    setExecutionDetails(null);
    setDetailsError("");
  };

  const handleFailedNodeAnalysis = async () => {
    const failedExecutionList = enriched.filter(
      (execution) => execution.status === "error",
    );

    if (failedExecutionList.length === 0) {
      setFailedNodeAnalysis([]);
      setAnalysisCompleted(true);
      setAnalysisError("");
      return;
    }

    setAnalysisLoading(true);
    setAnalysisError("");
    setAnalysisCompleted(false);
    setFailedNodeAnalysis([]);

    setAnalysisProgress({
      current: 0,
      total: failedExecutionList.length,
    });

    const nodeFailureMap = new Map();

    try {
      for (let i = 0; i < failedExecutionList.length; i++) {
        const execution = failedExecutionList[i];

        const response = await getN8nExecutionById(execution.id);

        if (!response.success || !response.execution) {
          throw new Error(`Unable to inspect execution #${execution.id}`);
        }

        const nodes = getExecutedNodes(response.execution);
        const failedNodesInExecution = nodes.filter((node) => node.failed);

        failedNodesInExecution.forEach((node) => {
          if (!nodeFailureMap.has(node.name)) {
            nodeFailureMap.set(node.name, {
              name: node.name,
              failureCount: 0,
              workflows: new Set(),
              executionIds: [],
              errors: [],
            });
          }

          const existing = nodeFailureMap.get(node.name);

          existing.failureCount += 1;
          existing.workflows.add(getWorkflowName(execution));
          existing.executionIds.push(execution.id);

          if (node.errorMessage) {
            existing.errors.push(node.errorMessage);
          }
        });

        setAnalysisProgress({
          current: i + 1,
          total: failedExecutionList.length,
        });
      }

      const results = [...nodeFailureMap.values()]
        .map((node) => ({
          ...node,
          workflows: [...node.workflows],
          errors: [...new Set(node.errors)],
        }))
        .sort((a, b) => b.failureCount - a.failureCount);

      setFailedNodeAnalysis(results);
      setAnalysisCompleted(true);
    } catch (err) {
      console.error("Failed node analysis error:", err);

      setAnalysisError(
        err.message || "Unable to analyze failed execution nodes.",
      );
    } finally {
      setAnalysisLoading(false);
    }
  };

  /* ---- Derived data: computed in a single pass over the executions ---- */

  const analytics = useMemo(() => {
    const workflowMap = new Map(
      workflows.map((workflow) => [
        workflow.id,
        {
          id: workflow.id,
          name: workflow.name,
          total: 0,
          successful: 0,
          failed: 0,
        },
      ]),
    );

    const enriched = [];
    let success = 0;
    let failed = 0;
    let running = 0;
    let durationSum = 0;
    let durationCount = 0;

    for (const execution of executions) {
      const status = getExecutionStatus(execution);
      const durationMs = getDurationInMs(execution);

      enriched.push({ ...execution, status, durationMs });

      const stats = workflowMap.get(execution.workflowId);
      if (stats) stats.total++;

      if (status === "success") {
        success++;
        if (stats) stats.successful++;
      } else if (status === "error") {
        failed++;
        if (stats) stats.failed++;
      } else if (RUNNING_STATUSES.includes(status)) {
        running++;
      }

      if ((status === "success" || status === "error") && durationMs !== null) {
        durationSum += durationMs;
        durationCount++;
      }
    }

    const completed = success + failed;
    const workflowStats = [...workflowMap.values()];

    return {
      enriched,
      success,
      failed,
      running,
      completed,
      successRate: completed ? (success / completed) * 100 : 0,
      failureRate: completed ? (failed / completed) * 100 : 0,
      averageDuration: durationCount ? durationSum / durationCount : null,
      workflowStats,
      maxWorkflowExecutions: Math.max(...workflowStats.map((w) => w.total), 1),
    };
  }, [executions, workflows]);

  const {
    enriched,
    success: successfulExecutions,
    failed: failedExecutions,
    running: runningExecutions,
    completed: completedExecutions,
    successRate,
    failureRate,
    averageDuration,
    workflowStats,
    maxWorkflowExecutions,
  } = analytics;

  const activeWorkflows = useMemo(
    () => workflows.filter((workflow) => workflow.active).length,
    [workflows],
  );

  const workflowNames = useMemo(
    () => new Map(workflows.map((workflow) => [workflow.id, workflow.name])),
    [workflows],
  );

  const getWorkflowName = (execution) =>
    execution.workflowName ||
    workflowNames.get(execution.workflowId) ||
    `Workflow #${execution.workflowId || "Unknown"}`;

  const filteredExecutions = useMemo(() => {
    if (activeFilter === "all") return enriched;

    if (activeFilter === "running") {
      return enriched.filter((e) => RUNNING_STATUSES.includes(e.status));
    }

    return enriched.filter((e) => e.status === activeFilter);
  }, [enriched, activeFilter]);

  const filters = [
    { label: "All", value: "all", count: executions.length },
    { label: "Success", value: "success", count: successfulExecutions },
    { label: "Failed", value: "error", count: failedExecutions },
    { label: "Running", value: "running", count: runningExecutions },
  ];

  const executedNodes = useMemo(
    () => (executionDetails ? getExecutedNodes(executionDetails) : []),
    [executionDetails],
  );
  const failedNodes = executedNodes.filter((node) => node.failed);
  const detailsStatus = executionDetails
    ? getExecutionStatus(executionDetails)
    : "";

  const show = (value) => (loading ? "—" : value);

  return (
    <div className="space-y-7">
      {/* Heading */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-sm font-semibold text-blue-600">
            WORKFLOW MANAGEMENT
          </p>
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Automation Center
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Monitor actual workflows and execution activity from n8n.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => fetchAutomationData(false)}
            disabled={refreshing}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>

          <div className="flex items-center gap-2">
  <label
    htmlFor="executionLimit"
    className="text-xs font-medium text-slate-500"
  >
    Batch size
  </label>

  <select
    id="executionLimit"
    value={executionLimit}
    onChange={(e) => {
      setExecutionLimit(Number(e.target.value));
    }}
    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-blue-400"
  >
    <option value={20}>20</option>
    <option value={50}>50</option>
    <option value={100}>100</option>
  </select>
</div>

          <a
            href={N8N_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            Open n8n
            <ExternalLink size={16} />
          </a>
        </div>

        
      </section>

      {/* Error */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
          <AlertCircle size={19} className="mt-0.5 text-red-600" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {/* Statistics */}
      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Workflows"
          value={show(workflows.length)}
          icon={Workflow}
          color="blue"
        />
        <StatCard
          title="Active Workflows"
          value={show(activeWorkflows)}
          icon={Activity}
          color="green"
        />
        <StatCard
          title="Successful Executions"
          value={show(successfulExecutions)}
          icon={CheckCircle2}
          color="green"
        />
        <StatCard
          title="Failed Executions"
          value={show(failedExecutions)}
          icon={XCircle}
          color="red"
        />
      </section>

      {/* Automation Performance */}
      <section className="space-y-5">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp size={21} className="text-blue-600" />
            <h3 className="text-lg font-bold text-slate-900">
              Automation Performance
            </h3>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Performance metrics from the latest retrieved executions
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Success Rate"
            value={
              loading || !completedExecutions
                ? "—"
                : `${successRate.toFixed(1)}%`
            }
            icon={CheckCircle2}
            color="green"
            valueClass="text-green-700"
            note={`${successfulExecutions} successful executions`}
          />
          <StatCard
            title="Failure Rate"
            value={
              loading || !completedExecutions
                ? "—"
                : `${failureRate.toFixed(1)}%`
            }
            icon={XCircle}
            color="red"
            valueClass="text-red-600"
            note={`${failedExecutions} failed executions`}
          />
          <StatCard
            title="Average Duration"
            value={show(formatDuration(averageDuration, "N/A"))}
            icon={Timer}
            color="blue"
            note="Based on completed executions with timestamps"
          />
          <StatCard
            title="Completed Executions"
            value={show(completedExecutions)}
            icon={BarChart3}
            color="purple"
            note={`Out of ${show(executions.length)} retrieved records`}
          />
        </div>

        {/* Reliability */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h4 className="font-bold text-slate-900">Execution Reliability</h4>
          <p className="mt-1 text-xs text-slate-400">
            Completed execution status distribution
          </p>

          <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-slate-100">
            <div
              className="bg-green-500 transition-all duration-500"
              style={{ width: `${successRate}%` }}
            />
            <div
              className="bg-red-500 transition-all duration-500"
              style={{ width: `${failureRate}%` }}
            />
          </div>

          <div className="mt-4 flex flex-wrap gap-6">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-green-500" />
              <span className="text-xs text-slate-600">
                Success: <Percent value={successRate} loading={loading} />
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
              <span className="text-xs text-slate-600">
                Failed: <Percent value={failureRate} loading={loading} />
              </span>
            </div>
          </div>
        </div>

        {/* Workflow Performance */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5">
            <h4 className="font-bold text-slate-900">Workflow Performance</h4>
            <p className="mt-1 text-xs text-slate-400">
              Execution activity grouped by workflow
            </p>
          </div>

          {loading ? (
            <p className="py-6 text-center text-sm text-slate-400">
              Loading workflow performance...
            </p>
          ) : workflowStats.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              No workflows available.
            </p>
          ) : (
            <div className="space-y-6">
              {workflowStats.map((workflow) => (
                <div key={workflow.id}>
                  <div className="mb-2 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        {workflow.name}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {workflow.total} execution
                        {workflow.total !== 1 ? "s" : ""}
                      </p>
                    </div>

                    <div className="flex gap-3 text-xs font-semibold">
                      <span className="text-green-600">
                        {workflow.successful} success
                      </span>
                      <span className="text-red-600">
                        {workflow.failed} failed
                      </span>
                    </div>
                  </div>

                  <div className="flex h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="bg-green-500 transition-all duration-500"
                      style={{
                        width: `${(workflow.successful / maxWorkflowExecutions) * 100}%`,
                      }}
                    />
                    <div
                      className="bg-red-500 transition-all duration-500"
                      style={{
                        width: `${(workflow.failed / maxWorkflowExecutions) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Failed Node Analysis */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-red-50 p-3 text-red-600">
              <AlertCircle size={22} />
            </div>

            <div>
              <h3 className="font-bold text-slate-900">Failed Node Analysis</h3>
              <p className="mt-1 text-sm text-slate-500">
                Identify frequently failing nodes across recent executions.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleFailedNodeAnalysis}
            disabled={analysisLoading || failedExecutions === 0}
            className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {analysisLoading ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <BarChart3 size={17} />
            )}

            {analysisLoading ? "Analyzing..." : "Analyze Failed Nodes"}
          </button>
        </div>

        <div className="mt-5 rounded-xl bg-slate-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-500">
                FAILED EXECUTIONS AVAILABLE
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {show(failedExecutions)}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-400">Analysis scope</p>
              <p className="mt-1 text-sm font-semibold text-slate-700">
                Latest {executions.length} executions
              </p>
            </div>
          </div>
        </div>

        {analysisLoading && (
          <div className="mt-5">
            <div className="mb-2 flex justify-between text-xs text-slate-500">
              <span>Inspecting failed executions...</span>
              <span>
                {analysisProgress.current}/{analysisProgress.total}
              </span>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-300"
                style={{
                  width: `${
                    analysisProgress.total
                      ? (analysisProgress.current / analysisProgress.total) *
                        100
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>
        )}

        {analysisError && (
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
            <XCircle size={19} className="mt-0.5 shrink-0 text-red-600" />
            <div>
              <p className="text-sm font-semibold text-red-800">
                Analysis failed
              </p>
              <p className="mt-1 text-sm text-red-700">{analysisError}</p>
            </div>
          </div>
        )}

        {analysisCompleted && !analysisLoading && !analysisError && (
          <div className="mt-5">
            {failedNodeAnalysis.length === 0 ? (
              <div className="rounded-xl border border-green-200 bg-green-50 p-5">
                <div className="flex items-center gap-2 text-green-700">
                  <CheckCircle2 size={20} />
                  <p className="text-sm font-semibold">
                    No node-level failures were found.
                  </p>
                </div>
                <p className="mt-2 text-xs text-green-700">
                  The failed executions did not return identifiable node errors.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-slate-900">
                      Node Failure Report
                    </h4>
                    <p className="mt-1 text-xs text-slate-400">
                      {failedNodeAnalysis.length} unique nodes with reported
                      failures
                    </p>
                  </div>

                  <span className="rounded-full bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700">
                    {failedNodeAnalysis.reduce(
                      (total, node) => total + node.failureCount,
                      0,
                    )}{" "}
                    recorded node failures
                  </span>
                </div>

                {failedNodeAnalysis.map((node) => (
                  <div
                    key={node.name}
                    className="rounded-xl border border-red-100 bg-white p-5"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="flex items-start gap-3">
                        <div className="rounded-lg bg-red-50 p-2 text-red-600">
                          <XCircle size={20} />
                        </div>

                        <div className="min-w-0">
                          <h5 className="font-bold text-slate-900">
                            {node.name}
                          </h5>
                          <p className="mt-1 text-xs text-slate-500">
                            {node.workflows.join(", ")}
                          </p>
                        </div>
                      </div>

                      <span className="w-fit rounded-full bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700">
                        {node.failureCount} failure
                        {node.failureCount !== 1 ? "s" : ""}
                      </span>
                    </div>

                    <div className="mt-4 space-y-3">
                      <div>
                        <p className="mb-2 text-xs font-semibold text-slate-500">
                          Affected executions
                        </p>

                        <div className="flex flex-wrap gap-2">
                          {node.executionIds.map((id, index) => (
                            <button
                              key={`${id}-${index}`}
                              type="button"
                              onClick={() => handleExecutionClick(id)}
                              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-blue-600 transition hover:border-blue-300 hover:bg-blue-50"
                            >
                              Execution #{id}
                            </button>
                          ))}
                        </div>
                      </div>

                      {node.errors.length > 0 && (
                        <div className="rounded-lg border border-red-100 bg-red-50/50 p-4">
                          <p className="text-xs font-bold uppercase tracking-wide text-red-600">
                            Error messages
                          </p>

                          <div className="mt-2 space-y-2">
                            {node.errors.map((error, index) => (
                              <p
                                key={index}
                                className="break-words text-sm leading-6 text-red-800"
                              >
                                {error}
                              </p>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {!analysisCompleted && !analysisLoading && !analysisError && (
          <div className="mt-5 rounded-xl border border-dashed border-slate-200 py-8 text-center">
            <BarChart3 size={25} className="mx-auto text-slate-300" />
            <p className="mt-3 text-sm font-medium text-slate-600">
              No analysis has been performed yet.
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Click Analyze Failed Nodes to inspect recent failures.
            </p>
          </div>
        )}
      </section>

      {/* Workflow Overview */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="rounded-2xl bg-blue-50 p-4 text-blue-600">
              <Workflow size={27} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Connected n8n Workflows
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                Actual workflows retrieved through the n8n API
              </p>
            </div>
          </div>

          <span className="flex w-fit items-center gap-2 rounded-full bg-green-50 px-4 py-2 text-xs font-bold text-green-700">
            <span className="h-2 w-2 rounded-full bg-green-500" />
            API Connected
          </span>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-slate-400">
            Loading workflows...
          </p>
        ) : workflows.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">
            No workflows found in your n8n instance.
          </p>
        ) : (
          <div className="space-y-3">
            {workflows.map((workflow) => (
              <div
                key={workflow.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-white p-3 text-blue-600 shadow-sm">
                    <Workflow size={20} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-800">
                      {workflow.name}
                    </h4>
                    <p className="mt-1 text-xs text-slate-400">
                      Workflow ID: {workflow.id}
                    </p>
                  </div>
                </div>

                <span
                  className={`w-fit rounded-full px-3 py-1.5 text-xs font-bold ${getStatusStyle(
                    workflow.active ? "active" : "inactive",
                  )}`}
                >
                  {workflow.active ? "Active" : "Inactive"}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-3">
          {[
            ["Platform", "n8n"],
            ["AI Provider", "Google Gemini"],
            ["Database", "MongoDB"],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-xs text-slate-400">{label}</p>
              <p className="mt-2 font-semibold text-slate-800">{value}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Execution History */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
              <Activity size={21} />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">
                Recent Execution History
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Select an execution to investigate its node activity
              </p>
            </div>
          </div>

          <span className="text-xs text-slate-400">
            {filteredExecutions.length} of {executions.length} shown
          </span>
        </div>

        {/* Filters */}
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <span className="mr-1 flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Filter size={14} />
            Filter:
          </span>

          {filters.map((filter) => (
            <button
              key={filter.value}
              onClick={() => setActiveFilter(filter.value)}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                activeFilter === filter.value
                  ? "bg-blue-600 text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {filter.label}
              <span className="ml-2 opacity-75">{filter.count}</span>
            </button>
          ))}
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-slate-400">
            Loading execution history...
          </p>
        ) : filteredExecutions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center">
            <Activity size={25} className="mx-auto text-slate-300" />
            <p className="mt-3 text-sm font-medium text-slate-500">
              No executions found for this filter.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredExecutions.map((execution) => {
              const { status } = execution;
              const isSelected = selectedExecutionId === execution.id;
              const iconStyle =
                status === "error"
                  ? COLOR_STYLES.red
                  : status === "success"
                    ? COLOR_STYLES.green
                    : "bg-amber-50 text-amber-600";

              return (
                <button
                  type="button"
                  key={execution.id}
                  onClick={() => handleExecutionClick(execution.id)}
                  className={`flex w-full flex-col justify-between gap-4 rounded-xl border p-4 text-left transition hover:border-blue-300 hover:bg-blue-50/30 lg:flex-row lg:items-center ${
                    isSelected
                      ? "border-blue-400 bg-blue-50/50"
                      : "border-slate-100 bg-white"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`rounded-xl p-3 ${iconStyle}`}>
                      <Zap size={19} />
                    </div>

                    <div>
                      <h4 className="text-sm font-bold text-slate-800">
                        {getWorkflowName(execution)}
                      </h4>
                      <p className="mt-1 text-xs text-slate-400">
                        Execution ID: {execution.id}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Started: {formatDate(execution.startedAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 lg:justify-end">
                    <div>
                      <p className="text-[10px] text-slate-400">MODE</p>
                      <p className="mt-1 text-xs font-semibold text-slate-700">
                        {execution.mode || "Unknown"}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] text-slate-400">DURATION</p>
                      <p className="mt-1 text-xs font-semibold text-slate-700">
                        {formatDuration(execution.durationMs)}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1.5 text-xs font-bold ${getStatusStyle(status)}`}
                    >
                      {status}
                    </span>

                    <ChevronRight size={18} className="text-slate-400" />
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Load More Executions */}
        {loadMoreError && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3">
            <p className="text-sm text-red-700">{loadMoreError}</p>
          </div>
        )}

        <div className="mt-6 flex flex-col items-center gap-3 border-t border-slate-100 pt-5">
          <p className="text-xs text-slate-400">
            Showing {executions.length} retrieved executions
          </p>

          {hasMoreExecutions ? (
            <button
              type="button"
              onClick={handleLoadMore}
              disabled={loadingMore || loading || refreshing}
              className="flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-6 py-3 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loadingMore ? (
                <>
                  <LoaderCircle size={17} className="animate-spin" />
                  Loading executions...
                </>
              ) : (
                <>
                  <ChevronRight size={17} />
                  Load More Executions
                </>
              )}
            </button>
          ) : (
            !loading && (
              <p className="text-xs font-medium text-slate-400">
                You've reached the end of the execution history.
              </p>
            )
          )}
        </div>
      </section>

      {/* Selected Execution Details */}
      {selectedExecutionId && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold text-blue-600">
                EXECUTION INVESTIGATION
              </p>
              <h3 className="mt-1 text-lg font-bold text-slate-900">
                Execution #{selectedExecutionId}
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Detailed node-level execution information from n8n
              </p>
            </div>

            <button
              onClick={closeExecutionDetails}
              className="flex w-fit items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              <X size={16} />
              Close details
            </button>
          </div>

          {detailsLoading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <LoaderCircle size={30} className="animate-spin text-blue-600" />
              <p className="mt-3 text-sm text-slate-500">
                Retrieving execution details...
              </p>
            </div>
          ) : detailsError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
              <div className="flex items-center gap-2 text-red-700">
                <AlertCircle size={19} />
                <p className="text-sm font-semibold">
                  Unable to load execution
                </p>
              </div>
              <p className="mt-2 text-sm text-red-600">{detailsError}</p>
              <button
                onClick={() => handleExecutionClick(selectedExecutionId)}
                className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                Try again
              </button>
            </div>
          ) : executionDetails ? (
            <div className="space-y-6">
              {/* Execution Information */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs text-slate-400">Status</p>
                  <span
                    className={`mt-2 inline-block rounded-full px-3 py-1.5 text-xs font-bold ${getStatusStyle(detailsStatus)}`}
                  >
                    {detailsStatus}
                  </span>
                </div>

                {[
                  ["Execution ID", `#${executionDetails.id}`],
                  ["Execution Mode", executionDetails.mode || "Unknown"],
                  [
                    "Duration",
                    formatDuration(getDurationInMs(executionDetails)),
                  ],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs text-slate-400">{label}</p>
                    <p className="mt-2 font-bold text-slate-800">{value}</p>
                  </div>
                ))}
              </div>

              {/* Failed Node Summary */}
              {failedNodes.length > 0 ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-5">
                  <div className="flex items-start gap-3">
                    <div className="rounded-lg bg-red-100 p-2 text-red-600">
                      <AlertCircle size={21} />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-red-800">
                        {failedNodes.length} failed node
                        {failedNodes.length > 1 ? "s" : ""} detected
                      </h4>
                      <p className="mt-1 text-sm text-red-700">
                        {failedNodes.map((node) => node.name).join(", ")}
                      </p>
                    </div>
                  </div>
                </div>
              ) : detailsStatus === "error" ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-sm font-semibold text-amber-800">
                    This execution failed, but no node-level error was found in
                    the returned run data.
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-green-200 bg-green-50 p-4">
                  <div className="flex items-center gap-2 text-green-700">
                    <CircleCheck size={19} />
                    <p className="text-sm font-semibold">
                      No failed nodes detected in the returned execution data.
                    </p>
                  </div>
                </div>
              )}

              {/* Executed Nodes */}
              <div>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-slate-900">Executed Nodes</h4>
                    <p className="mt-1 text-xs text-slate-400">
                      Node execution results returned by n8n
                    </p>
                  </div>

                  <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600">
                    {executedNodes.length} nodes
                  </span>
                </div>

                {executedNodes.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center">
                    <p className="text-sm text-slate-500">
                      No node execution data was returned.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {executedNodes.map((node, index) => (
                      <div
                        key={`${node.name}-${index}`}
                        className={`rounded-xl border p-4 ${
                          node.failed
                            ? "border-red-200 bg-red-50/50"
                            : "border-slate-100 bg-slate-50"
                        }`}
                      >
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                          <div className="flex items-center gap-3">
                            {node.failed ? (
                              <CircleX
                                size={21}
                                className="shrink-0 text-red-600"
                              />
                            ) : (
                              <CircleCheck
                                size={21}
                                className="shrink-0 text-green-600"
                              />
                            )}

                            <div>
                              <h5
                                className={`text-sm font-bold ${
                                  node.failed
                                    ? "text-red-800"
                                    : "text-slate-800"
                                }`}
                              >
                                {node.name}
                              </h5>
                              <p className="mt-1 text-xs text-slate-400">
                                {node.runs} run{node.runs !== 1 ? "s" : ""}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`w-fit rounded-full px-3 py-1.5 text-xs font-bold ${
                              node.failed
                                ? "bg-red-100 text-red-700"
                                : "bg-green-100 text-green-700"
                            }`}
                          >
                            {node.failed ? "Failed" : "Executed"}
                          </span>
                        </div>

                        {node.failed && (
                          <div className="mt-4 rounded-lg border border-red-200 bg-white p-4">
                            <p className="text-xs font-bold uppercase tracking-wide text-red-600">
                              Error message
                            </p>
                            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-red-800">
                              {node.errorMessage}
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Timestamps */}
              <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-slate-400">Started At</p>
                  <p className="mt-2 text-sm font-semibold text-slate-700">
                    {formatDate(executionDetails.startedAt)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Stopped At</p>
                  <p className="mt-2 text-sm font-semibold text-slate-700">
                    {formatDate(executionDetails.stoppedAt)}
                  </p>
                </div>
              </div>
            </div>
          ) : null}
        </section>
      )}

      {/* Architecture Information */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <InfoCard icon={BrainCircuit} color="green" title="Processing System">
          Incoming leads are acknowledged before AI classification. Valid leads
          are stored first, then enriched with AI-generated information.
        </InfoCard>

        <InfoCard icon={Mail} color="red" title="Notification Rules">
          High-priority leads follow the notification branch and trigger an
          email containing customer details and the AI summary.
        </InfoCard>
      </section>

      {/* Footer */}
      <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4">
        <Clock3 size={19} className="mt-0.5 shrink-0 text-blue-600" />

        <div>
          <p className="text-xs font-semibold text-blue-800">
            Automatic monitoring enabled
          </p>
          <p className="mt-1 text-xs leading-6 text-blue-700">
            Workflow and execution information refreshes every 30 seconds.
            {lastUpdated && (
              <> Last updated: {lastUpdated.toLocaleTimeString("en-IN")}.</>
            )}
          </p>
          <p className="mt-1 text-xs text-blue-700">
            Execution counts reflect the latest retrieved records, not lifetime
            totals.
          </p>
        </div>
      </div>
    </div>
  );
}

export default Automation;
