export type MeetingType = "Video" | "In-person" | "Phone";
export type MeetingStatus = "Confirmed" | "Pending" | "Cancelled";

export type Meeting = {
  id: string;
  title: string;
  date: string; // ISO YYYY-MM-DD
  time: string; // HH:MM
  duration: number; // minutes
  type: MeetingType;
  with: string;
  location?: string;
  status: MeetingStatus;
  notes?: string;
  owner: string;
};

// Helper to build ISO dates relative to today
const today = new Date();
const iso = (offsetDays: number) => {
  const d = new Date(today);
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
};

export const seedMeetings: Meeting[] = [
  {
    id: "M-1",
    title: "Discovery — Northwind",
    date: iso(0),
    time: "15:00",
    duration: 45,
    type: "Video",
    with: "Sarah Wright",
    status: "Confirmed",
    notes: "Introduce platform capabilities.",
    owner: "Ava Chen",
  },
  {
    id: "M-2",
    title: "Demo — Bright Labs",
    date: iso(1),
    time: "10:30",
    duration: 60,
    type: "Video",
    with: "Jacob Reed",
    status: "Confirmed",
    notes: "Full product demo.",
    owner: "Liam Ortiz",
  },
  {
    id: "M-3",
    title: "On-site — Acme HQ",
    date: iso(3),
    time: "13:00",
    duration: 90,
    type: "In-person",
    with: "Sara Lin",
    location: "225 Regent St, London",
    status: "Pending",
    owner: "Priya Shah",
  },
  {
    id: "M-4",
    title: "Q3 Pipeline Review",
    date: iso(4),
    time: "14:00",
    duration: 60,
    type: "Video",
    with: "Sales Team",
    status: "Confirmed",
    owner: "Zoe Martin",
  },
  {
    id: "M-5",
    title: "Renewal — Helios",
    date: iso(7),
    time: "09:30",
    duration: 30,
    type: "Phone",
    with: "Aria Kim",
    status: "Confirmed",
    owner: "Noah Kim",
  },
  {
    id: "M-6",
    title: "Kickoff — Meridian",
    date: iso(10),
    time: "16:00",
    duration: 45,
    type: "Video",
    with: "Owen Park",
    status: "Pending",
    owner: "Ava Chen",
  },
  {
    id: "M-7",
    title: "Follow-up — Zenith",
    date: iso(-2),
    time: "11:00",
    duration: 30,
    type: "Video",
    with: "Nora Diaz",
    status: "Confirmed",
    owner: "Liam Ortiz",
  },
  {
    id: "M-8",
    title: "Weekly Standup",
    date: iso(2),
    time: "09:00",
    duration: 30,
    type: "Video",
    with: "Team",
    status: "Confirmed",
    owner: "Zoe Martin",
  },
];

export const meetingTypes: MeetingType[] = ["Video", "In-person", "Phone"];
export const meetingStatuses: MeetingStatus[] = ["Confirmed", "Pending", "Cancelled"];

export const meetingStatusTone: Record<MeetingStatus, string> = {
  Confirmed: "bg-success/15 text-success",
  Pending: "bg-warning/20 text-warning",
  Cancelled: "bg-destructive/15 text-destructive",
};
