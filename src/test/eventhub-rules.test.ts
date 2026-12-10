import { describe, it, expect } from "vitest";
import {
  available,
  validateField,
  slugify,
  defaultFields,
  initialEvents,
  type Ticket,
} from "@/services/mock";
const ticket: Ticket = {
  id: "g",
  name: "General",
  description: "",
  capacity: 100,
  used: 99,
  closed: false,
  start: "2026-12-08",
  end: "2027-03-17",
};
describe("TicketNest registration rules", () => {
  it("marks exhausted ticket capacity unavailable", () => {
    expect(available({ ...ticket, used: 100 })).toBe(false);
    expect(available(ticket)).toBe(true);
  });
  it("does not allow registrations for a closed ticket", () => {
    expect(available({ ...ticket, closed: true })).toBe(false);
  });
  it("requires mandatory form fields", () => {
    expect(validateField(defaultFields[0]!, "")).toBe("Full name is required");
  });
  it("rejects invalid email format", () => {
    expect(validateField(defaultFields[1]!, "invalid")).toBe("Enter a valid email address");
    expect(validateField(defaultFields[1]!, "alex@example.com")).toBe("");
  });
  it("rejects invalid phone format", () => {
    expect(validateField({ ...defaultFields[0]!, type: "Phone" }, "abc")).toBe(
      "Enter a valid phone number",
    );
  });
  it("enforces custom minimum length", () => {
    expect(validateField({ ...defaultFields[0]!, min: 4 }, "Al")).toBe("Use at least 4 characters");
  });
  it("enforces custom maximum length", () => {
    expect(validateField({ ...defaultFields[0]!, max: 4 }, "Alexandra")).toBe(
      "Use at most 4 characters",
    );
  });
  it("creates readable event slugs", () => {
    expect(slugify("Tech Fest 2027!")).toBe("tech-fest-2027");
  });
  it("has only free ticket categories and no prices", () => {
    expect(initialEvents.flatMap((e) => e.tickets).some((t) => "price" in t)).toBe(false);
  });
});
