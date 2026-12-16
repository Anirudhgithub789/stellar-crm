import { createFileRoute } from "@tanstack/react-router";
import { Magnetic } from "@/components/app/motion";
import { SkeletonRows, SkeletonCards } from "@/components/app/Skeletons";
import { EmptyState as Empty } from "@/components/app/Illustrations";
import { useAuth } from "@/context/AuthContext";
import { useEffect, useMemo, useState } from "react";
import { meetingsService } from "@/services/crm";
import { apiError } from "@/services/api";
import { useCustomerOptions, useEmployeeOptions, type Option } from "@/hooks/use-crm-options";
import { matchOption, formatDate, localISODate } from "@/lib/normalize";
import {
  Plus,
  Video,
  MapPin,
  Phone,
  ChevronLeft,
  ChevronRight,
  Calendar as CalIcon,
  Clock,
  User,
  Pencil,
  Trash2,
  Eye,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { Modal } from "@/components/app/Modal";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  meetingTypes,
  meetingStatuses,
  meetingStatusTone,
  type Meeting,
  type MeetingType,
  type MeetingStatus,
} from "@/data/meetings";

/** A meeting plus the ids of its customer and host. */
type MeetingRow = Meeting & { customerId: string; ownerId: string };

/** The signed-in user if they are in the list, otherwise the first person. */
const defaultOwner = (list: { id: string }[], meId?: string) =>
  (list.find((e) => e.id === meId) ?? list[0])?.id ?? "";

export const Route = createFileRoute("/_app/meetings")({
  head: () => ({ meta: [{ title: "Meetings — PulseCRM" }] }),
  component: MeetingsPage,
});

const typeIcon = (t: MeetingType) =>
  t === "Video" ? (
    <Video className="h-4 w-4" />
  ) : t === "In-person" ? (
    <MapPin className="h-4 w-4" />
  ) : (
    <Phone className="h-4 w-4" />
  );

