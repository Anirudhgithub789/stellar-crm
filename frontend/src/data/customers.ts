export type Customer = {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  city: string;
  status: "Active" | "Trial" | "Churned" | "Prospect";
  assignedTo: string;
  assignedToId?: string;
  address?: string;
  notes?: string;
  createdAt: string;
};

export const seedCustomers: Customer[] = [
  {
    id: "C-1001",
    name: "Sarah Wright",
    company: "Northwind Corp.",
    email: "sarah@northwind.co",
    phone: "+1 415 555 0132",
    city: "San Francisco",
    status: "Active",
    assignedTo: "Ava Chen",
    notes: "Renewed annual contract, expansion possible in Q4.",
    createdAt: "2026-01-14",
  },
  {
    id: "C-1002",
    name: "Jacob Reed",
    company: "Bright Labs",
    email: "jacob@brightlabs.io",
    phone: "+1 212 555 0187",
    city: "New York",
    status: "Trial",
    assignedTo: "Liam Ortiz",
    notes: "Evaluating Growth plan, decision in 2 weeks.",
    createdAt: "2026-02-03",
  },
  {
    id: "C-1003",
    name: "Sara Lin",
    company: "Acme Ltd.",
    email: "sara@acme.com",
    phone: "+44 20 7946 0958",
    city: "London",
    status: "Active",
    assignedTo: "Priya Shah",
    notes: "Enterprise renewal signed.",
    createdAt: "2025-11-22",
  },
  {
    id: "C-1004",
    name: "Marcus Vale",
    company: "Vertex Group",
    email: "marcus@vertex.group",
    phone: "+1 312 555 0104",
    city: "Chicago",
    status: "Churned",
    assignedTo: "Noah Kim",
    notes: "Left for competitor. Re-engage in 6 months.",
    createdAt: "2025-08-19",
  },
  {
    id: "C-1005",
    name: "Aria Kim",
    company: "Helios Inc.",
    email: "aria@helios.com",
    phone: "+1 617 555 0129",
    city: "Boston",
    status: "Active",
    assignedTo: "Zoe Martin",
    notes: "Very happy with onboarding.",
    createdAt: "2026-01-30",
  },
  {
    id: "C-1006",
    name: "Owen Park",
    company: "Meridian Co.",
    email: "owen@meridian.co",
    phone: "+61 2 5550 1234",
    city: "Sydney",
    status: "Active",
    assignedTo: "Ava Chen",
    notes: "Multi-year contract in negotiation.",
    createdAt: "2025-12-11",
  },
  {
    id: "C-1007",
    name: "Nora Diaz",
    company: "Zenith Labs",
    email: "nora@zenith.dev",
    phone: "+34 91 555 0143",
    city: "Madrid",
    status: "Trial",
    assignedTo: "Liam Ortiz",
    notes: "Pilot going well.",
    createdAt: "2026-02-18",
  },
  {
    id: "C-1008",
    name: "Emma Wright",
    company: "Beacon Systems",
    email: "emma@beacon.io",
    phone: "+1 206 555 0177",
    city: "Seattle",
    status: "Prospect",
    assignedTo: "Priya Shah",
    notes: "First discovery call scheduled.",
    createdAt: "2026-03-01",
  },
  {
    id: "C-1009",
    name: "Ethan Blake",
    company: "Orbit Media",
    email: "ethan@orbitmedia.co",
    phone: "+33 1 55 55 01 90",
    city: "Paris",
    status: "Active",
    assignedTo: "Noah Kim",
    notes: "Upsold analytics add-on.",
    createdAt: "2025-10-05",
  },
  {
    id: "C-1010",
    name: "Zoe Nakamura",
    company: "Kite Robotics",
    email: "zoe@kiterobotics.com",
    phone: "+81 3 5555 0111",
    city: "Tokyo",
    status: "Active",
    assignedTo: "Zoe Martin",
    notes: "Strategic customer.",
    createdAt: "2025-09-27",
  },
  {
    id: "C-1011",
    name: "Ryan Patel",
    company: "Cobalt Systems",
    email: "ryan@cobalt.io",
    phone: "+1 512 555 0145",
    city: "Austin",
    status: "Prospect",
    assignedTo: "Ava Chen",
    createdAt: "2026-03-08",
  },
  {
    id: "C-1012",
    name: "Isla Fernández",
    company: "Lumen Labs",
    email: "isla@lumen.co",
    phone: "+52 55 5555 0198",
    city: "Mexico City",
    status: "Trial",
    assignedTo: "Liam Ortiz",
    createdAt: "2026-02-24",
  },
  {
    id: "C-1013",
    name: "Mateo Rossi",
    company: "Aster Group",
    email: "mateo@aster.group",
    phone: "+39 02 5555 0121",
    city: "Milan",
    status: "Active",
    assignedTo: "Priya Shah",
    createdAt: "2025-12-03",
  },
  {
    id: "C-1014",
    name: "Chloe Martin",
    company: "Vela Tech",
    email: "chloe@vela.tech",
    phone: "+1 646 555 0165",
    city: "Brooklyn",
    status: "Active",
    assignedTo: "Noah Kim",
    createdAt: "2026-01-09",
  },
  {
    id: "C-1015",
    name: "Diego Alvarez",
    company: "Nexo Systems",
    email: "diego@nexo.io",
    phone: "+57 1 555 0182",
    city: "Bogotá",
    status: "Churned",
    assignedTo: "Zoe Martin",
    createdAt: "2025-07-14",
  },
];

export const employees = [
  "Ava Chen",
  "Liam Ortiz",
  "Priya Shah",
  "Noah Kim",
  "Zoe Martin",
  "Ethan Blake",
];
export const customerStatuses: Customer["status"][] = ["Active", "Trial", "Churned", "Prospect"];

export const seedDealsFor = (customerId: string) =>
  [
    {
      id: "D-2001",
      title: "Annual Contract Renewal",
      value: 28400,
      stage: "Won",
      closedAt: "2026-01-14",
    },
    { id: "D-2015", title: "Analytics Add-on", value: 6900, stage: "Won", closedAt: "2025-11-02" },
    {
      id: "D-2033",
      title: "Multi-year Expansion",
      value: 52110,
      stage: "Negotiation",
      closedAt: "—",
    },
  ].map((d) => ({ ...d, id: `${d.id}-${customerId.slice(-2)}` }));

export const seedMeetingsFor = (_customerId: string) => [
  { id: "M-1", title: "Discovery call", when: "Feb 3, 2026 · 3:00 PM", type: "Video" },
  { id: "M-2", title: "Onboarding kickoff", when: "Feb 12, 2026 · 10:30 AM", type: "Video" },
  { id: "M-3", title: "Quarterly review", when: "Mar 20, 2026 · 2:00 PM", type: "In-person" },
];

export const seedActivityFor = (_customerId: string) => [
  { when: "2m ago", who: "Ava Chen", what: "logged a call", tone: "primary" as const },
  { when: "1h ago", who: "System", what: "sent renewal reminder email", tone: "muted" as const },
  { when: "Yesterday", who: "Priya Shah", what: "updated contact info", tone: "primary" as const },
  {
    when: "3d ago",
    who: "Ava Chen",
    what: "closed deal Annual Contract Renewal",
    tone: "success" as const,
  },
  {
    when: "1w ago",
    who: "System",
    what: "customer signed up for newsletter",
    tone: "muted" as const,
  },
];
