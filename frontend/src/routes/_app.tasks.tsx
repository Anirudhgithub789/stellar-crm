import { createFileRoute } from "@tanstack/react-router";
import { SkeletonRows, SkeletonCards } from "@/components/app/Skeletons";
import { useAuth } from "@/context/AuthContext";
import { useEffect, useMemo, useState } from "react";
import { tasksService } from "@/services/crm";
import { apiError } from "@/services/api";
import { useEmployeeOptions, type Option } from "@/hooks/use-crm-options";
import { matchOption, formatDate, localISODate } from "@/lib/normalize";
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  User,
  Calendar as CalIcon,
  Link2,
  CheckCircle2,
  Circle,
  Clock,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  taskStatuses,
  taskPriorities,
  priorityTone,
  priorityBar,
  type Task,
  type TaskStatus,
  type TaskPriority,
} from "@/data/tasks";

/** A task plus the id of the employee it is assigned to. */
type TaskRow = Task & { assignedToId: string };

/** The backend stores task statuses as TODO / IN_PROGRESS / COMPLETED. */
const statusToApi: Record<TaskStatus, string> = {
  Todo: "TODO",
  "In Progress": "IN_PROGRESS",
  Completed: "COMPLETED",
};

/** The signed-in user if they are in the list, otherwise the first person. */
const defaultOwner = (list: { id: string }[], meId?: string) =>
  (list.find((e) => e.id === meId) ?? list[0])?.id ?? "";

export const Route = createFileRoute("/_app/tasks")({
  head: () => ({ meta: [{ title: "Tasks — PulseCRM" }] }),
  component: TasksPage,
});

const columnAccent: Record<TaskStatus, string> = {
  Todo: "from-muted/70 to-muted/70",
  "In Progress": "from-muted/70 to-muted/70",
  Completed: "from-muted/70 to-muted/70",
};
const columnIcon: Record<TaskStatus, React.ReactNode> = {
  Todo: <Circle className="h-4 w-4 text-primary" />,
  "In Progress": <Clock className="h-4 w-4 text-warning" />,
  Completed: <CheckCircle2 className="h-4 w-4 text-success" />,
};

const empty = (): Omit<TaskRow, "id"> => ({
  title: "",
  description: "",
  status: "Todo",
  priority: "Medium",
  assignedTo: "",
  assignedToId: "",
  dueDate: localISODate(),
  relatedTo: "",
});

