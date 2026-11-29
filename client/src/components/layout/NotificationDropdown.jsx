
import { useState } from "react";
import {
    Bell,
    CheckCheck,
    Trash2,
    Clock,
    AlertCircle,
    CalendarClock,
    X,
} from "lucide-react";
import useNotifications from "../../hooks/useNotifications";

const NotificationDropdown = () => {
    const [isOpen, setIsOpen] = useState(false);

    const {
        notifications,
        unreadCount,
        loading,
        error,
        markAsRead,
        markAllAsRead,
        removeNotification,
    } = useNotifications();

    const getIcon = (type) => {
        switch (type) {
            case "task_upcoming":
                return <CalendarClock size={17} className="text-blue-600" />;
            case "task_due":
                return <Clock size={17} className="text-orange-600" />;
            case "task_overdue":
                return <AlertCircle size={17} className="text-red-600" />;
            default:
                return <Bell size={17} className="text-gray-500" />;
        }
    };

    const formatTime = (date) => {
        const value = new Date(date);
        return value.toLocaleString("en-IN", {
            day: "numeric",
            month: "short",
            hour: "numeric",
            minute: "2-digit",
        });
    };

    return (
        <div className="relative">
            <button
                onClick={() => setIsOpen((prev) => !prev)}
                className="relative flex h-10 w-10 items-center justify-center rounded-lg text-gray-600 transition hover:bg-gray-100"
                aria-label="Notifications"
            >
                <Bell size={20} />

                {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
                        {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                )}
            </button>

            {isOpen && (
                <>
                    <button
                        type="button"
                        aria-label="Close notifications"
                        onClick={() => setIsOpen(false)}
                        className="fixed inset-0 z-40 cursor-default"
                    />

                    <div className="absolute right-0 top-12 z-50 w-[360px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
                            <div>
                                <h3 className="text-sm font-semibold text-gray-900">
                                    Notifications
                                </h3>
                                <p className="text-xs text-gray-500">
                                    {unreadCount} unread
                                </p>
                            </div>

                            <div className="flex items-center gap-2">
                                {unreadCount > 0 && (
                                    <button
                                        onClick={markAllAsRead}
                                        className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                                    >
                                        <CheckCheck size={14} />
                                        Mark all read
                                    </button>
                                )}

                                <button
                                    onClick={() => setIsOpen(false)}
                                    className="rounded-md p-1 text-gray-400 hover:bg-gray-100"
                                    aria-label="Close"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                        </div>

                        <div className="max-h-[380px] overflow-y-auto">
                            {loading ? (
                                <p className="px-4 py-8 text-center text-sm text-gray-500">
                                    Loading notifications...
                                </p>
                            ) : error ? (
                                <p className="px-4 py-8 text-center text-sm text-red-600">
                                    {error}
                                </p>
                            ) : notifications.length === 0 ? (
                                <div className="px-4 py-10 text-center">
                                    <Bell
                                        size={25}
                                        className="mx-auto mb-2 text-gray-300"
                                    />
                                    <p className="text-sm font-medium text-gray-700">
                                        No notifications yet
                                    </p>
                                    <p className="mt-1 text-xs text-gray-400">
                                        Task reminders will appear here.
                                    </p>
                                </div>
                            ) : (
                                notifications.map((notification) => (
                                    <div
                                        key={notification._id}
                                        className={`group flex gap-3 border-b border-gray-100 px-4 py-3 transition hover:bg-gray-50 ${
                                            !notification.isRead
                                                ? "bg-blue-50/40"
                                                : ""
                                        }`}
                                    >
                                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100">
                                            {getIcon(notification.type)}
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-medium text-gray-900">
                                                {notification.title}
                                            </p>

                                            <p className="mt-1 text-xs leading-5 text-gray-600">
                                                {notification.message}
                                            </p>

                                            <p className="mt-2 text-[11px] text-gray-400">
                                                {formatTime(notification.createdAt)}
                                            </p>

                                            <div className="mt-2 flex items-center gap-3">
                                                {!notification.isRead && (
                                                    <button
                                                        onClick={() =>
                                                            markAsRead(notification._id)
                                                        }
                                                        className="text-xs font-medium text-blue-600 hover:text-blue-700"
                                                    >
                                                        Mark as read
                                                    </button>
                                                )}

                                                <button
                                                    onClick={() =>
                                                        removeNotification(notification._id)
                                                    }
                                                    className="text-xs text-gray-400 hover:text-red-600"
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </div>

                                        {!notification.isRead && (
                                            <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-blue-500" />
                                        )}
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="border-t border-gray-100 px-4 py-2">
                            <p className="text-center text-[11px] text-gray-400">
                                Refreshes automatically every 30 seconds
                            </p>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default NotificationDropdown;
