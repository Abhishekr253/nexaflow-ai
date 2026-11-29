import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

export const getLeads = async () => {
    const response = await api.get('/leads');
    return response.data;
};

export const getLeadStats = async () => {
    const response = await api.get('/leads/stats');
    return response.data;
};

export const getLeadById = async (id) => {
  const response = await api.get(`/leads/${id}`);
  return response.data;
};

export const updateLeadStatus = async (id, status) => {
    const response = await api.patch(`/leads/${id}/status`, {
        status,
    });

    return response.data;
};


export const updateLead = async (id, leadData) => {
    const response = await api.patch(`/leads/${id}`, leadData);

    return response.data;
};

export const getLeadNotes = async (id) => {
    const response = await api.get(`/leads/${id}/notes`);
    return response.data;
};

export const addLeadNote = async (id, content) => {
    const response = await api.post(`/leads/${id}/notes`, {
        content,
    });

    return response.data;
};


export const getLeadActivities = async (id) => {
    const response = await api.get(`/leads/${id}/activities`);
    return response.data;
};


export const deleteLead = async (id) => {
    const response = await api.delete(`/leads/${id}`);
    return response.data;
};


export const assignLead = async (id, assignedTo) => {
    const response = await api.patch(`/leads/${id}/assign`, {
        assignedTo,
    });

    return response.data;
};

export const sendLeadReply = async (id) => {
    const response = await api.post(`/leads/${id}/send-reply`);
    return response.data;
};


// ==============================
// TASK APIs
// ==============================

export const getTasks = async (params = {}) => {
    const response = await api.get("/tasks", { params });
    return response.data;
};

export const getTaskById = async (id) => {
    const response = await api.get(`/tasks/${id}`);
    return response.data;
};

export const createTask = async (taskData) => {
    const response = await api.post("/tasks", taskData);
    return response.data;
};

export const updateTask = async (id, taskData) => {
    const response = await api.put(`/tasks/${id}`, taskData);
    return response.data;
};

export const deleteTask = async (id) => {
    const response = await api.delete(`/tasks/${id}`);
    return response.data;
};

// Get notifications
export const getNotifications = async (params = {}) => {
    const response = await api.get("/notifications", { params });
    return response.data;
};

// Mark one notification as read
export const markNotificationAsRead = async (id) => {
    const response = await api.patch(`/notifications/${id}/read`);
    return response.data;
};

// Mark all notifications as read
export const markAllNotificationsAsRead = async () => {
    const response = await api.patch("/notifications/read-all");
    return response.data;
};

// Delete a notification
export const deleteNotification = async (id) => {
    const response = await api.delete(`/notifications/${id}`);
    return response.data;
};

export const getReminderStats = async () => {
    const response = await api.get("/system/reminder-stats");
    return response.data;
};

export const getReminderExecutions = async () => {
    const response = await api.get("/n8n/reminder-executions");
    return response.data;
};

export const getExecutionById = async (id) => {
    const response = await api.get(`/n8n/executions/${id}`);
    return response.data;
};


export default api;