function TasksPage() {
  const [rows, setRows] = useState<TaskRow[]>([]);
  const [loading, setLoading] = useState(true);
  const { options: employees } = useEmployeeOptions();
  const { user } = useAuth();

  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<TaskRow | null>(null);
  const [viewing, setViewing] = useState<TaskRow | null>(null);
  const [deleting, setDeleting] = useState<TaskRow | null>(null);
  const [form, setForm] = useState<Omit<TaskRow, "id">>(empty());

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    try {
      const response = await tasksService.list();
      const tasks: TaskRow[] = response.data.map((t: any) => ({
        id: String(t.id),
        title: t.title ?? "",
        description: t.description ?? "",
        status: matchOption(t.status, taskStatuses, "Todo", { "To Do": "Todo", Done: "Completed" }),
        priority: matchOption(t.priority, taskPriorities, "Medium"),
        assignedTo: t.assignedEmployee?.fullName ?? "",
        assignedToId: t.assignedEmployee ? String(t.assignedEmployee.id) : "",
        dueDate: t.dueDate ?? "",
        relatedTo: t.relatedTo ?? "",
      }));
      setRows(tasks);
    } catch (error) {
      console.error(error);
      toast.error(apiError(error, "Failed to load tasks"));
    } finally {
      setLoading(false);
    }
  };

  const grouped = useMemo(() => {
    const map: Record<TaskStatus, TaskRow[]> = { Todo: [], "In Progress": [], Completed: [] };
    rows.forEach((t) => map[t.status].push(t));
    return map;
  }, [rows]);

  const openAdd = (statusOverride?: TaskStatus) => {
    setForm({
      ...empty(),
      status: statusOverride ?? "Todo",
      assignedToId: defaultOwner(employees, user?.id),
    });
    setAddOpen(true);
  };
  const openEdit = (t: TaskRow) => {
    setEditing(t);
    const { id: _id, ...rest } = t;
    setForm(rest);
  };

  const toPayload = (t: Omit<TaskRow, "id">, status: TaskStatus = t.status) => ({
    title: t.title.trim(),
    description: t.description?.trim() || null,
    dueDate: t.dueDate,
    priority: t.priority.toUpperCase(),
    status: statusToApi[status],
    relatedTo: t.relatedTo?.trim() || null,
    assignedEmployee: { id: Number(t.assignedToId) },
  });

  const validate = () => {
    if (!form.title.trim()) return "Task title is required";
    if (!form.assignedToId) return "Please choose who the task is assigned to";
    if (!form.dueDate) return "Due date is required";
    return null;
  };

  const saveNew = async () => {
    const problem = validate();
    if (problem) return toast.error(problem);
    try {
      await tasksService.create(toPayload(form));
      await loadTasks();
      setAddOpen(false);
      toast.success("Task added");
    } catch (error) {
      console.error(error);
      toast.error(apiError(error, "Failed to create task"));
    }
  };

  const saveEdit = async () => {
    if (!editing) return;
    const problem = validate();
    if (problem) return toast.error(problem);
    try {
      await tasksService.update(editing.id, toPayload(form));
      await loadTasks();
      setEditing(null);
      toast.success("Task updated");
    } catch (error) {
      console.error(error);
      toast.error(apiError(error, "Failed to update task"));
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
      toast.error(apiError(error, "Failed to remove task"));
    }
  };

  // Drag & drop
  const [dragging, setDragging] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<TaskStatus | null>(null);
  const onDrop = async (status: TaskStatus) => {
    const id = dragging;
    setDragging(null);
    setDragOver(null);
    if (!id) return;
    const task = rows.find((t) => t.id === id);
    if (!task || task.status === status) return;
    // Move the card right away, then save; put it back if saving fails.
    setRows((current) => current.map((row) => (row.id === id ? { ...row, status } : row)));
    try {
      const { id: _id, ...rest } = task;
      await tasksService.update(id, toPayload(rest, status));
      toast.success(`Moved to ${status}`);
    } catch (error) {
      console.error(error);
      setRows((current) =>
        current.map((row) => (row.id === id ? { ...row, status: task.status } : row)),
      );
      toast.error(apiError(error, "Failed to update task status"));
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
          <Button
            size="sm"
            onClick={() => openAdd()}
            className="bg-primary text-primary-foreground"
          >
            <Plus className="mr-2 h-4 w-4" /> New Task
          </Button>
        }
      />

      <Card className="mb-5">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Completion</p>
            <p className="font-display text-2xl font-medium">
              {done}
              <span className="text-muted-foreground"> / {total}</span>{" "}
              <span className="ml-2 text-sm font-semibold text-success">{pct}%</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {taskPriorities.map((p) => (
              <Badge key={p} className={cn("border", priorityTone[p])}>
                {rows.filter((t) => t.priority === p).length} {p}
              </Badge>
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
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(status);
              }}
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
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => openAdd(status)}
                  title={`Add to ${status}`}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>

              <div className="flex flex-1 flex-col gap-2">
                {loading && <SkeletonCards count={2} />}
                {!loading && items.length === 0 && (
                  <p className="rounded-lg border border-dashed border-border/60 p-4 text-center text-xs text-muted-foreground">
                    Drop tasks here
                  </p>
                )}
                {items.map((t) => (
                  <div
                    key={t.id}
                    draggable
                    onDragStart={() => setDragging(t.id)}
                    onDragEnd={() => setDragging(null)}
                    className={cn(
                      "group relative cursor-grab overflow-hidden rounded-xl border border-border/60 bg-card p-3 pl-4 shadow-soft transition-[color,background-color,border-color,box-shadow,transform,opacity] hover:-translate-y-0.5 hover:shadow-glow active:cursor-grabbing",
                      dragging === t.id && "opacity-40",
                    )}
                  >
                    <span
                      className={cn("absolute inset-y-0 left-0 w-1", priorityBar[t.priority])}
                    />
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={cn(
                          "min-w-0 flex-1 text-sm font-semibold",
                          t.status === "Completed" && "text-muted-foreground line-through",
                        )}
                      >
                        {t.title}
                      </p>
                      <span
                        className={cn(
                          "shrink-0 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold",
                          priorityTone[t.priority],
                        )}
                      >
                        {t.priority}
                      </span>
                    </div>
                    {t.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                        {t.description}
                      </p>
                    )}
                    <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <User className="h-3 w-3" /> {t.assignedTo}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <CalIcon className="h-3 w-3" /> {formatDate(t.dueDate)}
                      </span>
                    </div>
                    <div className="mt-2 flex justify-end gap-1 text-muted-foreground hover-reveal">
                      <button
                        aria-label="View"
                        onClick={() => setViewing(t)}
                        className="grid h-9 w-9 place-items-center rounded-md hover:bg-muted hover:text-foreground sm:h-8 sm:w-8"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      <button
                        aria-label="Edit"
                        onClick={() => openEdit(t)}
                        className="grid h-9 w-9 place-items-center rounded-md hover:bg-muted hover:text-foreground sm:h-8 sm:w-8"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        aria-label="Delete"
                        onClick={() => setDeleting(t)}
                        className="grid h-9 w-9 place-items-center rounded-md text-destructive hover:bg-destructive/10 sm:h-8 sm:w-8"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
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
        description={editing ? `${editing.title} · Task #${editing.id}` : undefined}
        form={form}
        setForm={setForm}
        onSubmit={saveEdit}
        submitLabel="Save Changes"
        employees={employees}
      />

      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing?.title ?? "Task"}
        description={viewing ? `Task #${viewing.id}` : undefined}
      >
        {viewing && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <span
                className={cn(
                  "rounded-full border px-2.5 py-1 text-xs font-medium",
                  priorityTone[viewing.priority],
                )}
              >
                {viewing.priority} priority
              </span>
              <Badge variant="secondary">{viewing.status}</Badge>
              <Badge variant="secondary">Due {formatDate(viewing.dueDate)}</Badge>
            </div>
            {viewing.description && (
              <div className="rounded-lg border border-border/60 bg-muted/30 p-3">
                <p className="text-xs font-medium uppercase text-muted-foreground">Description</p>
                <p className="mt-1 text-sm">{viewing.description}</p>
              </div>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field
                label="Assigned to"
                icon={<User className="h-4 w-4" />}
                value={viewing.assignedTo}
              />
              <Field
                label="Due date"
                icon={<CalIcon className="h-4 w-4" />}
                value={formatDate(viewing.dueDate)}
              />
              {viewing.relatedTo && (
                <Field
                  label="Related to"
                  icon={<Link2 className="h-4 w-4" />}
                  value={viewing.relatedTo}
                />
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  const t = viewing;
                  setViewing(null);
                  openEdit(t);
                }}
              >
                <Pencil className="mr-2 h-4 w-4" /> Edit
              </Button>
              <Button
                onClick={() => setViewing(null)}
                className="bg-primary text-primary-foreground"
              >
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Delete task?"
        description={deleting?.title}
        size="sm"
      >
        <p className="text-sm text-muted-foreground">This will permanently remove the task.</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleting(null)}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={confirmDelete}>
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function Field({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border/60 bg-card p-3">
      <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        {icon} {label}
      </p>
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
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  form: Omit<TaskRow, "id">;
  setForm: (v: Omit<TaskRow, "id">) => void;
  onSubmit: () => void;
  submitLabel: string;
  employees: Option[];
}) {
  const set = <K extends keyof Omit<TaskRow, "id">>(k: K, v: Omit<TaskRow, "id">[K]) =>
    setForm({ ...form, [k]: v });
  return (
    <Modal open={open} onClose={onClose} title={title} description={description} size="lg">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor="tasks-title">Title *</Label>
          <Input
            id="tasks-title"
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="e.g. Send Q3 proposal"
          />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="tasks-description">Description</Label>
          <Textarea
            id="tasks-description"
            rows={3}
            value={form.description ?? ""}
            onChange={(e) => set("description", e.target.value)}
          />
        </div>
        <div>
          <Label>Status</Label>
          <Select value={form.status} onValueChange={(v) => set("status", v as TaskStatus)}>
            <SelectTrigger aria-label="Status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {taskStatuses.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Priority</Label>
          <Select value={form.priority} onValueChange={(v) => set("priority", v as TaskPriority)}>
            <SelectTrigger aria-label="Priority">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {taskPriorities.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Assigned to *</Label>
          <Select value={form.assignedToId} onValueChange={(v) => set("assignedToId", v)}>
            <SelectTrigger aria-label="Assigned to">
              <SelectValue placeholder="Choose an employee" />
            </SelectTrigger>
            <SelectContent>
              {employees.map((e) => (
                <SelectItem key={e.id} value={e.id}>
                  {e.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="tasks-due-date">Due date *</Label>
          <Input
            id="tasks-due-date"
            type="date"
            value={form.dueDate}
            onChange={(e) => set("dueDate", e.target.value)}
          />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="tasks-related-to-optional">Related to (optional)</Label>
          <Input
            id="tasks-related-to-optional"
            value={form.relatedTo ?? ""}
            onChange={(e) => set("relatedTo", e.target.value)}
            placeholder="Customer, deal, or project"
          />
        </div>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={onSubmit} className="bg-primary text-primary-foreground">
          {submitLabel}
        </Button>
      </div>
    </Modal>
  );
}
