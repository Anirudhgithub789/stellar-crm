import { createFileRoute } from "@tanstack/react-router";
import { Magnetic } from "@/components/app/motion";
import { SkeletonRows, SkeletonCards } from "@/components/app/Skeletons";
import { EmptyState as Empty } from "@/components/app/Illustrations";
import { useEffect, useMemo, useState } from "react";
import { leadsService } from "@/services/crm";
import { apiError } from "@/services/api";
import { useEmployeeOptions, type Option } from "@/hooks/use-crm-options";
import { matchOption, formatMoney } from "@/lib/normalize";
import {
  Plus,
  Search,
  LayoutGrid,
  Table as TableIcon,
  Eye,
  Pencil,
  Trash2,
  Phone,
  Mail,
  Flame,
  ArrowUpDown,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { Modal } from "@/components/app/Modal";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  leadStatuses,
  leadPriorities,
  leadSources,
  type Lead,
  type LeadStatus,
} from "@/data/leads";

const NONE = "none";
type LeadRow = Lead & { assignedToId: string };

export const Route = createFileRoute("/_app/leads")({
  head: () => ({ meta: [{ title: "Leads — PulseCRM" }] }),
  component: LeadsPage,
});

const priorityTone: Record<Lead["priority"], string> = {
  High: "bg-destructive/15 text-destructive",
  Medium: "bg-warning/20 text-warning",
  Low: "bg-primary/15 text-primary",
};

const statusTone: Record<LeadStatus, string> = {
  New: "bg-primary/15 text-primary",
  Contacted: "bg-chart-2/15 text-chart-2",
  Qualified: "bg-chart-3/15 text-chart-3",
  "Proposal Sent": "bg-warning/20 text-warning",
  Won: "bg-success/15 text-success",
  Lost: "bg-destructive/15 text-destructive",
};

// Written out in full so Tailwind generates every class.
const statusDot: Record<LeadStatus, string> = {
  New: "bg-primary",
  Contacted: "bg-chart-2",
  Qualified: "bg-chart-3",
  "Proposal Sent": "bg-warning",
  Won: "bg-success",
  Lost: "bg-destructive",
};

const emptyLead = (): Omit<LeadRow, "id"> => ({
  name: "",
  company: "",
  source: "Website",
  priority: "Medium",
  status: "New",
  assignedTo: "",
  assignedToId: NONE,
  phone: "",
  email: "",
  value: 0,
});

