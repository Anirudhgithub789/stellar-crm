import { createFileRoute } from "@tanstack/react-router";
import { formatMoney, parseLocal } from "@/lib/normalize";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { customersService, leadsService, dealsService, employeesService } from "@/services/crm";
import {
  Download,
  FileText,
  FileSpreadsheet,
  TrendingUp,
  Percent,
  IndianRupee,
  Target,
  Users,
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
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/app/PageHeader";
import { StatCard } from "@/components/app/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

const printStyles = `
  @media print {
    [data-state="inactive"] {
      display: block !important;
    }
  }
`;

export const Route = createFileRoute("/_app/reports")({
  head: () => ({ meta: [{ title: "Reports — PulseCRM" }] }),
  component: ReportsPage,
});

// Fixed colour per stage, so Won is always green and Lost always red.
const stageColors: Record<string, string> = {
  New: "var(--chart-1)",
  Qualified: "var(--chart-2)",
  Proposal: "var(--chart-5)",
  Negotiation: "var(--chart-4)",
  Won: "var(--success)",
  Lost: "var(--destructive)",
};
const radialColors = [
  "var(--chart-1)",
  "var(--chart-3)",
  "var(--chart-2)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--warning)",
];

function toCSV(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const escape = (v: unknown) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(","), ...rows.map((r) => headers.map((h) => escape(r[h])).join(","))].join(
    "\n",
  );
}

