export type LeadStatus = "New" | "Contacted" | "Qualified" | "Proposal Sent" | "Won" | "Lost";
export type LeadPriority = "Low" | "Medium" | "High";

export type Lead = {
  id: string;
  name: string;
  company: string;
  source: "Website" | "Referral" | "Ads" | "Event" | "Social";
  priority: LeadPriority;
  status: LeadStatus;
  assignedTo: string;
  phone: string;
  email: string;
  value: number;
};

export const leadStatuses: LeadStatus[] = [
  "New",
  "Contacted",
  "Qualified",
  "Proposal Sent",
  "Won",
  "Lost",
];
export const leadPriorities: LeadPriority[] = ["Low", "Medium", "High"];
export const leadSources: Lead["source"][] = ["Website", "Referral", "Ads", "Event", "Social"];

export const seedLeads: Lead[] = [
  {
    id: "L-1",
    name: "Emma Wright",
    company: "Beacon Systems",
    source: "Website",
    priority: "High",
    status: "New",
    assignedTo: "Ava Chen",
    phone: "+1 206 555 0177",
    email: "emma@beacon.io",
    value: 12500,
  },
  {
    id: "L-2",
    name: "Jacob Reed",
    company: "Bright Labs",
    source: "Ads",
    priority: "Medium",
    status: "New",
    assignedTo: "Liam Ortiz",
    phone: "+1 212 555 0187",
    email: "jacob@brightlabs.io",
    value: 8900,
  },
  {
    id: "L-3",
    name: "Sara Lin",
    company: "Acme Ltd.",
    source: "Referral",
    priority: "High",
    status: "Contacted",
    assignedTo: "Priya Shah",
    phone: "+44 20 7946 0958",
    email: "sara@acme.com",
    value: 22300,
  },
  {
    id: "L-4",
    name: "Marcus Vale",
    company: "Vertex Group",
    source: "Event",
    priority: "Low",
    status: "Contacted",
    assignedTo: "Noah Kim",
    phone: "+1 312 555 0104",
    email: "marcus@vertex.group",
    value: 4100,
  },
  {
    id: "L-5",
    name: "Aria Kim",
    company: "Helios Inc.",
    source: "Website",
    priority: "Medium",
    status: "Qualified",
    assignedTo: "Zoe Martin",
    phone: "+1 617 555 0129",
    email: "aria@helios.com",
    value: 15400,
  },
  {
    id: "L-6",
    name: "Owen Park",
    company: "Meridian Co.",
    source: "Referral",
    priority: "High",
    status: "Qualified",
    assignedTo: "Ava Chen",
    phone: "+61 2 5550 1234",
    email: "owen@meridian.co",
    value: 32000,
  },
  {
    id: "L-7",
    name: "Nora Diaz",
    company: "Zenith Labs",
    source: "Social",
    priority: "Medium",
    status: "Proposal Sent",
    assignedTo: "Liam Ortiz",
    phone: "+34 91 555 0143",
    email: "nora@zenith.dev",
    value: 18700,
  },
  {
    id: "L-8",
    name: "Ryan Patel",
    company: "Cobalt Systems",
    source: "Ads",
    priority: "High",
    status: "Proposal Sent",
    assignedTo: "Priya Shah",
    phone: "+1 512 555 0145",
    email: "ryan@cobalt.io",
    value: 26500,
  },
  {
    id: "L-9",
    name: "Chloe Martin",
    company: "Vela Tech",
    source: "Website",
    priority: "High",
    status: "Won",
    assignedTo: "Noah Kim",
    phone: "+1 646 555 0165",
    email: "chloe@vela.tech",
    value: 41200,
  },
  {
    id: "L-10",
    name: "Mateo Rossi",
    company: "Aster Group",
    source: "Event",
    priority: "Medium",
    status: "Won",
    assignedTo: "Zoe Martin",
    phone: "+39 02 5555 0121",
    email: "mateo@aster.group",
    value: 19800,
  },
  {
    id: "L-11",
    name: "Diego Alvarez",
    company: "Nexo Systems",
    source: "Ads",
    priority: "Low",
    status: "Lost",
    assignedTo: "Ava Chen",
    phone: "+57 1 555 0182",
    email: "diego@nexo.io",
    value: 5200,
  },
  {
    id: "L-12",
    name: "Isla Fernández",
    company: "Lumen Labs",
    source: "Website",
    priority: "Medium",
    status: "Contacted",
    assignedTo: "Liam Ortiz",
    phone: "+52 55 5555 0198",
    email: "isla@lumen.co",
    value: 9600,
  },
];
