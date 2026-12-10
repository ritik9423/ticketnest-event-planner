import { Link } from "@tanstack/react-router";
import {
  CalendarDays,
  MapPin,
  ArrowUpRight,
  X,
  Plus,
  ChevronRight,
  ChevronDown,
  Check,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { HubEvent } from "@/services/mock";
export function Brand() {
  return (
    <span className="brand">
      <span className="brand-symbol">
        <span />
        <span />
        <span />
      </span>
      TicketNest<span className="brand-dot">.</span>
    </span>
  );
}
export function Badge({ status }: { status: string }) {
  return (
    <span
      className={`badge ${status === "Published" || status === "Confirmed" ? "success" : status === "Draft" ? "draft" : "neutral"}`}
    >
      <i />
      {status}
    </span>
  );
}
export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: ReactNode;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
export function CreateLink() {
  return (
    <Link to="/events/create" className="btn primary">
      <Plus size={16} />
      Create event
    </Link>
  );
}
export function DateLabel({ date }: { date: string }) {
  return (
    <>
      {new Date(`${date}T12:00:00`).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })}
    </>
  );
}
export function EventCover({ event, large = false }: { event: HubEvent; large?: boolean }) {
  return (
    <div className={`event-cover cover-${event.category.toLowerCase()} ${large ? "large" : ""}`}>
      {event.banner ? (
        <img src={event.banner} alt={`${event.name} banner`} />
      ) : (
        <>
          <div className="cover-orbit" />
          <div className="cover-content">
            <span>
              {event.category === "Conference"
                ? "CONNECT. CREATE. TRANSFORM."
                : event.category === "Workshop"
                  ? "A NEW PERSPECTIVE"
                  : event.category === "Networking"
                    ? "GOOD PEOPLE. GREAT IDEAS."
                    : "BUILD BETTER TOGETHER"}
            </span>
            <strong>
              {event.category === "Conference" ? (
                <>
                  TechForward
                  <br />
                  Summit<span className="cover-year">2027</span>
                </>
              ) : event.category === "Workshop" ? (
                <>
                  Design beyond
                  <br />
                  <em>boundaries.</em>
                </>
              ) : event.category === "Networking" ? (
                <>
                  Founders
                  <br />
                  <em>& friends.</em>
                </>
              ) : (
                <>
                  Product
                  <br />
                  people.
                </>
              )}
            </strong>
          </div>
          <span className="cover-bottom">
            {event.city.toUpperCase()} <ArrowUpRight size={17} />
          </span>
        </>
      )}
    </div>
  );
}
export function EventCard({ event }: { event: HubEvent }) {
  const capacity = event.tickets.reduce((sum, t) => sum + t.capacity, 0) || event.registrations;
  const pct = capacity ? Math.min(100, Math.round((event.registrations / capacity) * 100)) : 0;

  return (
    <article className="event-card">
      <Link to="/events/$id" params={{ id: event.id }}>
        <EventCover event={event} />
      </Link>
      <div className="event-card-body">
        <div className="row between">
          <span className="category">{event.category}</span>
          <Badge status={event.status} />
        </div>
        <Link to="/events/$id" params={{ id: event.id }} className="event-name">
          {event.name}
        </Link>
        <p className="icon-text">
          <CalendarDays size={14} />
          <DateLabel date={event.date} />
          <span className="dot-separator">·</span>
          {event.time}
        </p>
        <p className="icon-text">
          <MapPin size={14} />
          {event.venue}, {event.city}
        </p>
        <div className="event-card-capacity">
          <div className="row between">
            <span>
              {event.registrations} / {capacity} capacity
            </span>
            <b>{pct}%</b>
          </div>
          <div className="progress-track">
            <div style={{ width: `${pct}%` }} />
          </div>
        </div>
        <div className="event-card-footer">
          <div className="mini-avatars">
            <span>OR</span>
            <span>PB</span>
            <span>LS</span>
          </div>
          <span>
            <b>{event.registrations}</b> registered
          </span>
          <Link to="/events/$id" params={{ id: event.id }} aria-label={`View ${event.name}`}>
            <ChevronRight size={18} />
          </Link>
        </div>
      </div>
    </article>
  );
}
export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="row between">
          <h2>{title}</h2>
          <button className="icon-button" aria-label="Close dialog" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
export function Empty({ title, description }: { title: string; description: string }) {
  return (
    <div className="empty">
      <CalendarDays size={30} />
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}
export type SelectOption = {
  value: string;
  label: string;
};
export function StyledSelect({
  options,
  value,
  defaultValue = "",
  onChange,
  placeholder = "Select an option",
  name,
  required,
  disabled,
  className = "",
  "aria-label": ariaLabel,
}: {
  options: Array<string | SelectOption>;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
}) {
  const [open, setOpen] = useState(false);
  const [internal, setInternal] = useState(defaultValue);
  const rootRef = useRef<HTMLDivElement>(null);

  const normalized: SelectOption[] = options.map((opt) =>
    typeof opt === "string" ? { value: opt, label: opt } : opt,
  );
  const current = value !== undefined ? value : internal;
  const activeOption = normalized.find((o) => o.value === current);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  function choose(next: string) {
    if (value === undefined) setInternal(next);
    onChange?.(next);
    setOpen(false);
  }

  return (
    <div
      ref={rootRef}
      className={`styled-select ${open ? "open" : ""} ${disabled ? "disabled" : ""} ${className}`}
    >
      {name && (
        <input
          type="text"
          tabIndex={-1}
          aria-hidden="true"
          className="styled-select-native"
          name={name}
          value={current}
          required={required}
          onChange={() => {}}
        />
      )}
      <button
        type="button"
        className="styled-select-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={(e) => {
          e.preventDefault();
          if (!disabled) setOpen((o) => !o);
        }}
      >
        <span className={!activeOption ? "is-placeholder" : ""}>
          {activeOption?.label ?? placeholder}
        </span>
        <ChevronDown size={15} />
      </button>
      {open && (
        <div className="styled-select-menu" role="listbox" aria-label={ariaLabel}>
          {normalized.map((opt) => {
            const isSelected = opt.value === current;
            return (
              <button
                key={`${opt.value}-${opt.label}`}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={`styled-select-option ${isSelected ? "selected" : ""}`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  choose(opt.value);
                }}
              >
                <span>{opt.label}</span>
                {isSelected && <Check size={14} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
export function EventSwitcher({
  events,
  currentId,
  onSelect,
  label = "Customizing event",
  includeAll = false,
}: {
  events: HubEvent[];
  currentId: string;
  onSelect: (id: string) => void;
  label?: string;
  includeAll?: boolean;
}) {
  return (
    <div className="event-switcher">
      <span>
        <CalendarDays size={14} />
        {label}
      </span>
      <StyledSelect
        aria-label={label}
        value={currentId}
        onChange={onSelect}
        options={[
          ...(includeAll ? [{ value: "all", label: "All events" }] : []),
          ...events.map((e) => ({ value: e.id, label: e.name })),
        ]}
      />
    </div>
  );
}
