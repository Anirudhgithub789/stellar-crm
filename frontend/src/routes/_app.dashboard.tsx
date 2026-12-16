import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Stagger, StaggerItem, Magnetic } from "@/components/app/motion";
import { EmptyState as Empty } from "@/components/app/Illustrations";
import {
  Users,
  UserPlus,
  Trophy,
  XCircle,
  IndianRupee,
  CalendarClock,
  Plus,
  Download,
  ArrowUpRight,
  CircleDot,
  Eye,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import {
  dashboardService,
  customersService,
  dealsService,
  employeesService,
  meetingsService,
  leadsService,
} from "@/services/crm";
import { apiError } from "@/services/api";
import { customerStatuses, type Customer } from "@/data/customers";
import { formatMoney, initials, matchOption, parseLocal, timeAgo } from "@/lib/normalize";
import { StatCard } from "@/components/app/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

/** Short rupee labels for chart axes: ₹950, ₹12K, ₹1.2L, ₹3Cr. */
function compactMoney(v: number) {
  if (v >= 1e7) return `₹${+(v / 1e7).toFixed(1)}Cr`;
  if (v >= 1e5) return `₹${+(v / 1e5).toFixed(1)}L`;
  if (v >= 1e3) return `₹${+(v / 1e3).toFixed(1)}K`;
  return `₹${v}`;
}

export const Route = createFileRoute("/_app/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — PulseCRM" }] }),
  component: DashboardPage,
});

type Dashboard = {
  totalCustomers: number;
  totalLeads: number;
  totalDeals: number;
  totalTasks: number;
  totalMeetings: number;
  totalRevenue: number;
  dealsWon: number;
  dealsLost: number;
  openDeals: number;
  pipelineValue: number;
  openTasks: number;
  upcomingMeetings: number;
  monthlySales: { m: string; sales: number; revenue: number }[];
  leadSources: { name: string; value: number }[];
  leadFunnel: { name: string; value: number }[];
};

const emptyDashboard: Dashboard = {
  totalCustomers: 0,
  totalLeads: 0,
  totalDeals: 0,
  totalTasks: 0,
  totalMeetings: 0,
  totalRevenue: 0,
  dealsWon: 0,
  dealsLost: 0,
  openDeals: 0,
  pipelineValue: 0,
  openTasks: 0,
  upcomingMeetings: 0,
  monthlySales: [],
  leadSources: [],
  leadFunnel: [],
};

const chartColors = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

const statusVariant: Record<Customer["status"], string> = {
  Active: "bg-success/15 text-success",
  Trial: "bg-primary/15 text-primary",
  Churned: "bg-destructive/15 text-destructive",
  Prospect: "bg-warning/20 text-warning",
};

const toneClass = {
  primary: "text-primary",
  success: "text-success",
  warning: "text-warning",
  muted: "text-muted-foreground",
};
type Activity = {
  at: string;
  who: string;
  what: string;
  target: string;
  tone: keyof typeof toneClass;
};

const squash = (v: unknown) =>
  String(v ?? "")
    .replace(/[\s_-]/g, "")
    .toLowerCase();
const tooltipStyle = {
  background: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: 12,
};

