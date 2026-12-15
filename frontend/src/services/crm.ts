import { api } from "./api";

export const customersService = {
  list: () => api.get("/customers"),
  get: (id: string) => api.get(`/customers/${id}`),
  create: (data: unknown) => api.post("/customers", data),
  update: (id: string, data: unknown) => api.put(`/customers/${id}`, data),
  remove: (id: string) => api.delete(`/customers/${id}`),
};

export const leadsService = {
  list: () => api.get("/leads"),
  create: (data: unknown) => api.post("/leads", data),
  update: (id: string, data: unknown) => api.put(`/leads/${id}`, data),
  remove: (id: string | number) => api.delete(`/leads/${id}`),
};

export const dealsService = {
  list: () => api.get("/deals"),
  create: (data: unknown) => api.post("/deals", data),
  update: (id: string | number, data: unknown) => api.put(`/deals/${id}`, data),
  remove: (id: string | number) => api.delete(`/deals/${id}`),
};
export const dashboardService = {
  getDashboard: () => api.get("/dashboard"),
};

export const employeesService = {
  list: () => api.get("/users"),
  get: (id: string) => api.get(`/users/${id}`),
  create: (data: unknown) => api.post("/users", data),
  update: (id: string, data: unknown) => api.put(`/users/${id}`, data),
  remove: (id: string) => api.delete(`/users/${id}`),
};
export const meetingsService = {
  list: () => api.get("/meetings"),
  get: (id: string) => api.get(`/meetings/${id}`),
  create: (data: unknown) => api.post("/meetings", data),
  update: (id: string, data: unknown) => api.put(`/meetings/${id}`, data),
  remove: (id: string) => api.delete(`/meetings/${id}`),
};
export const tasksService = {
  list: () => api.get("/tasks"),
  get: (id: string) => api.get(`/tasks/${id}`),
  create: (data: unknown) => api.post("/tasks", data),
  update: (id: string, data: unknown) => api.put(`/tasks/${id}`, data),
  remove: (id: string) => api.delete(`/tasks/${id}`),
};
export const reportsService = { overview: () => api.get("/reports/overview") };
