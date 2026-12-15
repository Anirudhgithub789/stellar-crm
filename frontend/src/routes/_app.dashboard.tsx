import { createFileRoute } from "@tanstack/react-router";
import {
  Users,
  UserPlus,
  Trophy,
  XCircle,
  DollarSign,
  CalendarClock,
  Plus,
  Download,
  MoreHorizontal,
  ArrowUpRight,
  CircleDot,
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
import { useAuth } from "@/context/AuthContext";
import { useEffect, useState } from "react";
import { dashboardService } from "@/services/crm";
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

export const Route = createFileRoute("/_app/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — PulseCRM" }] }),
  component: DashboardPage,
});

const salesData = [
  { m: "Jan", sales: 24, revenue: 12000 },
  { m: "Feb", sales: 32, revenue: 18400 },
  { m: "Mar", sales: 28, revenue: 15200 },
  { m: "Apr", sales: 45, revenue: 26800 },
  { m: "May", sales: 52, revenue: 31200 },
  { m: "Jun", sales: 41, revenue: 24600 },
  { m: "Jul", sales: 63, revenue: 38900 },
  { m: "Aug", sales: 58, revenue: 34500 },
  { m: "Sep", sales: 72, revenue: 46200 },
  { m: "Oct", sales: 68, revenue: 42100 },
  { m: "Nov", sales: 81, revenue: 52400 },
  { m: "Dec", sales: 94, revenue: 61800 },
];

const leadSourceData = [
  { name: "Website", value: 420, fill: "var(--chart-1)" },
  { name: "Referrals", value: 310, fill: "var(--chart-2)" },
  { name: "Ads", value: 260, fill: "var(--chart-3)" },
  { name: "Events", value: 180, fill: "var(--chart-4)" },
  { name: "Social", value: 210, fill: "var(--chart-5)" },
];

const conversionData = [
  { stage: "New", value: 480 },
  { stage: "Qualified", value: 320 },
  { stage: "Proposal", value: 210 },
  { stage: "Negotiation", value: 140 },
  { stage: "Won", value: 92 },
];

const activities = [
  { who: "Ava Chen", what: "closed a deal with", target: "Northwind Corp.", when: "2m ago", tone: "success" as const },
  { who: "Liam Ortiz", what: "added a new lead", target: "Bright Labs", when: "18m ago", tone: "primary" as const },
  { who: "Priya Shah", what: "scheduled a meeting with", target: "Acme Ltd.", when: "1h ago", tone: "warning" as const },
  { who: "Noah Kim", what: "updated task", target: "Send Q3 proposal", when: "3h ago", tone: "primary" as const },
  { who: "Zoe Martin", what: "lost deal", target: "Vertex Group", when: "yesterday", tone: "destructive" as const },
];

const meetings = [
  { title: "Discovery call — Northwind", time: "Today · 3:00 PM", who: "Ava Chen" },
  { title: "Demo — Bright Labs", time: "Tomorrow · 10:30 AM", who: "Liam Ortiz" },
  { title: "Q3 pipeline review", time: "Fri · 2:00 PM", who: "Priya Shah" },
];

const topEmployees = [
  { name: "Ava Chen", role: "Account Exec", deals: 24, quota: 92 },
  { name: "Liam Ortiz", role: "SDR", deals: 21, quota: 87 },
  { name: "Priya Shah", role: "Account Exec", deals: 19, quota: 78 },
  { name: "Noah Kim", role: "Solutions", deals: 16, quota: 64 },
];

const recentCustomers = [
  { name: "Northwind Corp.", contact: "sarah@northwind.co", value: "$28,400", status: "Active" },
  { name: "Bright Labs", contact: "team@brightlabs.io", value: "$12,900", status: "Trial" },
  { name: "Acme Ltd.", contact: "hello@acme.com", value: "$41,200", status: "Active" },
  { name: "Vertex Group", contact: "cs@vertex.group", value: "$7,300", status: "Churned" },
  { name: "Helios Inc.", contact: "ops@helios.com", value: "$18,750", status: "Active" },
];

const statusVariant: Record<string, string> = {
  Active: "bg-success/15 text-success",
  Trial: "bg-primary/15 text-primary",
  Churned: "bg-destructive/15 text-destructive",
};

