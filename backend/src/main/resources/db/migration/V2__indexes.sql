CREATE INDEX idx_events_org_status ON events (organization_id, status);
CREATE INDEX idx_events_status_date ON events (status, event_date);
CREATE INDEX idx_tickets_event ON ticket_categories (event_id);
CREATE INDEX idx_registrations_event ON registrations (event_id, registered_at);
CREATE INDEX idx_users_org ON users (organization_id);
