
import { useCallback, useEffect, useState } from "react";
import {
    getNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteNotification,
} from "../services/api";

const useNotifications = () => {
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchNotifications = useCallback(async () => {
        try {
            const data = await getNotifications();

            setNotifications(data.notifications || []);
            setUnreadCount(data.unreadCount || 0);
            setError("");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load notifications."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchNotifications();

        const interval = setInterval(fetchNotifications, 30000);

        return () => clearInterval(interval);
    }, [fetchNotifications]);

    const markAsRead = async (id) => {
        try {
            await markNotificationAsRead(id);
            await fetchNotifications();
        } catch (err) {
            setError("Unable to mark notification as read.");
        }
    };

    const markAllAsRead = async () => {
        try {
            await markAllNotificationsAsRead();
            await fetchNotifications();
        } catch (err) {
            setError("Unable to mark notifications as read.");
        }
    };

    const removeNotification = async (id) => {
        try {
            await deleteNotification(id);
            await fetchNotifications();
        } catch (err) {
            setError("Unable to delete notification.");
        }
    };

    return {
        notifications,
        unreadCount,
        loading,
        error,
        fetchNotifications,
        markAsRead,
        markAllAsRead,
        removeNotification,
    };
};

export default useNotifications;
