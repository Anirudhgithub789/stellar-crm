export type Attendance = "Present" | "Remote" | "Leave" | "Offline";

export type Employee = {
  id: string;
  name: string;
  role: string;
  email: string;
  phone: string;
  department: "Sales" | "Success" | "Marketing" | "Ops";
  status: "Online" | "Away" | "Offline";
  attendance: Attendance;
  performance: number; // 0-100
  assignedLeads: number;
  closedDeals: number;
  monthlyRevenue: number;
  joinedAt: string;
};

export const seedEmployees: Employee[] = [
  { id: "E-01", name: "Ava Chen", role: "Senior Account Executive", email: "ava@pulse.co", phone: "+1 415 555 0132", department: "Sales", status: "Online", attendance: "Present", performance: 94, assignedLeads: 28, closedDeals: 24, monthlyRevenue: 142000, joinedAt: "2023-04-11" },
  { id: "E-02", name: "Liam Ortiz", role: "SDR", email: "liam@pulse.co", phone: "+1 212 555 0187", department: "Sales", status: "Online", attendance: "Remote", performance: 87, assignedLeads: 41, closedDeals: 21, monthlyRevenue: 98400, joinedAt: "2024-01-22" },
  { id: "E-03", name: "Priya Shah", role: "Account Executive", email: "priya@pulse.co", phone: "+44 20 7946 0958", department: "Sales", status: "Away", attendance: "Present", performance: 91, assignedLeads: 24, closedDeals: 19, monthlyRevenue: 128300, joinedAt: "2022-11-03" },
  { id: "E-04", name: "Noah Kim", role: "Solutions Engineer", email: "noah@pulse.co", phone: "+1 617 555 0129", department: "Success", status: "Offline", attendance: "Leave", performance: 82, assignedLeads: 12, closedDeals: 16, monthlyRevenue: 74500, joinedAt: "2023-08-14" },
  { id: "E-05", name: "Zoe Martin", role: "Sales Manager", email: "zoe@pulse.co", phone: "+1 312 555 0104", department: "Sales", status: "Online", attendance: "Present", performance: 96, assignedLeads: 18, closedDeals: 14, monthlyRevenue: 168900, joinedAt: "2021-06-30" },
  { id: "E-06", name: "Ethan Blake", role: "SDR", email: "ethan@pulse.co", phone: "+33 1 55 55 01 90", department: "Marketing", status: "Away", attendance: "Remote", performance: 74, assignedLeads: 36, closedDeals: 11, monthlyRevenue: 52400, joinedAt: "2024-05-19" },
];

export const attendanceTone: Record<Attendance, string> = {
  Present: "bg-success/15 text-success",
  Remote: "bg-primary/15 text-primary",
  Leave: "bg-warning/20 text-warning",
  Offline: "bg-muted text-muted-foreground",
};

export const statusDot: Record<Employee["status"], string> = {
  Online: "bg-success",
  Away: "bg-warning",
  Offline: "bg-muted-foreground",
};

export const departments: Employee["department"][] = ["Sales", "Success", "Marketing", "Ops"];
