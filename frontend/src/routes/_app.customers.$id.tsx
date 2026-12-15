import { createFileRoute, Link } from "@tanstack/react-router";
import { EmptyState as Empty } from "@/components/app/Illustrations";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  Building2,
  User,
  CalendarClock,
  IndianRupee,
  CircleDot,
  Video,
  Pencil,
  Loader2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { customerStatuses, type Customer } from "@/data/customers";
import { dealStages, stageTone, type DealStage } from "@/data/deals";
import { meetingTypes, type MeetingType } from "@/data/meetings";
import { customersService, dealsService, meetingsService } from "@/services/crm";
import { apiError } from "@/services/api";
import {
  formatDate,
  formatMoney,
  initials,
  matchOption,
  parseLocal,
  timeAgo,
} from "@/lib/normalize";

export const Route = createFileRoute("/_app/customers/$id")({
  head: ({ params }) => ({ meta: [{ title: `Customer ${params.id} — PulseCRM` }] }),
  component: CustomerDetail,
});

const statusTone: Record<Customer["status"], string> = {
  Active: "bg-success/15 text-success",
  Trial: "bg-primary/15 text-primary",
  Churned: "bg-destructive/15 text-destructive",
  Prospect: "bg-warning/20 text-warning",
};

type CustomerDeal = {
  id: string;
  title: string;
  value: number;
  stage: DealStage;
  closeDate: string;
  createdAt: string;
};
type CustomerMeeting = {
  id: string;
  title: string;
  when: string;
  at: string;
  type: MeetingType;
  status: string;
};
type Activity = { at: string; who: string; what: string; tone: "success" | "primary" | "muted" };

/** Date in the user's chosen format, plus the time, e.g. "Dec 16, 2026, 3:00 PM". */
const formatWhen = (value: string) => {
  const d = parseLocal(value);
  if (!d) return "—";
  const time = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  return `${formatDate(value)}, ${time}`;
};

