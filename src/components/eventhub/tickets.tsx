import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Plus, ArrowLeft, Ticket as TicketIcon, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { getApiError } from "@/services/api";
import { ticketService } from "@/services/ticketService";
import { useHub } from "./store";
import { Modal, PageHeading, Empty, Badge, EventSwitcher } from "./common";
import type { Ticket } from "@/services/mock";
export function Tickets({ id }: { id: string }) {
  const { apiMode, events, saveEvent } = useHub();
  const navigate = useNavigate();
  const event = events.find((e) => e.id === id);
  const [editing, setEditing] = useState<Ticket | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  if (!event)
    return <Empty title="Event not found" description="Select an event to manage its tickets." />;
  const saveTickets = (tickets: Ticket[]) => saveEvent({ ...event, tickets });
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;
    const data = new FormData(e.currentTarget);
    const capacity = Number(data.get("capacity"));
    const start = String(data.get("start"));
    const end = String(data.get("end"));
    if (capacity < editing.used) {
      toast.error("Capacity can’t be below the number already registered.");
      return;
    }
    if (end < start) {
      toast.error("Registration end must follow the start date.");
      return;
    }
    const t = {
      ...editing,
      name: String(data.get("name")),
      description: String(data.get("description")),
      capacity,
      start,
      end,
    };
    if (event!.tickets.some((x) => x.id !== t.id && x.name === t.name)) {
      toast.error("A ticket with that name already exists.");
      return;
    }
    if (apiMode) {
      try {
        const isExisting = event!.tickets.some((x) => x.id === t.id);
        const res = isExisting
          ? await ticketService.update(id, t.id, t)
          : await ticketService.create(id, t);
        const saved = res.data as Ticket;
        saveTickets(
          isExisting
            ? event!.tickets.map((x) => (x.id === saved.id ? saved : x))
            : [...event!.tickets, saved],
        );
        setEditing(null);
        toast.success("Ticket category saved.");
      } catch (err) {
        toast.error(getApiError(err));
      }
      return;
    }
    saveTickets(
      event!.tickets.some((x) => x.id === t.id)
        ? event!.tickets.map((x) => (x.id === t.id ? t : x))
        : [...event!.tickets, t],
    );
    setEditing(null);
    toast.success("Ticket category saved.");
  }
  return (
    <>
      <div className="tool-switcher-bar">
        <Link to="/events/$id" params={{ id }} className="back-link">
          <ArrowLeft size={15} />
          {event.name}
        </Link>
        <EventSwitcher
          events={events}
          currentId={id}
          label="Customizing event"
          onSelect={(nextId) =>
            void navigate({ to: "/events/$id/tickets", params: { id: nextId } })
          }
        />
      </div>
      <PageHeading
        title="A place for everyone."
        description="Create free passes and keep an eye on every seat."
        action={
          <button
            className="btn primary"
            onClick={() =>
              setEditing({
                id: crypto.randomUUID(),
                name: "",
                description: "",
                capacity: 100,
                used: 0,
                closed: false,
                start: "2026-12-08",
                end: event.date,
              })
            }
          >
            <Plus size={16} />
            Add ticket category
          </button>
        }
      />
      <div className="info-box">
        Every ticket is free. Demo availability is illustrative; the Spring Boot service must
        confirm final seat allocation.
      </div>
      <div className="ticket-grid">
        {event.tickets.map((t) => (
          <section className="panel ticket-card" key={t.id}>
            <div className="row between">
              <span className="stat-icon violet">
                <TicketIcon size={20} />
              </span>
              <Badge
                status={t.closed ? "Closed" : t.used >= t.capacity ? "Sold out" : "Published"}
              />
            </div>
            <h2>{t.name}</h2>
            <p>{t.description}</p>
            <span className="free-label">Free admission</span>
            <div className="row between ticket-utilization">
              <span>
                <b>{t.used}</b> / {t.capacity} registered
              </span>
              <b>{Math.max(0, t.capacity - t.used)} left</b>
            </div>
            <div className="progress-track">
              <div style={{ width: `${Math.min(100, (t.used / t.capacity) * 100)}%` }} />
            </div>
            <p className="field-help">
              {t.start} — {t.end}
            </p>
            <div className="row between ticket-actions">
              <button className="btn" onClick={() => setEditing(t)}>
                <Pencil size={14} />
                Edit
              </button>
              <button
                className="text-link"
                onClick={async () => {
                  if (!apiMode) {
                    saveTickets(
                      event.tickets.map((x) => (x.id === t.id ? { ...x, closed: !x.closed } : x)),
                    );
                    toast.success(t.closed ? "Ticket reopened." : "Ticket closed.");
                    return;
                  }
                  try {
                    const res = await ticketService.update(id, t.id, { ...t, closed: !t.closed });
                    const updated = res.data as Ticket;
                    saveTickets(event.tickets.map((x) => (x.id === updated.id ? updated : x)));
                    toast.success(updated.closed ? "Ticket closed." : "Ticket reopened.");
                  } catch (err) {
                    toast.error(getApiError(err));
                  }
                }}
              >
                {t.closed ? "Reopen" : "Close ticket"}
              </button>
              <button
                className="icon-button danger"
                aria-label={`Delete ${t.name}`}
                onClick={() => setDeleting(t.id)}
              >
                <Trash2 size={16} />
              </button>
            </div>
          </section>
        ))}
      </div>
      {!event.tickets.length && (
        <Empty
          title="Make room for your people"
          description="Add your first free ticket category to start accepting registrations."
        />
      )}
      {editing && (
        <Modal
          title={
            event.tickets.some((t) => t.id === editing.id)
              ? "Edit ticket category"
              : "New ticket category"
          }
          onClose={() => setEditing(null)}
        >
          <form onSubmit={submit}>
            <label>
              Ticket name
              <input
                name="name"
                required
                defaultValue={editing.name}
                placeholder="e.g. General Pass"
              />
            </label>
            <label>
              Description
              <textarea name="description" defaultValue={editing.description} />
            </label>
            <label>
              Total seats
              <input
                name="capacity"
                type="number"
                min={Math.max(1, editing.used)}
                required
                defaultValue={editing.capacity}
              />
            </label>
            <div className="form-grid">
              <label>
                Registration starts
                <input name="start" type="date" required defaultValue={editing.start} />
              </label>
              <label>
                Registration ends
                <input name="end" type="date" required defaultValue={editing.end} />
              </label>
            </div>
            <button className="btn primary full">Save ticket category</button>
          </form>
        </Modal>
      )}
      {deleting && (
        <Modal title="Delete ticket category?" onClose={() => setDeleting(null)}>
          <p>
            Existing demo participant records will remain. This ticket will no longer be available
            for new registrations.
          </p>
          <button
            className="btn destructive"
            onClick={async () => {
              if (!apiMode) {
                saveTickets(event.tickets.filter((t) => t.id !== deleting));
                setDeleting(null);
                toast.success("Ticket deleted.");
                return;
              }
              try {
                await ticketService.remove(id, deleting);
                saveTickets(event.tickets.filter((t) => t.id !== deleting));
                setDeleting(null);
                toast.success("Ticket deleted.");
              } catch (err) {
                toast.error(getApiError(err));
              }
            }}
          >
            Delete ticket
          </button>
        </Modal>
      )}
    </>
  );
}
