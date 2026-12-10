import { QRCodeSVG } from "qrcode.react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type CSSProperties } from "react";
import { CalendarDays, MapPin, ArrowRight, Check, Copy, Ticket, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { getApiError, resolveAssetUrl } from "@/services/api";
import { available, validateField, type HubEvent, type Field } from "@/services/mock";
import { registrationService } from "@/services/registrationService";
import { useHub } from "./store";
import { Brand, EventCover, DateLabel, Empty, StyledSelect } from "./common";
export function EventPageContent({
  event,
  onSelect,
  selected,
}: {
  event: HubEvent;
  onSelect?: (id: string) => void;
  selected?: string;
}) {
  return (
    <div
      className={`public-content ${event.template === "Corporate Event" ? "corporate" : ""}`}
      style={
        {
          "--event-primary": event.theme,
          "--event-radius": `${event.radius ?? 9}px`,
          "--event-spacing": `${event.spacing ?? 65}px`,
          fontFamily: event.font ?? "Inter",
        } as CSSProperties
      }
    >
      <div className="public-nav">
        <b>{event.organizer}</b>
        <span>Ideas. People. Possibilities.</span>
      </div>
      {event.sections
        .filter((s) => s.enabled)
        .map((section) => (
          <section
            key={section.id}
            className={`public-section public-${section.type.toLowerCase().replace(/[^a-z]/g, "")} ${selected === section.id ? "section-selected" : ""}`}
            style={{
              textAlign: (section.alignment ?? "left") as CSSProperties["textAlign"],
              ...(section.background ? { background: section.background } : {}),
              ...(section.color ? { color: section.color } : {}),
            }}
            onClick={() => onSelect?.(section.id)}
          >
            {section.type === "Hero" ? (
              <>
                <span className="eyebrow">
                  {event.category.toUpperCase()} · {event.city.toUpperCase()}
                </span>
                <h1>{section.title}</h1>
                <p className="public-subtitle">{section.body}</p>
                <div className="public-facts">
                  <span>
                    <CalendarDays size={17} />
                    <DateLabel date={event.date} />
                  </span>
                  <span>
                    <MapPin size={17} />
                    {event.venue || "Online"}
                  </span>
                </div>
                {onSelect ? (
                  <span className="btn event-primary">
                    {section.cta || "Register now"} <ArrowRight size={16} />
                  </span>
                ) : (
                  <Link
                    to="/event/$slug/register"
                    params={{ slug: event.slug }}
                    className="btn event-primary"
                  >
                    {section.cta || "Register now"} <ArrowRight size={16} />
                  </Link>
                )}
                <EventCover event={event} large />
              </>
            ) : section.type === "Registration Call-to-Action" ? (
              <>
                <h2>{section.title}</h2>
                <p>{section.body}</p>
                <Link
                  to="/event/$slug/register"
                  params={{ slug: event.slug }}
                  className="btn event-primary"
                >
                  Register now
                </Link>
              </>
            ) : (
              <>
                <span className="eyebrow">{section.type}</span>
                <h2>{section.title}</h2>
                {section.type === "Event Schedule" ? (
                  <div className="schedule-list">
                    {section.body
                      .split("\n")
                      .filter(Boolean)
                      .map((s, i) => (
                        <div key={i}>
                          <span>{String(i + 1).padStart(2, "0")}</span>
                          <p>{s}</p>
                        </div>
                      ))}
                  </div>
                ) : section.type === "FAQs" ? (
                  section.body
                    .split("\n")
                    .filter(Boolean)
                    .map((s, i) => (
                      <details key={i}>
                        <summary>{s}</summary>
                        <p>Contact {event.email} for details and assistance.</p>
                      </details>
                    ))
                ) : section.type === "Event Highlights" ||
                  section.type === "Speakers / Guests" ||
                  section.type === "Sponsors" ? (
                  <div className="public-item-grid">
                    {section.body
                      .split("\n")
                      .filter(Boolean)
                      .map((s, i) => (
                        <div key={i}>
                          <span className="public-item-icon">
                            {section.type === "Speakers / Guests"
                              ? s
                                  .split(" ")
                                  .map((x) => x[0])
                                  .slice(0, 2)
                                  .join("")
                              : "✧"}
                          </span>
                          <h3>{s}</h3>
                        </div>
                      ))}
                  </div>
                ) : (
                  <p className="public-body">{section.body}</p>
                )}
              </>
            )}
          </section>
        ))}
      <section className="public-section ticket-public">
        <h2>A place for everyone.</h2>
        <p>Pick your pass. Every ticket is free.</p>
        <div className="public-item-grid">
          {event.tickets.map((t) => (
            <div key={t.id}>
              <Ticket size={24} />
              <h3>{t.name}</h3>
              <p>{t.description}</p>
              <b>
                {!available(t)
                  ? t.closed
                    ? "Registration closed"
                    : "Sold out"
                  : `${t.capacity - t.used} seats remaining`}
              </b>
            </div>
          ))}
        </div>
      </section>
      <footer className="public-footer">
        <Link to="/">
          <Brand />
        </Link>
        <span>Made for meaningful connections.</span>
      </footer>
    </div>
  );
}
export function PublicEvent({ slug }: { slug: string }) {
  const { apiMode, events } = useHub();
  const [remoteEvent, setRemoteEvent] = useState<HubEvent | null>(null);
  const [loading, setLoading] = useState(apiMode);

  useEffect(() => {
    if (!apiMode) return;
    setLoading(true);
    registrationService
      .publicEvent(slug)
      .then((res) => {
        const e = res.data as HubEvent;
        setRemoteEvent({
          ...e,
          banner: resolveAssetUrl(e.banner),
          logo: resolveAssetUrl(e.logo),
        });
      })
      .catch(() => setRemoteEvent(null))
      .finally(() => setLoading(false));
  }, [apiMode, slug]);

  if (apiMode && loading) {
    return (
      <div className="public-unavailable">
        <Brand />
        <p className="muted">Loading event…</p>
      </div>
    );
  }

  const event = apiMode ? remoteEvent : events.find((e) => e.slug === slug);
  if (!event || !["Published", "Registration Closed"].includes(event.status))
    return (
      <div className="public-unavailable">
        <Brand />
        <Empty
          title="This event isn’t available yet"
          description="It may be a draft, unpublished, or cancelled. Please check back later."
        />
        <Link to="/discover" className="btn">
          Browse other events
        </Link>
      </div>
    );
  return (
    <div className="public-page">
      {!apiMode && (
        <div className="public-demo">
          Demo event website · No real registrations or emails are sent.
        </div>
      )}
      <EventPageContent event={event} />
    </div>
  );
}
export function DynamicFields({
  fields,
  errors = {},
}: {
  fields: Field[];
  errors?: Record<string, string>;
}) {
  return (
    <>
      {fields.map((f) => (
        <label key={f.id}>
          {f.label} {f.required && <em>*</em>}
          {f.type === "Long Text" ? (
            <textarea
              name={f.id}
              defaultValue={f.defaultValue ?? ""}
              required={f.required}
              placeholder={f.placeholder}
              minLength={f.min || undefined}
              maxLength={f.max || undefined}
            />
          ) : f.type === "Dropdown" ? (
            <StyledSelect
              name={f.id}
              aria-label={f.label}
              defaultValue={f.defaultValue ?? ""}
              required={f.required}
              placeholder="Select an option"
              options={[
                { value: "", label: "Select an option" },
                ...f.options
                  .split("\n")
                  .filter(Boolean)
                  .map((o) => ({ value: o, label: o })),
              ]}
            />
          ) : f.type === "File Upload" ? (
            <input name={f.id} type="file" required={f.required} />
          ) : f.type === "Radio" || f.type === "Checkbox" ? (
            <span className="form-options">
              {f.options
                .split("\n")
                .filter(Boolean)
                .map((o, i) => (
                  <span key={i}>
                    <input
                      name={f.id}
                      type={f.type === "Radio" ? "radio" : "checkbox"}
                      value={o}
                      required={f.required && f.type === "Radio"}
                    />
                    {o}
                  </span>
                ))}
            </span>
          ) : (
            <input
              name={f.id}
              defaultValue={f.defaultValue ?? ""}
              required={f.required}
              type={
                f.type === "Email"
                  ? "email"
                  : f.type === "Phone"
                    ? "tel"
                    : f.type === "Number"
                      ? "number"
                      : f.type === "Date"
                        ? "date"
                        : "text"
              }
              placeholder={f.placeholder}
              minLength={f.min || undefined}
              maxLength={f.max || undefined}
            />
          )}
          <small className="field-help">{f.help}</small>
          {errors[f.id] && <small className="form-error">{errors[f.id]}</small>}
        </label>
      ))}
    </>
  );
}
export function Registration({ slug }: { slug: string }) {
  const { apiMode, events, participants, addParticipant } = useHub();
  const [remoteEvent, setRemoteEvent] = useState<HubEvent | null>(null);
  const [loading, setLoading] = useState(apiMode);
  const [ticket, setTicket] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!apiMode) return;
    setLoading(true);
    registrationService
      .publicEvent(slug)
      .then((res) => setRemoteEvent(res.data as HubEvent))
      .catch(() => setRemoteEvent(null))
      .finally(() => setLoading(false));
  }, [apiMode, slug]);

  if (apiMode && loading) {
    return (
      <div className="public-unavailable">
        <Brand />
        <p className="muted">Loading registration form…</p>
      </div>
    );
  }

  const event = apiMode ? remoteEvent : events.find((e) => e.slug === slug);
  if (!event || event.status !== "Published")
    return (
      <div className="public-unavailable">
        <Brand />
        <Empty
          title="Registration is closed"
          description="This event is not currently accepting registrations."
        />
      </div>
    );
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const next: Record<string, string> = {};
    for (const f of event!.fields) {
      const message = validateField(
        f,
        data
          .getAll(f.id)
          .map((v) => (typeof v === "string" ? v : v.name))
          .join(", "),
      );
      if (message) next[f.id] = message;
    }
    if (!ticket) next["ticket"] = "Choose your ticket category";
    setErrors(next);
    if (Object.keys(next).length) return;
    const t = event!.tickets.find((t) => t.id === ticket);
    if (!t || !available(t)) {
      toast.error("This ticket is no longer available. Choose another.");
      return;
    }
    const emailField = event!.fields.find((f) => f.type === "Email");
    const email = String(data.get(emailField?.id ?? "email") ?? "");
    const nameValue = String(
      data.get(
        event!.fields.find((f) => f.id === "name" || f.label.toLowerCase().includes("name"))?.id ??
          "name",
      ) ?? "Guest",
    );
    const phoneValue = String(
      data.get(event!.fields.find((f) => f.type === "Phone")?.id ?? "phone") ?? "",
    );

    if (apiMode) {
      setPending(true);
      try {
        const answers: Record<string, string> = {};
        for (const f of event!.fields) {
          if (f.type === "File Upload") {
            const rawFile = data.get(f.id);
            if (rawFile instanceof File && rawFile.size > 0) {
              const uploadRes = await registrationService.uploadPublicAttachment(slug, rawFile);
              answers[f.id] = uploadRes.data.url;
            }
          } else {
            answers[f.id] = data
              .getAll(f.id)
              .map((v) => (typeof v === "string" ? v : v.name))
              .join(", ");
          }
        }
        const regRes = await registrationService.register(slug, {
          ticketId: ticket,
          name: nameValue,
          email,
          phone: phoneValue,
          answers,
        });
        const created = regRes.data as { registrationCode?: string; id: string };
        const code = created.registrationCode || created.id;
        await navigate({
          to: "/registration-success/$registrationId",
          params: { registrationId: code },
        });
      } catch (err) {
        toast.error(getApiError(err));
      } finally {
        setPending(false);
      }
      return;
    }

    if (participants.some((p) => p.eventId === event!.id && p.email === email)) {
      toast.error("This email is already registered for the demo event.");
      return;
    }
    setPending(true);
    await Promise.resolve();
    const rid = `DEMO-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    addParticipant({
      id: rid,
      name: nameValue,
      email,
      phone: phoneValue,
      ticket: t.name,
      eventId: event!.id,
      date: "2026-12-08",
      status: "Confirmed",
    });
    setPending(false);
    await navigate({
      to: "/registration-success/$registrationId",
      params: { registrationId: rid },
    });
  }
  return (
    <div className="registration-page">
      <Link to="/event/$slug" params={{ slug }} className="back-link">
        <ArrowLeft size={15} />
        Back to event
      </Link>
      <div className="registration-layout">
        <aside>
          <Brand />
          <span className="eyebrow">YOUR NEXT GREAT EXPERIENCE</span>
          <h1>{event.name}</h1>
          <p>{event.description}</p>
          <div className="event-facts">
            <span>
              <CalendarDays size={18} />
              <DateLabel date={event.date} />
            </span>
            <span>
              <MapPin size={18} />
              {event.venue}, {event.city}
            </span>
          </div>
          <EventCover event={event} />
        </aside>
        <form className="panel registration-form" onSubmit={submit}>
          <span className="demo-pill">Demo registration</span>
          <h2>Save your spot.</h2>
          <p>A few details, and you’re part of the experience.</p>
          <DynamicFields fields={event.fields} errors={errors} />
          <label>
            Choose your ticket <em>*</em>
          </label>
          <div className="ticket-options">
            {event.tickets.map((t) => (
              <label key={t.id} className={!available(t) ? "disabled" : ""}>
                <input
                  type="radio"
                  name="ticket"
                  required
                  value={t.id}
                  disabled={!available(t)}
                  checked={ticket === t.id}
                  onChange={() => setTicket(t.id)}
                />
                <div>
                  <b>{t.name}</b>
                  <small>{t.description}</small>
                  <small>
                    {available(t)
                      ? `${t.capacity - t.used} seats left`
                      : t.closed
                        ? "Closed"
                        : "Sold out"}
                  </small>
                </div>
                <span>Free</span>
              </label>
            ))}
          </div>
          {!event.tickets.length && (
            <div className="info-box">No tickets configured yet. Please contact the organizer.</div>
          )}
          <small className="form-error">{errors["ticket"]}</small>
          <button className="btn primary full" disabled={pending || !event.tickets.some(available)}>
            {pending ? "Registering…" : "Complete demo registration"}
            <ArrowRight size={16} />
          </button>
          <p className="demo-disclaimer">
            Demonstration only. No real seat is allocated and no confirmation email is sent.
          </p>
        </form>
      </div>
    </div>
  );
}
type PublicConfirmation = {
  registrationCode: string;
  name: string;
  eventId: string;
  eventName: string;
  eventSlug: string;
  ticket: string;
  date: string;
  status: string;
};

export function RegistrationSuccess({ id }: { id: string }) {
  const { apiMode, participants, events } = useHub();
  const [remote, setRemote] = useState<PublicConfirmation | null>(null);
  const [loading, setLoading] = useState(apiMode);

  useEffect(() => {
    if (!apiMode) return;
    setLoading(true);
    registrationService
      .publicRegistration(id)
      .then((res) => setRemote(res.data as PublicConfirmation))
      .catch(() => setRemote(null))
      .finally(() => setLoading(false));
  }, [apiMode, id]);

  if (apiMode && loading) {
    return (
      <div className="public-unavailable">
        <Brand />
        <p className="muted">Loading confirmation…</p>
      </div>
    );
  }

  const demoP = participants.find((p) => p.id === id);
  const demoEvent = events.find((e) => e.id === demoP?.eventId);

  const info = apiMode
    ? remote
    : demoP && demoEvent
      ? {
          registrationCode: demoP.id,
          name: demoP.name,
          eventId: demoEvent.id,
          eventName: demoEvent.name,
          eventSlug: demoEvent.slug,
          ticket: demoP.ticket,
          date: demoEvent.date,
          status: demoP.status,
        }
      : null;

  if (!info)
    return (
      <div className="public-unavailable">
        <Empty
          title="Registration not found"
          description={
            apiMode
              ? "Check your confirmation code or contact the event organizer."
              : "Demo registrations last until the page is refreshed."
          }
        />
        <Link to="/">Back to TicketNest</Link>
      </div>
    );
  return (
    <div className="success-page">
      <Brand />
      <section className="panel success-card">
        <span className="success-icon">
          <Check size={32} />
        </span>
        <span className="eyebrow">{apiMode ? "REGISTRATION CONFIRMED" : "YOU’RE ON THE DEMO LIST"}</span>
        <h1>See you there, {info.name.split(" ")[0]}.</h1>
        <p>
          Your {apiMode ? "free ticket" : "demo registration"} is confirmed for
          <br />
          <b>{info.eventName}</b>.
        </p>
        <div className="registration-id">
          <small>REGISTRATION ID</small>
          <b>{info.registrationCode}</b>
          <button
            className="icon-button"
            aria-label="Copy registration ID"
            onClick={() => {
              void navigator.clipboard
                .writeText(info.registrationCode)
                .then(() => toast.success("Registration ID copied."))
                .catch(() => toast.error("Could not copy the ID."));
            }}
          >
            <Copy size={17} />
          </button>
        </div>
        <dl className="review-details">
          <dt>Ticket category</dt>
          <dd>{info.ticket}</dd>
          <dt>Date</dt>
          <dd>
            <DateLabel date={info.date} />
          </dd>
          <dt>Status</dt>
          <dd>{info.status}</dd>
        </dl>
        <div className="qr-ticket" id="qr-ticket">
          <QRCodeSVG value={`TICKETNEST:${info.registrationCode}:${info.eventSlug}`} size={150} />
          <small>Show this code at check-in</small>
          <button
            className="btn"
            onClick={() => {
              const svg = document.querySelector("#qr-ticket svg");
              if (!svg) return;
              const blob = new Blob([new XMLSerializer().serializeToString(svg)], {
                type: "image/svg+xml",
              });
              const a = document.createElement("a");
              a.href = URL.createObjectURL(blob);
              a.download = `ticket-${info.registrationCode}.svg`;
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 30000);
            }}
          >
            Download QR ticket
          </button>
        </div>
        {!apiMode && (
          <div className="info-box">
            This is a frontend demonstration. No email has been sent and no real seat has been
            allocated.
          </div>
        )}
        <Link to="/event/$slug" params={{ slug: info.eventSlug }} className="btn primary full">
          Back to the event
        </Link>
      </section>
    </div>
  );
}
