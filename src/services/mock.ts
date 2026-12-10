export type EventStatus =
  "Published" | "Draft" | "Registration Closed" | "Cancelled" | "Unpublished";
export type Section = {
  id: string;
  type: string;
  title: string;
  body: string;
  enabled: boolean;
  alignment?: string;
  cta?: string;
  background?: string;
  color?: string;
};
export type Field = {
  id: string;
  type: string;
  label: string;
  placeholder: string;
  required: boolean;
  options: string;
  help: string;
  min: number;
  max: number;
  defaultValue?: string;
};
export type Ticket = {
  id: string;
  name: string;
  description: string;
  capacity: number;
  used: number;
  closed: boolean;
  start: string;
  end: string;
};
export type HubEvent = {
  id: string;
  name: string;
  description: string;
  category: string;
  date: string;
  time: string;
  endTime: string;
  venue: string;
  city: string;
  address: string;
  online: boolean;
  meeting: string;
  organizer: string;
  email: string;
  phone: string;
  banner: string;
  logo: string;
  status: EventStatus;
  registrations: number;
  slug: string;
  theme: string;
  template: string;
  font?: string;
  radius?: number;
  spacing?: number;
  background?: string;
  text?: string;
  sections: Section[];
  fields: Field[];
  tickets: Ticket[];
};
export type Participant = {
  id: string;
  registrationCode?: string;
  name: string;
  email: string;
  phone: string;
  eventId: string;
  eventName?: string;
  ticket: string;
  date: string;
  status: string;
  answers?: Record<string, string>;
};
export const sectionTypes = [
  "Hero",
  "About the Event",
  "Event Highlights",
  "Event Schedule",
  "Speakers / Guests",
  "Sponsors",
  "Venue Details",
  "FAQs",
  "Contact Information",
  "Registration Call-to-Action",
];
export const fieldTypes = [
  "Short Text",
  "Long Text",
  "Email",
  "Phone",
  "Number",
  "Dropdown",
  "Radio",
  "Checkbox",
  "Date",
  "File Upload",
];
export function newSections(name: string): Section[] {
  return [
    {
      id: "hero",
      type: "Hero",
      title: name,
      body: "Where ideas connect. And possibilities begin.",
      enabled: true,
    },
    {
      id: "about",
      type: "About the Event",
      title: "A day of ideas, inspiration, and connection.",
      body: "Join a community of forward-thinking people for insightful conversations, hands-on experiences, and meaningful connections.",
      enabled: true,
    },
    {
      id: "schedule",
      type: "Event Schedule",
      title: "The agenda",
      body: "09:00 — Welcome & networking\n10:00 — Opening keynote\n12:00 — Community lunch\n14:00 — Interactive workshops",
      enabled: true,
    },
  ];
}
export const defaultFields: Field[] = [
  {
    id: "name",
    type: "Short Text",
    label: "Full name",
    placeholder: "Your full name",
    required: true,
    options: "",
    help: "",
    min: 0,
    max: 100,
  },
  {
    id: "email",
    type: "Email",
    label: "Email address",
    placeholder: "you@example.com",
    required: true,
    options: "",
    help: "",
    min: 0,
    max: 150,
  },
];
export function blankEvent(): HubEvent {
  return {
    id: "",
    name: "",
    description: "",
    category: "Conference",
    date: "2027-03-18",
    time: "09:00",
    endTime: "17:00",
    venue: "",
    city: "",
    address: "",
    online: false,
    meeting: "",
    organizer: "Acme Collective",
    email: "hello@acmecollective.com",
    phone: "",
    banner: "",
    logo: "",
    status: "Draft",
    registrations: 0,
    slug: "",
    theme: "#635bff",
    template: "Modern Conference",
    sections: [],
    fields: defaultFields.map((f) => ({ ...f })),
    tickets: [],
  };
}
export const initialEvents: HubEvent[] = [
  {
    ...blankEvent(),
    id: "tech-forward",
    name: "TechForward Summit 2027",
    description: "The next chapter of technology starts here. Meet the people building it.",
    category: "Conference",
    date: "2027-03-18",
    venue: "Moscone Center",
    city: "San Francisco",
    registrations: 248,
    status: "Published",
    slug: "techforward-summit-2027",
    sections: newSections("TechForward Summit 2027"),
    tickets: [
      {
        id: "general",
        name: "General Pass",
        description: "Full access to all sessions and networking.",
        capacity: 400,
        used: 198,
        closed: false,
        start: "2026-12-01",
        end: "2027-03-17",
      },
      {
        id: "vip",
        name: "VIP Pass",
        description: "Priority seating and speaker meet-and-greet.",
        capacity: 60,
        used: 50,
        closed: false,
        start: "2026-12-01",
        end: "2027-03-17",
      },
    ],
  },
  {
    ...blankEvent(),
    id: "design",
    name: "Design Beyond Boundaries",
    category: "Workshop",
    date: "2027-03-24",
    venue: "The Glasshouse",
    city: "New York",
    registrations: 126,
    status: "Published",
    slug: "design-beyond-boundaries",
    sections: newSections("Design Beyond Boundaries"),
    tickets: [
      {
        id: "general",
        name: "General Pass",
        description: "Workshop admission.",
        capacity: 150,
        used: 126,
        closed: false,
        start: "2026-12-01",
        end: "2027-03-23",
      },
    ],
  },
  {
    ...blankEvent(),
    id: "founders",
    name: "Founders & Friends",
    category: "Networking",
    date: "2027-04-02",
    venue: "The Foundry",
    city: "Austin",
    registrations: 0,
    status: "Draft",
    slug: "founders-and-friends",
    sections: newSections("Founders & Friends"),
    tickets: [],
  },
  {
    ...blankEvent(),
    id: "product",
    name: "Product People Meetup",
    category: "Meetup",
    date: "2026-11-20",
    venue: "Innovation Hub",
    city: "San Francisco",
    registrations: 184,
    status: "Registration Closed",
    slug: "product-people-meetup",
    sections: newSections("Product People Meetup"),
  },
];
export const initialParticipants: Participant[] = [
  ["EH-1048", "Olivia Rhye", "olivia@untitled.com", "tech-forward", "General Pass"],
  ["EH-1047", "Phoenix Baker", "phoenix@untitled.com", "design", "General Pass"],
  ["EH-1046", "Lana Steiner", "lana@untitled.com", "tech-forward", "VIP Pass"],
  ["EH-1045", "Demi Wilkinson", "demi@untitled.com", "tech-forward", "General Pass"],
  ["EH-1044", "Drew Cano", "drew@untitled.com", "design", "General Pass"],
].map((row) => ({
  id: row[0] ?? "",
  name: row[1] ?? "",
  email: row[2] ?? "",
  phone: "+1 415 555 0120",
  eventId: row[3] ?? "",
  ticket: row[4] ?? "",
  date: "2026-12-08",
  status: "Confirmed",
}));
export function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
export function available(ticket: Ticket) {
  return !ticket.closed && ticket.used < ticket.capacity;
}
export function validateField(field: Field, value: string): string {
  if (field.required && !value.trim()) return `${field.label} is required`;
  if (!value) return "";
  if (field.type === "Email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
    return "Enter a valid email address";
  if (field.type === "Phone" && !/^\+?[\d\s()-]{7,20}$/.test(value))
    return "Enter a valid phone number";
  if (field.type === "Number" && !Number.isFinite(Number(value))) return "Enter a valid number";
  if (field.min > 0 && value.length < field.min) return `Use at least ${field.min} characters`;
  if (field.max > 0 && value.length > field.max) return `Use at most ${field.max} characters`;
  return "";
}