const empty = (): Omit<MeetingRow, "id"> => ({
  title: "",
  date: localISODate(),
  time: "10:00",
  duration: 30,
  type: "Video",
  with: "",
  customerId: "",
  status: "Confirmed",
  notes: "",
  owner: "",
  ownerId: "",
  location: "",
});

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function MeetingsPage() {
  const [rows, setRows] = useState<MeetingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [cursor, setCursor] = useState(() => startOfMonth(new Date()));
  const customers = useCustomerOptions();
  const { options: employees } = useEmployeeOptions();
  const { user } = useAuth();

  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<MeetingRow | null>(null);
  const [viewing, setViewing] = useState<MeetingRow | null>(null);
  const [deleting, setDeleting] = useState<MeetingRow | null>(null);
  const [form, setForm] = useState<Omit<MeetingRow, "id">>(empty());
  useEffect(() => {
    loadMeetings();
  }, []);

  const loadMeetings = async () => {
    try {
      const response = await meetingsService.list();

      const meetings: MeetingRow[] = response.data.map((m: any) => {
        // "2026-07-20T10:00:00" is a local time: read the parts directly so the day never shifts.
        const dt = String(m.meetingDateTime ?? "");
        return {
          id: String(m.id),
          title: m.title ?? "",
          date: dt.slice(0, 10),
          time: dt.slice(11, 16) || "00:00",
          duration: Number(m.durationMinutes ?? 30),
          type: matchOption(m.meetingType, meetingTypes, "In-person"),
          with: m.customer ? m.customer.customerName : "",
          customerId: m.customer ? String(m.customer.id) : "",
          status: matchOption(m.status, meetingStatuses, "Confirmed", {
            Scheduled: "Confirmed",
            Canceled: "Cancelled",
          }),
          notes: m.agenda ?? "",
          owner: m.assignedEmployee?.fullName ?? "",
          ownerId: m.assignedEmployee ? String(m.assignedEmployee.id) : "",
          location: m.location ?? "",
        };
      });

      setRows(meetings);
    } catch (error) {
      console.error(error);
      toast.error(apiError(error, "Failed to load meetings"));
    } finally {
      setLoading(false);
    }
  };

  const byDate = useMemo(() => {
    const m = new Map<string, MeetingRow[]>();
    rows.forEach((r) => {
      m.set(r.date, [...(m.get(r.date) ?? []), r]);
    });
    return m;
  }, [rows]);

  const upcoming = useMemo(() => {
    const today = localISODate();
    return [...rows]
      .filter((r) => r.date >= today)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
      .slice(0, 6);
  }, [rows]);

  // Calendar grid (Mon-start)
  const days = useMemo(() => {
    const first = startOfMonth(cursor);
    const startDay = (first.getDay() + 6) % 7; // shift so Monday = 0
    const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    const cells: { date: string | null; day: number | null }[] = [];
    for (let i = 0; i < startDay; i++) cells.push({ date: null, day: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const dateObj = new Date(cursor.getFullYear(), cursor.getMonth(), d);
      cells.push({ date: localISODate(dateObj), day: d });
    }
    while (cells.length % 7 !== 0) cells.push({ date: null, day: null });
    return cells;
  }, [cursor]);

  const monthLabel = cursor.toLocaleString(undefined, { month: "long", year: "numeric" });
  const todayISO = localISODate();

  const openAdd = (dateOverride?: string) => {
    setForm({
      ...empty(),
      date: dateOverride ?? localISODate(),
      customerId: customers[0]?.id ?? "",
      ownerId: defaultOwner(employees, user?.id),
    });
    setAddOpen(true);
  };
  const openEdit = (m: MeetingRow) => {
    setEditing(m);
    const { id: _id, ...rest } = m;
    setForm(rest);
  };

  const validate = () => {
    if (!form.title.trim()) return "Title is required";
    if (!form.customerId) return "Please choose a customer";
    if (!form.ownerId) return "Please choose a host";
    if (!form.date || !/^\d{2}:\d{2}$/.test(form.time)) return "Choose a date and time";
    return null;
  };

  const toPayload = () => ({
    title: form.title.trim(),
    agenda: form.notes?.trim() || null,
    meetingDateTime: `${form.date}T${form.time}:00`,
    location: form.location?.trim() || null,
    meetingType: form.type,
    durationMinutes: form.duration,
    customer: { id: Number(form.customerId) },
    assignedEmployee: { id: Number(form.ownerId) },
    status: form.status,
  });

  const saveNew = async () => {
    const problem = validate();
    if (problem) return toast.error(problem);
    try {
      await meetingsService.create(toPayload());
      await loadMeetings();
      setAddOpen(false);
      toast.success("Meeting created");
    } catch (error) {
      console.error(error);
      toast.error(apiError(error, "Failed to create meeting"));
    }
  };

  const saveEdit = async () => {
    if (!editing) return;
    const problem = validate();
    if (problem) return toast.error(problem);
    try {
      await meetingsService.update(editing.id, toPayload());
      await loadMeetings();
      setEditing(null);
      toast.success("Meeting updated");
    } catch (error) {
      console.error(error);
      toast.error(apiError(error, "Failed to update meeting"));
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await meetingsService.remove(deleting.id);
      await loadMeetings();
      setDeleting(null);
      toast.success("Meeting removed");
    } catch (error) {
      console.error(error);
      toast.error(apiError(error, "Failed to remove meeting"));
    }
  };

  return (
    <div>
      <PageHeader
        title="Meetings"
        description="Your calendar of customer conversations."
        actions={
          <Magnetic>
            <Button
              size="sm"
              onClick={() => openAdd()}
              className="bg-primary text-primary-foreground"
            >
              <Plus className="mr-2 h-4 w-4" /> Schedule
            </Button>
          </Magnetic>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="font-display flex items-center gap-2">
              <CalIcon className="h-5 w-5 text-primary" /> {monthLabel}
            </CardTitle>
            <div className="flex gap-1">
              <Button
                variant="outline"
                size="icon"
                aria-label="Previous month"
                onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCursor(startOfMonth(new Date()))}
              >
                Today
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label="Next month"
                onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="mb-2 grid grid-cols-7 gap-1 text-center text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {days.map((c, i) => {
                if (!c.date) return <div key={i} className="min-h-[80px] rounded-lg bg-muted/20" />;
                const list = byDate.get(c.date) ?? [];
                const isToday = c.date === todayISO;
                return (
                  <button
                    key={i}
                    onClick={() => openAdd(c.date!)}
                    className={cn(
                      "group min-h-[80px] rounded-lg border border-border/60 bg-card p-1.5 text-left transition-colors hover:border-primary/50 hover:bg-primary/5",
                      isToday && "border-primary bg-primary/5",
                    )}
                  >
                    <div
                      className={cn(
                        "mb-1 flex items-center justify-between text-xs font-semibold",
                        isToday && "text-primary",
                      )}
                    >
                      <span>{c.day}</span>
                      {list.length > 0 && (
                        <span className="rounded-full bg-primary/15 px-1.5 text-[10px] font-bold text-primary">
                          {list.length}
                        </span>
                      )}
                    </div>
                    <div className="space-y-0.5">
                      {list.slice(0, 2).map((m) => (
                        <div
                          key={m.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            setViewing(m);
                          }}
                          className="truncate rounded bg-primary px-1.5 py-0.5 text-[10px] font-medium text-primary-foreground"
                          title={m.title}
                        >
                          {m.time} {m.title}
                        </div>
                      ))}
                      {list.length > 2 && (
                        <p className="text-[10px] text-muted-foreground">+{list.length - 2} more</p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-display">Upcoming Meetings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading && <SkeletonCards count={2} />}
            {!loading && upcoming.length === 0 && (
              <Empty compact kind="meetings" title="No upcoming meetings" />
            )}
            {upcoming.map((m) => (
              <div
                key={m.id}
                className="group rounded-xl border border-border/60 bg-card p-3 transition-[color,background-color,border-color,box-shadow,transform,opacity] hover:-translate-y-0.5 hover:shadow-glow"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{m.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">with {m.with}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${meetingStatusTone[m.status]}`}
                  >
                    {m.status}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" /> {formatDate(m.date)} · {m.time}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    {typeIcon(m.type)} {m.type}
                  </span>
                </div>
                <div className="mt-2 flex gap-1">
                  <Button variant="ghost" size="sm" onClick={() => setViewing(m)}>
                    <Eye className="mr-1 h-3.5 w-3.5" /> View
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => openEdit(m)}>
                    <Pencil className="mr-1 h-3.5 w-3.5" /> Edit
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="mt-6">
        <h3 className="mb-3 font-display text-lg font-medium">All Meetings</h3>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {rows.map((m) => (
            <Card
              key={m.id}
              className="group transition-[color,background-color,border-color,box-shadow,transform,opacity] hover:-translate-y-0.5 hover:shadow-glow"
            >
              <CardHeader className="flex-row items-start justify-between space-y-0">
                <div className="min-w-0">
                  <CardTitle className="truncate font-display text-base">{m.title}</CardTitle>
                  <p className="mt-1 text-xs text-muted-foreground">with {m.with}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${meetingStatusTone[m.status]}`}
                >
                  {m.status}
                </span>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" /> {formatDate(m.date)} · {m.time} ({m.duration}
                    m)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    {typeIcon(m.type)} {m.type}
                  </span>
                </div>
                <div className="flex justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    title="View"
                    aria-label="View"
                    onClick={() => setViewing(m)}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Edit"
                    aria-label="Edit"
                    onClick={() => openEdit(m)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Delete"
                    aria-label="Delete"
                    onClick={() => setDeleting(m)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <MeetingFormModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Schedule Meeting"
        form={form}
        setForm={setForm}
        onSubmit={saveNew}
        submitLabel="Schedule"
        employees={employees}
        customers={customers}
      />
      <MeetingFormModal
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Edit Meeting"
        description={editing ? `${editing.title} · Meeting #${editing.id}` : undefined}
        form={form}
        setForm={setForm}
        onSubmit={saveEdit}
        submitLabel="Save Changes"
        employees={employees}
        customers={customers}
      />

      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing?.title ?? "Meeting"}
        description={viewing ? `${formatDate(viewing.date)} · ${viewing.time}` : undefined}
        size="lg"
      >
        {viewing && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-medium ${meetingStatusTone[viewing.status]}`}
              >
                {viewing.status}
              </span>
              <Badge variant="secondary" className="gap-1">
                {typeIcon(viewing.type)} {viewing.type}
              </Badge>
              <Badge variant="secondary">{viewing.duration} min</Badge>
              <Badge variant="secondary">Host · {viewing.owner}</Badge>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="With" icon={<User className="h-4 w-4" />} value={viewing.with} />
              <Field
                label="When"
                icon={<Clock className="h-4 w-4" />}
                value={`${formatDate(viewing.date)} · ${viewing.time}`}
              />
              {viewing.location && (
                <Field
                  label="Location"
                  icon={<MapPin className="h-4 w-4" />}
                  value={viewing.location}
                />
              )}
            </div>
            {viewing.notes && (
              <div className="rounded-lg border border-border/60 bg-muted/30 p-3">
                <p className="text-xs font-medium uppercase text-muted-foreground">Notes</p>
                <p className="mt-1 text-sm">{viewing.notes}</p>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  const m = viewing;
                  setViewing(null);
                  openEdit(m);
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
        title="Cancel meeting?"
        description={deleting?.title}
        size="sm"
      >
        <p className="text-sm text-muted-foreground">
          This will remove the meeting from your calendar.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleting(null)}>
            Keep
          </Button>
          <Button variant="destructive" onClick={confirmDelete}>
            Remove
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

function MeetingFormModal({
  open,
  onClose,
  title,
  description,
  form,
  setForm,
  onSubmit,
  submitLabel,
  employees,
  customers,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  form: Omit<MeetingRow, "id">;
  setForm: (v: Omit<MeetingRow, "id">) => void;
  onSubmit: () => void;
  submitLabel: string;
  employees: Option[];
  customers: Option[];
}) {
  const set = <K extends keyof Omit<MeetingRow, "id">>(k: K, v: Omit<MeetingRow, "id">[K]) =>
    setForm({ ...form, [k]: v });
  return (
    <Modal open={open} onClose={onClose} title={title} description={description} size="lg">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor="meetin-title">Title *</Label>
          <Input
            id="meetin-title"
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="e.g. Discovery — Northwind"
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
          <Label>Host *</Label>
          <Select value={form.ownerId} onValueChange={(v) => set("ownerId", v)}>
            <SelectTrigger aria-label="Host">
              <SelectValue placeholder="Choose a host" />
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
          <Label htmlFor="meetin-date">Date *</Label>
          <Input
            id="meetin-date"
            type="date"
            value={form.date}
            onChange={(e) => set("date", e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="meetin-time">Time *</Label>
          <Input
            id="meetin-time"
            type="time"
            value={form.time}
            onChange={(e) => set("time", e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="meetin-duration-min">Duration (min)</Label>
          <Input
            id="meetin-duration-min"
            type="number"
            min={15}
            step={15}
            value={form.duration}
            onChange={(e) => set("duration", Number(e.target.value) || 30)}
          />
        </div>
        <div>
          <Label>Type</Label>
          <Select value={form.type} onValueChange={(v) => set("type", v as MeetingType)}>
            <SelectTrigger aria-label="Type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {meetingTypes.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Status</Label>
          <Select value={form.status} onValueChange={(v) => set("status", v as MeetingStatus)}>
            <SelectTrigger aria-label="Status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {meetingStatuses.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="meetin-location-optional">Location (optional)</Label>
          <Input
            id="meetin-location-optional"
            value={form.location ?? ""}
            onChange={(e) => set("location", e.target.value)}
            placeholder="Meeting room, address or link"
          />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="meetin-notes">Notes</Label>
          <Textarea
            id="meetin-notes"
            rows={3}
            value={form.notes ?? ""}
            onChange={(e) => set("notes", e.target.value)}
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
