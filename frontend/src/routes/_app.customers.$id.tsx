import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import {
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  Building2,
  User,
  CalendarClock,
  DollarSign,
  MessageSquare,
  CircleDot,
  Video,
  Pencil,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  seedDealsFor,
  seedMeetingsFor,
  seedActivityFor,
  type Customer,
} from "@/data/customers";
import { customersService } from "@/services/crm";

export const Route = createFileRoute("/_app/customers/$id")({
  head: ({ params }) => ({ meta: [{ title: `Customer ${params.id} — PulseCRM` }] }),
  loader: async ({ params }) => {
  try {
    const response = await customersService.get(params.id);
    const c = response.data;

    if (!c) throw notFound();

    const customer: Customer = {
      id: String(c.id),
      name: c.customerName,
      company: c.company,
      email: c.email,
      phone: c.phone,
      city: c.city,
      status: c.status,
      assignedTo: c.assignedEmployee?.fullName ?? "",
      notes: c.notes ?? "",
      createdAt: c.createdAt,
    };

    return { customer };
  } catch (error) {
    console.error("Failed to load customer", error);
    throw notFound();
  }
},
  component: CustomerDetail,
});

const statusTone: Record<Customer["status"], string> = {
  Active: "bg-success/15 text-success",
  Trial: "bg-primary/15 text-primary",
  Churned: "bg-destructive/15 text-destructive",
  Prospect: "bg-warning/20 text-warning",
};

function CustomerDetail() {
  const data = Route.useLoaderData();
  const customer = data.customer as Customer;
  const deals = seedDealsFor(customer.id);
  const meetings = seedMeetingsFor(customer.id);
  const activities = seedActivityFor(customer.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm">
          <Link to="/customers">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to customers
          </Link>
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm">
            <MessageSquare className="mr-2 h-4 w-4" /> Message
          </Button>
          <Button size="sm" className="bg-gradient-primary text-primary-foreground">
            <Pencil className="mr-2 h-4 w-4" /> Edit
          </Button>
        </div>
      </div>

      {/* Profile header */}
      <Card className="overflow-hidden shadow-soft">
        <div className="h-28 bg-gradient-primary" />
        <CardContent className="-mt-14 flex flex-wrap items-end gap-4 sm:flex-nowrap">
          <Avatar className="h-24 w-24 border-4 border-card shadow-glow">
            <AvatarFallback className="bg-gradient-primary text-2xl font-bold text-primary-foreground">
              {customer.name.split(" ").map((s) => s[0]).slice(0, 2).join("")}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1 pb-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                {customer.name}
              </h1>
              <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusTone[customer.status]}`}>
                {customer.status}
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              {customer.company} · Customer ID{" "}
              <span className="font-mono">{customer.id}</span>
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 pb-2 sm:gap-6">
            {[
              { label: "Deals", value: deals.length },
              { label: "Won", value: deals.filter((d) => d.stage === "Won").length },
              { label: "Meetings", value: meetings.length },
            ].map((s) => (
              <div key={s.label} className="text-center">
                <p className="font-display text-xl font-bold">{s.value}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </div>
            ))}
          </div>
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
              <InfoRow icon={Building2} label="Company" value={customer.company} />
              <InfoRow icon={User} label="Owner" value={customer.assignedTo} />
              <InfoRow icon={CalendarClock} label="Created" value={customer.createdAt} />
            </CardContent>
          </Card>

          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className="font-display text-base">Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-line text-sm text-muted-foreground">
                {customer.notes ?? "No notes yet — start by adding context about this customer."}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Right column: tabs */}
        <div className="lg:col-span-2">
          <Tabs defaultValue="activity">
            <TabsList className="w-full justify-start">
              <TabsTrigger value="activity">Activity</TabsTrigger>
              <TabsTrigger value="deals">Previous Deals</TabsTrigger>
              <TabsTrigger value="meetings">Meetings</TabsTrigger>
            </TabsList>

            <TabsContent value="activity" className="mt-4">
              <Card className="shadow-soft">
                <CardHeader>
                  <CardTitle className="font-display text-base">Activity Timeline</CardTitle>
                </CardHeader>
                <CardContent>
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
                            <span className="font-semibold">{a.who}</span> {a.what}
                          </p>
                          <p className="text-xs text-muted-foreground">{a.when}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="deals" className="mt-4">
              <Card className="shadow-soft">
                <CardHeader>
                  <CardTitle className="font-display text-base">Previous Deals</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {deals.map((d) => (
                    <div
                      key={d.id}
                      className="flex items-center gap-3 rounded-xl border border-border/60 bg-card p-3 transition-colors hover:bg-muted/40"
                    >
                      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                        <DollarSign className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{d.title}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {d.id} · Closed {d.closedAt}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">${d.value.toLocaleString()}</p>
                        <Badge
                          variant="secondary"
                          className={
                            d.stage === "Won"
                              ? "bg-success/15 text-success"
                              : "bg-warning/20 text-warning"
                          }
                        >
                          {d.stage}
                        </Badge>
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
                  {meetings.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center gap-3 rounded-xl border border-border/60 bg-card p-3 transition-colors hover:bg-muted/40"
                    >
                      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                        {m.type === "Video" ? (
                          <Video className="h-5 w-5" />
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
        <p className="truncate font-medium">{value}</p>
      </div>
    </div>
  );
}
