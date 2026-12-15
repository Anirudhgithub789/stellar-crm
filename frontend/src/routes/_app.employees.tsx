import { createFileRoute } from "@tanstack/react-router";
import { SkeletonRows, SkeletonCards } from "@/components/app/Skeletons";
import { EmptyState as Empty } from "@/components/app/Illustrations";
import { useEffect, useMemo, useState } from "react";
import { employeesService, dealsService, leadsService } from "@/services/crm";
import { apiError } from "@/services/api";
import { useAuth } from "@/context/AuthContext";
import { matchOption, formatMoney, initials, parseLocal } from "@/lib/normalize";
import {
  Plus,
  Search,
  Mail,
  Phone,
  Eye,
  Pencil,
  Trash2,
  TrendingUp,
  Target,
  IndianRupee,
  Users as UsersIcon,
  Calendar,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  departments,
  accessRoles,
  accessRoleLabel,
  type Employee,
  type AccessRole,
} from "@/data/employees";

export const Route = createFileRoute("/_app/employees")({
  head: () => ({ meta: [{ title: "Employees — PulseCRM" }] }),
  component: EmployeesPage,
});

const empty = (): Omit<Employee, "id"> => ({
  name: "",
  role: "",
  email: "",
  phone: "",
  department: "Sales",
  accessRole: "SALES_REP",
  active: true,
  performance: 0,
  assignedLeads: 0,
  closedDeals: 0,
  monthlyRevenue: 0,
  joinedAt: "",
});

const squash = (v: unknown) =>
  String(v ?? "")
    .replace(/[\s_-]/g, "")
    .toLowerCase();

