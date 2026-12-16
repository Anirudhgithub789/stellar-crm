import { createFileRoute, Link } from "@tanstack/react-router";
import { Magnetic } from "@/components/app/motion";
import { SkeletonRows, SkeletonCards } from "@/components/app/Skeletons";
import { EmptyState as Empty } from "@/components/app/Illustrations";
import { useEffect, useMemo, useState } from "react";
import { customersService } from "@/services/crm";
import { apiError } from "@/services/api";
import { useEmployeeOptions, type Option } from "@/hooks/use-crm-options";
import { matchOption } from "@/lib/normalize";
import {
  Plus,
  Search,
  Download,
  Filter,
  ArrowUpDown,
  Eye,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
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
import { customerStatuses, type Customer } from "@/data/customers";

const NONE = "none";

export const Route = createFileRoute("/_app/customers/")({
  head: () => ({ meta: [{ title: "Customers — PulseCRM" }] }),
  validateSearch: (s: Record<string, unknown>): { q?: string; edit?: string } => ({
    q: typeof s.q === "string" && s.q ? s.q : undefined,
    // ?edit=<id> opens that customer's edit form (used by the customer details page).
    edit: typeof s.edit === "string" || typeof s.edit === "number" ? String(s.edit) : undefined,
  }),
  component: CustomersPage,
});

const statusTone: Record<Customer["status"], string> = {
  Active: "bg-success/15 text-success",
  Trial: "bg-primary/15 text-primary",
  Churned: "bg-destructive/15 text-destructive",
  Prospect: "bg-warning/20 text-warning",
};

type SortKey = keyof Pick<Customer, "id" | "name" | "company" | "city" | "status" | "assignedTo">;

const emptyForm = (): Omit<Customer, "id" | "createdAt"> => ({
  name: "",
  company: "",
  email: "",
  phone: "",
  city: "",
  status: "Prospect",
  assignedTo: "",
  assignedToId: NONE,
  address: "",
  notes: "",
});

function CustomersPage() {
  const search = Route.useSearch();
  const { options: employees } = useEmployeeOptions();
  const [rows, setRows] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(search.q ?? "");
  useEffect(() => {
    if (search.q !== undefined) setQuery(search.q);
  }, [search.q]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [ownerFilter, setOwnerFilter] = useState<string>("all");
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({
    key: "id",
    dir: "desc",
  });
  const [page, setPage] = useState(1);
  const pageSize = 8;
  useEffect(() => {
    loadCustomers();
  }, []);
  const navigate = Route.useNavigate();
  useEffect(() => {
    if (!search.edit) return;
    const target = rows.find((r) => String(r.id) === search.edit);
    if (!target) return;
    openEdit(target);
    navigate({ search: (prev) => ({ ...prev, edit: undefined }), replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.edit, rows]);

  const loadCustomers = async () => {
    try {
      const response = await customersService.list();

      const customers: Customer[] = response.data.map((c: any) => ({
        id: String(c.id),
        name: c.customerName ?? "",
        company: c.company ?? "",
        email: c.email ?? "",
        phone: c.phone ?? "",
        city: c.city ?? "",
        address: c.address ?? "",
        status: matchOption(c.status, customerStatuses, "Prospect"),
        assignedTo: c.assignedEmployee?.fullName ?? "Unassigned",
        assignedToId: c.assignedEmployee ? String(c.assignedEmployee.id) : NONE,
        createdAt: c.createdAt ?? "",
        notes: c.notes ?? "",
      }));

      setRows(customers);
    } catch (error) {
      console.error("Failed to load customers", error);
      toast.error(apiError(error, "Failed to load customers"));
    } finally {
      setLoading(false);
    }
  };

  // Modals
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [deleting, setDeleting] = useState<Customer | null>(null);
  const [form, setForm] = useState<Omit<Customer, "id" | "createdAt">>(emptyForm());

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let out = rows.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (ownerFilter !== "all" && r.assignedTo !== ownerFilter) return false;
      if (!q) return true;
      return [r.id, r.name, r.company, r.email, r.city, r.assignedTo]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
    out = [...out].sort((a, b) => {
      if (sort.key === "id") {
        const d = Number(a.id) - Number(b.id);
        return sort.dir === "asc" ? d : -d;
      }
      const va = String(a[sort.key]).toLowerCase();
      const vb = String(b[sort.key]).toLowerCase();
      if (va < vb) return sort.dir === "asc" ? -1 : 1;
      if (va > vb) return sort.dir === "asc" ? 1 : -1;
      return 0;
    });
    return out;
  }, [rows, query, statusFilter, ownerFilter, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const toggleSort = (key: SortKey) =>
    setSort((s) => ({ key, dir: s.key === key && s.dir === "asc" ? "desc" : "asc" }));

  const exportCsv = () => {
    const headers = ["ID", "Name", "Company", "Email", "Phone", "City", "Status", "Assigned To"];
    const csv = [
      headers.join(","),
      ...filtered.map((r) =>
        [r.id, r.name, r.company, r.email, r.phone, r.city, r.status, r.assignedTo]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(","),
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "customers.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} customers`);
  };

  const openAdd = () => {
    setForm(emptyForm());
    setAddOpen(true);
  };
  const openEdit = (c: Customer) => {
    setEditing(c);
    setForm({
      name: c.name,
      company: c.company,
      email: c.email,
      phone: c.phone,
      city: c.city,
      status: c.status,
      assignedTo: c.assignedTo,
      assignedToId: c.assignedToId ?? NONE,
      address: c.address ?? "",
      notes: c.notes ?? "",
    });
  };

  const toPayload = () => ({
    customerName: form.name.trim(),
    company: form.company.trim(),
    email: form.email.trim(),
    phone: form.phone.trim(),
    city: form.city.trim(),
    address: form.address?.trim() || null,
    status: form.status,
    notes: form.notes?.trim() || null,
    assignedEmployee:
      form.assignedToId && form.assignedToId !== NONE ? { id: Number(form.assignedToId) } : null,
  });

  const validate = () => {
    if (!form.name.trim()) return "Full name is required";
    if (!form.company.trim()) return "Company is required";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return "Enter a valid email";
    if (!form.phone.trim()) return "Phone is required";
    if (!form.city.trim()) return "City is required";
    return null;
  };

  const saveNew = async () => {
    const problem = validate();
    if (problem) return toast.error(problem);
    try {
      await customersService.create(toPayload());
      await loadCustomers();
      setAddOpen(false);
      setForm(emptyForm());
      toast.success("Customer added successfully");
    } catch (error) {
      console.error(error);
      toast.error(apiError(error, "Failed to add customer"));
    }
  };

  const saveEdit = async () => {
    if (!editing) return;
    const problem = validate();
    if (problem) return toast.error(problem);
    try {
      await customersService.update(editing.id, toPayload());
      await loadCustomers();
      setEditing(null);
      toast.success("Customer updated successfully");
    } catch (error) {
      console.error(error);
      toast.error(apiError(error, "Failed to update customer"));
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;

    try {
      await customersService.remove(deleting.id);

      await loadCustomers();

      setDeleting(null);

      toast.success("Customer deleted successfully");
    } catch (error) {
      console.error(error);
      toast.error(apiError(error, "Failed to delete customer"));
    }
  };

  const SortableHead = ({
    label,
    k,
    className,
  }: {
    label: string;
    k: SortKey;
    className?: string;
  }) => (
    <TableHead
      className={className}
      aria-sort={sort.key === k ? (sort.dir === "asc" ? "ascending" : "descending") : undefined}
    >
      <button
        type="button"
        onClick={() => toggleSort(k)}
        className="-my-2 inline-flex min-h-10 items-center gap-1 rounded uppercase hover:text-foreground"
      >
        {label}
        <ArrowUpDown className={`h-3 w-3 ${sort.key === k ? "text-primary" : ""}`} />
      </button>
    </TableHead>
  );

  return (
    <div>
      <PageHeader
        title="Customers"
        description="Manage every account across your workspace."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={exportCsv}>
              <Download className="mr-2 h-4 w-4" /> Export CSV
            </Button>
            <Magnetic>
              <Button size="sm" onClick={openAdd} className="bg-primary text-primary-foreground">
                <Plus className="mr-2 h-4 w-4" /> Add Customer
              </Button>
            </Magnetic>
          </>
        }
      />

      <Card>
        <CardContent className="p-4 sm:p-6">
          {/* Toolbar */}
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Search customers"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by name, company, email, city…"
                className="h-10 pl-10"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <Select
                value={statusFilter}
                onValueChange={(v) => {
                  setStatusFilter(v);
                  setPage(1);
                }}
              >
                <SelectTrigger aria-label="Filter by status" className="h-10 w-[140px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  {customerStatuses.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={ownerFilter}
                onValueChange={(v) => {
                  setOwnerFilter(v);
                  setPage(1);
                }}
              >
                <SelectTrigger aria-label="Filter by owner" className="h-10 w-[160px]">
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
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <SortableHead label="ID" k="id" className="hidden xl:table-cell" />
                  <SortableHead label="Customer" k="name" />
                  <SortableHead label="Company" k="company" />
                  <TableHead className="hidden xl:table-cell">Email</TableHead>
                  <TableHead className="hidden 2xl:table-cell">Phone</TableHead>
                  <SortableHead label="City" k="city" className="hidden xl:table-cell" />
                  <SortableHead label="Status" k="status" />
                  <SortableHead label="Owner" k="assignedTo" />
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && <SkeletonRows />}
                {!loading && pageRows.length === 0 && (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={9}>
                      <Empty
                        kind="customers"
                        title="No customers match"
                        description="Try a different search, or clear the status and owner filters."
                      />
                    </TableCell>
                  </TableRow>
                )}
                {pageRows.map((c) => (
                  <TableRow key={c.id} className="hover:bg-muted/40">
                    <TableCell className="hidden font-mono text-xs text-muted-foreground xl:table-cell">
                      {c.id}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          <AvatarFallback className="bg-foreground text-xs font-semibold text-background">
                            {c.name
                              .split(" ")
                              .map((s) => s[0])
                              .slice(0, 2)
                              .join("")}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <Link
                            to="/customers/$id"
                            params={{ id: c.id }}
                            className="truncate text-sm font-semibold hover:text-primary hover:underline"
                          >
                            {c.name}
                          </Link>
                          <p className="truncate text-xs text-muted-foreground lg:hidden">
                            {c.email}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{c.company}</TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground xl:table-cell">
                      {c.email}
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground tabular-nums 2xl:table-cell">
                      {c.phone}
                    </TableCell>
                    <TableCell className="hidden text-sm xl:table-cell">{c.city}</TableCell>
                    <TableCell>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusTone[c.status]}`}
                      >
                        {c.status}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="font-medium xl:whitespace-nowrap">
                        {c.assignedTo}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button
                          asChild
                          variant="ghost"
                          size="icon"
                          title="View"
                          aria-label="View customer"
                        >
                          <Link to="/customers/$id" params={{ id: c.id }}>
                            <Eye className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Edit"
                          onClick={() => openEdit(c)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Delete"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeleting(c)}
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

          {/* Pagination */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
            <p>
              Showing <strong className="text-foreground">{pageRows.length}</strong> of{" "}
              <strong className="text-foreground">{filtered.length}</strong> customers
            </p>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              {Array.from({ length: totalPages }).map((_, i) => {
                const n = i + 1;
                return (
                  <Button
                    key={n}
                    variant={n === currentPage ? "default" : "outline"}
                    size="sm"
                    className={n === currentPage ? "bg-primary text-primary-foreground" : ""}
                    onClick={() => setPage(n)}
                  >
                    {n}
                  </Button>
                );
              })}
              <Button
                variant="outline"
                size="icon"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Add / Edit form */}
      <CustomerFormModal
        open={addOpen}
        title="Add Customer"
        description="Create a new customer record."
        form={form}
        setForm={setForm}
        onClose={() => setAddOpen(false)}
        onSubmit={saveNew}
        submitLabel="Add Customer"
        employees={employees}
      />
      <CustomerFormModal
        open={!!editing}
        title="Edit Customer"
        description={editing ? `${editing.name} · Customer #${editing.id}` : undefined}
        form={form}
        setForm={setForm}
        onClose={() => setEditing(null)}
        onSubmit={saveEdit}
        submitLabel="Save Changes"
        employees={employees}
      />

      {/* Delete confirm */}
      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Delete customer?"
        description={deleting ? `${deleting.name} · ${deleting.company}` : undefined}
        size="sm"
      >
        <p className="text-sm text-muted-foreground">
          This cannot be undone. A customer who still has deals or meetings can't be deleted: remove
          or reassign those first.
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

function CustomerFormModal({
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
  form: Omit<Customer, "id" | "createdAt">;
  setForm: React.Dispatch<React.SetStateAction<Omit<Customer, "id" | "createdAt">>>;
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
        <div className="space-y-1.5 sm:col-span-1">
          <Label htmlFor="custom-full-name">Full name *</Label>
          <Input
            id="custom-full-name"
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
          />
        </div>
        <div className="space-y-1.5 sm:col-span-1">
          <Label htmlFor="custom-company">Company *</Label>
          <Input
            id="custom-company"
            value={form.company}
            onChange={(e) => set("company", e.target.value)}
          />
        </div>
        <div className="space-y-1.5 sm:col-span-1">
          <Label htmlFor="custom-email">Email *</Label>
          <Input
            id="custom-email"
            type="email"
            value={form.email}
            onChange={(e) => set("email", e.target.value)}
          />
        </div>
        <div className="space-y-1.5 sm:col-span-1">
          <Label htmlFor="custom-phone">Phone *</Label>
          <Input
            id="custom-phone"
            value={form.phone}
            onChange={(e) => set("phone", e.target.value)}
          />
        </div>
        <div className="space-y-1.5 sm:col-span-1">
          <Label htmlFor="custom-city">City *</Label>
          <Input id="custom-city" value={form.city} onChange={(e) => set("city", e.target.value)} />
        </div>
        <div className="space-y-1.5 sm:col-span-1">
          <Label htmlFor="custom-address">Address</Label>
          <Input
            id="custom-address"
            value={form.address ?? ""}
            onChange={(e) => set("address", e.target.value)}
          />
        </div>
        <div className="space-y-1.5 sm:col-span-1">
          <Label>Status</Label>
          <Select value={form.status} onValueChange={(v) => set("status", v as Customer["status"])}>
            <SelectTrigger aria-label="Status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {customerStatuses.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label>Assigned employee</Label>
          <Select value={form.assignedToId ?? NONE} onValueChange={(v) => set("assignedToId", v)}>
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
          <Label>Notes</Label>
          <textarea
            value={form.notes ?? ""}
            onChange={(e) => set("notes", e.target.value)}
            rows={3}
            className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
