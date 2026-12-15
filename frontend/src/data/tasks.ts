export type TaskStatus = "Todo" | "In Progress" | "Completed";
export type TaskPriority = "High" | "Medium" | "Low";

export type Task = {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignedTo: string;
  dueDate: string; // ISO
  relatedTo?: string;
};

export const taskStatuses: TaskStatus[] = ["Todo", "In Progress", "Completed"];
export const taskPriorities: TaskPriority[] = ["High", "Medium", "Low"];

const today = new Date();
const iso = (o: number) => {
  const d = new Date(today);
  d.setDate(d.getDate() + o);
  return d.toISOString().slice(0, 10);
};

export const seedTasks: Task[] = [
  {
    id: "T-01",
    title: "Send Q3 proposal to Northwind",
    description: "Include multi-year pricing option.",
    status: "Todo",
    priority: "High",
    assignedTo: "Ava Chen",
    dueDate: iso(0),
    relatedTo: "Northwind Corp.",
  },
  {
    id: "T-02",
    title: "Follow-up call with Bright Labs",
    status: "Todo",
    priority: "Medium",
    assignedTo: "Liam Ortiz",
    dueDate: iso(1),
    relatedTo: "Bright Labs",
  },
  {
    id: "T-03",
    title: "Prepare Acme renewal deck",
    description: "Focus on ROI numbers from last year.",
    status: "In Progress",
    priority: "High",
    assignedTo: "Priya Shah",
    dueDate: iso(2),
    relatedTo: "Acme Ltd.",
  },
  {
    id: "T-04",
    title: "Update lead scoring model",
    status: "In Progress",
    priority: "Medium",
    assignedTo: "Zoe Martin",
    dueDate: iso(5),
  },
  {
    id: "T-05",
    title: "Onboard new SDR",
    status: "Todo",
    priority: "Low",
    assignedTo: "Zoe Martin",
    dueDate: iso(7),
  },
  {
    id: "T-06",
    title: "Review pipeline with Zoe",
    status: "Completed",
    priority: "Low",
    assignedTo: "Ava Chen",
    dueDate: iso(-1),
  },
  {
    id: "T-07",
    title: "Log Meridian discovery notes",
    status: "Completed",
    priority: "Medium",
    assignedTo: "Ava Chen",
    dueDate: iso(-2),
    relatedTo: "Meridian Co.",
  },
  {
    id: "T-08",
    title: "Kickoff email to Helios",
    status: "In Progress",
    priority: "High",
    assignedTo: "Noah Kim",
    dueDate: iso(3),
    relatedTo: "Helios Inc.",
  },
  {
    id: "T-09",
    title: "Refresh outbound sequence",
    status: "Todo",
    priority: "Medium",
    assignedTo: "Ethan Blake",
    dueDate: iso(4),
  },
];

export const priorityTone: Record<TaskPriority, string> = {
  High: "bg-destructive/15 text-destructive border-destructive/30",
  Medium: "bg-warning/20 text-warning border-warning/30",
  Low: "bg-primary/15 text-primary border-primary/30",
};

export const priorityBar: Record<TaskPriority, string> = {
  High: "bg-destructive",
  Medium: "bg-warning",
  Low: "bg-primary",
};