function CustomerDetail() {
  const { id } = Route.useParams();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [deals, setDeals] = useState<CustomerDeal[]>([]);
  const [meetings, setMeetings] = useState<CustomerMeeting[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setState("loading");
    (async () => {
      try {
        const [cRes, dRes, mRes] = await Promise.all([
          customersService.get(id),
          dealsService.list(),
          meetingsService.list(),
        ]);
        if (cancelled) return;
        const c = cRes.data;
        setCustomer({
          id: String(c.id),
          name: c.customerName ?? "",
          company: c.company ?? "",
          email: c.email ?? "",
          phone: c.phone ?? "",
          city: c.city ?? "",
          address: c.address ?? "",
          status: matchOption(c.status, customerStatuses, "Prospect"),
          assignedTo: c.assignedEmployee?.fullName ?? "Unassigned",
          notes: c.notes ?? "",
          createdAt: c.createdAt ?? "",
        });
        setDeals(
          (dRes.data as any[])
            .filter((d) => String(d.customer?.id) === String(c.id))
            .map((d) => ({
              id: String(d.id),
              title: d.dealName ?? "",
              value: Number(d.amount ?? 0),
              stage: matchOption(d.stage, dealStages, "New", { "Proposal Sent": "Proposal" }),
              closeDate: d.expectedClosingDate ?? "",
              createdAt: d.createdAt ?? "",
            })),
        );
        setMeetings(
          (mRes.data as any[])
            .filter((m) => String(m.customer?.id) === String(c.id))
            .map((m) => ({
              id: String(m.id),
              title: m.title ?? "",
              at: m.meetingDateTime ?? "",
              when: formatWhen(m.meetingDateTime),
              type: matchOption(m.meetingType, meetingTypes, "In-person"),
              status: m.status ?? "",
            }))
            .sort((a, b) => b.at.localeCompare(a.at)),
        );
        setState("ready");
      } catch (err: any) {
        if (cancelled) return;
        if (err?.response?.status === 404) {
          setState("missing");
        } else {
          setError(apiError(err, "Could not load this customer"));
          setState("error");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const activities = useMemo<Activity[]>(() => {
    if (!customer) return [];
    const list: Activity[] = [];
    if (customer.createdAt)
      list.push({
        at: customer.createdAt,
        who: "",
        what: "Customer added to the CRM",
        tone: "muted",
      });
    deals.forEach((d) => {
      if (d.createdAt)
        list.push({
          at: d.createdAt,
          who: customer.assignedTo,
          what: `opened deal “${d.title}”`,
          tone: "primary",
        });
      if (d.stage === "Won" && d.closeDate)
        list.push({
          at: d.closeDate,
          who: "Deal",
          what: `“${d.title}” won (${formatMoney(d.value)})`,
          tone: "success",
        });
    });
    meetings.forEach((m) =>
      list.push({ at: m.at, who: "Meeting", what: `“${m.title}”`, tone: "primary" }),
    );
    return list
      .filter((a) => parseLocal(a.at))
      .sort((a, b) => parseLocal(b.at)!.getTime() - parseLocal(a.at)!.getTime());
  }, [customer, deals, meetings]);

  if (state === "loading") {
    return (
      <div className="flex items-center justify-center py-24 text-muted-foreground">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading customer…
      </div>
    );
  }

  if (state !== "ready" || !customer) {
    return (
      <div className="mx-auto max-w-md py-24 text-center">
        <h1 className="font-display text-2xl font-medium">
          {state === "missing" ? "Customer not found" : "Something went wrong"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {state === "missing" ? "This customer may have been deleted." : error}
        </p>
        <Button asChild className="mt-6 bg-primary text-primary-foreground">
          <Link to="/customers">Back to customers</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm">
          <Link to="/customers">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to customers
          </Link>
        </Button>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <a href={`mailto:${customer.email}`}>
              <Mail className="mr-2 h-4 w-4" /> Email
            </a>
          </Button>
          <Button asChild variant="outline" size="sm">
            <a href={`tel:${customer.phone.replace(/\s/g, "")}`}>
              <Phone className="mr-2 h-4 w-4" /> Call
            </a>
          </Button>
          <Button asChild size="sm" className="bg-primary text-primary-foreground">
            <Link to="/customers" search={{ edit: String(customer.id) }}>
              <Pencil className="mr-2 h-4 w-4" /> Edit
            </Link>
          </Button>
        </div>
      </div>

      {/* Profile header */}
      <Card className="overflow-hidden">
        <CardContent className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <span
              aria-hidden
              className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-foreground text-lg font-medium text-background sm:h-16 sm:w-16"
            >
              {initials(customer.name)}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <h1 className="min-w-0 break-words font-display text-[22px] font-medium leading-tight tracking-[-0.03em] sm:text-[28px]">
                  {customer.name}
                </h1>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusTone[customer.status]}`}
                >
                  {customer.status}
                </span>
              </div>
              <p className="mt-1 break-words text-sm text-muted-foreground">
                {customer.company}
                <span aria-hidden> · </span>
                <span className="whitespace-nowrap">
                  Customer <span className="font-mono">#{customer.id}</span>
                </span>
              </p>
            </div>
          </div>
          <dl className="grid grid-cols-3 divide-x divide-border rounded-lg border border-border sm:min-w-[300px]">
            {[
              { label: "Deals", value: deals.length },
              { label: "Won", value: deals.filter((d) => d.stage === "Won").length },
              { label: "Meetings", value: meetings.length },
            ].map((s) => (
              <div key={s.label} className="flex flex-col-reverse px-4 py-3 text-center">
                <dt className="text-xs text-muted-foreground">{s.label}</dt>
                <dd className="font-display text-xl font-medium tabular-nums">{s.value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Left column: contact + notes */}
        <div className="space-y-4">
          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className="font-display text-base">Contact Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <InfoRow icon={Mail} label="Email" value={customer.email} />
              <InfoRow icon={Phone} label="Phone" value={customer.phone} />
              <InfoRow icon={MapPin} label="City" value={customer.city} />
              {customer.address && (
                <InfoRow icon={MapPin} label="Address" value={customer.address} />
              )}
              <InfoRow icon={Building2} label="Company" value={customer.company} />
              <InfoRow icon={User} label="Owner" value={customer.assignedTo} />
              <InfoRow
                icon={CalendarClock}
                label="Created"
                value={formatWhen(customer.createdAt)}
              />
            </CardContent>
          </Card>

          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className="font-display text-base">Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-line text-sm text-muted-foreground">
                {customer.notes ||
                  "No notes yet. Add context about this customer from the Edit form."}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Right column: tabs */}
        <div className="lg:col-span-2">
          <Tabs defaultValue="activity">
            <TabsList className="w-full justify-start">
              <TabsTrigger value="activity">Activity</TabsTrigger>
              <TabsTrigger value="deals">Deals</TabsTrigger>
              <TabsTrigger value="meetings">Meetings</TabsTrigger>
            </TabsList>

            <TabsContent value="activity" className="mt-4">
              <Card className="shadow-soft">
                <CardHeader>
                  <CardTitle className="font-display text-base">Activity Timeline</CardTitle>
                </CardHeader>
                <CardContent>
                  {activities.length === 0 ? (
                    <EmptyState text="No activity yet." />
                  ) : (
                    <ul className="space-y-4">
                      {activities.map((a, i) => (
                        <li key={i} className="flex gap-3">
                          <div className="mt-1 flex flex-col items-center">
                            <CircleDot
                              className={`h-3 w-3 ${
                                a.tone === "success"
                                  ? "text-success"
                                  : a.tone === "primary"
                                    ? "text-primary"
                                    : "text-muted-foreground"
                              }`}
                            />
                            {i !== activities.length - 1 && (
                              <span className="mt-1 h-full w-px bg-border" />
                            )}
                          </div>
                          <div className="min-w-0 pb-3">
                            <p className="text-sm">
                              {a.who && <span className="font-semibold">{a.who} </span>}
                              {a.what}
                            </p>
                            <p className="text-xs text-muted-foreground">{timeAgo(a.at)}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="deals" className="mt-4">
              <Card className="shadow-soft">
                <CardHeader>
                  <CardTitle className="font-display text-base">Deals</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {deals.length === 0 && <EmptyState text="No deals with this customer yet." />}
                  {deals.map((d) => (
                    <div
                      key={d.id}
                      className="flex items-center gap-3 rounded-xl border border-border/60 bg-card p-3 transition-colors hover:bg-muted/40"
                    >
                      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                        <IndianRupee className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{d.title}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          Expected close {formatDate(d.closeDate)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">{formatMoney(d.value)}</p>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${stageTone[d.stage]}`}
                        >
                          {d.stage}
                        </span>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="meetings" className="mt-4">
              <Card className="shadow-soft">
                <CardHeader>
                  <CardTitle className="font-display text-base">Meeting History</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {meetings.length === 0 && (
                    <EmptyState text="No meetings with this customer yet." />
                  )}
                  {meetings.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center gap-3 rounded-xl border border-border/60 bg-card p-3 transition-colors hover:bg-muted/40"
                    >
                      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                        {m.type === "Video" ? (
                          <Video className="h-5 w-5" />
                        ) : m.type === "Phone" ? (
                          <Phone className="h-5 w-5" />
                        ) : (
                          <MapPin className="h-5 w-5" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{m.title}</p>
                        <p className="truncate text-xs text-muted-foreground">{m.when}</p>
                      </div>
                      <Badge variant="secondary">{m.type}</Badge>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  const kind = /deal/i.test(text) ? "deals" : /meeting/i.test(text) ? "meetings" : "activity";
  return <Empty compact kind={kind} title={text} />;
}

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="truncate font-medium">{value || "—"}</p>
      </div>
    </div>
  );
}
