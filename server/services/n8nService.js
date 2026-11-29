
const N8N_BASE_URL = process.env.N8N_BASE_URL;
const N8N_API_KEY = process.env.N8N_API_KEY;

const getN8nHeaders = () => ({
  "X-N8N-API-KEY": N8N_API_KEY,
  "Content-Type": "application/json",
});

const getWorkflows = async () => {
  const response = await fetch(`${N8N_BASE_URL}/api/v1/workflows`, {
    method: "GET",
    headers: getN8nHeaders(),
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    throw new Error(`n8n API error: ${response.status}`);
  }

  return response.json();
};


const getExecutions = async (limit = 20, cursor = null) => {
  const params = new URLSearchParams({
    limit: String(limit),
  });

  if (cursor) {
    params.append("cursor", cursor);
  }

  const response = await fetch(
    `${N8N_BASE_URL}/api/v1/executions?${params.toString()}`,
    {
      method: "GET",
      headers: getN8nHeaders(),
      signal: AbortSignal.timeout(15000),
    }
  );

  if (!response.ok) {
    throw new Error(`n8n API error: ${response.status}`);
  }

  return response.json();
};


const getExecutionById = async (executionId) => {
  const response = await fetch(
    `${N8N_BASE_URL}/api/v1/executions/${executionId}?includeData=true`,
    {
      method: "GET",
      headers: getN8nHeaders(),
      signal: AbortSignal.timeout(15000),
    }
  );

  if (!response.ok) {
    throw new Error(`n8n API error: ${response.status}`);
  }

  return response.json();
};


const getReminderExecutions = async () => {
  const params = new URLSearchParams({
    limit: "100",
  });

  const response = await fetch(
    `${N8N_BASE_URL}/api/v1/executions?${params.toString()}`,
    {
      method: "GET",
      headers: getN8nHeaders(),
      signal: AbortSignal.timeout(15000),
    }
  );

  if (!response.ok) {
    throw new Error(`n8n API error: ${response.status}`);
  }

  const data = await response.json();

  const workflows = await getWorkflows();

  const reminderWorkflow = (workflows.data || []).find(
    (workflow) =>
      workflow.name === "NexaFlow - Task Reminder Notifications"
  );

  if (!reminderWorkflow) {
    return [];
  }

  return (data.data || [])
    .filter(
      (execution) =>
        String(execution.workflowId) === String(reminderWorkflow.id)
    )
    .slice(0, 20);
};


module.exports = {
  getWorkflows,
  getExecutions,
  getExecutionById,
  getReminderExecutions
};
