package com.ticketnest.api.entity.enums;

import com.fasterxml.jackson.annotation.JsonValue;

public enum EventStatus {
    PUBLISHED("Published"),
    DRAFT("Draft"),
    REGISTRATION_CLOSED("Registration Closed"),
    CANCELLED("Cancelled"),
    UNPUBLISHED("Unpublished");

    private final String label;

    EventStatus(String label) {
        this.label = label;
    }

    @JsonValue
    public String getLabel() {
        return label;
    }

    public static EventStatus fromLabel(String raw) {
        if (raw == null || raw.isBlank()) {
            return DRAFT;
        }
        for (EventStatus s : values()) {
            if (s.label.equalsIgnoreCase(raw.trim()) || s.name().equalsIgnoreCase(raw.trim())) {
                return s;
            }
        }
        return DRAFT;
    }
}
