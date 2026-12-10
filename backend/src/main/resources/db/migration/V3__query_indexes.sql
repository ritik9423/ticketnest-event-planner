CREATE INDEX idx_organizations_active ON organizations (active);
CREATE INDEX idx_registrations_event_status ON registrations (event_id, status);
CREATE INDEX idx_registrations_ticket ON registrations (ticket_id);
CREATE INDEX idx_reset_tokens_user ON password_reset_tokens (user_id);
