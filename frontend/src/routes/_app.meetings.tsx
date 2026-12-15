import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { meetingsService, customersService, employeesService } from "@/services/crm";
import {
  Plus, Video, MapPin, Phone, ChevronLeft, ChevronRight, Calendar as CalIcon, Clock, User, Pencil, Trash2, Eye,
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
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  meetingTypes, meetingStatuses, meetingStatusTone,
  type Meeting, type MeetingType, type MeetingStatus,
} from "@/data/meetings";


export const Route = createFileRoute("/_app/meetings")({
  head: () => ({ meta: [{ title: "Meetings — PulseCRM" }] }),
  component: MeetingsPage,
});

const typeIcon = (t: MeetingType) =>
  t === "Video" ? <Video className="h-4 w-4" /> : t === "In-person" ? <MapPin className="h-4 w-4" /> : <Phone className="h-4 w-4" />;

const empty = (): Omit<Meeting, "id"> => ({
  title: "", date: new Date().toISOString().slice(0, 10), time: "10:00", duration: 30,
  type: "Video", with: "", status: "Confirmed", notes: "", owner: "",
});

function startOfMonth(d: Date) { return new Date(d.getFullYear(), d.getMonth(), 1); }

function MeetingsPage() {
  const [rows, setRows] = useState<Meeting[]>([]);
  const [cursor, setCursor] = useState(() => startOfMonth(new Date()));
  const [customers, setCustomers] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);

  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<Meeting | null>(null);
  const [viewing, setViewing] = useState<Meeting | null>(null);
  const [deleting, setDeleting] = useState<Meeting | null>(null);
  const [form, setForm] = useState<Omit<Meeting, "id">>(empty());
  useEffect(() => {
  loadMeetings();
  loadCustomers();
  loadEmployees();
}, []);

const loadMeetings = async () => {
  try {
    const response = await meetingsService.list();

    const meetings: Meeting[] = response.data.map((m: any) => {
      const dateTime = new Date(m.meetingDateTime);

      return {
        id: String(m.id),
        title: m.title,
        date: dateTime.toISOString().slice(0, 10),
        time: dateTime.toTimeString().slice(0, 5),
        duration: 30,
        type: "In-person",
        with: m.customer?.customerName ?? "",
        status: m.status === "SCHEDULED" ? "Confirmed" : m.status,
        notes: m.agenda ?? "",
        owner: m.assignedEmployee?.fullName ?? "",
        location: m.location ?? "",
      };
    });

    setRows(meetings);
  } catch (error) {
    console.error(error);
    toast.error("Failed to load meetings");
  }
};

const loadCustomers = async () => {
  try {
    const response = await customersService.list();
    setCustomers(response.data);
  } catch (error) {
    console.error(error);
    toast.error("Failed to load customers");
  }
};

