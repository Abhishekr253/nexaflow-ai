
import api from "./api";

export const getN8nWorkflows = async () => {
  const response = await api.get("/n8n/workflows");
  return response.data;
};

export const getN8nExecutions = async (limit = 20, cursor = null) => {
  const response = await api.get("/n8n/executions", {
    params: {
      limit,
      ...(cursor ? { cursor } : {}),
    },
  });

  return response.data;
};

export const getN8nExecutionById = async (id) => {
  const response = await api.get(`/n8n/executions/${id}`);
  return response.data;
};
