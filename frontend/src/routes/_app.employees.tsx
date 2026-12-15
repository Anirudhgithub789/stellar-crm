import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { employeesService } from "@/services/crm";
import {
  Plus, Search, Mail, Phone, Eye, Pencil, Trash2, TrendingUp, Target, DollarSign, Users as UsersIcon, Calendar,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { StatCard } from "@/components/app/StatCard";
import { Modal } from "@/components/app/Modal";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  departments, attendanceTone, statusDot, type Employee, type Attendance,
} from "@/data/employees";

export const Route = createFileRoute("/_app/employees")({
  head: () => ({ meta: [{ title: "Employees — PulseCRM" }] }),
  component: EmployeesPage,
});

const empty = (): Omit<Employee, "id"> => ({
  name: "", role: "", email: "", phone: "", department: "Sales",
  status: "Offline", attendance: "Present", performance: 70,
  assignedLeads: 0, closedDeals: 0, monthlyRevenue: 0,
  joinedAt: new Date().toISOString().slice(0, 10),
});

function EmployeesPage() {
  const [rows, setRows] = useState<Employee[]>([]);
  const [query, setQuery] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");

  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [viewing, setViewing] = useState<Employee | null>(null);
  const [deleting, setDeleting] = useState<Employee | null>(null);
  const [form, setForm] = useState<Omit<Employee, "id">>(empty());
  const [password, setPassword] = useState("");
  useEffect(() => {
  loadEmployees();
}, []);

const loadEmployees = async () => {
  try {
    const response = await employeesService.list();

    const employees: Employee[] = response.data.map((user: any) => ({
      id: String(user.id),
      name: user.fullName,
      role: user.role?.roleName ?? "Employee",
      email: user.email,
      phone: user.phone,
      department: "Sales",
      status: user.active ? "Online" : "Offline",
      attendance: "Present",
      performance: 0,
      assignedLeads: 0,
      closedDeals: 0,
      monthlyRevenue: 0,
      joinedAt: user.createdAt?.slice(0, 10) ?? "",
    }));

    setRows(employees);
  } catch (error) {
    console.error(error);
    toast.error("Failed to load employees");
  }
};

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (deptFilter !== "all" && r.department !== deptFilter) return false;
      if (!q) return true;
      return [r.name, r.role, r.email].join(" ").toLowerCase().includes(q);
    });
  }, [rows, query, deptFilter]);

  const openAdd = () => {
    setForm(empty());
    setPassword("");
    setAddOpen(true);
  };
  const openEdit = (e: Employee) => { setEditing(e); const { id: _id, ...rest } = e; setForm(rest); };
  const saveNew = async () => {
  if (!form.name.trim() || !form.email.trim()) {
    return toast.error("Name and email are required");
  }

  if (!password.trim()) {
    return toast.error("Password is required");
  }

  try {
    const roleId =
      form.role.toLowerCase().includes("manager")
        ? 2
        : 3;

    await employeesService.create({
      fullName: form.name,
      email: form.email,
      password: password,
      phone: form.phone,
      role: {
        id: roleId,
      },
      active: true,
    });

    await loadEmployees();

    setPassword("");
    setAddOpen(false);

    toast.success("Employee added");
  } catch (error) {
    console.error(error);
    toast.error("Failed to add employee");
  }
};
  const saveEdit = async () => {
  if (!editing) return;

  try {
    await employeesService.update(editing.id, {
      fullName: form.name,
      email: form.email,
      phone: form.phone,
    });

    await loadEmployees();

    setEditing(null);
    toast.success("Employee updated");
  } catch (error) {
    console.error(error);
    toast.error("Failed to update employee");
  }
};
  const confirmDelete = async () => {
  if (!deleting) return;

  try {
    await employeesService.remove(deleting.id);

    await loadEmployees();

    setDeleting(null);
    toast.success("Employee removed");
  } catch (error) {
    console.error(error);
    toast.error("Failed to remove employee");
  }
};

  const totalRevenue = rows.reduce((s, r) => s + r.monthlyRevenue, 0);
  const avgPerf = Math.round(rows.reduce((s, r) => s + r.performance, 0) / (rows.length || 1));

  return (
    <div>
      <PageHeader
        title="Employees"
        description="Your revenue team, performance, and attendance."
        actions={
          <Button size="sm" onClick={openAdd} className="bg-gradient-primary text-primary-foreground">
            <Plus className="mr-2 h-4 w-4" /> Add Member
          </Button>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Team Size" value={String(rows.length)} icon={UsersIcon} tone="primary" />
        <StatCard label="Avg Performance" value={`${avgPerf}%`} icon={Target} tone="success" />
        <StatCard label="Deals Closed" value={String(rows.reduce((s, r) => s + r.closedDeals, 0))} icon={TrendingUp} tone="accent" />
        <StatCard label="Monthly Revenue" value={`$${(totalRevenue / 1000).toFixed(0)}k`} icon={DollarSign} tone="warning" />
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search team..." className="h-10 pl-10" />
        </div>
        <Select value={deptFilter} onValueChange={setDeptFilter}>
          <SelectTrigger className="h-10 w-[170px]"><SelectValue placeholder="Department" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All departments</SelectItem>
            {departments.map((d) => (<SelectItem key={d} value={d}>{d}</SelectItem>))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((e) => (
          <Card key={e.id} className="group overflow-hidden shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-glow">
            <div className="h-16 bg-gradient-primary" />
            <CardContent className="-mt-10 p-6 text-center">
              <div className="relative mx-auto w-fit">
                <Avatar className="h-20 w-20 border-4 border-background shadow-soft">
                  <AvatarFallback className="bg-gradient-primary text-lg font-bold text-primary-foreground">
                    {e.name.split(" ").map((s) => s[0]).join("")}
                  </AvatarFallback>
                </Avatar>
                <span className={`absolute bottom-1 right-1 h-4 w-4 rounded-full ring-2 ring-background ${statusDot[e.status]}`} />
              </div>
              <h3 className="mt-3 font-display text-lg font-bold">{e.name}</h3>
              <p className="text-sm text-muted-foreground">{e.role}</p>
              <div className="mt-2 flex justify-center gap-2">
                <Badge variant="secondary">{e.department}</Badge>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${attendanceTone[e.attendance]}`}>{e.attendance}</span>
              </div>

              <div className="mt-4">
                <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                  <span>Performance</span><span className="font-semibold text-foreground">{e.performance}%</span>
                </div>
                <Progress value={e.performance} className="h-1.5" />
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <MiniStat label="Leads" value={e.assignedLeads} />
                <MiniStat label="Deals" value={e.closedDeals} />
                <MiniStat label="Revenue" value={`$${(e.monthlyRevenue / 1000).toFixed(0)}k`} />
              </div>

              <div className="mt-4 flex justify-center gap-2">
                <Button variant="outline" size="icon" onClick={() => setViewing(e)} title="View"><Eye className="h-4 w-4" /></Button>
                <Button variant="outline" size="icon" onClick={() => openEdit(e)} title="Edit"><Pencil className="h-4 w-4" /></Button>
                <Button variant="outline" size="icon" title="Email"><Mail className="h-4 w-4" /></Button>
                <Button variant="outline" size="icon" title="Call"><Phone className="h-4 w-4" /></Button>
                <Button variant="outline" size="icon" onClick={() => setDeleting(e)} className="text-destructive hover:text-destructive" title="Remove"><Trash2 className="h-4 w-4" /></Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {filtered.length === 0 && (
          <Card className="col-span-full"><CardContent className="p-10 text-center text-sm text-muted-foreground">No employees match your filters.</CardContent></Card>
        )}
      </div>

<EmployeeFormModal
  open={addOpen}
  onClose={() => setAddOpen(false)}
  title="Add Team Member"
  form={form}
  setForm={setForm}
  password={password}
  setPassword={setPassword}
  onSubmit={saveNew}
submitLabel="Add Member"
/>

<EmployeeFormModal
  open={!!editing}
  onClose={() => setEditing(null)}
  title="Edit Team Member"
  description={editing?.id}
  form={form}
  setForm={setForm}
  password={password}
  setPassword={setPassword}
  onSubmit={saveEdit}
  submitLabel="Save Changes"
/>
      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing?.name ?? "Employee"} description={viewing?.role} size="lg">
        {viewing && (
          <div className="space-y-4">
            <div className="flex items-center gap-4 rounded-xl border border-border/60 bg-muted/30 p-4">
              <Avatar className="h-16 w-16"><AvatarFallback className="bg-gradient-primary text-primary-foreground">{viewing.name.split(" ").map((s) => s[0]).join("")}</AvatarFallback></Avatar>
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg font-bold">{viewing.name}</p>
                <p className="text-sm text-muted-foreground">{viewing.role} · {viewing.department}</p>
                <div className="mt-1 flex gap-2">
                  <Badge variant="secondary">{viewing.id}</Badge>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${attendanceTone[viewing.attendance]}`}>{viewing.attendance}</span>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <MetricCard label="Performance" value={`${viewing.performance}%`} progress={viewing.performance} />
              <MetricCard label="Monthly Revenue" value={`$${viewing.monthlyRevenue.toLocaleString()}`} />
              <MetricCard label="Assigned Leads" value={viewing.assignedLeads} />
              <MetricCard label="Closed Deals" value={viewing.closedDeals} />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-border/60 bg-card p-3">
                <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Mail className="h-4 w-4" /> Email</p>
                <p className="mt-1 truncate text-sm font-semibold">{viewing.email}</p>
              </div>
              <div className="rounded-lg border border-border/60 bg-card p-3">
                <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Phone className="h-4 w-4" /> Phone</p>
                <p className="mt-1 text-sm font-semibold">{viewing.phone}</p>
              </div>
              <div className="rounded-lg border border-border/60 bg-card p-3 sm:col-span-2">
                <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Calendar className="h-4 w-4" /> Joined</p>
                <p className="mt-1 text-sm font-semibold">{viewing.joinedAt}</p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => { const e = viewing; setViewing(null); openEdit(e); }}><Pencil className="mr-2 h-4 w-4" /> Edit</Button>
              <Button onClick={() => setViewing(null)} className="bg-gradient-primary text-primary-foreground">Close</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!deleting} onClose={() => setDeleting(null)} title="Remove team member?" description={deleting?.name} size="sm">
        <p className="text-sm text-muted-foreground">This will remove the team member from the CRM.</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleting(null)}>Cancel</Button>
          <Button variant="destructive" onClick={confirmDelete}>Remove</Button>
        </div>
      </Modal>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg bg-muted/40 p-2">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-display text-sm font-bold">{value}</p>
    </div>
  );
}

