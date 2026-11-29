import { useCallback, useEffect, useState } from "react";
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Plus,
  Search,
  CalendarDays,
  Pencil,
  Trash2,
} from "lucide-react";

import { getTasks, deleteTask, updateTask } from "../services/api";
import CreateTaskModal from "../components/tasks/CreateTaskModal";
import EditTaskModal from "../components/tasks/EditTaskModal";

function FollowUps() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [assignedToFilter, setAssignedToFilter] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);

const itemsPerPage = 10;

  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getTasks();
      setTasks(response.tasks || []);
    } catch (err) {
      console.error("Fetch tasks error:", err);
      setError(
        err.response?.data?.message || "Unable to load follow-up tasks.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const handleDeleteTask = async (task) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${task.title}"?`,
    );

    if (!confirmed) return;

    try {
      setError("");

      await deleteTask(task._id);

      await fetchTasks();
    } catch (err) {
      console.error("Delete task error:", err);

      setError(err.response?.data?.message || "Unable to delete task.");
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      setError("");

      await updateTask(taskId, {
        status: newStatus,
      });

      await fetchTasks();
    } catch (err) {
      console.error("Update task status error:", err);

      setError(err.response?.data?.message || "Unable to update task status.");
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const now = new Date();

  const isOverdue = (task) =>
    new Date(task.dueDate) < now &&
    !["Completed", "Cancelled"].includes(task.status);

  const stats = [
    {
      label: "Total Tasks",
      value: tasks.length,
      icon: ClipboardList,
      color: "blue",
      bg: "bg-blue-50",
      text: "text-blue-600",
    },
    {
      label: "Pending",
      value: tasks.filter((task) => task.status === "Pending").length,
      icon: Clock,
      color: "amber",
      bg: "bg-amber-50",
      text: "text-amber-600",
    },
    {
      label: "In Progress",
      value: tasks.filter((task) => task.status === "In Progress").length,
      icon: RefreshCw,
      color: "violet",
      bg: "bg-violet-50",
      text: "text-violet-600",
    },
    {
      label: "Completed",
      value: tasks.filter((task) => task.status === "Completed").length,
      icon: CheckCircle2,
      color: "green",
      bg: "bg-green-50",
      text: "text-green-600",
    },
    {
      label: "Overdue",
      value: tasks.filter(isOverdue).length,
      icon: AlertCircle,
      color: "red",
      bg: "bg-red-50",
      text: "text-red-600",
    },
  ];

  const filteredTasks = tasks.filter((task) => {
    const matchesSearch =
      task.title?.toLowerCase().includes(search.toLowerCase()) ||
      task.lead?.customerName?.toLowerCase().includes(search.toLowerCase()) ||
      task.assignedTo?.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "All" ||
      (statusFilter === "Overdue"
        ? isOverdue(task)
        : task.status === statusFilter);

    const matchesPriority =
      priorityFilter === "All" || task.priority === priorityFilter;

    const matchesAssignedTo =
      assignedToFilter === "All" ||
      task.assignedTo?.trim() === assignedToFilter;

    return (
      matchesSearch && matchesStatus && matchesPriority && matchesAssignedTo
    );
  });

  const assignedMembers = [
    ...new Set(tasks.map((task) => task.assignedTo?.trim()).filter(Boolean)),
  ];

  // Pagination
const totalPages = Math.max(
  1,
  Math.ceil(filteredTasks.length / itemsPerPage)
);

const paginatedTasks = filteredTasks.slice(
  (currentPage - 1) * itemsPerPage,
  currentPage * itemsPerPage
);

// Keep current page valid after filtering or deleting tasks
useEffect(() => {
  if (currentPage > totalPages) {
    setCurrentPage(totalPages);
  }
}, [currentPage, totalPages]);

// Reset pagination when filters change
useEffect(() => {
  setCurrentPage(1);
}, [search, statusFilter, priorityFilter, assignedToFilter]);

  const getPriorityStyle = (priority) => {
    switch (priority) {
      case "High":
        return "bg-red-50 text-red-700";
      case "Medium":
        return "bg-amber-50 text-amber-700";
      default:
        return "bg-green-50 text-green-700";
    }
  };

  const getStatusStyle = (status) => {
    switch (status) {
      case "Completed":
        return "bg-green-50 text-green-700";
      case "In Progress":
        return "bg-blue-50 text-blue-700";
      case "Cancelled":
        return "bg-slate-100 text-slate-600";
      default:
        return "bg-amber-50 text-amber-700";
    }
  };

  const formatDate = (date) =>
    new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <div className="space-y-7">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Follow-ups & Tasks
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage customer follow-ups, deadlines, and team activities.
          </p>
        </div>

        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-100 transition hover:bg-blue-700"
        >
          <Plus size={18} />
          Create Task
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">
                    {stat.label}
                  </p>
                  <h2 className="mt-2 text-2xl font-bold text-slate-900">
                    {stat.value}
                  </h2>
                </div>

                <div className={`rounded-xl p-3 ${stat.bg} ${stat.text}`}>
                  <Icon size={22} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Task List */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">All Follow-ups</h2>
            <p className="mt-1 text-sm text-slate-500">
              Track and manage your scheduled tasks.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tasks..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500 sm:w-56"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
              <option value="Overdue">Overdue</option>
            </select>

            {/* Priority Filter */}
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            >
              <option value="All">All Priorities</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            {/* Assigned Member Filter */}
            <select
              value={assignedToFilter}
              onChange={(e) => setAssignedToFilter(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            >
              <option value="All">All Members</option>
              {assignedMembers.map((member) => (
                <option key={member} value={member}>
                  {member}
                </option>
              ))}
            </select>

            <button
              onClick={fetchTasks}
              disabled={loading}
              title="Refresh tasks"
              className="flex items-center justify-center rounded-xl border border-slate-200 px-3 py-2.5 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        {error && (
          <div className="m-5 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <span>{error}</span>
            <button onClick={fetchTasks} className="font-semibold underline">
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-3 py-16 text-sm text-slate-500">
            <RefreshCw size={18} className="animate-spin" />
            Loading follow-up tasks...
          </div>
        ) : !error && filteredTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
            <div className="rounded-2xl bg-slate-100 p-4 text-slate-400">
              <ClipboardList size={30} />
            </div>
            <h3 className="mt-4 font-semibold text-slate-800">
              No tasks found
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Try changing your filters or create a new follow-up task.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">Task</th>
                  <th className="px-5 py-4 font-semibold">Lead</th>
                  <th className="px-5 py-4 font-semibold">Assigned To</th>
                  <th className="px-5 py-4 font-semibold">Due Date</th>
                  <th className="px-5 py-4 font-semibold">Priority</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                  <th className="px-5 py-4 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {paginatedTasks.map((task) => (
                  <tr key={task._id} className="transition hover:bg-slate-50">
                    <td className="max-w-xs px-5 py-4">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {task.title}
                      </p>
                      <p className="mt-1 truncate text-xs text-slate-500">
                        {task.description || "No description"}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-sm font-medium text-slate-800">
                        {task.lead?.customerName || "Unknown Lead"}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {task.lead?.email || "No email"}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {task.assignedTo || "Unassigned"}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <CalendarDays size={15} className="text-slate-400" />
                        {formatDate(task.dueDate)}
                      </div>
                      {isOverdue(task) && (
                        <p className="mt-1 text-xs font-semibold text-red-600">
                          Overdue
                        </p>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${getPriorityStyle(task.priority)}`}
                      >
                        {task.priority}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <select
                        value={task.status}
                        onChange={(e) =>
                          handleStatusChange(task._id, e.target.value)
                        }
                        className={`whitespace-nowrap rounded-full border-0 px-3 py-2 text-xs font-semibold outline-none cursor-pointer ${getStatusStyle(task.status)}`}
                      >
                        <option value="Pending">Pending</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        {/* Edit */}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTask(task);
                            setIsEditModalOpen(true);
                          }}
                          title="Edit task"
                          className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Pencil size={16} />
                        </button>

                        {/* Delete */}
                        <button
                          type="button"
                          onClick={() => handleDeleteTask(task)}
                          title="Delete task"
                          className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        
{!loading && !error && (
  <div className="flex flex-col justify-between gap-4 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
    <p className="text-xs text-slate-500">
      Showing{" "}
      {filteredTasks.length === 0
        ? 0
        : (currentPage - 1) * itemsPerPage + 1}
      {" "}to{" "}
      {Math.min(currentPage * itemsPerPage, filteredTasks.length)}
      {" "}of {filteredTasks.length} tasks
    </p>

    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
        disabled={currentPage === 1}
        className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Previous
      </button>

      <span className="px-2 text-sm font-medium text-slate-700">
        Page {currentPage} of {totalPages}
      </span>

      <button
        type="button"
        onClick={() =>
          setCurrentPage((prev) => Math.min(totalPages, prev + 1))
        }
        disabled={currentPage === totalPages}
        className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Next
      </button>
    </div>
  </div>
)}

      </div>

      <CreateTaskModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onTaskCreated={fetchTasks}
      />

      <EditTaskModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedTask(null);
        }}
        task={selectedTask}
        onTaskUpdated={fetchTasks}
      />
    </div>
  );
}

export default FollowUps;
