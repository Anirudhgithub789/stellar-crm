import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { tasksService, employeesService } from "@/services/crm";
import {
  Plus, Pencil, Trash2, Eye, User, Calendar as CalIcon, Link2, CheckCircle2, Circle, Clock,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { Modal } from "@/components/app/Modal";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  seedTasks, taskStatuses, taskPriorities, priorityTone, priorityBar,
  type Task, type TaskStatus, type TaskPriority,
} from "@/data/tasks";


export const Route = createFileRoute("/_app/tasks")({
  head: () => ({ meta: [{ title: "Tasks — PulseCRM" }] }),
  component: TasksPage,
});

const columnAccent: Record<TaskStatus, string> = {
  Todo: "from-primary/20 to-primary/5",
  "In Progress": "from-warning/20 to-warning/5",
  Completed: "from-success/20 to-success/5",
};
const columnIcon: Record<TaskStatus, React.ReactNode> = {
  Todo: <Circle className="h-4 w-4 text-primary" />,
  "In Progress": <Clock className="h-4 w-4 text-warning" />,
  Completed: <CheckCircle2 className="h-4 w-4 text-success" />,
};

const empty = (): Omit<Task, "id"> => ({
  title: "",
  description: "",
  status: "Todo",
  priority: "Medium",
  assignedTo: "",
  dueDate: new Date().toISOString().slice(0, 10),
  relatedTo: "",
});

function TasksPage() {
  const [rows, setRows] = useState<Task[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);

  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [viewing, setViewing] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);
  const [form, setForm] = useState<Omit<Task, "id">>(empty());
  useEffect(() => {
  loadTasks();
  loadEmployees();
}, []);