function MetricCard({ label, value, progress }: { label: string; value: string | number; progress?: number }) {
  return (
    <div className="rounded-lg border border-border/60 bg-card p-3">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-xl font-bold">{value}</p>
      {typeof progress === "number" && <Progress value={progress} className="mt-2 h-1.5" />}
    </div>
  );
}

function EmployeeFormModal({
  open,
  onClose,
  title,
  description,
  form,
  setForm,
  password,
  setPassword,
  onSubmit,
  submitLabel,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  form: Omit<Employee, "id">;
  setForm: (v: Omit<Employee, "id">) => void;
  password: string;
  setPassword: (v: string) => void;
  onSubmit: () => void;
  submitLabel: string;
}) {
  const set = <K extends keyof Omit<Employee, "id">>(k: K, v: Omit<Employee, "id">[K]) => setForm({ ...form, [k]: v });
  return (
    <Modal open={open} onClose={onClose} title={title} description={description} size="lg">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div><Label>Full name *</Label><Input value={form.name} onChange={(e) => set("name", e.target.value)} /></div>
        <div><Label>Role</Label><Input value={form.role} onChange={(e) => set("role", e.target.value)} placeholder="e.g. Account Executive" /></div>
        <div><Label>Email *</Label><Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} /></div>
        <div><Label>Phone</Label><Input value={form.phone} onChange={(e) => set("phone", e.target.value)} /></div>
        {title === "Add Team Member" && (
  <div>
    <Label>Password *</Label>
    <Input
      type="password"
      value={password}
      onChange={(e) => setPassword(e.target.value)}
      placeholder="Enter password"
    />
  </div>
)}
        <div>
          <Label>Department</Label>
          <Select value={form.department} onValueChange={(v) => set("department", v as Employee["department"])}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{departments.map((d) => (<SelectItem key={d} value={d}>{d}</SelectItem>))}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>Attendance</Label>
          <Select value={form.attendance} onValueChange={(v) => set("attendance", v as Attendance)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{(["Present", "Remote", "Leave", "Offline"] as Attendance[]).map((a) => (<SelectItem key={a} value={a}>{a}</SelectItem>))}</SelectContent>
          </Select>
        </div>
        <div><Label>Performance (%)</Label><Input type="number" min={0} max={100} value={form.performance} onChange={(e) => set("performance", Math.min(100, Math.max(0, Number(e.target.value) || 0)))} /></div>
        <div><Label>Assigned leads</Label><Input type="number" min={0} value={form.assignedLeads} onChange={(e) => set("assignedLeads", Number(e.target.value) || 0)} /></div>
        <div><Label>Closed deals</Label><Input type="number" min={0} value={form.closedDeals} onChange={(e) => set("closedDeals", Number(e.target.value) || 0)} /></div>
        <div><Label>Monthly revenue ($)</Label><Input type="number" min={0} value={form.monthlyRevenue} onChange={(e) => set("monthlyRevenue", Number(e.target.value) || 0)} /></div>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button onClick={onSubmit} className="bg-gradient-primary text-primary-foreground">{submitLabel}</Button>
      </div>
    </Modal>
  );
}