function DashboardPage() {
  const { user } = useAuth();
  const name = user?.name?.split(" ")[0] ?? "there";
  const [dashboard, setDashboard] = useState({
  totalCustomers: 0,
  totalLeads: 0,
  totalDeals: 0,
  totalTasks: 0,
  totalMeetings: 0,
  totalRevenue: 0,
});

useEffect(() => {
  dashboardService
    .getDashboard()
    .then((response) => {
      setDashboard(response.data);
    })
    .catch((error) => {
      console.error("Dashboard API Error:", error);
    });
}, []);

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <Card className="relative overflow-hidden border-transparent bg-gradient-primary text-primary-foreground shadow-glow">
        <div className="absolute inset-0 opacity-30 bg-gradient-hero" />
        <CardContent className="relative grid gap-4 p-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-8">
          <div className="min-w-0">
            <p className="text-sm/relaxed text-primary-foreground/80">Welcome back</p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Hi {name} 👋, here&apos;s what&apos;s happening today
            </h2>
            <p className="mt-2 max-w-xl text-sm text-primary-foreground/80">
              You have <strong>4 meetings</strong>, <strong>7 open deals</strong> and <strong>12 tasks</strong> due this week.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 sm:justify-end">
            <Button variant="secondary" className="bg-white/15 text-primary-foreground hover:bg-white/25">
              <Download className="mr-2 h-4 w-4" /> Export
            </Button>
            <Button className="bg-white text-primary hover:bg-white/90">
              <Plus className="mr-2 h-4 w-4" /> New Deal
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
  <StatCard
    label="Total Customers"
    value={dashboard.totalCustomers.toString()}
    delta={12}
    icon={Users}
    tone="primary"
  />

  <StatCard
    label="Total Leads"
    value={dashboard.totalLeads.toString()}
    delta={8}
    icon={UserPlus}
    tone="accent"
  />

  <StatCard
    label="Total Deals"
    value={dashboard.totalDeals.toString()}
    delta={18}
    icon={Trophy}
    tone="success"
  />

  <StatCard
    label="Deals Lost"
    value={dashboard.totalTasks.toString()}
    delta={-4}
    icon={XCircle}
    tone="destructive"
  />

  <StatCard
    label="Monthly Revenue"
    value={`₹${dashboard.totalRevenue}`}
    delta={22}
    icon={DollarSign}
    tone="success"
  />

  <StatCard
    label="Pending Meetings"
    value={dashboard.totalMeetings.toString()}
    delta={3}
    icon={CalendarClock}
    tone="warning"
  />
</div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2 shadow-soft">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="font-display">Monthly Sales</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">Deals closed by month</p>
            </div>
            <Badge variant="secondary" className="gap-1">
              <ArrowUpRight className="h-3 w-3 text-success" /> +18%
            </Badge>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesData}>
                <defs>
                  <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="m" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12 }} />
                <Area type="monotone" dataKey="sales" stroke="var(--chart-1)" strokeWidth={2.5} fill="url(#salesFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle className="font-display">Lead Sources</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">Where new leads come from</p>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={leadSourceData} dataKey="value" innerRadius={55} outerRadius={90} paddingAngle={3}>
                  {leadSourceData.map((d) => (
                    <Cell key={d.name} fill={d.fill} />
                  ))}
                </Pie>
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle className="font-display">Lead Conversion</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">Funnel by stage</p>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={conversionData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="stage" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12 }} />
                <Bar dataKey="value" fill="var(--chart-2)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="shadow-soft lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="font-display">Revenue Overview</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">MRR trend over the last 12 months</p>
            </div>
            <Badge variant="secondary">2026</Badge>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={salesData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="m" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12 }} />
                <Line type="monotone" dataKey="revenue" stroke="var(--chart-1)" strokeWidth={3} dot={{ r: 3 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Activities, meetings, top employees */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle className="font-display">Recent Activities</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-4">
              {activities.map((a, i) => (
                <li key={i} className="flex gap-3">
                  <div className="mt-1 flex flex-col items-center">
                    <CircleDot className={`h-3 w-3 text-${a.tone === "primary" ? "primary" : a.tone}`} />
                    {i !== activities.length - 1 && <span className="mt-1 h-full w-px bg-border" />}
                  </div>
                  <div className="min-w-0 pb-3">
                    <p className="text-sm">
                      <span className="font-semibold">{a.who}</span> {a.what}{" "}
                      <span className="font-semibold text-primary">{a.target}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">{a.when}</p>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="shadow-soft">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="font-display">Upcoming Meetings</CardTitle>
            <Button variant="ghost" size="sm">
              View all
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {meetings.map((m) => (
              <div
                key={m.title}
                className="flex items-center gap-3 rounded-xl border border-border/60 bg-card p-3 transition-colors hover:bg-muted/50"
              >
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                  <CalendarClock className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{m.title}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {m.time} · {m.who}
                  </p>
                </div>
                <Button size="sm" variant="ghost">
                  Join
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle className="font-display">Top Performing Employees</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {topEmployees.map((e) => (
              <div key={e.name} className="space-y-1.5">
                <div className="flex items-center gap-3">
                  <Avatar className="h-9 w-9">
                    <AvatarFallback className="bg-gradient-primary text-xs font-semibold text-primary-foreground">
                      {e.name.split(" ").map((s) => s[0]).join("")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{e.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{e.role} · {e.deals} deals</p>
                  </div>
                  <span className="text-xs font-semibold text-primary">{e.quota}%</span>
                </div>
                <Progress value={e.quota} className="h-1.5" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Recent customers */}
      <Card className="shadow-soft">
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="font-display">Recent Customers</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">Newest accounts added this week</p>
          </div>
          <Button variant="outline" size="sm">
            <Plus className="mr-2 h-4 w-4" /> Add customer
          </Button>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead className="hidden md:table-cell">Contact</TableHead>
                <TableHead>Value</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentCustomers.map((c) => (
                <TableRow key={c.name} className="transition-colors hover:bg-muted/40">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9">
                        <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                          {c.name.split(" ").map((s) => s[0]).slice(0, 2).join("")}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{c.name}</p>
                        <p className="truncate text-xs text-muted-foreground md:hidden">{c.contact}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                    {c.contact}
                  </TableCell>
                  <TableCell className="font-semibold">{c.value}</TableCell>
                  <TableCell>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusVariant[c.status]}`}>
                      {c.status}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