const loadTasks = async () => {
  try {
    const response = await tasksService.list();

    const tasks: Task[] = response.data.map((t: any) => ({
      id: String(t.id),
      title: t.title,
      description: t.description ?? "",
      status:
        t.status === "IN_PROGRESS"
          ? "In Progress"
          : t.status === "COMPLETED"
            ? "Completed"
            : "Todo",
      priority:
        t.priority.charAt(0) + t.priority.slice(1).toLowerCase(),
      assignedTo: t.assignedEmployee?.fullName ?? "",
      dueDate: t.dueDate,
      relatedTo: "",
    }));

    setRows(tasks);
  } catch (error) {
    console.error(error);
    toast.error("Failed to load tasks");
  }
};
const loadEmployees = async () => {
  try {
    const response = await employeesService.list();

    setEmployees(
      response.data.map((e: any) => ({
        id: String(e.id),
        fullName: e.fullName,
      }))
    );
  } catch (error) {
    console.error(error);
    toast.error("Failed to load employees");
  }
};

  const grouped = useMemo(() => {
    const map: Record<TaskStatus, Task[]> = { Todo: [], "In Progress": [], Completed: [] };
    rows.forEach((t) => map[t.status].push(t));
    return map;
  }, [rows]);

  const openAdd = (statusOverride?: TaskStatus) => { setForm({ ...empty(), status: statusOverride ?? "Todo" }); setAddOpen(true); };
  const openEdit = (t: Task) => { setEditing(t); const { id: _id, ...rest } = t; setForm(rest); };
  const saveNew = async () => {
  if (!form.title.trim()) {
    toast.error("Task title is required");
    return;
  }

  try {
    const employee = employees.find(
      (e) => e.fullName === form.assignedTo
    );

    if (!employee) {
      toast.error("Please select an employee");
      return;
    }

    const payload = {
      title: form.title,
      description: form.description,
      dueDate: form.dueDate,
      priority: form.priority.toUpperCase(),
      status:
        form.status === "In Progress"
          ? "IN_PROGRESS"
          : form.status === "Completed"
            ? "COMPLETED"
            : "TODO",
      assignedEmployee: {
        id: employee.id,
      },
    };

    await tasksService.create(payload);

    await loadTasks();

    setAddOpen(false);
    toast.success("Task added");
  } catch (error) {
    console.error(error);
    toast.error("Failed to create task");
  }
};
  const saveEdit = async () => {
  if (!editing) return;

  try {
    const employee = employees.find(
      (e) => e.fullName === form.assignedTo
    );

    if (!employee) {
      toast.error("Please select an employee");
      return;
    }

    const payload = {
      title: form.title,
      description: form.description,
      dueDate: form.dueDate,
      priority: form.priority.toUpperCase(),
      status:
        form.status === "In Progress"
          ? "IN_PROGRESS"
          : form.status === "Completed"
            ? "COMPLETED"
            : "TODO",
      assignedEmployee: {
        id: employee.id,
      },
    };

    await tasksService.update(editing.id, payload);

    await loadTasks();

    setEditing(null);
    toast.success("Task updated");
  } catch (error) {
    console.error(error);
    toast.error("Failed to update task");
  }
};
  const confirmDelete = async () => {
  if (!deleting) return;

  try {
    await tasksService.remove(deleting.id);

    await loadTasks();

    setDeleting(null);
    toast.success("Task removed");
  } catch (error) {
    console.error(error);
    toast.error("Failed to remove task");
  }
};

  // Drag & drop
  const [dragging, setDragging] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<TaskStatus | null>(null);
  const onDrop = async (status: TaskStatus) => {
  if (!dragging) return;

  const task = rows.find((t) => t.id === dragging);

  if (!task) return;

  try {
    const employee = employees.find(
      (e) => e.fullName === task.assignedTo
    );

    if (!employee) {
      toast.error("Employee not found");
      return;
    }

    const payload = {
      title: task.title,
      description: task.description,
      dueDate: task.dueDate,
      priority: task.priority.toUpperCase(),
      status:
        status === "In Progress"
          ? "IN_PROGRESS"
          : status === "Completed"
            ? "COMPLETED"
            : "TODO",
      assignedEmployee: {
        id: employee.id,
      },
    };

    await tasksService.update(task.id, payload);

    await loadTasks();

    toast.success(`Moved to ${status}`);
  } catch (error) {
    console.error(error);
    toast.error("Failed to update task status");
  } finally {
    setDragging(null);
    setDragOver(null);
  }
};

  const total = rows.length;
  const done = grouped.Completed.length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  return (
    <div>
      <PageHeader
        title="Tasks"
        description="Stay on top of every follow-up."
        actions={
          <Button size="sm" onClick={() => openAdd()} className="bg-gradient-primary text-primary-foreground">
            <Plus className="mr-2 h-4 w-4" /> New Task
          </Button>
        }
      />

      <Card className="mb-5 shadow-soft">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Completion</p>
            <p className="font-display text-2xl font-bold">{done}<span className="text-muted-foreground"> / {total}</span> <span className="ml-2 text-sm font-semibold text-success">{pct}%</span></p>
          </div>
          <div className="flex flex-wrap gap-2">
            {taskPriorities.map((p) => (
              <Badge key={p} className={cn("border", priorityTone[p])}>{rows.filter((t) => t.priority === p).length} {p}</Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {taskStatuses.map((status) => {
          const items = grouped[status];
          return (
            <div
              key={status}
              onDragOver={(e) => { e.preventDefault(); setDragOver(status); }}
              onDragLeave={() => setDragOver((s) => (s === status ? null : s))}
              onDrop={() => onDrop(status)}
              className={cn(
                "flex min-h-[300px] flex-col rounded-2xl border border-border/60 bg-gradient-to-b p-3 transition-colors",
                columnAccent[status],
                dragOver === status && "border-primary ring-2 ring-primary/30",
              )}
            >
              <div className="mb-3 flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  {columnIcon[status]}
                  <p className="text-sm font-semibold">{status}</p>
                  <Badge variant="secondary">{items.length}</Badge>
                </div>
                <Button variant="ghost" size="icon" onClick={() => openAdd(status)} title={`Add to ${status}`}><Plus className="h-4 w-4" /></Button>
              </div>

              <div className="flex flex-1 flex-col gap-2">
                {items.length === 0 && (
                  <p className="rounded-lg border border-dashed border-border/60 p-4 text-center text-xs text-muted-foreground">Drop tasks here</p>
                )}
                {items.map((t) => (
                  <div
                    key={t.id}
                    draggable
                    onDragStart={() => setDragging(t.id)}
                    onDragEnd={() => setDragging(null)}
                    className={cn(
                      "group relative cursor-grab overflow-hidden rounded-xl border border-border/60 bg-card p-3 pl-4 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-glow active:cursor-grabbing",
                      dragging === t.id && "opacity-40",
                    )}
                  >
                    <span className={cn("absolute inset-y-0 left-0 w-1", priorityBar[t.priority])} />
                    <div className="flex items-start justify-between gap-2">
                      <p className={cn("min-w-0 flex-1 text-sm font-semibold", t.status === "Completed" && "text-muted-foreground line-through")}>{t.title}</p>
                      <span className={cn("shrink-0 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold", priorityTone[t.priority])}>{t.priority}</span>
                    </div>
                    {t.description && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{t.description}</p>}
                    <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1"><User className="h-3 w-3" /> {t.assignedTo}</span>
                      <span className="inline-flex items-center gap-1"><CalIcon className="h-3 w-3" /> {t.dueDate}</span>
                    </div>
                    <div className="mt-2 flex justify-end gap-1 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
                      <button aria-label="View" onClick={() => setViewing(t)} className="rounded p-1 hover:bg-muted"><Eye className="h-3.5 w-3.5" /></button>
                      <button aria-label="Edit" onClick={() => openEdit(t)} className="rounded p-1 hover:bg-muted"><Pencil className="h-3.5 w-3.5" /></button>
                      <button aria-label="Delete" onClick={() => setDeleting(t)} className="rounded p-1 text-destructive hover:bg-destructive/10"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

<TaskFormModal
  open={addOpen}
  onClose={() => setAddOpen(false)}
  title="New Task"
  form={form}
  setForm={setForm}
  onSubmit={saveNew}
  submitLabel="Add Task"
  employees={employees}
/>
<TaskFormModal
  open={!!editing}
  onClose={() => setEditing(null)}
  title="Edit Task"
  description={editing?.id}
  form={form}
  setForm={setForm}
  onSubmit={saveEdit}
  submitLabel="Save Changes"
  employees={employees}
/>

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing?.title ?? "Task"} description={viewing?.id}>
        {viewing && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <span className={cn("rounded-full border px-2.5 py-1 text-xs font-medium", priorityTone[viewing.priority])}>{viewing.priority} priority</span>
              <Badge variant="secondary">{viewing.status}</Badge>
              <Badge variant="secondary">Due {viewing.dueDate}</Badge>
            </div>
            {viewing.description && (
              <div className="rounded-lg border border-border/60 bg-muted/30 p-3">
                <p className="text-xs font-medium uppercase text-muted-foreground">Description</p>
                <p className="mt-1 text-sm">{viewing.description}</p>
              </div>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Assigned to" icon={<User className="h-4 w-4" />} value={viewing.assignedTo} />
              <Field label="Due date" icon={<CalIcon className="h-4 w-4" />} value={viewing.dueDate} />
              {viewing.relatedTo && <Field label="Related to" icon={<Link2 className="h-4 w-4" />} value={viewing.relatedTo} />}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => { const t = viewing; setViewing(null); openEdit(t); }}><Pencil className="mr-2 h-4 w-4" /> Edit</Button>
              <Button onClick={() => setViewing(null)} className="bg-gradient-primary text-primary-foreground">Close</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!deleting} onClose={() => setDeleting(null)} title="Delete task?" description={deleting?.title} size="sm">
        <p className="text-sm text-muted-foreground">This will permanently remove the task.</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleting(null)}>Cancel</Button>
          <Button variant="destructive" onClick={confirmDelete}>Delete</Button>
        </div>
      </Modal>
    </div>
  );
}

function Field({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border/60 bg-card p-3">
      <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">{icon} {label}</p>
      <p className="mt-1 text-sm font-semibold">{value}</p>
    </div>
  );
}

function TaskFormModal({
  open,
  onClose,
  title,
  description,
  form,
  setForm,
  onSubmit,
  submitLabel,
  employees,
}: {
  open: boolean; onClose: () => void; title: string; description?: string;
  form: Omit<Task, "id">; setForm: (v: Omit<Task, "id">) => void;
  onSubmit: () => void;
  submitLabel: string;
  employees: any[];
}) {
  const set = <K extends keyof Omit<Task, "id">>(k: K, v: Omit<Task, "id">[K]) => setForm({ ...form, [k]: v });
  return (
    <Modal open={open} onClose={onClose} title={title} description={description} size="lg">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><Label>Title *</Label><Input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Send Q3 proposal" /></div>
        <div className="sm:col-span-2"><Label>Description</Label><Textarea rows={3} value={form.description ?? ""} onChange={(e) => set("description", e.target.value)} /></div>
        <div>
          <Label>Status</Label>
          <Select value={form.status} onValueChange={(v) => set("status", v as TaskStatus)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{taskStatuses.map((s) => (<SelectItem key={s} value={s}>{s}</SelectItem>))}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>Priority</Label>
          <Select value={form.priority} onValueChange={(v) => set("priority", v as TaskPriority)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{taskPriorities.map((p) => (<SelectItem key={p} value={p}>{p}</SelectItem>))}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>Assigned to</Label>
<Select value={form.assignedTo} onValueChange={(v) => set("assignedTo", v)}>
  <SelectTrigger><SelectValue /></SelectTrigger>
  <SelectContent>
    {employees.map((e) => (
      <SelectItem key={e.id} value={e.fullName}>
        {e.fullName}
      </SelectItem>
    ))}
  </SelectContent>
</Select>
        </div>
        <div><Label>Due date</Label><Input type="date" value={form.dueDate} onChange={(e) => set("dueDate", e.target.value)} /></div>
        <div className="sm:col-span-2"><Label>Related to (optional)</Label><Input value={form.relatedTo ?? ""} onChange={(e) => set("relatedTo", e.target.value)} placeholder="Customer, deal, or project" /></div>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button onClick={onSubmit} className="bg-gradient-primary text-primary-foreground">{submitLabel}</Button>
      </div>
    </Modal>
  );
}