const loadEmployees = async () => {
  try {
    const response = await employeesService.list();
    setEmployees(response.data);
  } catch (error) {
    console.error(error);
    toast.error("Failed to load employees");
  }
};

  const byDate = useMemo(() => {
    const m = new Map<string, Meeting[]>();
    rows.forEach((r) => { m.set(r.date, [...(m.get(r.date) ?? []), r]); });
    return m;
  }, [rows]);

  const upcoming = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return [...rows].filter((r) => r.date >= today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 6);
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
      cells.push({ date: dateObj.toISOString().slice(0, 10), day: d });
    }
    while (cells.length % 7 !== 0) cells.push({ date: null, day: null });
    return cells;
  }, [cursor]);

  const monthLabel = cursor.toLocaleString(undefined, { month: "long", year: "numeric" });
  const todayISO = new Date().toISOString().slice(0, 10);

  const openAdd = (dateOverride?: string) => { setForm({ ...empty(), date: dateOverride ?? empty().date }); setAddOpen(true); };
  const openEdit = (m: Meeting) => { setEditing(m); const { id: _id, ...rest } = m; setForm(rest); };
  const saveNew = async () => {
  try {
    const customer = customers.find(
      (c) => c.customerName === form.with
    );

    const employee = employees.find(
      (e) => e.fullName === form.owner
    );

    if (!customer) {
      toast.error("Please select a customer");
      return;
    }

    if (!employee) {
      toast.error("Please select an owner");
      return;
    }

    const meetingDateTime = `${form.date}T${form.time}:00`;

    const payload = {
      title: form.title,
      agenda: form.notes,
      meetingDateTime,
      location: form.location,
      customer: {
        id: customer.id,
      },
      assignedEmployee: {
        id: employee.id,
      },
      status: form.status === "Confirmed" ? "SCHEDULED" : form.status.toUpperCase(),
    };

    const response = await meetingsService.create(payload);

    const created = response.data;
    const dateTime = new Date(created.meetingDateTime);

    const newMeeting: Meeting = {
      id: String(created.id),
      title: created.title,
      date: dateTime.toISOString().slice(0, 10),
      time: dateTime.toTimeString().slice(0, 5),
      duration: form.duration,
      type: form.type,
      with: created.customer?.customerName ?? form.with,
      status: form.status,
      notes: created.agenda ?? form.notes,
      owner: created.assignedEmployee?.fullName ?? form.owner,
      location: created.location ?? form.location,
    };

    setRows((r) => [newMeeting, ...r]);
    setAddOpen(false);
    toast.success("Meeting created");
  } catch (error) {
    console.error(error);
    toast.error("Failed to create meeting");
  }
};
  const saveEdit = async () => {
  if (!editing) return;

  try {
    const customer = customers.find(
      (c) => c.customerName === form.with
    );

    const employee = employees.find(
      (e) => e.fullName === form.owner
    );

    if (!customer) {
      toast.error("Please select a customer");
      return;
    }

    if (!employee) {
      toast.error("Please select an owner");
      return;
    }

    const meetingDateTime = `${form.date}T${form.time}:00`;

    const payload = {
      title: form.title,
      agenda: form.notes,
      meetingDateTime,
      location: form.location || null,
      customer: {
        id: customer.id,
      },
      assignedEmployee: {
        id: employee.id,
      },
      status:
        form.status === "Confirmed"
          ? "SCHEDULED"
          : form.status.toUpperCase(),
    };

    await meetingsService.update(editing.id, payload);

    await loadMeetings();

    setEditing(null);
    toast.success("Meeting updated");
  } catch (error) {
    console.error(error);
    toast.error("Failed to update meeting");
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
    toast.error("Failed to remove meeting");
  }
};

  return (
    <div>
      <PageHeader
        title="Meetings"
        description="Your calendar of customer conversations."
        actions={
          <Button size="sm" onClick={() => openAdd()} className="bg-gradient-primary text-primary-foreground">
            <Plus className="mr-2 h-4 w-4" /> Schedule
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2 shadow-soft">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="font-display flex items-center gap-2"><CalIcon className="h-5 w-5 text-primary" /> {monthLabel}</CardTitle>
            <div className="flex gap-1">
              <Button variant="outline" size="icon" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}><ChevronLeft className="h-4 w-4" /></Button>
              <Button variant="outline" size="sm" onClick={() => setCursor(startOfMonth(new Date()))}>Today</Button>
              <Button variant="outline" size="icon" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}><ChevronRight className="h-4 w-4" /></Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="mb-2 grid grid-cols-7 gap-1 text-center text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (<div key={d}>{d}</div>))}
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
                    <div className={cn("mb-1 flex items-center justify-between text-xs font-semibold", isToday && "text-primary")}>
                      <span>{c.day}</span>
                      {list.length > 0 && <span className="rounded-full bg-primary/15 px-1.5 text-[10px] font-bold text-primary">{list.length}</span>}
                    </div>
                    <div className="space-y-0.5">
                      {list.slice(0, 2).map((m) => (
                        <div
                          key={m.id}
                          onClick={(e) => { e.stopPropagation(); setViewing(m); }}
                          className="truncate rounded bg-gradient-primary/90 px-1.5 py-0.5 text-[10px] font-medium text-primary-foreground"
                          title={m.title}
                        >
                          {m.time} {m.title}
                        </div>
                      ))}
                      {list.length > 2 && <p className="text-[10px] text-muted-foreground">+{list.length - 2} more</p>}
                    </div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-soft">
          <CardHeader><CardTitle className="font-display">Upcoming Meetings</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {upcoming.length === 0 && <p className="text-sm text-muted-foreground">No upcoming meetings.</p>}
            {upcoming.map((m) => (
              <div key={m.id} className="group rounded-xl border border-border/60 bg-card p-3 transition-all hover:-translate-y-0.5 hover:shadow-glow">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{m.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">with {m.with}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${meetingStatusTone[m.status]}`}>{m.status}</span>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> {m.date} · {m.time}</span>
                  <span className="inline-flex items-center gap-1">{typeIcon(m.type)} {m.type}</span>
                </div>
                <div className="mt-2 flex gap-1">
                  <Button variant="ghost" size="sm" onClick={() => setViewing(m)}><Eye className="mr-1 h-3.5 w-3.5" /> View</Button>
                  <Button variant="ghost" size="sm" onClick={() => openEdit(m)}><Pencil className="mr-1 h-3.5 w-3.5" /> Edit</Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="mt-6">
        <h3 className="mb-3 font-display text-lg font-bold">All Meetings</h3>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {rows.map((m) => (
            <Card key={m.id} className="group shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-glow">
              <CardHeader className="flex-row items-start justify-between space-y-0">
                <div className="min-w-0">
                  <CardTitle className="truncate font-display text-base">{m.title}</CardTitle>
                  <p className="mt-1 text-xs text-muted-foreground">with {m.with}</p>
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${meetingStatusTone[m.status]}`}>{m.status}</span>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> {m.date} · {m.time} ({m.duration}m)</span>
                  <span className="inline-flex items-center gap-1">{typeIcon(m.type)} {m.type}</span>
                </div>
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="icon" onClick={() => setViewing(m)}><Eye className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" onClick={() => openEdit(m)}><Pencil className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" onClick={() => setDeleting(m)} className="text-destructive hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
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
/>
<MeetingFormModal
  open={!!editing}
  onClose={() => setEditing(null)}
  title="Edit Meeting"
  description={editing?.id}
  form={form}
  setForm={setForm}
  onSubmit={saveEdit}
  submitLabel="Save Changes"
  employees={employees}
/>

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing?.title ?? "Meeting"} description={viewing ? `${viewing.date} · ${viewing.time}` : undefined} size="lg">
        {viewing && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${meetingStatusTone[viewing.status]}`}>{viewing.status}</span>
              <Badge variant="secondary" className="gap-1">{typeIcon(viewing.type)} {viewing.type}</Badge>
              <Badge variant="secondary">{viewing.duration} min</Badge>
              <Badge variant="secondary">Host · {viewing.owner}</Badge>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="With" icon={<User className="h-4 w-4" />} value={viewing.with} />
              <Field label="When" icon={<Clock className="h-4 w-4" />} value={`${viewing.date} · ${viewing.time}`} />
              {viewing.location && <Field label="Location" icon={<MapPin className="h-4 w-4" />} value={viewing.location} />}
            </div>
            {viewing.notes && (
              <div className="rounded-lg border border-border/60 bg-muted/30 p-3">
                <p className="text-xs font-medium uppercase text-muted-foreground">Notes</p>
                <p className="mt-1 text-sm">{viewing.notes}</p>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => { const m = viewing; setViewing(null); openEdit(m); }}><Pencil className="mr-2 h-4 w-4" /> Edit</Button>
              <Button onClick={() => setViewing(null)} className="bg-gradient-primary text-primary-foreground">Close</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!deleting} onClose={() => setDeleting(null)} title="Cancel meeting?" description={deleting?.title} size="sm">
        <p className="text-sm text-muted-foreground">This will remove the meeting from your calendar.</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleting(null)}>Keep</Button>
          <Button variant="destructive" onClick={confirmDelete}>Remove</Button>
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
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  form: Omit<Meeting, "id">;
  setForm: (v: Omit<Meeting, "id">) => void;
  onSubmit: () => void;
  submitLabel: string;
  employees: any[];
}) {
  const set = <K extends keyof Omit<Meeting, "id">>(k: K, v: Omit<Meeting, "id">[K]) => setForm({ ...form, [k]: v });
  return (
    <Modal open={open} onClose={onClose} title={title} description={description} size="lg">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><Label>Title *</Label><Input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Discovery — Northwind" /></div>
        <div><Label>With</Label><Input value={form.with} onChange={(e) => set("with", e.target.value)} placeholder="Contact name" /></div>
        <div>
          <Label>Host</Label>
          <Select value={form.owner} onValueChange={(v) => set("owner", v)}>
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
        <div><Label>Date</Label><Input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} /></div>
        <div><Label>Time</Label><Input type="time" value={form.time} onChange={(e) => set("time", e.target.value)} /></div>
        <div><Label>Duration (min)</Label><Input type="number" min={15} step={15} value={form.duration} onChange={(e) => set("duration", Number(e.target.value) || 30)} /></div>
        <div>
          <Label>Type</Label>
          <Select value={form.type} onValueChange={(v) => set("type", v as MeetingType)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{meetingTypes.map((t) => (<SelectItem key={t} value={t}>{t}</SelectItem>))}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>Status</Label>
          <Select value={form.status} onValueChange={(v) => set("status", v as MeetingStatus)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{meetingStatuses.map((s) => (<SelectItem key={s} value={s}>{s}</SelectItem>))}</SelectContent>
          </Select>
        </div>
        <div className="sm:col-span-2"><Label>Location (optional)</Label><Input value={form.location ?? ""} onChange={(e) => set("location", e.target.value)} placeholder="Meeting room, address or link" /></div>
        <div className="sm:col-span-2"><Label>Notes</Label><Textarea rows={3} value={form.notes ?? ""} onChange={(e) => set("notes", e.target.value)} /></div>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button onClick={onSubmit} className="bg-gradient-primary text-primary-foreground">{submitLabel}</Button>
      </div>
    </Modal>
  );
}