function LeadsPage() {
  const { options: employees } = useEmployeeOptions();
  const [rows, setRows] = useState<LeadRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"table" | "kanban">("kanban");
  const [query, setQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");

  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<LeadRow | null>(null);
  const [viewing, setViewing] = useState<LeadRow | null>(null);
  const [deleting, setDeleting] = useState<LeadRow | null>(null);
  const [form, setForm] = useState<Omit<LeadRow, "id">>(emptyLead());
  useEffect(() => {
    loadLeads();
  }, []);

  const loadLeads = async () => {
    try {
      const response = await leadsService.list();

      const leads: LeadRow[] = response.data.map((l: any) => ({
        id: String(l.id),
        name: l.leadName ?? "",
        company: l.company ?? "",
        source: matchOption(l.source, leadSources, "Website"),
        priority: matchOption(l.priority, leadPriorities, "Medium"),
        status: matchOption(l.status, leadStatuses, "New", {
          Converted: "Won",
          Proposal: "Proposal Sent",
        }),
        assignedTo: l.assignedEmployee?.fullName ?? "Unassigned",
        assignedToId: l.assignedEmployee ? String(l.assignedEmployee.id) : NONE,
        phone: l.phone ?? "",
        email: l.email ?? "",
        value: Number(l.expectedRevenue ?? 0),
      }));

      setRows(leads);
    } catch (error) {
      console.error("Failed to load leads", error);
      toast.error(apiError(error, "Failed to load leads"));
    } finally {
      setLoading(false);
    }
  };

  const toPayload = (l: Omit<LeadRow, "id">, status: LeadStatus = l.status) => ({
    leadName: l.name.trim(),
    company: l.company.trim(),
    email: l.email.trim(),
    phone: l.phone.trim(),
    source: l.source,
    priority: l.priority,
    status,
    expectedRevenue: Math.max(0, Number(l.value) || 0),
    assignedEmployee:
      l.assignedToId && l.assignedToId !== NONE ? { id: Number(l.assignedToId) } : null,
  });

  const validate = () => {
    if (!form.name.trim()) return "Lead name is required";
    if (!form.company.trim()) return "Company is required";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return "Enter a valid email";
    if (!form.phone.trim()) return "Phone is required";
    return null;
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (priorityFilter !== "all" && r.priority !== priorityFilter) return false;
      if (!q) return true;
      return [r.name, r.company, r.email, r.assignedTo].join(" ").toLowerCase().includes(q);
    });
  }, [rows, query, priorityFilter]);

  const grouped = useMemo(() => {
    const map: Record<LeadStatus, LeadRow[]> = {
      New: [],
      Contacted: [],
      Qualified: [],
      "Proposal Sent": [],
      Won: [],
      Lost: [],
    };
    filtered.forEach((l) => map[l.status].push(l));
    return map;
  }, [filtered]);

  const openAdd = () => {
    setForm(emptyLead());
    setAddOpen(true);
  };
  const openEdit = (l: LeadRow) => {
    setEditing(l);
    const { id: _id, ...rest } = l;
    setForm(rest);
  };
  const saveNew = async () => {
    const problem = validate();
    if (problem) return toast.error(problem);
    try {
      await leadsService.create(toPayload(form));
      await loadLeads();
      setAddOpen(false);
      setForm(emptyLead());
      toast.success("Lead added successfully");
    } catch (error) {
      console.error(error);
      toast.error(apiError(error, "Failed to add lead"));
    }
  };

  const saveEdit = async () => {
    if (!editing) return;
    const problem = validate();
    if (problem) return toast.error(problem);
    try {
      await leadsService.update(editing.id, toPayload(form));
      await loadLeads();
      setEditing(null);
      setForm(emptyLead());
      toast.success("Lead updated successfully");
    } catch (error) {
      console.error(error);
      toast.error(apiError(error, "Failed to update lead"));
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await leadsService.remove(deleting.id);
      await loadLeads();
      setDeleting(null);
      toast.success("Lead deleted successfully");
    } catch (error) {
      console.error(error);
      toast.error(apiError(error, "Failed to delete lead"));
    }
  };

  // Drag & drop
  const [dragging, setDragging] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<LeadStatus | null>(null);
  const onDrop = async (status: LeadStatus) => {
    const id = dragging;
    setDragging(null);
    setDragOver(null);
    if (!id) return;
    const lead = rows.find((l) => l.id === id);
    if (!lead || lead.status === status) return;
    // Move the card right away, then save; put it back if saving fails.
    setRows((current) => current.map((row) => (row.id === id ? { ...row, status } : row)));
    try {
      const { id: _id, ...rest } = lead;
      await leadsService.update(id, toPayload(rest, status));
      toast.success(`Moved to ${status}`);
    } catch (error) {
      console.error(error);
      setRows((current) =>
        current.map((row) => (row.id === id ? { ...row, status: lead.status } : row)),
      );
      toast.error(apiError(error, "Failed to move lead"));
    }
  };

  return (
    <div>
      <PageHeader
        title="Leads"
        description="Track and move leads through your pipeline."
        actions={
          <>
            <div
              role="group"
              aria-label="Board view"
              className="flex rounded-md border border-border bg-muted p-0.5"
            >
              {(
                [
                  ["kanban", "Kanban", LayoutGrid],
                  ["table", "Table", TableIcon],
                ] as const
              ).map(([key, label, Icon]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={view === key}
                  onClick={() => setView(key)}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-[6px] px-3 text-xs font-medium transition-colors",
                    view === key
                      ? "bg-card text-foreground shadow-soft"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="h-4 w-4" /> {label}
                </button>
              ))}
            </div>
            <Magnetic>
              <Button size="sm" onClick={openAdd} className="bg-primary text-primary-foreground">
                <Plus className="mr-2 h-4 w-4" /> Add Lead
              </Button>
            </Magnetic>
          </>
        }
      />

      {/* Toolbar */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search leads"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search leads by name, company, email…"
            className="h-10 pl-10"
          />
        </div>
        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger aria-label="Filter by priority" className="h-10 w-[160px]">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All priorities</SelectItem>
            {leadPriorities.map((p) => (
              <SelectItem key={p} value={p}>
                {p}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {view === "kanban" ? (
        <div className="grid grid-cols-1 gap-4 sm:-mx-8 sm:flex sm:snap-x sm:overflow-x-auto sm:px-8 sm:pb-3">
          {leadStatuses.map((status) => {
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
                  "flex min-h-[240px] flex-col rounded-xl border border-border bg-muted/50 p-3 transition-colors sm:w-[264px] sm:shrink-0 sm:snap-start",
                  dragOver === status && "border-primary bg-primary/5",
                )}
              >
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${statusDot[status]}`} />
                    <p className="text-sm font-semibold">{status}</p>
                  </div>
                  <Badge variant="secondary">{items.length}</Badge>
                </div>
                <div className="flex flex-1 flex-col gap-2">
                  {loading && <SkeletonCards count={2} />}
                  {!loading && items.length === 0 && (
                    <p className="rounded-lg border border-dashed border-border/60 p-3 text-center text-xs text-muted-foreground">
                      Drop leads here
                    </p>
                  )}
                  {items.map((l) => (
                    <div
                      key={l.id}
                      draggable
                      onDragStart={() => setDragging(l.id)}
                      onDragEnd={() => setDragging(null)}
                      className={cn(
                        "group cursor-grab rounded-xl border border-border/60 bg-card p-3 shadow-soft transition-[color,background-color,border-color,box-shadow,transform,opacity] hover:-translate-y-0.5 hover:shadow-glow active:cursor-grabbing",
                        dragging === l.id && "opacity-40",
                      )}
                    >
                      <div className="flex items-start gap-2">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="bg-primary text-[10px] font-semibold text-primary-foreground">
                            {l.name
                              .split(" ")
                              .map((s) => s[0])
                              .join("")}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">{l.name}</p>
                          <p className="truncate text-xs text-muted-foreground">{l.company}</p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${priorityTone[l.priority]}`}
                        >
                          {l.priority === "High" && <Flame className="inline h-3 w-3" />}{" "}
                          {l.priority}
                        </span>
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="text-xs font-semibold text-primary">
                          {formatMoney(l.value)}
                        </span>{" "}
                        <div className="flex gap-1 text-muted-foreground hover-reveal">
                          <button
                            aria-label="View"
                            onClick={() => setViewing(l)}
                            className="grid h-9 w-9 place-items-center rounded-md hover:bg-muted hover:text-foreground sm:h-8 sm:w-8"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            aria-label="Edit"
                            onClick={() => openEdit(l)}
                            className="grid h-9 w-9 place-items-center rounded-md hover:bg-muted hover:text-foreground sm:h-8 sm:w-8"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            aria-label="Delete"
                            onClick={() => setDeleting(l)}
                            className="grid h-9 w-9 place-items-center rounded-md text-destructive hover:bg-destructive/10 sm:h-8 sm:w-8"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="p-4 sm:p-6">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Lead</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead className="hidden md:table-cell">Source</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden xl:table-cell">Owner</TableHead>
                    <TableHead className="hidden xl:table-cell">Contact</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading && <SkeletonRows />}
                  {!loading && filtered.length === 0 && (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={8}>
                        <Empty
                          kind="leads"
                          title="No leads match"
                          description="Try a different search or clear the filters."
                        />
                      </TableCell>
                    </TableRow>
                  )}
                  {filtered.map((l) => (
                    <TableRow key={l.id} className="hover:bg-muted/40">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9">
                            <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">
                              {l.name
                                .split(" ")
                                .map((s) => s[0])
                                .join("")}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{l.name}</p>
                            <p className="truncate text-xs text-muted-foreground">
                              {formatMoney(l.value)}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{l.company}</TableCell>
                      <TableCell className="hidden md:table-cell">
                        <Badge variant="secondary">{l.source}</Badge>
                      </TableCell>
                      <TableCell>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${priorityTone[l.priority]}`}
                        >
                          {l.priority}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusTone[l.status]}`}
                        >
                          {l.status}
                        </span>
                      </TableCell>
                      <TableCell className="hidden xl:table-cell">
                        <Badge variant="secondary">{l.assignedTo}</Badge>
                      </TableCell>
                      <TableCell className="hidden xl:table-cell">
                        <div className="text-xs text-muted-foreground">
                          <p className="flex items-center gap-1">
                            <Mail className="h-3 w-3" /> {l.email}
                          </p>
                          <p className="flex items-center gap-1">
                            <Phone className="h-3 w-3" /> {l.phone}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setViewing(l)}
                            title="View"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEdit(l)}
                            title="Edit"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setDeleting(l)}
                            title="Delete"
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Add / Edit */}
      <LeadFormModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Lead"
        description="Capture a new lead in your pipeline."
        form={form}
        setForm={setForm}
        onSubmit={saveNew}
        employees={employees}
        submitLabel="Add Lead"
      />
      <LeadFormModal
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Edit Lead"
        description={editing ? `${editing.name} · Lead #${editing.id}` : undefined}
        form={form}
        setForm={setForm}
        onSubmit={saveEdit}
        employees={employees}
        submitLabel="Save Changes"
      />

      {/* View */}
      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing?.name ?? "Lead"}
        description={viewing?.company}
      >
        {viewing && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusTone[viewing.status]}`}
              >
                {viewing.status}
              </span>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-medium ${priorityTone[viewing.priority]}`}
              >
                {viewing.priority} priority
              </span>
              <Badge variant="secondary">{viewing.source}</Badge>
              <Badge variant="secondary">Owner · {viewing.assignedTo}</Badge>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <InfoBlock label="Email" value={viewing.email} icon={<Mail className="h-4 w-4" />} />
              <InfoBlock label="Phone" value={viewing.phone} icon={<Phone className="h-4 w-4" />} />
              <InfoBlock
                label="Deal value"
                value={formatMoney(viewing.value)}
                icon={<Flame className="h-4 w-4" />}
              />
              <InfoBlock
                label="Lead ID"
                value={viewing.id}
                icon={<span className="text-xs">#</span>}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  const l = viewing;
                  setViewing(null);
                  openEdit(l);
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

      {/* Delete */}
      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Delete lead?"
        description={deleting?.name}
        size="sm"
      >
        <p className="text-sm text-muted-foreground">
          This lead will be removed from your pipeline permanently.
        </p>
        <div className="mt-6 flex justify-end gap-2">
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

function InfoBlock({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border/60 bg-muted/30 p-3">
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        {icon} {label}
      </p>
      <p className="mt-1 truncate text-sm font-semibold">{value}</p>
    </div>
  );
}

function LeadFormModal({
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
  employees: Option[];
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  form: Omit<LeadRow, "id">;
  setForm: React.Dispatch<React.SetStateAction<Omit<LeadRow, "id">>>;
  onSubmit: () => void;
  submitLabel: string;
}) {
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  return (
    <Modal open={open} onClose={onClose} title={title} description={description} size="lg">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
      >
        <div className="space-y-1.5">
          <Label htmlFor="leads-lead-name">Lead name *</Label>
          <Input
            id="leads-lead-name"
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="leads-company">Company *</Label>
          <Input
            id="leads-company"
            value={form.company}
            onChange={(e) => set("company", e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="leads-email">Email *</Label>
          <Input
            id="leads-email"
            type="email"
            value={form.email}
            onChange={(e) => set("email", e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="leads-phone">Phone *</Label>
          <Input
            id="leads-phone"
            value={form.phone}
            onChange={(e) => set("phone", e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label>Source</Label>
          <Select value={form.source} onValueChange={(v) => set("source", v as Lead["source"])}>
            <SelectTrigger aria-label="Source">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {leadSources.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Priority</Label>
          <Select
            value={form.priority}
            onValueChange={(v) => set("priority", v as Lead["priority"])}
          >
            <SelectTrigger aria-label="Priority">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {leadPriorities.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Status</Label>
          <Select value={form.status} onValueChange={(v) => set("status", v as LeadStatus)}>
            <SelectTrigger aria-label="Status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {leadStatuses.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Assigned employee</Label>
          <Select value={form.assignedToId} onValueChange={(v) => set("assignedToId", v)}>
            <SelectTrigger aria-label="Assigned employee">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>Unassigned</SelectItem>
              {employees.map((e) => (
                <SelectItem key={e.id} value={e.id}>
                  {e.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="leads-estimated-deal-value">Estimated deal value</Label>
          <Input
            id="leads-estimated-deal-value"
            type="number"
            min={0}
            value={form.value}
            onChange={(e) => set("value", Number(e.target.value) || 0)}
          />
        </div>
        <div className="mt-2 flex justify-end gap-2 sm:col-span-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" className="bg-primary text-primary-foreground">
            {submitLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
