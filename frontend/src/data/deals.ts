export type DealStage = "New" | "Qualified" | "Proposal" | "Negotiation" | "Won" | "Lost";

export type Deal = {
  id: string;
  name: string;
  customer: string;
  amount: number;
  probability: number;
  closeDate: string; // ISO date
  stage: DealStage;
  owner: string;
};

export const dealStages: DealStage[] = [
  "New",
  "Qualified",
  "Proposal",
  "Negotiation",
  "Won",
  "Lost",
];

export const seedDeals: Deal[] = [
  {
    id: "D-2001",
    name: "Northwind — Annual Contract",
    customer: "Northwind Corp.",
    amount: 28400,
    probability: 82,
    closeDate: "2026-07-28",
    stage: "Negotiation",
    owner: "Ava Chen",
  },
  {
    id: "D-2002",
    name: "Bright Labs — Growth Plan",
    customer: "Bright Labs",
    amount: 12900,
    probability: 60,
    closeDate: "2026-08-05",
    stage: "Proposal",
    owner: "Liam Ortiz",
  },
  {
    id: "D-2003",
    name: "Acme — Enterprise Renewal",
    customer: "Acme Ltd.",
    amount: 41200,
    probability: 95,
    closeDate: "2026-07-15",
    stage: "Won",
    owner: "Priya Shah",
  },
  {
    id: "D-2004",
    name: "Helios — Add-on Pack",
    customer: "Helios Inc.",
    amount: 8750,
    probability: 40,
    closeDate: "2026-09-10",
    stage: "Qualified",
    owner: "Noah Kim",
  },
  {
    id: "D-2005",
    name: "Meridian — Multi-year",
    customer: "Meridian Co.",
    amount: 52110,
    probability: 70,
    closeDate: "2026-08-22",
    stage: "Proposal",
    owner: "Ava Chen",
  },
  {
    id: "D-2006",
    name: "Zenith — Pilot",
    customer: "Zenith Labs",
    amount: 4300,
    probability: 25,
    closeDate: "2026-09-30",
    stage: "New",
    owner: "Liam Ortiz",
  },
  {
    id: "D-2007",
    name: "Beacon — Discovery",
    customer: "Beacon Systems",
    amount: 15600,
    probability: 15,
    closeDate: "2026-10-12",
    stage: "New",
    owner: "Priya Shah",
  },
  {
    id: "D-2008",
    name: "Orbit — Analytics Upsell",
    customer: "Orbit Media",
    amount: 9800,
    probability: 88,
    closeDate: "2026-07-19",
    stage: "Won",
    owner: "Noah Kim",
  },
  {
    id: "D-2009",
    name: "Kite Robotics — Strategic",
    customer: "Kite Robotics",
    amount: 63200,
    probability: 55,
    closeDate: "2026-09-01",
    stage: "Negotiation",
    owner: "Zoe Martin",
  },
  {
    id: "D-2010",
    name: "Cobalt — SMB Package",
    customer: "Cobalt Systems",
    amount: 5400,
    probability: 0,
    closeDate: "2026-06-30",
    stage: "Lost",
    owner: "Ava Chen",
  },
  {
    id: "D-2011",
    name: "Lumen — Trial Conversion",
    customer: "Lumen Labs",
    amount: 7200,
    probability: 50,
    closeDate: "2026-08-14",
    stage: "Qualified",
    owner: "Liam Ortiz",
  },
  {
    id: "D-2012",
    name: "Vela Tech — Renewal",
    customer: "Vela Tech",
    amount: 18400,
    probability: 78,
    closeDate: "2026-07-25",
    stage: "Proposal",
    owner: "Priya Shah",
  },
];

export const stageTone: Record<DealStage, string> = {
  New: "bg-primary/15 text-primary",
  Qualified: "bg-chart-2/15 text-chart-2",
  Proposal: "bg-warning/20 text-warning",
  Negotiation: "bg-chart-5/15 text-chart-5",
  Won: "bg-success/15 text-success",
  Lost: "bg-destructive/15 text-destructive",
};
