import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { dealsService } from "@/services/crm";
import {
  Plus, Search, Eye, Pencil, Trash2, TrendingUp, ArrowUpDown, Calendar, DollarSign, User, Building2,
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
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { seedDeals, dealStages, stageTone, type Deal, type DealStage } from "@/data/deals";
import { employees, seedCustomers } from "@/data/customers";

export const Route = createFileRoute("/_app/deals")({
  head: () => ({ meta: [{ title: "Deals — PulseCRM" }] }),
  component: DealsPage,
});

const empty = (): Omit<Deal, "id"> => ({
  name: "", customer: seedCustomers[0].company, amount: 0, probability: 50,
  closeDate: new Date().toISOString().slice(0, 10), stage: "New", owner: employees[0],
});

type SortKey = "name" | "amount" | "probability" | "closeDate";

function DealsPage() {
  const [rows, setRows] = useState<Deal[]>([]);
  const [query, setQuery] = useState("");
  const [stageFilter, setStageFilter] = useState<string>("all");
  const [ownerFilter, setOwnerFilter] = useState<string>("all");
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({ key: "closeDate", dir: "asc" });

  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<Deal | null>(null);
  const [viewing, setViewing] = useState<Deal | null>(null);
  const [deleting, setDeleting] = useState<Deal | null>(null);
  const [form, setForm] = useState<Omit<Deal, "id">>(empty());
  useEffect(() => {
  loadDeals();
}, []);

const loadDeals = async () => {
  try {
    const response = await dealsService.list();

    const deals = response.data.map((d: any) => ({
      id: String(d.id),
      name: d.dealName,
      customer: d.customer?.company ?? "",
      amount: Number(d.amount ?? 0),
      probability: 50,
      closeDate: d.expectedClosingDate,
      stage: d.stage,
      owner: d.assignedEmployee?.fullName ?? "",
    }));

    setRows(deals);
  } catch (error) {
    console.error("Failed to load deals", error);
    toast.error("Failed to load deals");
  }
};

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = rows.filter((r) => {
      if (stageFilter !== "all" && r.stage !== stageFilter) return false;
      if (ownerFilter !== "all" && r.owner !== ownerFilter) return false;
      if (!q) return true;
      return [r.name, r.customer, r.owner].join(" ").toLowerCase().includes(q);
    });
    const dir = sort.dir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
      const av = a[sort.key]; const bv = b[sort.key];
      if (typeof av === "number" && typeof bv === "number") return (av - bv) * dir;
      return String(av).localeCompare(String(bv)) * dir;
    });
  }, [rows, query, stageFilter, ownerFilter, sort]);

  const toggleSort = (k: SortKey) => setSort((s) => ({ key: k, dir: s.key === k && s.dir === "asc" ? "desc" : "asc" }));

  const openAdd = () => { setForm(empty()); setAddOpen(true); };
  const openEdit = (d: Deal) => { setEditing(d); const { id: _id, ...rest } = d; setForm(rest); };
  const saveNew = async () => {
  if (!form.name.trim()) {
    return toast.error("Deal name is required");
  }

  try {
    await dealsService.create({
      dealName: form.name,
      customer: {
        id: 8,
      },
      amount: form.amount,
      stage: form.stage,
      expectedClosingDate: form.closeDate,
      assignedEmployee: {
        id: 4,
      },
      status: form.stage,
    });

    await loadDeals();

    setAddOpen(false);
    toast.success("Deal added successfully");
  } catch (error) {
    console.error("Failed to create deal", error);
    toast.error("Failed to create deal");
  }
};
  const saveEdit = async () => {
  if (!editing) return;

  try {
    await dealsService.update(editing.id, {
      dealName: form.name,
      customer: {
        id: 8,
      },
      amount: form.amount,
      stage: form.stage,
      expectedClosingDate: form.closeDate,
      assignedEmployee: {
        id: 4,
      },
      status: form.stage,
    });

    await loadDeals();

    setEditing(null);
    toast.success("Deal updated successfully");
  } catch (error) {
    console.error("Failed to update deal", error);
    toast.error("Failed to update deal");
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
    toast.error("Failed to delete deal");
  }
};

  const won = rows.filter((r) => r.stage === "Won");
  const totalPipeline = rows.filter((r) => r.stage !== "Won" && r.stage !== "Lost").reduce((s, r) => s + r.amount, 0);
  const weighted = rows.filter((r) => r.stage !== "Lost").reduce((s, r) => s + r.amount * (r.probability / 100), 0);

  return (
    <div>
      <PageHeader
        title="Deals"
        description="Every open opportunity, at your fingertips."
        actions={
          <Button size="sm" onClick={openAdd} className="bg-gradient-primary text-primary-foreground">
            <Plus className="mr-2 h-4 w-4" /> New Deal
          </Button>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Open Pipeline" value={`$${(totalPipeline / 1000).toFixed(1)}k`} icon={DollarSign} tone="primary" />
        <StatCard label="Weighted Forecast" value={`$${(weighted / 1000).toFixed(1)}k`} icon={TrendingUp} tone="success" />
        <StatCard label="Deals Won" value={String(won.length)} icon={TrendingUp} tone="success" />
        <StatCard label="Total Deals" value={String(rows.length)} icon={Calendar} tone="accent" />
      </div>

      {/* Toolbar */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search deals, customers, owners..." className="h-10 pl-10" />
        </div>
        <Select value={stageFilter} onValueChange={setStageFilter}>
          <SelectTrigger className="h-10 w-[160px]"><SelectValue placeholder="Stage" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All stages</SelectItem>
            {dealStages.map((s) => (<SelectItem key={s} value={s}>{s}</SelectItem>))}
          </SelectContent>
        </Select>
        <Select value={ownerFilter} onValueChange={setOwnerFilter}>
          <SelectTrigger className="h-10 w-[170px]"><SelectValue placeholder="Owner" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All owners</SelectItem>
            {employees.map((e) => (<SelectItem key={e} value={e}>{e}</SelectItem>))}
          </SelectContent>
        </Select>
      </div>

      <Card className="shadow-soft">
        <CardContent className="p-4 sm:p-6">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <button onClick={() => toggleSort("name")} className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide">
                      Deal <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>
                    <button onClick={() => toggleSort("amount")} className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide">
                      Amount <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </TableHead>
                  <TableHead>
                    <button onClick={() => toggleSort("probability")} className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide">
                      Probability <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </TableHead>
                  <TableHead className="hidden md:table-cell">
                    <button onClick={() => toggleSort("closeDate")} className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide">
                      Close Date <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </TableHead>
                  <TableHead>Stage</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((d) => (
                  <TableRow key={d.id} className="hover:bg-muted/40">
                    <TableCell>
                      <p className="text-sm font-semibold">{d.name}</p>
                      <p className="text-xs text-muted-foreground">{d.id} · {d.owner}</p>
                    </TableCell>
                    <TableCell className="text-sm">{d.customer}</TableCell>
                    <TableCell className="font-display font-semibold">${d.amount.toLocaleString()}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={d.probability} className="h-1.5 w-20" />
                        <span className="text-xs font-semibold text-muted-foreground">{d.probability}%</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-sm text-muted-foreground">{d.closeDate}</TableCell>
                    <TableCell>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${stageTone[d.stage]}`}>{d.stage}</span>
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => setViewing(d)} title="View"><Eye className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => openEdit(d)} title="Edit"><Pencil className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => setDeleting(d)} title="Delete" className="text-destructive hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow><TableCell colSpan={7} className="py-10 text-center text-sm text-muted-foreground">No deals match your filters.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <DealFormModal open={addOpen} onClose={() => setAddOpen(false)} title="New Deal" description="Create a new opportunity." form={form} setForm={setForm} onSubmit={saveNew} submitLabel="Create Deal" />
      <DealFormModal open={!!editing} onClose={() => setEditing(null)} title="Edit Deal" description={editing?.id} form={form} setForm={setForm} onSubmit={saveEdit} submitLabel="Save Changes" />

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing?.name ?? "Deal"} description={viewing?.customer}>
        {viewing && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${stageTone[viewing.stage]}`}>{viewing.stage}</span>
              <Badge variant="secondary">Owner · {viewing.owner}</Badge>
              <Badge variant="secondary">{viewing.id}</Badge>
            </div>
            <div className="rounded-xl border border-border/60 bg-muted/30 p-4">
              <p className="text-xs font-medium uppercase text-muted-foreground">Value</p>
              <p className="mt-1 font-display text-3xl font-bold">${viewing.amount.toLocaleString()}</p>
              <div className="mt-3">
                <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                  <span>Probability</span><span className="font-semibold text-foreground">{viewing.probability}%</span>
                </div>
                <Progress value={viewing.probability} className="h-2" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Info label="Customer" value={viewing.customer} icon={<Building2 className="h-4 w-4" />} />
              <Info label="Owner" value={viewing.owner} icon={<User className="h-4 w-4" />} />
              <Info label="Close Date" value={viewing.closeDate} icon={<Calendar className="h-4 w-4" />} />
              <Info label="Deal ID" value={viewing.id} icon={<span className="text-xs">#</span>} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => { const d = viewing; setViewing(null); openEdit(d); }}><Pencil className="mr-2 h-4 w-4" /> Edit</Button>
              <Button onClick={() => setViewing(null)} className="bg-gradient-primary text-primary-foreground">Close</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!deleting} onClose={() => setDeleting(null)} title="Delete deal?" description={deleting?.name} size="sm">
        <p className="text-sm text-muted-foreground">This will permanently remove the deal from your pipeline.</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleting(null)}>Cancel</Button>
          <Button variant="destructive" onClick={confirmDelete}>Delete</Button>
        </div>
      </Modal>
    </div>
  );
}

function Info({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border/60 bg-card p-3">
      <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">{icon} {label}</p>
      <p className="mt-1 text-sm font-semibold">{value}</p>
    </div>
  );
}

function DealFormModal({
  open, onClose, title, description, form, setForm, onSubmit, submitLabel,
}: {
  open: boolean; onClose: () => void; title: string; description?: string;
  form: Omit<Deal, "id">; setForm: (v: Omit<Deal, "id">) => void;
  onSubmit: () => void; submitLabel: string;
}) {
  const set = <K extends keyof Omit<Deal, "id">>(k: K, v: Omit<Deal, "id">[K]) => setForm({ ...form, [k]: v });
  return (
    <Modal open={open} onClose={onClose} title={title} description={description} size="lg">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label>Deal name *</Label>
          <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Northwind — Annual Contract" />
        </div>
        <div>
          <Label>Customer</Label>
          <Select value={form.customer} onValueChange={(v) => set("customer", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{seedCustomers.map((c) => (<SelectItem key={c.id} value={c.company}>{c.company}</SelectItem>))}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>Owner</Label>
          <Select value={form.owner} onValueChange={(v) => set("owner", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{employees.map((e) => (<SelectItem key={e} value={e}>{e}</SelectItem>))}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>Amount ($)</Label>
          <Input type="number" min={0} value={form.amount} onChange={(e) => set("amount", Number(e.target.value) || 0)} />
        </div>
        <div>
          <Label>Probability (%)</Label>
          <Input type="number" min={0} max={100} value={form.probability} onChange={(e) => set("probability", Math.min(100, Math.max(0, Number(e.target.value) || 0)))} />
        </div>
        <div>
          <Label>Expected close date</Label>
          <Input type="date" value={form.closeDate} onChange={(e) => set("closeDate", e.target.value)} />
        </div>
        <div>
          <Label>Stage</Label>
          <Select value={form.stage} onValueChange={(v) => set("stage", v as DealStage)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{dealStages.map((s) => (<SelectItem key={s} value={s}>{s}</SelectItem>))}</SelectContent>
          </Select>
        </div>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button onClick={onSubmit} className="bg-gradient-primary text-primary-foreground">{submitLabel}</Button>
      </div>
    </Modal>
  );
}
