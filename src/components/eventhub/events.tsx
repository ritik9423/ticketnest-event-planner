import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  Search,
  LayoutGrid,
  List,
  SlidersHorizontal,
  ArrowLeft,
  ArrowRight,
  Check,
  Upload,
  Globe,
  Copy,
  ExternalLink,
  PanelsTopLeft,
  ListChecks,
  Ticket,
  Users,
  Trash2,
  Pencil,
  CalendarDays,
  MapPin,
  MoreHorizontal,
} from "lucide-react";
import { toast } from "sonner";
import { getApiError, resolveAssetUrl } from "@/services/api";
import { eventService } from "@/services/eventService";
import { fileService } from "@/services/fileService";
import { useHub } from "./store";
import {
  PageHeading,
  CreateLink,
  EventCard,
  Empty,
  Badge,
  EventCover,
  Modal,
  DateLabel,
  StyledSelect,
  EventSwitcher,
} from "./common";
import { blankEvent, newSections, slugify, type HubEvent } from "@/services/mock";
export type EventFilters = {
  q?: string;
  status?: string;
  category?: string;
  sort?: string;
  view?: string;
  page?: number;
};
export function EventsPage({
  filters,
  onFilter,
}: {
  filters: EventFilters;
  onFilter: (v: EventFilters) => void;
}) {
  const { events } = useHub();
  const q = filters.q ?? "";
  const status = filters.status || "All statuses";
  const category = filters.category || "All categories";
  const view = filters.view || "grid";
  const page = Math.max(1, filters.page ?? 1);
  const results = events
    .filter(
      (e) =>
        e.name.toLowerCase().includes(q.toLowerCase()) &&
        (status === "All statuses" || e.status === status) &&
        (category === "All categories" || e.category === category),
    )
    .sort((a, b) => (filters.sort === "latest" ? -1 : 1) * a.date.localeCompare(b.date));
  const shown = results.slice((page - 1) * 6, page * 6);
  return (
    <>
      <PageHeading
        eyebrow="YOUR EVENT WORKSPACE"
        title="Good ideas. Great events."
        description="Create, manage, and bring your next experience to life."
        action={<CreateLink />}
      />
      <div className="filterbar">
        <div className="input-icon">
          <Search size={17} />
          <input
            aria-label="Search events"
            placeholder="Search your events..."
            value={q}
            onChange={(e) => onFilter({ ...filters, q: e.target.value, page: 1 })}
          />
        </div>
        <StyledSelect
          aria-label="Event status"
          value={status}
          onChange={(val) => onFilter({ ...filters, status: val, page: 1 })}
          options={[
            "All statuses",
            "Published",
            "Draft",
            "Registration Closed",
            "Cancelled",
            "Unpublished",
          ]}
        />
        <StyledSelect
          aria-label="Event category"
          value={category}
          onChange={(val) => onFilter({ ...filters, category: val, page: 1 })}
          options={["All categories", "Conference", "Workshop", "Networking", "Meetup"]}
        />
        <StyledSelect
          aria-label="Sort events"
          value={filters.sort ?? "soonest"}
          onChange={(val) => onFilter({ ...filters, sort: val })}
          options={[
            { value: "soonest", label: "Soonest first" },
            { value: "latest", label: "Latest first" },
          ]}
        />
        <div className="view-toggle">
          <button
            aria-label="Grid view"
            className={view === "grid" ? "selected" : ""}
            onClick={() => onFilter({ ...filters, view: "grid" })}
          >
            <LayoutGrid size={17} />
          </button>
          <button
            aria-label="Table view"
            className={view === "table" ? "selected" : ""}
            onClick={() => onFilter({ ...filters, view: "table" })}
          >
            <List size={17} />
          </button>
        </div>
      </div>
      <div className="results-caption">
        {results.length} events{" "}
        <span>
          <SlidersHorizontal size={13} />
          Your next chapter starts here
        </span>
      </div>
      {!shown.length ? (
        <Empty
          title="No events found"
          description="Try a different search or create your first event."
        />
      ) : view === "grid" ? (
        <div className="event-grid">
          {shown.map((e) => (
            <EventCard event={e} key={e.id} />
          ))}
        </div>
      ) : (
        <div className="panel table-scroll">
          <table>
            <thead>
              <tr>
                <th>Event name</th>
                <th>Date</th>
                <th>Category</th>
                <th>Registrations</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {shown.map((e) => (
                <tr key={e.id}>
                  <td>
                    <Link to="/events/$id" params={{ id: e.id }}>
                      <b>{e.name}</b>
                    </Link>
                  </td>
                  <td>
                    <DateLabel date={e.date} />
                  </td>
                  <td>{e.category}</td>
                  <td>{e.registrations}</td>
                  <td>
                    <Badge status={e.status} />
                  </td>
                  <td>
                    <Link to="/events/$id" params={{ id: e.id }}>
                      <MoreHorizontal size={18} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="pagination">
        <span>
          Showing {shown.length} of {results.length} events
        </span>
        <div className="row">
          <button
            className="btn"
            disabled={page === 1}
            onClick={() => onFilter({ ...filters, page: page - 1 })}
          >
            Previous
          </button>
          <span>{page}</span>
          <button
            className="btn"
            disabled={page * 6 >= results.length}
            onClick={() => onFilter({ ...filters, page: page + 1 })}
          >
            Next
          </button>
        </div>
      </div>
    </>
  );
}
export function EventWizard({ id }: { id?: string }) {
  const { apiMode, events, saveEvent } = useHub();
  const [event, setEvent] = useState<HubEvent>(
    () => events.find((e) => e.id === id) ?? blankEvent(),
  );
  const [step, setStep] = useState(0);
  const navigate = useNavigate();
  const steps = [
    "Basic information",
    "Location details",
    "Organizer details",
    "Media uploads",
    "Review & create",
  ];
  function update(key: keyof HubEvent, value: string | boolean) {
    setEvent((e) => ({ ...e, [key]: value }));
  }
  async function save(draft: boolean) {
    if (!event.name.trim()) {
      toast.error("Give your event a name first.");
      return;
    }
    if (apiMode) {
      const payload: HubEvent = {
        ...event,
        status: draft ? "Draft" : event.status,
        sections: event.sections.length ? event.sections : newSections(event.name),
      };
      try {
        const res = id
          ? await eventService.update(id, payload)
          : await eventService.create(payload);
        const saved = res.data as HubEvent;
        saveEvent(saved);
        toast.success(
          draft ? "Event saved as a draft." : "Event saved. Customize it before publishing.",
        );
        void navigate({ to: "/events/$id", params: { id: saved.id } });
      } catch (err) {
        toast.error(getApiError(err));
      }
      return;
    }
    const eventId = event.id || slugify(event.name);
    const slug = event.slug || slugify(event.name);
    if (!event.id && events.some((e) => e.slug === slug)) {
      toast.error("An event with that name already exists.");
      return;
    }
    saveEvent({
      ...event,
      id: eventId,
      slug,
      status: draft ? "Draft" : event.status,
      sections: event.sections.length ? event.sections : newSections(event.name),
    });
    toast.success(
      draft ? "Event saved as a draft." : "Event created. Customize it before publishing.",
    );
    void navigate({ to: "/events/$id", params: { id: eventId } });
  }
  async function upload(file: File | undefined, key: "banner" | "logo") {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      toast.error("Choose an image under 5 MB.");
      return;
    }
    if (!apiMode) {
      update(key, URL.createObjectURL(file));
      return;
    }
    try {
      const res = await fileService.uploadImage(file);
      update(key, resolveAssetUrl(res.data.url));
      toast.success(`Event ${key} uploaded.`);
    } catch (err) {
      toast.error(getApiError(err));
    }
  }
  return (
    <>
      <div className="tool-switcher-bar">
        <Link to="/events" className="back-link">
          <ArrowLeft size={15} />
          Back to events
        </Link>
        {id && (
          <EventSwitcher
            events={events}
            currentId={id}
            label="Editing event"
            onSelect={(nextId) => void navigate({ to: "/events/$id/edit", params: { id: nextId } })}
          />
        )}
      </div>
      <PageHeading
        title={id ? "A fresh look for your event." : "Your next great event starts here."}
        description="A few details today. An unforgettable experience tomorrow."
      />
      <div className="wizard">
        <aside className="wizard-steps">
          {steps.map((s, i) => (
            <button
              key={s}
              className={`${step === i ? "active" : ""} ${step > i ? "complete" : ""}`}
              onClick={() => {
                if (i < step) setStep(i);
              }}
            >
              <span>{step > i ? <Check size={16} /> : i + 1}</span>
              <div>
                <b>{s}</b>
                <small>
                  {
                    [
                      "The essentials",
                      "Where we’re gathering",
                      "The people behind it",
                      "Make it yours",
                      "One final look",
                    ][i]
                  }
                </small>
              </div>
            </button>
          ))}
          <p>Your work stays with you as you move between steps.</p>
        </aside>
        <form
          className="panel wizard-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (step < 4) setStep(step + 1);
            else save(false);
          }}
        >
          <div className="wizard-form-heading">
            <span className="eyebrow">STEP {step + 1} OF 5</span>
            <h2>{steps[step]}</h2>
            <p>
              {
                [
                  "Let’s start with what makes your event special.",
                  "Whether online or in person, we’ll help people find you.",
                  "Let participants know who to reach out to.",
                  "Give your event a memorable first impression.",
                  "Everything look good? Let’s bring it to life.",
                ][step]
              }
            </p>
          </div>
          {step === 0 && (
            <>
              <label>
                Event name
                <input
                  required
                  value={event.name}
                  onChange={(e) => update("name", e.target.value)}
                  placeholder="e.g. TechForward Summit 2027"
                />
              </label>
              <label>
                Description
                <textarea
                  required
                  value={event.description}
                  onChange={(e) => update("description", e.target.value)}
                  placeholder="Tell people what to look forward to..."
                  rows={4}
                />
              </label>
              <div className="form-grid">
                <label>
                  Category
                  <StyledSelect
                    aria-label="Category"
                    value={event.category}
                    onChange={(val) => update("category", val)}
                    options={["Conference", "Workshop", "Networking", "Meetup"]}
                  />
                </label>
                <label>
                  Event date
                  <input
                    type="date"
                    required
                    value={event.date}
                    onChange={(e) => update("date", e.target.value)}
                  />
                </label>
                <label>
                  Start time
                  <input
                    type="time"
                    required
                    value={event.time}
                    onChange={(e) => update("time", e.target.value)}
                  />
                </label>
                <label>
                  End time
                  <input
                    type="time"
                    required
                    value={event.endTime}
                    onChange={(e) => update("endTime", e.target.value)}
                  />
                </label>
              </div>
            </>
          )}
          {step === 1 && (
            <>
              <div className="option-cards">
                <button
                  type="button"
                  className={!event.online ? "selected" : ""}
                  onClick={() => update("online", false)}
                >
                  <MapPin />
                  In person
                </button>
                <button
                  type="button"
                  className={event.online ? "selected" : ""}
                  onClick={() => update("online", true)}
                >
                  <Globe />
                  Online
                </button>
              </div>
              {event.online ? (
                <label>
                  Meeting URL
                  <input
                    type="url"
                    required
                    value={event.meeting}
                    onChange={(e) => update("meeting", e.target.value)}
                    placeholder="https://..."
                  />
                </label>
              ) : (
                <>
                  <label>
                    Venue name
                    <input
                      required
                      value={event.venue}
                      onChange={(e) => update("venue", e.target.value)}
                      placeholder="Where will we meet?"
                    />
                  </label>
                  <label>
                    Address
                    <input
                      required
                      value={event.address}
                      onChange={(e) => update("address", e.target.value)}
                    />
                  </label>
                  <label>
                    City
                    <input
                      required
                      value={event.city}
                      onChange={(e) => update("city", e.target.value)}
                    />
                  </label>
                </>
              )}
            </>
          )}
          {step === 2 && (
            <>
              <label>
                Organizer name
                <input
                  required
                  value={event.organizer}
                  onChange={(e) => update("organizer", e.target.value)}
                />
              </label>
              <label>
                Contact email
                <input
                  type="email"
                  required
                  value={event.email}
                  onChange={(e) => update("email", e.target.value)}
                />
              </label>
              <label>
                Contact phone
                <input
                  type="tel"
                  pattern="[+0-9 ()-]{7,20}"
                  required
                  value={event.phone}
                  onChange={(e) => update("phone", e.target.value)}
                />
              </label>
            </>
          )}
          {step === 3 && (
            <>
              {(["banner", "logo"] as const).map((key) => (
                <div key={key}>
                  <label
                    className="upload-zone"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      upload(e.dataTransfer.files[0], key);
                    }}
                  >
                    {event[key] ? (
                      <img src={event[key]} alt={`Event ${key} preview`} />
                    ) : (
                      <Upload size={26} />
                    )}
                    <b>
                      {event[key] ? "Replace" : "Upload"} event {key}
                    </b>
                    <span>Drop your image here or click to browse</span>
                    <small>PNG, JPG, WebP · up to 5 MB</small>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => upload(e.target.files?.[0], key)}
                    />
                  </label>
                  {event[key] && (
                    <button type="button" className="text-link" onClick={() => update(key, "")}>
                      Remove {key}
                    </button>
                  )}
                </div>
              ))}
            </>
          )}
          {step === 4 && (
            <>
              <EventCover event={event} />
              <h3>{event.name}</h3>
              <p>{event.description}</p>
              <dl className="review-details">
                <dt>Date</dt>
                <dd>
                  <DateLabel date={event.date} /> · {event.time}–{event.endTime}
                </dd>
                <dt>Location</dt>
                <dd>{event.online ? event.meeting : `${event.venue}, ${event.city}`}</dd>
                <dt>Category</dt>
                <dd>{event.category}</dd>
                <dt>Organizer</dt>
                <dd>
                  {event.organizer} · {event.email}
                </dd>
              </dl>
              <div className="info-box">
                Your event will be created as a draft. Customize your landing page, form, and
                tickets before publishing.
              </div>
            </>
          )}
          <div className="wizard-footer">
            <button
              type="button"
              className="btn"
              disabled={step === 0}
              onClick={() => setStep(step - 1)}
            >
              <ArrowLeft size={15} />
              Previous
            </button>
            <div className="row">
              <button type="button" className="btn" onClick={() => save(true)}>
                Save as draft
              </button>
              <button className="btn primary">
                {step === 4 ? (id ? "Save event" : "Create event") : "Continue"}
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </form>
      </div>
    </>
  );
}
export function EventDetail({ id }: { id: string }) {
  const { apiMode, events, saveEvent, deleteEvent } = useHub();
  const event = events.find((e) => e.id === id);
  const [confirm, setConfirm] = useState<"delete" | "cancel" | null>(null);
  const navigate = useNavigate();
  if (!event)
    return (
      <Empty
        title="Event not found"
        description="This event may have been removed. Return to My events."
      />
    );
  const change = async (status: HubEvent["status"]) => {
    if (!apiMode) {
      saveEvent({ ...event, status });
      toast.success(`Demo event ${status.toLowerCase()}.`);
      return;
    }
    try {
      const res =
        status === "Published"
          ? await eventService.publish(id)
          : status === "Unpublished"
            ? await eventService.unpublish(id)
            : status === "Registration Closed"
              ? await eventService.closeRegistration(id)
              : await eventService.update(id, { ...event, status });
      saveEvent(res.data as HubEvent);
      toast.success(`Event ${status.toLowerCase()}.`);
    } catch (err) {
      toast.error(getApiError(err));
    }
  };
  return (
    <>
      <div className="tool-switcher-bar">
        <Link to="/events" className="back-link">
          <ArrowLeft size={15} />
          Back to events
        </Link>
        <EventSwitcher
          events={events}
          currentId={id}
          label="Selected event"
          onSelect={(nextId) => void navigate({ to: "/events/$id", params: { id: nextId } })}
        />
      </div>
      <PageHeading
        title={event.name}
        description={`${event.category} · ${event.city || "Online"}`}
        action={
          <div className="row">
            <Link to="/events/$id/edit" params={{ id }} className="btn">
              <Pencil size={15} />
              Edit event
            </Link>
            <button
              className="btn primary"
              onClick={() => change(event.status === "Published" ? "Unpublished" : "Published")}
            >
              <Globe size={15} />
              {event.status === "Published" ? "Unpublish" : "Publish event"}
            </button>
          </div>
        }
      />
      <div className="detail-grid">
        <section className="panel">
          <EventCover event={event} large />
          <div className="detail-body">
            <div className="row between">
              <h2>About this experience</h2>
              <Badge status={event.status} />
            </div>
            <p>{event.description || "An exciting new experience for your community."}</p>
            <div className="event-facts">
              <span>
                <CalendarDays size={18} />
                <DateLabel date={event.date} /> · {event.time}
              </span>
              <span>
                <MapPin size={18} />
                {event.venue}, {event.city}
              </span>
            </div>
          </div>
        </section>
        <section className="panel publishing-panel">
          <h2>Your event, out in the world.</h2>
          <p>Share the experience with your community.</p>
          <label>
            Public event link
            <div className="copy-url">
              <span>/event/{event.slug}</span>
              <button
                aria-label="Copy public event link"
                onClick={() => {
                  void navigator.clipboard
                    .writeText(`${window.location.origin}/event/${event.slug}`)
                    .then(() => toast.success("Event link copied."))
                    .catch(() => toast.error("Could not copy the link."));
                }}
              >
                <Copy size={16} />
              </button>
            </div>
          </label>
          <Link to="/event/$slug" params={{ slug: event.slug }} className="btn full">
            <ExternalLink size={16} />
            View public page
          </Link>
          <div className="detail-stat">
            <strong>{event.registrations}</strong>
            <span>total registrations</span>
          </div>
          <button
            className="btn full"
            disabled={event.status === "Registration Closed"}
            onClick={() => change("Registration Closed")}
          >
            Close registration
          </button>
          <button className="text-link danger" onClick={() => setConfirm("cancel")}>
            Cancel event
          </button>
          <button className="text-link danger" onClick={() => setConfirm("delete")}>
            <Trash2 size={14} />
            Delete event
          </button>
        </section>
      </div>
      <h2 className="spaced-heading">Make it your own</h2>
      <div className="tool-grid">
        {(
          [
            {
              to: "/events/$id/landing-page",
              title: "Landing page builder",
              text: "Give your event a beautiful home.",
              icon: PanelsTopLeft,
            },
            {
              to: "/events/$id/registration-form",
              title: "Registration form",
              text: "Get to know your participants.",
              icon: ListChecks,
            },
            {
              to: "/events/$id/tickets",
              title: "Ticket categories",
              text: "All the right seats. All free.",
              icon: Ticket,
            },
            {
              to: "/events/$id/participants",
              title: "Participants",
              text: "Meet the people joining you.",
              icon: Users,
            },
          ] as const
        ).map((item) => (
          <Link key={item.title} to={item.to} params={{ id }} className="panel tool-card">
            <item.icon size={24} />
            <h3>{item.title}</h3>
            <p>{item.text}</p>
            <ArrowRight size={17} />
          </Link>
        ))}
      </div>
      {confirm && (
        <Modal
          title={confirm === "delete" ? "Delete this event?" : "Cancel this event?"}
          onClose={() => setConfirm(null)}
        >
          <p>This changes the demo event for everyone in this workspace. Are you sure?</p>
          <div className="row end">
            <button className="btn" onClick={() => setConfirm(null)}>
              Keep event
            </button>
            <button
              className="btn destructive"
              onClick={async () => {
                if (confirm === "delete") {
                  if (apiMode) {
                    try {
                      await eventService.remove(id);
                      deleteEvent(id);
                      toast.success("Event deleted.");
                      void navigate({ to: "/events" });
                    } catch (err) {
                      toast.error(getApiError(err));
                    }
                  } else {
                    deleteEvent(id);
                    void navigate({ to: "/events" });
                  }
                } else {
                  await change("Cancelled");
                }
                setConfirm(null);
              }}
            >
              Yes, {confirm} event
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
