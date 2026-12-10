import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Search, Download, ArrowLeft, Users, Ticket, Check, PieChart } from "lucide-react";
import { toast } from "sonner";
import { useHub } from "./store";
import { PageHeading, Badge, DateLabel, Empty, Modal, StyledSelect } from "./common";
import { downloadBlob, getApiError } from "@/services/api";
import { registrationService } from "@/services/registrationService";
import type { Participant } from "@/services/mock";
export type ParticipantFilters = {
  q?: string;
  ticket?: string;
  status?: string;
  date?: string;
  page?: number;
};
export function Participants({
  id,
  filters,
  onFilter,
}: {
  id?: string;
  filters: ParticipantFilters;
  onFilter: (p: ParticipantFilters) => void;
}) {
  const { apiMode, participants, events, refreshWorkspace } = useHub();
  const navigate = useNavigate();
  const [selected, setSelected] = useState<Participant | null>(null);
  const [scanCode, setScanCode] = useState("");
  const event = events.find((e) => e.id === id);
  const list = participants.filter(
    (p) =>
      (!id || p.eventId === id) &&
      (!filters.q ||
        `${p.name} ${p.email} ${p.phone} ${p.registrationCode ?? ""}`
          .toLowerCase()
          .includes(filters.q.toLowerCase())) &&
      (!filters.ticket || p.ticket === filters.ticket) &&
      (!filters.status || p.status === filters.status) &&
      (!filters.date || p.date === filters.date),
  );
  const page = Math.max(1, filters.page ?? 1);
  const shown = list.slice((page - 1) * 10, page * 10);
  async function handleExport() {
    if (apiMode) {
      try {
        const blob = await registrationService.exportCSV(id);
        downloadBlob(blob, id ? "event-participants.csv" : "ticketnest-participants.csv");
      } catch (err) {
        toast.error(getApiError(err));
      }
      return;
    }
    const escape = (s: string) => `"${s.replaceAll('"', '""').replace(/^[=+\-@]/, "'")}"`;
    const rows = [
      ["Registration ID", "Name", "Email", "Phone", "Event", "Ticket", "Date", "Status"],
      ...list.map((p) => [
        p.registrationCode || p.id,
        p.name,
        p.email,
        p.phone,
        events.find((e) => e.id === p.eventId)?.name ?? "",
        p.ticket,
        p.date,
        p.status,
      ]),
    ];
    downloadBlob(
      new Blob(["\uFEFF" + rows.map((r) => r.map(escape).join(",")).join("\r\n")], {
        type: "text/csv;charset=utf-8",
      }),
      "eventhub-demo-participants.csv",
    );
  }

  async function handleQrCheckIn(e: React.FormEvent) {
    e.preventDefault();
    if (!id || !scanCode.trim()) return;
    const raw = scanCode.trim();
    const code = raw.startsWith("TICKETNEST:") ? (raw.split(":")[1] ?? raw) : raw;
    try {
      await registrationService.checkInByCode(id, code);
      setScanCode("");
      await refreshWorkspace();
      toast.success(`Checked in ${code}.`);
    } catch (err) {
      toast.error(getApiError(err));
    }
  }
  return (
    <>
      {id && (
        <Link to="/events/$id" params={{ id }} className="back-link">
          <ArrowLeft size={15} />
          {event?.name}
        </Link>
      )}
      <PageHeading
        title="Meet your people."
        description={
          event
            ? `The community behind ${event.name}.`
            : "Every registration is the start of a new connection."
        }
        action={
          <button className="btn" disabled={!list.length} onClick={() => void handleExport()}>
            <Download size={16} />
            {apiMode ? "Export CSV" : "Export demo CSV"}
          </button>
        }
      />
      {apiMode && id && (
        <form
          className="panel row qr-checkin-bar"
          onSubmit={(e) => void handleQrCheckIn(e)}
        >
          <input
            aria-label="QR code check-in"
            placeholder="Scan QR payload or enter TN-XXXXXXXX code to check in…"
            value={scanCode}
            onChange={(e) => setScanCode(e.target.value)}
          />
          <button className="btn primary" disabled={!scanCode.trim()}>
            <Check size={15} /> Check in by code
          </button>
        </form>
      )}
      <div className="stats-grid participant-stats">
        <section className="stat-card">
          <span>
            <Users size={18} /> Total registrations
          </span>
          <strong>{event?.registrations ?? participants.length}</strong>
          <p>Across {event ? "this event" : "your workspace"}</p>
        </section>
        <section className="stat-card">
          <span>
            <Ticket size={18} />
            Ticket categories
          </span>
          <strong>
            {event?.tickets.length ?? new Set(participants.map((p) => p.ticket)).size}
          </strong>
          <p>Free passes, great possibilities</p>
        </section>
        <section className="stat-card">
          <span>
            <Check size={18} />
            Seats available
          </span>
          <strong>
            {(event ? [event] : events).reduce(
              (n, e) => n + e.tickets.reduce((s, t) => s + Math.max(0, t.capacity - t.used), 0),
              0,
            )}
          </strong>
          <p>Demo availability</p>
        </section>
        <section className="stat-card">
          <span>
            <PieChart size={18} />
            Ticket distribution
          </span>
          <div className="distribution">
            {Array.from(new Set(list.map((p) => p.ticket))).map((t) => (
              <div key={t}>
                <small>{t}</small>
                <div className="progress-track">
                  <div
                    style={{
                      width: `${(list.filter((p) => p.ticket === t).length / Math.max(1, list.length)) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
      <section className="panel">
        <div className="filterbar">
          <div className="input-icon">
            <Search size={16} />
            <input
              aria-label="Search participants"
              placeholder="Search name, email, or phone..."
              value={filters.q ?? ""}
              onChange={(e) => onFilter({ ...filters, q: e.target.value, page: 1 })}
            />
          </div>
          <StyledSelect
            aria-label="Filter by event"
            value={id ?? "all"}
            onChange={(nextId) => {
              if (nextId === "all") {
                void navigate({ to: "/participants", search: { ...filters, page: 1 } });
              } else {
                void navigate({
                  to: "/events/$id/participants",
                  params: { id: nextId },
                  search: { ...filters, page: 1 },
                });
              }
            }}
            options={[
              { value: "all", label: "All events" },
              ...events.map((e) => ({ value: e.id, label: e.name })),
            ]}
          />
          <StyledSelect
            aria-label="Ticket category"
            value={filters.ticket ?? ""}
            onChange={(val) => onFilter({ ...filters, ticket: val, page: 1 })}
            options={[
              { value: "", label: "All ticket categories" },
              ...Array.from(new Set(participants.map((p) => p.ticket))).map((t) => ({
                value: t,
                label: t,
              })),
            ]}
          />
          <StyledSelect
            aria-label="Registration status"
            value={filters.status ?? ""}
            onChange={(val) => onFilter({ ...filters, status: val, page: 1 })}
            options={[
              { value: "", label: "All statuses" },
              { value: "Confirmed", label: "Confirmed" },
              { value: "Checked In", label: "Checked In" },
              { value: "Cancelled", label: "Cancelled" },
            ]}
          />
          <input
            aria-label="Registration date"
            type="date"
            value={filters.date ?? ""}
            onChange={(e) => onFilter({ ...filters, date: e.target.value, page: 1 })}
          />
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Participant</th>
                <th>Registration ID</th>
                <th>Event</th>
                <th>Ticket</th>
                <th>Date</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {shown.map((p, i) => (
                <tr key={p.id}>
                  <td>
                    <div className="person-cell">
                      <span className={`person-avatar avatar-${i % 4}`}>
                        {p.name
                          .split(" ")
                          .map((s) => s[0])
                          .join("")}
                      </span>
                      <div>
                        <b>{p.name}</b>
                        <small>{p.email}</small>
                      </div>
                    </div>
                  </td>
                  <td>
                    <code>{p.registrationCode || p.id}</code>
                  </td>
                  <td>{events.find((e) => e.id === p.eventId)?.name}</td>
                  <td>
                    <span className="ticket-chip">{p.ticket}</span>
                  </td>
                  <td>
                    <DateLabel date={p.date} />
                  </td>
                  <td>
                    <Badge status={p.status} />
                  </td>
                  <td>
                    <button className="text-link" onClick={() => setSelected(p)}>
                      Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!list.length && (
          <Empty
            title="No registrations yet"
            description="Share a published event to invite your first participants, or change your filters."
          />
        )}
        <div className="pagination">
          <span>{list.length} participants · Demo data</span>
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
              disabled={page * 10 >= list.length}
              onClick={() => onFilter({ ...filters, page: page + 1 })}
            >
              Next
            </button>
          </div>
        </div>
      </section>
      {selected && (
        <Modal title="Participant details" onClose={() => setSelected(null)}>
          <h3>{selected.name}</h3>
          <dl className="review-details">
            <dt>Email</dt>
            <dd>{selected.email}</dd>
            <dt>Phone</dt>
            <dd>{selected.phone || "Not provided"}</dd>
            <dt>Registration ID</dt>
            <dd>{selected.registrationCode || selected.id}</dd>
            <dt>Ticket</dt>
            <dd>{selected.ticket}</dd>
            <dt>Status</dt>
            <dd>
              <Badge status={selected.status} />
            </dd>
          </dl>
          {apiMode && (
            <div className="row end" style={{ marginTop: 16 }}>
              {selected.status !== "Checked In" && selected.status !== "Cancelled" && (
                <button
                  className="btn primary"
                  onClick={async () => {
                    try {
                      await registrationService.updateStatus(selected.eventId, selected.id, "Checked In");
                      await refreshWorkspace();
                      setSelected({ ...selected, status: "Checked In" });
                      toast.success("Participant checked in.");
                    } catch (err) {
                      toast.error(getApiError(err));
                    }
                  }}
                >
                  Check in
                </button>
              )}
              {selected.status !== "Cancelled" && (
                <button
                  className="btn destructive"
                  onClick={async () => {
                    try {
                      await registrationService.updateStatus(selected.eventId, selected.id, "Cancelled");
                      await refreshWorkspace();
                      setSelected({ ...selected, status: "Cancelled" });
                      toast.success("Registration cancelled and seat released.");
                    } catch (err) {
                      toast.error(getApiError(err));
                    }
                  }}
                >
                  Cancel pass
                </button>
              )}
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
