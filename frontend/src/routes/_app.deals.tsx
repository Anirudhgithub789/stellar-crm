import { createFileRoute } from "@tanstack/react-router";
import { Magnetic } from "@/components/app/motion";
import { SkeletonRows, SkeletonCards } from "@/components/app/Skeletons";
import { EmptyState as Empty } from "@/components/app/Illustrations";
import { useAuth } from "@/context/AuthContext";
import { useEffect, useMemo, useState } from "react";
import { dealsService } from "@/services/crm";
import { apiError } from "@/services/api";
import { useCustomerOptions, useEmployeeOptions, type Option } from "@/hooks/use-crm-options";
import { matchOption, formatMoney, formatDate, localISODate } from "@/lib/normalize";
import {
  Plus,
  Search,
  Eye,
  Pencil,
  Trash2,
  TrendingUp,
  ArrowUpDown,
  Calendar,
  IndianRupee,
  User,
  Building2,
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
import { Progress } from "@/components/ui/progress";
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
import { dealStages, stageTone, type Deal, type DealStage } from "@/data/deals";

/** A deal row plus the ids of its linked customer and owner. */
type DealRow = Deal & { customerId: string; ownerId: string; company: string };

/** The signed-in user if they are in the list, otherwise the first person. */
const defaultOwner = (list: { id: string }[], meId?: string) =>
  (list.find((e) => e.id === meId) ?? list[0])?.id ?? "";

export const Route = createFileRoute("/_app/deals")({
  head: () => ({ meta: [{ title: "Deals — PulseCRM" }] }),
  component: DealsPage,
});

const empty = (): Omit<DealRow, "id"> => ({
  name: "",
  customer: "",
  company: "",
  customerId: "",
  amount: 0,
  probability: 50,
  closeDate: localISODate(),
  stage: "New",
  owner: "",
  ownerId: "",
});

type SortKey = "name" | "amount" | "probability" | "closeDate";

function DealsPage() {
  const { options: employees } = useEmployeeOptions();
  const { user } = useAuth();
  const customers = useCustomerOptions();
  const [rows, setRows] = useState<DealRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [stageFilter, setStageFilter] = useState<string>("all");
  const [ownerFilter, setOwnerFilter] = useState<string>("all");
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({
    key: "closeDate",
    dir: "asc",
  });

  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<DealRow | null>(null);
  const [viewing, setViewing] = useState<DealRow | null>(null);
  const [deleting, setDeleting] = useState<DealRow | null>(null);
  const [form, setForm] = useState<Omit<DealRow, "id">>(empty());
  useEffect(() => {
    loadDeals();
  }, []);

  const loadDeals = async () => {
    try {
      const response = await dealsService.list();

      const deals: DealRow[] = response.data.map((d: any) => ({
        id: String(d.id),
        name: d.dealName ?? "",
        customer: d.customer?.customerName ?? "",
        company: d.customer?.company ?? "",
        customerId: d.customer ? String(d.customer.id) : "",
        amount: Number(d.amount ?? 0),
        probability: Number(d.probability ?? 50),
        closeDate: d.expectedClosingDate ?? "",
        stage: matchOption(d.stage, dealStages, "New", { "Proposal Sent": "Proposal" }),
        owner: d.assignedEmployee?.fullName ?? "",
        ownerId: d.assignedEmployee ? String(d.assignedEmployee.id) : "",
      }));

      setRows(deals);
    } catch (error) {
      console.error("Failed to load deals", error);
      toast.error(apiError(error, "Failed to load deals"));
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = rows.filter((r) => {
      if (stageFilter !== "all" && r.stage !== stageFilter) return false;
      if (ownerFilter !== "all" && r.owner !== ownerFilter) return false;
      if (!q) return true;
      return [r.name, r.customer, r.company, r.owner].join(" ").toLowerCase().includes(q);
    });
    const dir = sort.dir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
      const av = a[sort.key];
      const bv = b[sort.key];
      if (typeof av === "number" && typeof bv === "number") return (av - bv) * dir;
      return String(av).localeCompare(String(bv)) * dir;
    });
  }, [rows, query, stageFilter, ownerFilter, sort]);

  const toggleSort = (k: SortKey) =>
    setSort((s) => ({ key: k, dir: s.key === k && s.dir === "asc" ? "desc" : "asc" }));

  const openAdd = () => {
    setForm({
      ...empty(),
      customerId: customers[0]?.id ?? "",
      ownerId: defaultOwner(employees, user?.id),
    });
    setAddOpen(true);
  };
  const openEdit = (d: DealRow) => {
    setEditing(d);
    const { id: _id, ...rest } = d;
    setForm(rest);
  };

  const validate = () => {
    if (!form.name.trim()) return "Deal name is required";
    if (!form.customerId) return "Please choose a customer";
    if (!form.ownerId) return "Please choose an owner";
    if (!(form.amount >= 0)) return "Amount cannot be negative";
    if (!form.closeDate) return "Expected close date is required";
    return null;
  };

  const toPayload = () => ({
    dealName: form.name.trim(),
    customer: { id: Number(form.customerId) },
    amount: form.amount,
    probability: form.probability,
    stage: form.stage,
    status: form.stage === "Won" || form.stage === "Lost" ? form.stage : "Open",
    expectedClosingDate: form.closeDate,
    assignedEmployee: { id: Number(form.ownerId) },
  });

  const saveNew = async () => {
    const problem = validate();
    if (problem) return toast.error(problem);
    try {
      await dealsService.create(toPayload());
      await loadDeals();
      setAddOpen(false);
      toast.success("Deal added successfully");
    } catch (error) {
      console.error("Failed to create deal", error);
      toast.error(apiError(error, "Failed to create deal"));
    }
  };

  const saveEdit = async () => {
    if (!editing) return;
    const problem = validate();
    if (problem) return toast.error(problem);
    try {
      await dealsService.update(editing.id, toPayload());
      await loadDeals();
      setEditing(null);
      toast.success("Deal updated successfully");
    } catch (error) {
      console.error("Failed to update deal", error);
      toast.error(apiError(error, "Failed to update deal"));
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await dealsService.remove(deleting.id);
      await loadDeals();
      setDeleting(null);
      toast.success("Deal deleted successfully");
    } catch (error) {
      console.error("Failed to delete deal", error);
      toast.error(apiError(error, "Failed to delete deal"));
    }
  };

  const won = rows.filter((r) => r.stage === "Won");
  // Both figures cover open deals only: won deals are already revenue, lost ones never will be.
  const openDeals = rows.filter((r) => r.stage !== "Won" && r.stage !== "Lost");
  const totalPipeline = openDeals.reduce((s, r) => s + r.amount, 0);
  const weighted = openDeals.reduce((s, r) => s + r.amount * (r.probability / 100), 0);

  return (
    <div>
      <PageHeader
        title="Deals"
        description="Every open opportunity, at your fingertips."
        actions={
          <Magnetic>
            <Button size="sm" onClick={openAdd} className="bg-primary text-primary-foreground">
              <Plus className="mr-2 h-4 w-4" /> New Deal
            </Button>
          </Magnetic>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard
          label="Open Pipeline"
          value={formatMoney(totalPipeline)}
          icon={IndianRupee}
          tone="primary"
        />
        <StatCard
          label="Weighted Forecast"
          value={formatMoney(weighted)}
          icon={TrendingUp}
          tone="success"
        />
        <StatCard label="Deals Won" value={String(won.length)} icon={TrendingUp} tone="success" />
        <StatCard label="Total Deals" value={String(rows.length)} icon={Calendar} tone="accent" />
      </div>

      {/* Toolbar */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search deals, customers, owners"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search deals, customers, owners…"
            className="h-10 pl-10"
          />
        </div>
        <Select value={stageFilter} onValueChange={setStageFilter}>
          <SelectTrigger aria-label="Filter by stage" className="h-10 w-[160px]">
            <SelectValue placeholder="Stage" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All stages</SelectItem>
            {dealStages.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={ownerFilter} onValueChange={setOwnerFilter}>
          <SelectTrigger aria-label="Filter by owner" className="h-10 w-[170px]">
            <SelectValue placeholder="Owner" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All owners</SelectItem>
            {employees.map((e) => (
              <SelectItem key={e.id} value={e.name}>
                {e.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-4 sm:p-6">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <button
                      onClick={() => toggleSort("name")}
                      type="button"
                      className="-my-2 inline-flex min-h-10 items-center gap-1 rounded uppercase hover:text-foreground"
                    >
                      Deal <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>
                    <button
                      onClick={() => toggleSort("amount")}
                      type="button"
                      className="-my-2 inline-flex min-h-10 items-center gap-1 rounded uppercase hover:text-foreground"
                    >
                      Amount <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </TableHead>
                  <TableHead className="hidden xl:table-cell">
                    <button
                      onClick={() => toggleSort("probability")}
                      type="button"
                      className="-my-2 inline-flex min-h-10 items-center gap-1 rounded uppercase hover:text-foreground"
                    >
                      Probability <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </TableHead>
                  <TableHead className="hidden md:table-cell">
                    <button
                      onClick={() => toggleSort("closeDate")}
                      type="button"
                      className="-my-2 inline-flex min-h-10 items-center gap-1 rounded uppercase hover:text-foreground"
                    >
                      Close Date <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </TableHead>
                  <TableHead>Stage</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && <SkeletonRows />}
                {filtered.map((d) => (
                  <TableRow key={d.id} className="hover:bg-muted/40">
                    <TableCell>
                      <p className="text-sm font-semibold">{d.name}</p>
                      <p className="text-xs text-muted-foreground">
                        #{d.id} · {d.owner}
                      </p>
                    </TableCell>
                    <TableCell className="text-sm">
                      <p>{d.customer || "—"}</p>
                      {d.company && <p className="text-xs text-muted-foreground">{d.company}</p>}
                    </TableCell>
                    <TableCell className="font-display font-medium">
                      {formatMoney(d.amount)}
                    </TableCell>
                    <TableCell className="hidden xl:table-cell">
                      <div className="flex items-center gap-2">
                        <Progress value={d.probability} className="h-1.5 w-20" />
                        <span className="text-xs font-semibold text-muted-foreground">
                          {d.probability}%
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                      {formatDate(d.closeDate)}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${stageTone[d.stage]}`}
                      >
                        {d.stage}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setViewing(d)}
                          title="View"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(d)}
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleting(d)}
                          title="Delete"
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {!loading && filtered.length === 0 && (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={7}>
                      <Empty
                        kind="deals"
                        title="No deals match"
                        description="Try a different search, or clear the stage and owner filters."
                      />
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <DealFormModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="New Deal"
        description="Create a new opportunity."
        form={form}
        setForm={setForm}
        onSubmit={saveNew}
        submitLabel="Create Deal"
        customers={customers}
        employees={employees}
      />
      <DealFormModal
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Edit Deal"
        description={editing ? `${editing.name} · Deal #${editing.id}` : undefined}
        form={form}
        setForm={setForm}
        onSubmit={saveEdit}
        submitLabel="Save Changes"
        customers={customers}
        employees={employees}
      />

      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing?.name ?? "Deal"}
        description={viewing?.customer}
      >
        {viewing && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-medium ${stageTone[viewing.stage]}`}
              >
                {viewing.stage}
              </span>
              <Badge variant="secondary">Owner · {viewing.owner}</Badge>
            </div>
            <div className="rounded-xl border border-border/60 bg-muted/30 p-4">
              <p className="text-xs font-medium uppercase text-muted-foreground">Value</p>
              <p className="mt-1 font-display text-3xl font-medium">
                {formatMoney(viewing.amount)}
              </p>
              <div className="mt-3">
                <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                  <span>Probability</span>
                  <span className="font-semibold text-foreground">{viewing.probability}%</span>
                </div>
                <Progress value={viewing.probability} className="h-2" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Info
                label="Customer"
                value={
                  viewing.company ? `${viewing.customer} (${viewing.company})` : viewing.customer
                }
                icon={<Building2 className="h-4 w-4" />}
              />
              <Info label="Owner" value={viewing.owner} icon={<User className="h-4 w-4" />} />
              <Info
                label="Close Date"
                value={formatDate(viewing.closeDate)}
                icon={<Calendar className="h-4 w-4" />}
              />
              <Info label="Deal ID" value={viewing.id} icon={<span className="text-xs">#</span>} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  const d = viewing;
                  setViewing(null);
                  openEdit(d);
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
        title="Delete deal?"
        description={deleting?.name}
        size="sm"
      >
        <p className="text-sm text-muted-foreground">
          This will permanently remove the deal from your pipeline.
        </p>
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

function Info({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border/60 bg-card p-3">
      <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        {icon} {label}
      </p>
      <p className="mt-1 text-sm font-semibold">{value}</p>
    </div>
  );
}

function DealFormModal({
  open,
  onClose,
  title,
  description,
  form,
  setForm,
  onSubmit,
  submitLabel,
  customers,
  employees,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  form: Omit<DealRow, "id">;
  setForm: (v: Omit<DealRow, "id">) => void;
  onSubmit: () => void;
  submitLabel: string;
  customers: Option[];
  employees: Option[];
}) {
  const set = <K extends keyof Omit<DealRow, "id">>(k: K, v: Omit<DealRow, "id">[K]) =>
    setForm({ ...form, [k]: v });
  return (
    <Modal open={open} onClose={onClose} title={title} description={description} size="lg">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor="deals-deal-name">Deal name *</Label>
          <Input
            id="deals-deal-name"
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            placeholder="e.g. Northwind — Annual Contract"
          />
        </div>
        <div>
          <Label>Customer *</Label>
          <Select value={form.customerId} onValueChange={(v) => set("customerId", v)}>
            <SelectTrigger aria-label="Customer">
              <SelectValue
                placeholder={customers.length ? "Choose a customer" : "Add a customer first"}
              />
            </SelectTrigger>
            <SelectContent>
              {customers.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Owner *</Label>
          <Select value={form.ownerId} onValueChange={(v) => set("ownerId", v)}>
            <SelectTrigger aria-label="Owner">
              <SelectValue placeholder="Choose an owner" />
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
          <Label htmlFor="deals-amount">Amount (₹)</Label>
          <Input
            id="deals-amount"
            type="number"
            min={0}
            value={form.amount}
            onChange={(e) => set("amount", Number(e.target.value) || 0)}
          />
        </div>
        <div>
          <Label htmlFor="deals-probability">Probability (%)</Label>
          <Input
            id="deals-probability"
            type="number"
            min={0}
            max={100}
            value={form.probability}
            onChange={(e) =>
              set("probability", Math.min(100, Math.max(0, Number(e.target.value) || 0)))
            }
          />
        </div>
        <div>
          <Label htmlFor="deals-expected-close-date">Expected close date *</Label>
          <Input
            id="deals-expected-close-date"
            type="date"
            value={form.closeDate}
            onChange={(e) => set("closeDate", e.target.value)}
          />
        </div>
        <div>
          <Label>Stage</Label>
          <Select value={form.stage} onValueChange={(v) => set("stage", v as DealStage)}>
            <SelectTrigger aria-label="Stage">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {dealStages.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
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
