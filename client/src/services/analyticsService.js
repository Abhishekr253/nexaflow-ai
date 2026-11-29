
import api from "./api";

export const getLeadAnalytics = async () => {
  const response = await api.get("/analytics");
  return response.data;
};