function download(name: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function ReportsPage() {
  const [range, setRange] = useState<"monthly" | "yearly">("monthly");
  const [customers, setCustomers] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [deals, setDeals] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  useEffect(() => {
    const loadReportData = async () => {
      try {
        const [customersRes, leadsRes, dealsRes, employeesRes] = await Promise.all([
          customersService.list(),
          leadsService.list(),
          dealsService.list(),
          employeesService.list(),
        ]);

        setCustomers(customersRes.data);
        setLeads(leadsRes.data);
        setDeals(dealsRes.data);
        setEmployees(employeesRes.data);
      } catch (error) {
        console.error(error);
        toast.error("Failed to load report data");
      }
    };

    loadReportData();
  }, []);
  const wonDeals = useMemo(
    () =>
      deals.filter(
        (deal) =>
          String(deal.stage ?? "")
            .replace(/[\s_-]/g, "")
            .toLowerCase() === "won",
      ),
    [deals],
  );
  const openPipeline = useMemo(
    () =>
      deals
        .filter(
          (deal) =>
            !["won", "lost"].includes(
              String(deal.stage ?? "")
                .replace(/[\s_-]/g, "")
                .toLowerCase(),
            ),
        )
        .reduce((sum, deal) => sum + Number(deal.amount ?? 0), 0),
    [deals],
  );

  const monthlyRevenue = useMemo(() => {
    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];

    return months.map((month, index) => {
      const revenue = wonDeals
        .filter((deal) => {
          const date = parseLocal(deal.expectedClosingDate);
          return (
            !!date && date.getFullYear() === new Date().getFullYear() && date.getMonth() === index
          );
        })
        .reduce((sum, deal) => sum + Number(deal.amount ?? 0), 0);

      return {
        m: month,
        revenue,
        target: 0,
      };
    });
  }, [wonDeals]);

  const yearlyRevenue = useMemo(() => {
    const thisYear = new Date().getFullYear();
    const years = Array.from({ length: 6 }, (_, i) => thisYear - 5 + i);

    return years.map((year) => {
      const revenue = wonDeals
        .filter((deal) => parseLocal(deal.expectedClosingDate)?.getFullYear() === year)
        .reduce((sum, deal) => sum + Number(deal.amount ?? 0), 0);

      return {
        m: String(year),
        revenue,
        target: 0,
      };
    });
  }, [wonDeals]);

  const rangeData = range === "monthly" ? monthlyRevenue : yearlyRevenue;
  const performance = useMemo(() => {
    const data = employees.map((employee) => {
      const employeeDeals = wonDeals.filter(
        (deal) => String(deal.assignedEmployee?.id) === String(employee.id),
      );

      const revenue = employeeDeals.reduce((sum, deal) => sum + Number(deal.amount ?? 0), 0);

      return {
        name: employee.fullName,
        value: revenue,
        revenue,
      };
    });

    const maxRevenue = Math.max(...data.map((employee) => employee.revenue), 0);

    return data.map((employee) => ({
      ...employee,
      value: maxRevenue ? Math.round((employee.revenue / maxRevenue) * 100) : 0,
    }));
  }, [employees, wonDeals]);
  const customerGrowth = useMemo(() => {
    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];

    return months.map((month, index) => {
      const monthCustomers = customers.filter((customer) => {
        if (!customer.createdAt) return false;
        return new Date(customer.createdAt).getMonth() === index;
      });

      const churn = monthCustomers.filter(
        (customer) => customer.status?.toLowerCase() === "churned",
      ).length;

      return {
        m: month,
        customers: monthCustomers.length,
        churn,
      };
    });
  }, [customers]);
  const conversion = useMemo(() => {
    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];

    return months.map((month, index) => {
      const monthLeads = leads.filter((lead) => {
        if (!lead.createdAt) return false;
        return new Date(lead.createdAt).getMonth() === index;
      });

      const converted = monthLeads.filter(
        (lead) =>
          lead.status?.toLowerCase() === "converted" || lead.status?.toLowerCase() === "won",
      ).length;

      return {
        m: month,
        leads: monthLeads.length,
        converted,
      };
    });
  }, [leads]);
  const salesByStage = useMemo(() => {
    const stageMap: Record<string, string> = {
      NEW: "New",
      QUALIFIED: "Qualified",
      PROPOSAL: "Proposal",
      PROPOSAL_SENT: "Proposal",
      NEGOTIATION: "Negotiation",
      WON: "Won",
      LOST: "Lost",
    };

    const counts: Record<string, number> = {
      New: 0,
      Qualified: 0,
      Proposal: 0,
      Negotiation: 0,
      Won: 0,
      Lost: 0,
    };

    deals.forEach((deal) => {
      const key = String(deal.stage ?? "")
        .trim()
        .toUpperCase()
        .replace(/[\s-]+/g, "_");
      const stage = stageMap[key];

      if (stage) {
        counts[stage]++;
      }
    });

    return Object.entries(counts).map(([name, value]) => ({
      name,
      value,
    }));
  }, [deals]);
  const reportRef = useRef<HTMLDivElement>(null);
  const wonLost = useMemo(() => {
    const won = deals.filter(
      (deal) => deal.stage?.toUpperCase() === "WON" || deal.status?.toUpperCase() === "WON",
    ).length;

    const lost = deals.filter(
      (deal) => deal.stage?.toUpperCase() === "LOST" || deal.status?.toUpperCase() === "LOST",
    ).length;

    return [
      {
        name: "Deals",
        won,
        lost,
      },
    ];
  }, [deals]);

  const totals = useMemo(() => {
    const rev = rangeData.reduce((s, r) => s + r.revenue, 0);

    const won = wonLost[0]?.won ?? 0;
    const lost = wonLost[0]?.lost ?? 0;

    const winRate = won + lost ? Math.round((won / (won + lost)) * 100) : 0;

    const activeReps = employees.filter((employee) => employee.active === true).length;

    return {
      rev,
      winRate,
      activeReps,
    };
  }, [rangeData, wonLost, employees]);

  const exportCSV = () => {
    const combined = [
      ...rangeData.map((r) => ({
        report: "Revenue",
        period: r.m,
        revenue: r.revenue,
        target: r.target,
      })),
      ...conversion.map((r) => ({
        report: "Conversion",
        period: r.m,
        leads: r.leads,
        converted: r.converted,
      })),
      ...customerGrowth.map((r) => ({
        report: "Customers",
        period: r.m,
        customers: r.customers,
        churn: r.churn,
      })),
      ...performance.map((r) => ({
        report: "Performance",
        period: r.name,
        performance: r.value,
        revenue: r.revenue,
      })),
    ];
    download(`pulsecrm-report-${range}.csv`, toCSV(combined), "text/csv;charset=utf-8;");
    toast.success("Excel-ready CSV exported");
  };

  const exportPDF = () => {
    const panels = Array.from(document.querySelectorAll('[role="tabpanel"]')) as HTMLElement[];

    const originalHidden = panels.map((panel) => panel.hidden);

    panels.forEach((panel) => {
      panel.hidden = false;
    });

    window.print();

    panels.forEach((panel, index) => {
      panel.hidden = originalHidden[index];
    });

    toast.success("Print dialog opened — save as PDF");
  };

  return (
    <>
      <style>{printStyles}</style>
      <div ref={reportRef} className="print:bg-white">
        <PageHeader
          title="Reports"
          description="Interactive insights across revenue, sales, leads, and team performance."
          actions={
            <div className="flex flex-wrap gap-2 print:hidden">
              <Select value={range} onValueChange={(v) => setRange(v as "monthly" | "yearly")}>
                <SelectTrigger className="h-9 w-[130px]" aria-label="Report range">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
              <Button size="sm" variant="outline" onClick={exportCSV}>
                <FileSpreadsheet className="mr-2 h-4 w-4" /> Export CSV
              </Button>
              <Button size="sm" onClick={exportPDF} className="bg-primary text-primary-foreground">
                <FileText className="mr-2 h-4 w-4" /> Export PDF
              </Button>
            </div>
          }
        />

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard
            label={range === "monthly" ? "Won This Year" : "Won (6 years)"}
            value={formatMoney(totals.rev)}
            icon={IndianRupee}
            tone="primary"
          />
          <StatCard
            label="Open Pipeline"
            value={formatMoney(openPipeline)}
            icon={Target}
            tone="success"
          />
          <StatCard label="Win Rate" value={`${totals.winRate}%`} icon={Percent} tone="accent" />
          <StatCard
            label="Active Reps"
            value={String(totals.activeReps)}
            icon={Users}
            tone="warning"
          />
        </div>

        <Tabs defaultValue="revenue" className="mt-6">
          <div className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 print:hidden">
            <TabsList className="w-max">
              <TabsTrigger value="revenue">Revenue</TabsTrigger>
              <TabsTrigger value="sales">Sales</TabsTrigger>
              <TabsTrigger value="leads">Lead Conversion</TabsTrigger>
              <TabsTrigger value="customers">Customer Growth</TabsTrigger>
              <TabsTrigger value="performance">Employee Performance</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent
            forceMount
            value="revenue"
            className="mt-4 space-y-4 data-[state=inactive]:hidden print:block!"
          >
            <Card className="shadow-soft">
              <CardHeader className="flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle className="font-display flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-primary" /> Revenue{" "}
                    {range === "monthly" ? "— This year" : "— Last 6 years"}
                  </CardTitle>
                  <p className="mt-1 text-xs text-muted-foreground">Value of deals won</p>
                </div>
                <Badge variant="secondary">{formatMoney(totals.rev)} total</Badge>
              </CardHeader>
              <CardContent className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={rangeData}>
                    <defs>
                      <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.5} />
                        <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="tgt" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--chart-3)" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="var(--chart-3)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="m" stroke="var(--muted-foreground)" fontSize={12} />
                    <YAxis
                      stroke="var(--muted-foreground)"
                      fontSize={12}
                      tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "var(--popover)",
                        border: "1px solid var(--border)",
                        borderRadius: 12,
                      }}
                      formatter={(v) => `₹${Number(v).toLocaleString()}`}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      name="Revenue"
                      stroke="var(--chart-1)"
                      strokeWidth={3}
                      fill="url(#rev)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent
            forceMount
            value="sales"
            className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2 data-[state=inactive]:hidden print:block!"
          >
            <Card className="shadow-soft">
              <CardHeader>
                <CardTitle className="font-display">Deals by Stage</CardTitle>
              </CardHeader>
              <CardContent className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={salesByStage}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={60}
                      outerRadius={110}
                      paddingAngle={3}
                    >
                      {salesByStage.map((entry) => (
                        <Cell key={entry.name} fill={stageColors[entry.name] ?? "var(--chart-1)"} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: "var(--popover)",
                        border: "1px solid var(--border)",
                        borderRadius: 12,
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="shadow-soft">
              <CardHeader>
                <CardTitle className="font-display">Won vs Lost</CardTitle>
              </CardHeader>
              <CardContent className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={wonLost}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={12} />
                    <YAxis stroke="var(--muted-foreground)" fontSize={12} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        background: "var(--popover)",
                        border: "1px solid var(--border)",
                        borderRadius: 12,
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="won" name="Won" fill="var(--chart-3)" radius={[8, 8, 0, 0]} />
                    <Bar
                      dataKey="lost"
                      name="Lost"
                      fill="var(--destructive)"
                      radius={[8, 8, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent
            forceMount
            value="leads"
            className="mt-4 data-[state=inactive]:hidden print:block!"
          >
            <Card className="shadow-soft">
              <CardHeader>
                <CardTitle className="font-display">Lead → Customer Conversion</CardTitle>
              </CardHeader>
              <CardContent className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={conversion}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="m" stroke="var(--muted-foreground)" fontSize={12} />
                    <YAxis stroke="var(--muted-foreground)" fontSize={12} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        background: "var(--popover)",
                        border: "1px solid var(--border)",
                        borderRadius: 12,
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Line
                      type="monotone"
                      dataKey="leads"
                      name="Leads"
                      stroke="var(--chart-1)"
                      strokeWidth={3}
                      dot={{ r: 4 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="converted"
                      name="Converted"
                      stroke="var(--chart-3)"
                      strokeWidth={3}
                      dot={{ r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent
            forceMount
            value="customers"
            className="mt-4 data-[state=inactive]:hidden print:block!"
          >
            <Card className="shadow-soft">
              <CardHeader>
                <CardTitle className="font-display">Customer Growth & Churn</CardTitle>
              </CardHeader>
              <CardContent className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={customerGrowth}>
                    <defs>
                      <linearGradient id="cust" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--chart-2)" stopOpacity={0.55} />
                        <stop offset="100%" stopColor="var(--chart-2)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="m" stroke="var(--muted-foreground)" fontSize={12} />
                    <YAxis stroke="var(--muted-foreground)" fontSize={12} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        background: "var(--popover)",
                        border: "1px solid var(--border)",
                        borderRadius: 12,
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Area
                      type="monotone"
                      dataKey="customers"
                      name="Customers"
                      stroke="var(--chart-2)"
                      strokeWidth={3}
                      fill="url(#cust)"
                    />
                    <Bar
                      dataKey="churn"
                      name="Churn"
                      fill="var(--destructive)"
                      radius={[8, 8, 0, 0]}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent
            forceMount
            value="performance"
            className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3 data-[state=inactive]:hidden print:block!"
          >
            <Card className="shadow-soft lg:col-span-2">
              <CardHeader>
                <CardTitle className="font-display">Revenue per Rep</CardTitle>
              </CardHeader>
              <CardContent className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={performance} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis
                      type="number"
                      stroke="var(--muted-foreground)"
                      fontSize={12}
                      tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                    />
                    <YAxis
                      dataKey="name"
                      type="category"
                      stroke="var(--muted-foreground)"
                      fontSize={12}
                      width={90}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "var(--popover)",
                        border: "1px solid var(--border)",
                        borderRadius: 12,
                      }}
                      formatter={(v) => `₹${Number(v).toLocaleString()}`}
                    />
                    <Bar dataKey="revenue" name="Revenue" radius={[0, 8, 8, 0]}>
                      {performance.map((_, i) => (
                        <Cell key={i} fill={radialColors[i % radialColors.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="shadow-soft">
              <CardHeader>
                <CardTitle className="font-display">Performance Score</CardTitle>
              </CardHeader>
              <CardContent className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <RadialBarChart
                    innerRadius="20%"
                    outerRadius="100%"
                    data={performance}
                    startAngle={90}
                    endAngle={-270}
                  >
                    <RadialBar background dataKey="value" cornerRadius={8}>
                      {performance.map((_, i) => (
                        <Cell key={i} fill={radialColors[i % radialColors.length]} />
                      ))}
                    </RadialBar>
                    <Tooltip
                      contentStyle={{
                        background: "var(--popover)",
                        border: "1px solid var(--border)",
                        borderRadius: 12,
                      }}
                    />
                  </RadialBarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <p className="mt-6 text-center text-xs text-muted-foreground print:hidden">
          <Download className="mr-1 inline h-3 w-3" /> Use Export CSV for a spreadsheet file, Export
          PDF for print/save.
        </p>
      </div>
    </>
  );
}