function EmployeesPage() {
  const { user } = useAuth();
  // Only admins and managers may add, edit or remove team members (the API enforces this too).
  const canManage = user?.roleName === "ADMIN" || user?.roleName === "MANAGER";
  const isAdmin = user?.roleName === "ADMIN";
  const [rows, setRows] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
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
      const [usersRes, dealsRes, leadsRes] = await Promise.all([
        employeesService.list(),
        dealsService.list(),
        leadsService.list(),
      ]);
      const deals = dealsRes.data as any[];
      const leads = leadsRes.data as any[];
      const now = new Date();

      const employees: Employee[] = (usersRes.data as any[]).map((u) => {
        const mine = deals.filter((d) => String(d.assignedEmployee?.id) === String(u.id));
        const won = mine.filter((d) => squash(d.stage) === "won");
        const lost = mine.filter((d) => squash(d.stage) === "lost").length;
        const wonThisMonth = won.filter((d) => {
          const date = parseLocal(d.expectedClosingDate);
          return (
            date && date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth()
          );
        });
        return {
          id: String(u.id),
          name: u.fullName ?? "",
          role: u.jobTitle || accessRoleLabel(u.role?.roleName ?? "SALES_REP"),
          email: u.email ?? "",
          phone: u.phone ?? "",
          department: matchOption(u.department, departments, "Sales"),
          accessRole: (["ADMIN", "MANAGER", "SALES_REP"].includes(u.role?.roleName)
            ? u.role.roleName
            : "SALES_REP") as AccessRole,
          active: u.active !== false,
          performance: won.length + lost ? Math.round((won.length / (won.length + lost)) * 100) : 0,
          assignedLeads: leads.filter((l) => String(l.assignedEmployee?.id) === String(u.id))
            .length,
          closedDeals: won.length,
          monthlyRevenue: wonThisMonth.reduce((sum, d) => sum + Number(d.amount ?? 0), 0),
          joinedAt: u.createdAt?.slice(0, 10) ?? "",
        };
      });

      setRows(employees);
    } catch (error) {
      console.error(error);
      toast.error(apiError(error, "Failed to load employees"));
    } finally {
      setLoading(false);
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
  const openEdit = (e: Employee) => {
    setEditing(e);
    const { id: _id, ...rest } = e;
    setForm(rest);
  };
  const toPayload = () => ({
    fullName: form.name.trim(),
    email: form.email.trim(),
    phone: form.phone.trim(),
    jobTitle: form.role.trim() || null,
    department: form.department,
    role: { roleName: form.accessRole },
    active: form.active,
  });

  const validate = () => {
    if (!form.name.trim()) return "Full name is required";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return "Enter a valid email";
    if (!form.phone.trim()) return "Phone is required";
    return null;
  };

  const saveNew = async () => {
    const problem = validate();
    if (problem) return toast.error(problem);
    if (password.length < 8) return toast.error("Password must be at least 8 characters");
    try {
      await employeesService.create({ ...toPayload(), password });
      await loadEmployees();
      setPassword("");
      setAddOpen(false);
      toast.success("Employee added");
    } catch (error) {
      console.error(error);
      toast.error(apiError(error, "Failed to add employee"));
    }
  };

  const saveEdit = async () => {
    if (!editing) return;
    const problem = validate();
    if (problem) return toast.error(problem);
    try {
      await employeesService.update(editing.id, toPayload());
      await loadEmployees();
      setEditing(null);
      toast.success("Employee updated");
    } catch (error) {
      console.error(error);
      toast.error(apiError(error, "Failed to update employee"));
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
      toast.error(apiError(error, "Failed to remove employee"));
    }
  };

  const totalRevenue = rows.reduce((s, r) => s + r.monthlyRevenue, 0);
  const avgPerf = Math.round(rows.reduce((s, r) => s + r.performance, 0) / (rows.length || 1));

  return (
    <div>
      <PageHeader
        title="Employees"
        description="Your revenue team and how each member is performing."
        actions={
          canManage ? (
            <Button size="sm" onClick={openAdd} className="bg-primary text-primary-foreground">
              <Plus className="mr-2 h-4 w-4" /> Add Member
            </Button>
          ) : undefined
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Team Size" value={String(rows.length)} icon={UsersIcon} tone="primary" />
        <StatCard label="Avg Win Rate" value={`${avgPerf}%`} icon={Target} tone="success" />
        <StatCard
          label="Deals Closed"
          value={String(rows.reduce((s, r) => s + r.closedDeals, 0))}
          icon={TrendingUp}
          tone="accent"
        />
        <StatCard
          label="Monthly Revenue"
          value={formatMoney(totalRevenue)}
          icon={IndianRupee}
          tone="warning"
        />
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search team"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search team…"
            className="h-10 pl-10"
          />
        </div>
        <Select value={deptFilter} onValueChange={setDeptFilter}>
          <SelectTrigger aria-label="Filter by department" className="h-10 w-[170px]">
            <SelectValue placeholder="Department" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All departments</SelectItem>
            {departments.map((d) => (
              <SelectItem key={d} value={d}>
                {d}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((e) => (
          <Card
            key={e.id}
            className="group overflow-hidden transition-[color,background-color,border-color,box-shadow,transform,opacity] hover:-translate-y-0.5 hover:shadow-glow"
          >
            <div className="h-16 bg-primary" />
            <CardContent className="-mt-10 p-6 text-center">
              <div className="relative mx-auto w-fit">
                <Avatar className="h-20 w-20 border-4 border-background shadow-soft">
                  <AvatarFallback className="bg-primary text-lg font-bold text-primary-foreground">
                    {initials(e.name)}
                  </AvatarFallback>
                </Avatar>
                <span
                  className={`absolute bottom-1 right-1 h-4 w-4 rounded-full ring-2 ring-background ${e.active ? "bg-success" : "bg-muted-foreground"}`}
                  title={e.active ? "Active" : "Inactive"}
                />
              </div>
              <h3 className="mt-3 font-display text-lg font-medium">{e.name}</h3>
              <p className="text-sm text-muted-foreground">{e.role}</p>
              <div className="mt-2 flex justify-center gap-2">
                <Badge variant="secondary">{e.department}</Badge>
                <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary">
                  {accessRoleLabel(e.accessRole)}
                </span>
                {!e.active && (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                    Inactive
                  </span>
                )}
              </div>

              <div className="mt-4">
                <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                  <span>Win rate</span>
                  <span className="font-semibold text-foreground">{e.performance}%</span>
                </div>
                <Progress value={e.performance} className="h-1.5" />
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <MiniStat label="Leads" value={e.assignedLeads} />
                <MiniStat label="Deals" value={e.closedDeals} />
                <MiniStat label="This month" value={formatMoney(e.monthlyRevenue)} />
              </div>

              <div className="mt-4 flex justify-center gap-2">
                <Button variant="outline" size="icon" onClick={() => setViewing(e)} title="View">
                  <Eye className="h-4 w-4" />
                </Button>
                {canManage && (
                  <Button variant="outline" size="icon" onClick={() => openEdit(e)} title="Edit">
                    <Pencil className="h-4 w-4" />
                  </Button>
                )}
                <Button
                  asChild
                  variant="outline"
                  size="icon"
                  title="Email"
                  aria-label={`Email ${e.name}`}
                >
                  <a href={`mailto:${e.email}`}>
                    <Mail className="h-4 w-4" />
                  </a>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="icon"
                  title="Call"
                  aria-label={`Call ${e.name}`}
                >
                  <a href={`tel:${e.phone.replace(/\s/g, "")}`}>
                    <Phone className="h-4 w-4" />
                  </a>
                </Button>
                {canManage && (
                  <Button
                    variant="outline"
                    size="icon"
                    disabled={e.id === user?.id || (e.accessRole === "ADMIN" && !isAdmin)}
                    onClick={() => setDeleting(e)}
                    className="text-destructive hover:text-destructive"
                    title={e.id === user?.id ? "You cannot remove yourself" : "Remove"}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
        {loading && (
          <SkeletonCards
            count={3}
            className="col-span-full grid gap-4 space-y-0 sm:grid-cols-2 xl:grid-cols-3"
          />
        )}
        {!loading && filtered.length === 0 && (
          <Card className="col-span-full">
            <CardContent className="p-0">
              <Empty
                kind="people"
                title="No team members match"
                description="Try a different search or clear the filters."
              />
            </CardContent>
          </Card>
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
        allowAdmin={isAdmin}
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
        allowAdmin={isAdmin}
      />
      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing?.name ?? "Employee"}
        description={viewing?.role}
        size="lg"
      >
        {viewing && (
          <div className="space-y-4">
            <div className="flex items-center gap-4 rounded-xl border border-border/60 bg-muted/30 p-4">
              <Avatar className="h-16 w-16">
                <AvatarFallback className="bg-primary text-primary-foreground">
                  {initials(viewing.name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg font-medium">{viewing.name}</p>
                <p className="text-sm text-muted-foreground">
                  {viewing.role} · {viewing.department}
                </p>
                <div className="mt-1 flex gap-2">
                  <Badge variant="secondary">#{viewing.id}</Badge>
                  <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary">
                    {accessRoleLabel(viewing.accessRole)}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${viewing.active ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}
                  >
                    {viewing.active ? "Active" : "Inactive"}
                  </span>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <MetricCard
                label="Win rate"
                value={`${viewing.performance}%`}
                progress={viewing.performance}
              />
              <MetricCard label="Won this month" value={formatMoney(viewing.monthlyRevenue)} />
              <MetricCard label="Assigned Leads" value={viewing.assignedLeads} />
              <MetricCard label="Closed Deals" value={viewing.closedDeals} />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-border/60 bg-card p-3">
                <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Mail className="h-4 w-4" /> Email
                </p>
                <p className="mt-1 truncate text-sm font-semibold">{viewing.email}</p>
              </div>
              <div className="rounded-lg border border-border/60 bg-card p-3">
                <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Phone className="h-4 w-4" /> Phone
                </p>
                <p className="mt-1 text-sm font-semibold">{viewing.phone}</p>
              </div>
              <div className="rounded-lg border border-border/60 bg-card p-3 sm:col-span-2">
                <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Calendar className="h-4 w-4" /> Joined
                </p>
                <p className="mt-1 text-sm font-semibold">{viewing.joinedAt || "—"}</p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              {canManage && (
                <Button
                  variant="outline"
                  onClick={() => {
                    const e = viewing;
                    setViewing(null);
                    openEdit(e);
                  }}
                >
                  <Pencil className="mr-2 h-4 w-4" /> Edit
                </Button>
              )}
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
        title="Remove team member?"
        description={deleting?.name}
        size="sm"
      >
        <p className="text-sm text-muted-foreground">
          This cannot be undone. Anyone who still owns customers, leads, deals, meetings or tasks
          can&apos;t be removed until those are reassigned. To keep their history, edit them and set
          Status to Inactive instead.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleting(null)}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={confirmDelete}>
            Remove
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg bg-muted/40 p-2">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-display text-sm font-medium">{value}</p>
    </div>
  );
}

function MetricCard({
  label,
  value,
  progress,
}: {
  label: string;
  value: string | number;
  progress?: number;
}) {
  return (
    <div className="rounded-lg border border-border/60 bg-card p-3">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-xl font-medium">{value}</p>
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
  allowAdmin,
}: {
  allowAdmin: boolean;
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
  const set = <K extends keyof Omit<Employee, "id">>(k: K, v: Omit<Employee, "id">[K]) =>
    setForm({ ...form, [k]: v });
  return (
    <Modal open={open} onClose={onClose} title={title} description={description} size="lg">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="employ-full-name">Full name *</Label>
          <Input
            id="employ-full-name"
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="employ-job-title">Job title</Label>
          <Input
            id="employ-job-title"
            value={form.role}
            onChange={(e) => set("role", e.target.value)}
            placeholder="e.g. Account Executive"
          />
        </div>
        <div>
          <Label htmlFor="employ-email">Email *</Label>
          <Input
            id="employ-email"
            type="email"
            value={form.email}
            onChange={(e) => set("email", e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="employ-phone">Phone *</Label>
          <Input
            id="employ-phone"
            value={form.phone}
            onChange={(e) => set("phone", e.target.value)}
          />
        </div>
        {title === "Add Team Member" && (
          <div>
            <Label htmlFor="employ-password">Password *</Label>
            <Input
              id="employ-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
            />
          </div>
        )}
        <div>
          <Label>Department</Label>
          <Select
            value={form.department}
            onValueChange={(v) => set("department", v as Employee["department"])}
          >
            <SelectTrigger aria-label="Department">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {departments.map((d) => (
                <SelectItem key={d} value={d}>
                  {d}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Access level</Label>
          <Select value={form.accessRole} onValueChange={(v) => set("accessRole", v as AccessRole)}>
            <SelectTrigger aria-label="Access level">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {accessRoles.map((r) => (
                <SelectItem
                  key={r.value}
                  value={r.value}
                  disabled={r.value === "ADMIN" && !allowAdmin}
                >
                  {r.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Status</Label>
          <Select
            value={form.active ? "active" : "inactive"}
            onValueChange={(v) => set("active", v === "active")}
          >
            <SelectTrigger aria-label="Status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Active (can sign in)</SelectItem>
              <SelectItem value="inactive">Inactive (cannot sign in)</SelectItem>
            </SelectContent>
          </Select>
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