function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const name = user?.name?.split(" ")[0] ?? "there";
  const [dashboard, setDashboard] = useState<Dashboard>(emptyDashboard);
  const [customers, setCustomers] = useState<any[]>([]);
  const [deals, setDeals] = useState<any[]>([]);
  const [meetings, setMeetings] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      dashboardService.getDashboard(),
      customersService.list(),
      dealsService.list(),
      meetingsService.list(),
      employeesService.list(),
      leadsService.list(),
    ])
      .then(([d, c, de, m, e, l]) => {
        const data = d.data;
        setDashboard({
          ...data,
          totalRevenue: Number(data.totalRevenue ?? 0),
          pipelineValue: Number(data.pipelineValue ?? 0),
          monthlySales: (data.monthlySales ?? []).map((p: any) => ({
            ...p,
            revenue: Number(p.revenue ?? 0),
          })),
        });
        setCustomers(c.data);
        setDeals(de.data);
        setMeetings(m.data);
        setEmployees(e.data);
        setLeads(l.data);
      })
      .catch((error) => {
        console.error("Dashboard API Error:", error);
        toast.error(apiError(error, "Failed to load the dashboard"));
      })
      .finally(() => setLoading(false));
  }, []);

  const year = new Date().getFullYear();

  const upcoming = useMemo(() => {
    const now = Date.now();
    return meetings
      .filter(
        (m) =>
          squash(m.status) !== "cancelled" &&
          (parseLocal(m.meetingDateTime)?.getTime() ?? 0) >= now,
      )
      .sort((a, b) => String(a.meetingDateTime).localeCompare(String(b.meetingDateTime)))
      .slice(0, 3)
      .map((m) => ({
        id: String(m.id),
        title: m.title,
        who: m.assignedEmployee?.fullName ?? "",
        customer: m.customer?.customerName ?? "",
        time: parseLocal(m.meetingDateTime)!.toLocaleString(undefined, {
          weekday: "short",
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
        }),
      }));
  }, [meetings]);

  const topEmployees = useMemo(() => {
    const rows = employees.map((e) => {
      const mine = deals.filter((d) => String(d.assignedEmployee?.id) === String(e.id));
      const won = mine.filter((d) => squash(d.stage) === "won");
      return {
        id: String(e.id),
        name: e.fullName as string,
        role: (e.jobTitle as string) || "Team member",
        deals: won.length,
        revenue: won.reduce((s, d) => s + Number(d.amount ?? 0), 0),
      };
    });
    const max = Math.max(0, ...rows.map((r) => r.revenue));
    return rows
      .sort((a, b) => b.revenue - a.revenue || b.deals - a.deals)
      .slice(0, 4)
      .map((r) => ({ ...r, share: max ? Math.round((r.revenue / max) * 100) : 0 }));
  }, [employees, deals]);

  const recentCustomers = useMemo(
    () =>
      [...customers]
        .sort((a, b) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? "")))
        .slice(0, 5)
        .map((c) => ({
          id: String(c.id),
          name: c.customerName as string,
          company: c.company as string,
          contact: c.email as string,
          value: deals
            .filter((d) => String(d.customer?.id) === String(c.id))
            .reduce((s, d) => s + Number(d.amount ?? 0), 0),
          status: matchOption(c.status, customerStatuses, "Prospect"),
        })),
    [customers, deals],
  );

  const activities = useMemo<Activity[]>(() => {
    const list: Activity[] = [];
    customers.forEach((c) =>
      list.push({
        at: c.createdAt,
        who: c.assignedEmployee?.fullName ?? "Someone",
        what: "added customer",
        target: c.customerName,
        tone: "primary",
      }),
    );
    leads.forEach((l) =>
      list.push({
        at: l.createdAt,
        who: l.assignedEmployee?.fullName ?? "Someone",
        what: "added a new lead",
        target: l.leadName,
        tone: "primary",
      }),
    );
    deals.forEach((d) =>
      list.push({
        at: d.createdAt,
        who: d.assignedEmployee?.fullName ?? "Someone",
        what:
          squash(d.stage) === "won"
            ? "won deal"
            : squash(d.stage) === "lost"
              ? "lost deal"
              : "opened deal",
        target: d.dealName,
        tone:
          squash(d.stage) === "won" ? "success" : squash(d.stage) === "lost" ? "muted" : "warning",
      }),
    );
    meetings.forEach((m) =>
      list.push({
        at: m.createdAt,
        who: m.assignedEmployee?.fullName ?? "Someone",
        what: "scheduled a meeting with",
        target: m.customer?.customerName ?? "",
        tone: "warning",
      }),
    );
    return list
      .filter((a) => parseLocal(a.at))
      .sort((a, b) => parseLocal(b.at)!.getTime() - parseLocal(a.at)!.getTime())
      .slice(0, 5);
  }, [customers, leads, deals, meetings]);

  const exportSummary = () => {
    const rows: [string, string | number][] = [
      ["Total customers", dashboard.totalCustomers],
      ["Total leads", dashboard.totalLeads],
      ["Total deals", dashboard.totalDeals],
      ["Deals won", dashboard.dealsWon],
      ["Deals lost", dashboard.dealsLost],
      ["Open deals", dashboard.openDeals],
      ["Won revenue", dashboard.totalRevenue],
      ["Open pipeline value", dashboard.pipelineValue],
      ["Open tasks", dashboard.openTasks],
      ["Meetings in the next 7 days", dashboard.upcomingMeetings],
      ...dashboard.monthlySales.map((p): [string, number] => [
        `Won revenue ${p.m} ${year}`,
        p.revenue,
      ]),
    ];
    const csv = ["Metric,Value", ...rows.map(([k, v]) => `"${k}",${v}`)].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `dashboard-summary-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success("Dashboard summary exported");
  };

  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const today = now.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <Stagger className="space-y-6">
      {/* Greeting */}
      <StaggerItem className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
            {today}
          </p>
          <h1 className="mt-2 font-display text-[26px] font-medium leading-tight tracking-[-0.035em] sm:text-[30px]">
            {greeting}, {name}
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-muted-foreground sm:text-[15px]">
            <span className="text-foreground">{plural(dashboard.upcomingMeetings, "meeting")}</span>{" "}
            in the next 7 days,{" "}
            <span className="text-foreground">{plural(dashboard.openDeals, "open deal")}</span> and{" "}
            <span className="text-foreground">{plural(dashboard.openTasks, "open task")}</span>.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={exportSummary}>
            <Download className="h-4 w-4" /> Export Summary
          </Button>
          <Magnetic>
            <Button onClick={() => navigate({ to: "/deals" })}>
              <Plus className="h-4 w-4" /> New Deal
            </Button>
          </Magnetic>
        </div>
      </StaggerItem>

      {/* Stats */}
      <Stagger className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 2xl:grid-cols-6">
        <StatCard
          loading={loading}
          label="Total Customers"
          value={String(dashboard.totalCustomers)}
          icon={Users}
          tone="primary"
        />
        <StatCard
          loading={loading}
          label="Total Leads"
          value={String(dashboard.totalLeads)}
          icon={UserPlus}
          tone="accent"
        />
        <StatCard
          loading={loading}
          label="Deals Won"
          value={String(dashboard.dealsWon)}
          icon={Trophy}
          tone="success"
        />
        <StatCard
          loading={loading}
          label="Deals Lost"
          value={String(dashboard.dealsLost)}
          icon={XCircle}
          tone="destructive"
        />
        <StatCard
          loading={loading}
          label="Won Revenue"
          value={formatMoney(dashboard.totalRevenue)}
          icon={IndianRupee}
          tone="success"
        />
        <StatCard
          loading={loading}
          label="Upcoming Meetings"
          value={String(dashboard.upcomingMeetings)}
          icon={CalendarClock}
          tone="warning"
        />
      </Stagger>

      {/* Charts row */}
      <StaggerItem className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="font-display">Monthly Sales</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">Deals won per month in {year}</p>
            </div>
            <Badge variant="secondary" className="gap-1">
              <ArrowUpRight className="h-3 w-3 text-success" /> {dashboard.dealsWon} won
            </Badge>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dashboard.monthlySales}>
                <defs>
                  <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="m" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} allowDecimals={false} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v) => [Number(v ?? 0), "Deals won"]}
                />
                <Area
                  type="monotone"
                  dataKey="sales"
                  stroke="var(--chart-1)"
                  strokeWidth={2.5}
                  fill="url(#salesFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-display">Lead Sources</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">Where new leads come from</p>
          </CardHeader>
          <CardContent className="h-72">
            {dashboard.leadSources.length === 0 ? (
              <Empty
                kind="chart"
                title="No leads yet"
                description="Lead sources appear once leads are added."
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={dashboard.leadSources}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={55}
                    outerRadius={90}
                    paddingAngle={3}
                  >
                    {dashboard.leadSources.map((d, i) => (
                      <Cell key={d.name} fill={chartColors[i % chartColors.length]} />
                    ))}
                  </Pie>
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </StaggerItem>

      <StaggerItem className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="font-display">Lead Conversion</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">Leads at each stage</p>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dashboard.leadFunnel} layout="vertical" margin={{ left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                <XAxis
                  type="number"
                  stroke="var(--muted-foreground)"
                  fontSize={12}
                  allowDecimals={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  stroke="var(--muted-foreground)"
                  fontSize={11}
                  width={86}
                  interval={0}
                />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => [Number(v ?? 0), "Leads"]} />
                <Bar dataKey="value" fill="var(--chart-2)" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="font-display">Revenue Overview</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">Value of deals won per month</p>
            </div>
            <Badge variant="secondary">{year}</Badge>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dashboard.monthlySales}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="m" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis
                  stroke="var(--muted-foreground)"
                  fontSize={12}
                  width={64}
                  tickFormatter={(v: number) => compactMoney(v)}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v) => [formatMoney(Number(v ?? 0)), "Revenue"]}
                />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke="var(--chart-1)"
                  strokeWidth={3}
                  dot={{ r: 3 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </StaggerItem>

      {/* Activities, meetings, top employees */}
      <StaggerItem className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="font-display">Recent Activities</CardTitle>
          </CardHeader>
          <CardContent>
            {activities.length === 0 ? (
              <Empty compact kind="activity" title="No recent activity" />
            ) : (
              <ul className="space-y-4">
                {activities.map((a, i) => (
                  <li key={i} className="flex gap-3">
                    <div className="mt-1 flex flex-col items-center">
                      <CircleDot className={`h-3 w-3 ${toneClass[a.tone]}`} />
                      {i !== activities.length - 1 && (
                        <span className="mt-1 h-full w-px bg-border" />
                      )}
                    </div>
                    <div className="min-w-0 pb-3">
                      <p className="text-sm">
                        <span className="font-semibold">{a.who}</span> {a.what}{" "}
                        <span className="font-semibold text-primary">{a.target}</span>
                      </p>
                      <p className="text-xs text-muted-foreground">{timeAgo(a.at)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="font-display">Upcoming Meetings</CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link to="/meetings">View all</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcoming.length === 0 && (
              <Empty compact kind="meetings" title="No upcoming meetings" />
            )}
            {upcoming.map((m) => (
              <div
                key={m.id}
                className="flex items-center gap-3 rounded-xl border border-border/60 bg-card p-3 transition-colors hover:bg-muted/50"
              >
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                  <CalendarClock className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{m.title}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {m.time} · {m.customer || m.who}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-display">Top Performing Employees</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">By value of deals won</p>
          </CardHeader>
          <CardContent className="space-y-4">
            {topEmployees.length === 0 && (
              <Empty compact kind="people" title="No team members yet" />
            )}
            {topEmployees.map((e) => (
              <div key={e.id} className="space-y-1.5">
                <div className="flex items-center gap-3">
                  <Avatar className="h-9 w-9">
                    <AvatarFallback className="bg-foreground text-xs font-semibold text-background">
                      {initials(e.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{e.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {e.role} · {e.deals} won
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-primary">
                    {formatMoney(e.revenue)}
                  </span>
                </div>
                <Progress value={e.share} className="h-1.5" />
              </div>
            ))}
          </CardContent>
        </Card>
      </StaggerItem>

      {/* Recent customers */}
      <StaggerItem>
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="font-display">Recent Customers</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">Newest accounts</p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to="/customers">
                <Plus className="mr-2 h-4 w-4" /> Add customer
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead className="hidden md:table-cell">Contact</TableHead>
                  <TableHead>Deal value</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentCustomers.length === 0 && (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={5}>
                      <Empty compact kind="customers" title="No customers yet" />
                    </TableCell>
                  </TableRow>
                )}
                {recentCustomers.map((c) => (
                  <TableRow key={c.id} className="transition-colors hover:bg-muted/40">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          <AvatarFallback className="bg-foreground text-xs font-semibold text-background">
                            {initials(c.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">{c.name}</p>
                          <p className="truncate text-xs text-muted-foreground">{c.company}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                      {c.contact}
                    </TableCell>
                    <TableCell className="font-semibold">{formatMoney(c.value)}</TableCell>
                    <TableCell>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusVariant[c.status]}`}
                      >
                        {c.status}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Button
                        asChild
                        variant="ghost"
                        size="icon"
                        title="View customer"
                        aria-label="View customer"
                      >
                        <Link to="/customers/$id" params={{ id: c.id }}>
                          <Eye className="h-4 w-4" />
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </StaggerItem>
    </Stagger>
  );
}

function EmptyChart({ text }: { text: string }) {
  return (
    <div className="grid h-full place-items-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">
      {text}
    </div>
  );
}

function EmptyList({ text }: { text: string }) {
  return <p className="py-6 text-center text-sm text-muted-foreground">{text}</p>;
}
