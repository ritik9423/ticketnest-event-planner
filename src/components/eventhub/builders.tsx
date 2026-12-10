import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowLeft,
  Monitor,
  Tablet,
  Smartphone,
  Save,
  Eye,
  Plus,
  GripVertical,
  ChevronUp,
  ChevronDown,
  Trash2,
  Copy,
  Globe,
  Type,
  Mail,
  Hash,
  CalendarDays,
  CheckSquare,
  Phone,
  List,
  PanelsTopLeft,
} from "lucide-react";
import { toast } from "sonner";
import { getApiError } from "@/services/api";
import { eventService } from "@/services/eventService";
import { landingPageService } from "@/services/landingPageService";
import { registrationFormService } from "@/services/registrationFormService";
import { fieldTypes, sectionTypes, type Section, type Field } from "@/services/mock";
import { useHub } from "./store";
import { Empty, Modal, Badge, StyledSelect, EventSwitcher } from "./common";
import { EventPageContent, DynamicFields } from "./public-event";
function Sortable({ id, children }: { id: string; children: ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className="sortable-row"
    >
      <button className="drag-handle" aria-label="Drag to reorder" {...attributes} {...listeners}>
        <GripVertical size={16} />
      </button>
      {children}
    </div>
  );
}
export function LandingBuilder({ id }: { id: string }) {
  const { apiMode, events, saveEvent } = useHub();
  const navigate = useNavigate();
  const saved = events.find((e) => e.id === id);
  const [event, setEvent] = useState(saved);
  const [selected, setSelected] = useState(saved?.sections[0]?.id ?? "");
  const [size, setSize] = useState("desktop");
  const [preview, setPreview] = useState(false);
  const [dirty, setDirty] = useState(false);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  if (!event)
    return <Empty title="Event not found" description="Choose an existing event to customize." />;
  const section = event.sections.find((s) => s.id === selected);
  function updateSection(p: Partial<Section>) {
    setEvent((e) =>
      e ? { ...e, sections: e.sections.map((s) => (s.id === selected ? { ...s, ...p } : s)) } : e,
    );
    setDirty(true);
  }
  function reorder(from: number, to: number) {
    if (to < 0 || to >= event!.sections.length) return;
    setEvent((e) => (e ? { ...e, sections: arrayMove(e.sections, from, to) } : e));
    setDirty(true);
  }
  function drag(e: DragEndEvent) {
    if (e.over)
      reorder(
        event!.sections.findIndex((s) => s.id === e.active.id),
        event!.sections.findIndex((s) => s.id === e.over?.id),
      );
  }
  async function save() {
    if (!apiMode) {
      saveEvent(event!);
      setDirty(false);
      toast.success("Landing page draft saved in the demo workspace.");
      return;
    }
    try {
      await landingPageService.save(id, {
        theme: event!.theme,
        template: event!.template,
        font: event!.font,
        radius: event!.radius,
        spacing: event!.spacing,
        background: event!.background,
        text: event!.text,
        sections: event!.sections,
      });
      saveEvent(event!);
      setDirty(false);
      toast.success("Landing page saved.");
    } catch (err) {
      toast.error(getApiError(err));
    }
  }
  return (
    <div className="builder-page">
      <div className="builder-header">
        <div>
          <Link to="/events/$id" params={{ id }} className="back-link">
            <ArrowLeft size={14} />
            {event.name}
          </Link>
          <h1>
            Landing page builder{" "}
            <span className="badge neutral">{dirty ? "Unsaved changes" : "Draft saved"}</span>
          </h1>
        </div>
        <div className="row">
          <button className="btn" onClick={() => setPreview(true)}>
            <Eye size={15} />
            Preview
          </button>
          <button className="btn" onClick={save}>
            <Save size={15} />
            Save draft
          </button>
          <button
            className="btn primary"
            onClick={async () => {
              if (!apiMode) {
                saveEvent({ ...event, status: "Published" });
                setEvent({ ...event, status: "Published" });
                setDirty(false);
                toast.success("Demo event published.");
                return;
              }
              try {
                await landingPageService.save(id, {
                  theme: event.theme,
                  template: event.template,
                  font: event.font,
                  radius: event.radius,
                  spacing: event.spacing,
                  background: event.background,
                  text: event.text,
                  sections: event.sections,
                });
                const res = await eventService.publish(id);
                saveEvent(res.data);
                setEvent(res.data);
                setDirty(false);
                toast.success("Event published.");
              } catch (err) {
                toast.error(getApiError(err));
              }
            }}
          >
            <Globe size={15} />
            Publish
          </button>
        </div>
      </div>
      <div className="builder-toolbar">
        <EventSwitcher
          events={events}
          currentId={id}
          label="Customizing event"
          onSelect={(nextId) =>
            void navigate({ to: "/events/$id/landing-page", params: { id: nextId } })
          }
        />
        <div className="row">
          <div className="view-toggle">
            {[
              { name: "desktop", icon: Monitor },
              { name: "tablet", icon: Tablet },
              { name: "mobile", icon: Smartphone },
            ].map((s) => (
              <button
                aria-label={`${s.name} preview`}
                className={size === s.name ? "selected" : ""}
                onClick={() => setSize(s.name)}
                key={s.name}
              >
                <s.icon size={17} />
              </button>
            ))}
          </div>
          <Badge status={event.status} />
        </div>
      </div>
      <div className="editor-layout">
        <aside className="editor-left">
          <h3>Page sections</h3>
          <p>Arrange your event’s story.</p>
          <DndContext
            id={`landing-${id}`}
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={drag}
          >
            <SortableContext
              items={event.sections.map((s) => s.id)}
              strategy={verticalListSortingStrategy}
            >
              {event.sections.map((s, i) => (
                <Sortable key={s.id} id={s.id}>
                  <button
                    className={`section-select ${selected === s.id ? "selected" : ""}`}
                    onClick={() => setSelected(s.id)}
                  >
                    <span>{s.type}</span>
                    {!s.enabled && <small>Hidden</small>}
                  </button>
                  <div className="order-buttons">
                    <button
                      aria-label={`Move ${s.type} up`}
                      disabled={i === 0}
                      onClick={() => reorder(i, i - 1)}
                    >
                      <ChevronUp size={12} />
                    </button>
                    <button
                      aria-label={`Move ${s.type} down`}
                      disabled={i === event.sections.length - 1}
                      onClick={() => reorder(i, i + 1)}
                    >
                      <ChevronDown size={12} />
                    </button>
                  </div>
                </Sortable>
              ))}
            </SortableContext>
          </DndContext>
          <h3 className="spaced-heading">Add a section</h3>
          <div className="section-library">
            {sectionTypes.map((type) => (
              <button
                key={type}
                onClick={() => {
                  const sid = crypto.randomUUID();
                  setEvent({
                    ...event,
                    sections: [
                      ...event.sections,
                      {
                        id: sid,
                        type,
                        title: type,
                        body:
                          type === "FAQs"
                            ? "What should I bring?\nBring your curiosity and your confirmation details."
                            : "Tell your community more about this part of the experience.",
                        enabled: true,
                      },
                    ],
                  });
                  setSelected(sid);
                  setDirty(true);
                }}
              >
                <Plus size={14} />
                {type}
              </button>
            ))}
          </div>
        </aside>
        <div className={`editor-canvas preview-${size}`}>
          <div className="preview-caption">
            <span className="preview-dots">● ● ●</span>
            <span>eventhub.com/event/{event.slug}</span>
          </div>
          <div className="live-preview">
            <EventPageContent event={event} onSelect={setSelected} selected={selected} />
          </div>
        </div>
        <aside className="editor-right">
          <h3>Section properties</h3>
          <p>Make every detail feel like you.</p>
          {section && (
            <>
              <label>
                Section title
                <input
                  value={section.title}
                  onChange={(e) => updateSection({ title: e.target.value })}
                />
              </label>
              <label>
                Content
                <textarea
                  rows={7}
                  value={section.body}
                  onChange={(e) => updateSection({ body: e.target.value })}
                />
              </label>
              <small className="field-help">
                Use separate lines for agenda items, highlights, speakers, sponsors, or FAQs.
              </small>
              {section.type === "Hero" && (
                <>
                  <label>
                    CTA button text
                    <input
                      value={section.cta ?? "Register now"}
                      onChange={(e) => updateSection({ cta: e.target.value })}
                    />
                  </label>
                  <label>
                    Alignment
                    <StyledSelect
                      aria-label="Alignment"
                      value={section.alignment ?? "left"}
                      onChange={(val) => updateSection({ alignment: val })}
                      options={[
                        { value: "left", label: "Left" },
                        { value: "center", label: "Center" },
                        { value: "right", label: "Right" },
                      ]}
                    />
                  </label>
                  <label>
                    Background color
                    <input
                      type="color"
                      aria-label="Section background color"
                      value={section.background ?? "#181425"}
                      onChange={(e) => updateSection({ background: e.target.value })}
                    />
                  </label>
                  <label>
                    Text color
                    <input
                      type="color"
                      aria-label="Section text color"
                      value={section.color ?? "#ffffff"}
                      onChange={(e) => updateSection({ color: e.target.value })}
                    />
                  </label>
                </>
              )}
              <label className="toggle-label">
                Show this section
                <input
                  type="checkbox"
                  checked={section.enabled}
                  onChange={(e) => updateSection({ enabled: e.target.checked })}
                />
              </label>
              <button
                className="text-link danger"
                onClick={() => {
                  setEvent({
                    ...event,
                    sections: event.sections.filter((s) => s.id !== section.id),
                  });
                  setSelected(event.sections.find((s) => s.id !== section.id)?.id ?? "");
                  setDirty(true);
                }}
              >
                <Trash2 size={14} />
                Remove section
              </button>
            </>
          )}
          <div className="nav-divider" />
          <h3>Page theme</h3>
          <label>
            Template
            <StyledSelect
              aria-label="Template"
              value={event.template}
              onChange={(val) => {
                setEvent({ ...event, template: val });
                setDirty(true);
              }}
              options={["Modern Conference", "Corporate Event"]}
            />
          </label>
          <label>
            Primary color
            <div className="color-input">
              <input
                aria-label="Primary color"
                type="color"
                value={event.theme}
                onChange={(e) => {
                  setEvent({ ...event, theme: e.target.value });
                  setDirty(true);
                }}
              />
              <span>{event.theme}</span>
            </div>
          </label>
          <label>
            Font family
            <StyledSelect
              aria-label="Font family"
              value={event.font ?? "Inter"}
              onChange={(val) => {
                setEvent({ ...event, font: val });
                setDirty(true);
              }}
              options={["Inter", "Georgia", "Arial"]}
            />
          </label>
          <label>
            Border radius
            <input
              type="range"
              min={0}
              max={24}
              value={event.radius ?? 9}
              onChange={(e) => {
                setEvent({ ...event, radius: Number(e.target.value) });
                setDirty(true);
              }}
            />
          </label>
          <label>
            Section spacing
            <input
              type="range"
              min={20}
              max={100}
              value={event.spacing ?? 65}
              onChange={(e) => {
                setEvent({ ...event, spacing: Number(e.target.value) });
                setDirty(true);
              }}
            />
          </label>
          <div className="info-box">
            Content is preserved when you switch templates. Save your draft to update the public
            event page.
          </div>
        </aside>
      </div>
      {preview && (
        <Modal title="Full page preview" onClose={() => setPreview(false)}>
          <EventPageContent event={event} />
        </Modal>
      )}
    </div>
  );
}
const fieldIcons = [Type, Type, Mail, Phone, Hash, List, List, CheckSquare, CalendarDays];
export function FormBuilder({ id }: { id: string }) {
  const { apiMode, events, saveEvent } = useHub();
  const navigate = useNavigate();
  const event = events.find((e) => e.id === id);
  const [fields, setFields] = useState<Field[]>(event?.fields.map((f) => ({ ...f })) ?? []);
  const [selected, setSelected] = useState(fields[0]?.id ?? "");
  const [preview, setPreview] = useState(false);
  const [dirty, setDirty] = useState(false);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  if (!event)
    return <Empty title="Event not found" description="Choose an event to build its form." />;
  const field = fields.find((f) => f.id === selected);
  function update(p: Partial<Field>) {
    setFields((old) => old.map((f) => (f.id === selected ? { ...f, ...p } : f)));
    setDirty(true);
  }
  function move(a: number, b: number) {
    if (b < 0 || b >= fields.length) return;
    setFields(arrayMove(fields, a, b));
    setDirty(true);
  }
  return (
    <div className="builder-page">
      <div className="builder-header">
        <div>
          <Link to="/events/$id" params={{ id }} className="back-link">
            <ArrowLeft size={14} />
            {event.name}
          </Link>
          <h1>
            Registration form builder{" "}
            <span className="badge neutral">{dirty ? "Unsaved changes" : "Saved"}</span>
          </h1>
        </div>
        <div className="row">
          <button className="btn" onClick={() => setPreview(true)}>
            <Eye size={15} />
            Preview form
          </button>
          <button
            className="btn primary"
            onClick={async () => {
              if (!apiMode) {
                saveEvent({ ...event, fields });
                setDirty(false);
                toast.success("Registration form saved.");
                return;
              }
              try {
                await registrationFormService.save(id, { fields });
                saveEvent({ ...event, fields });
                setDirty(false);
                toast.success("Registration form saved.");
              } catch (err) {
                toast.error(getApiError(err));
              }
            }}
          >
            <Save size={15} />
            Save form
          </button>
        </div>
      </div>
      <div className="builder-toolbar">
        <EventSwitcher
          events={events}
          currentId={id}
          label="Customizing event"
          onSelect={(nextId) =>
            void navigate({ to: "/events/$id/registration-form", params: { id: nextId } })
          }
        />
        <span>{fields.length} fields</span>
      </div>
      <div className="editor-layout">
        <aside className="editor-left">
          <h3>Available fields</h3>
          <p>Click to add to your form.</p>
          <div className="field-library">
            {fieldTypes.map((type, i) => {
              const Icon = fieldIcons[i] ?? Type;
              return (
                <button
                  key={type}
                  onClick={() => {
                    const fid = crypto.randomUUID();
                    setFields([
                      ...fields,
                      {
                        id: fid,
                        type,
                        label: type,
                        placeholder: `Enter ${type.toLowerCase()}`,
                        required: false,
                        options: ["Dropdown", "Radio", "Checkbox"].includes(type)
                          ? "Option 1\nOption 2\nOption 3"
                          : "",
                        help: "",
                        min: 0,
                        max: 0,
                      },
                    ]);
                    setSelected(fid);
                    setDirty(true);
                  }}
                >
                  <Icon size={17} />
                  {type}
                  <Plus size={14} />
                </button>
              );
            })}
          </div>
          <div className="info-box">
            Every event has its own form. Your participants see the fields you save here.
          </div>
        </aside>
        <div className="editor-canvas">
          <div className="form-canvas">
            <span className="eyebrow">LET’S GET TO KNOW YOU</span>
            <h2>Join the experience.</h2>
            <p>{event.name}</p>
            <DndContext
              id={`form-${id}`}
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={(e) => {
                if (e.over)
                  move(
                    fields.findIndex((f) => f.id === e.active.id),
                    fields.findIndex((f) => f.id === e.over?.id),
                  );
              }}
            >
              <SortableContext
                items={fields.map((f) => f.id)}
                strategy={verticalListSortingStrategy}
              >
                {fields.map((f, i) => (
                  <Sortable id={f.id} key={f.id}>
                    <button
                      className={`form-field-select ${f.id === selected ? "selected" : ""}`}
                      onClick={() => setSelected(f.id)}
                    >
                      <span>
                        {f.label} {f.required && <em>*</em>}
                      </span>
                      <span className="field-placeholder">
                        {f.type === "Dropdown"
                          ? "Select an option"
                          : f.placeholder || `Your ${f.label.toLowerCase()}`}{" "}
                        {f.type === "Dropdown" && <ChevronDown size={14} />}
                      </span>
                      {f.help && <small>{f.help}</small>}
                    </button>
                    <div className="order-buttons">
                      <button
                        aria-label={`Move ${f.label} up`}
                        disabled={i === 0}
                        onClick={() => move(i, i - 1)}
                      >
                        <ChevronUp size={14} />
                      </button>
                      <button
                        aria-label={`Move ${f.label} down`}
                        disabled={i === fields.length - 1}
                        onClick={() => move(i, i + 1)}
                      >
                        <ChevronDown size={14} />
                      </button>
                    </div>
                  </Sortable>
                ))}
              </SortableContext>
            </DndContext>
            {!fields.length && (
              <Empty
                title="Your form starts here"
                description="Add a field from the left to begin."
              />
            )}
            <button className="btn primary full" onClick={() => setPreview(true)}>
              Preview registration
            </button>
          </div>
        </div>
        <aside className="editor-right">
          <h3>Field properties</h3>
          <p>Selected: {field?.type ?? "No field selected"}</p>
          {field && (
            <>
              <label>
                Field label
                <input value={field.label} onChange={(e) => update({ label: e.target.value })} />
              </label>
              <label>
                Field name
                <input value={field.id} disabled />
                <small className="field-help">Unique JSON field identifier</small>
              </label>
              <label>
                Placeholder
                <input
                  value={field.placeholder}
                  onChange={(e) => update({ placeholder: e.target.value })}
                />
              </label>
              <label>
                Default value
                <input
                  value={field.defaultValue ?? ""}
                  onChange={(e) => update({ defaultValue: e.target.value })}
                />
              </label>
              <label>
                Help text
                <input value={field.help} onChange={(e) => update({ help: e.target.value })} />
              </label>
              <label className="toggle-label">
                Required field
                <input
                  type="checkbox"
                  checked={field.required}
                  onChange={(e) => update({ required: e.target.checked })}
                />
              </label>
              {["Dropdown", "Radio", "Checkbox"].includes(field.type) && (
                <label>
                  Options (one per line)
                  <textarea
                    value={field.options}
                    onChange={(e) => update({ options: e.target.value })}
                    rows={5}
                  />
                  <small className="field-help">
                    Edit, remove, or reorder lines to change options.
                  </small>
                </label>
              )}
              <div className="form-grid">
                <label>
                  Min length
                  <input
                    type="number"
                    min={0}
                    value={field.min}
                    onChange={(e) => update({ min: Number(e.target.value) })}
                  />
                </label>
                <label>
                  Max length
                  <input
                    type="number"
                    min={0}
                    value={field.max}
                    onChange={(e) => update({ max: Number(e.target.value) })}
                  />
                </label>
              </div>
              <div className="row">
                <button
                  className="btn"
                  onClick={() => {
                    const copy = {
                      ...field,
                      id: crypto.randomUUID(),
                      label: `${field.label} (copy)`,
                    };
                    setFields([...fields, copy]);
                    setSelected(copy.id);
                    setDirty(true);
                  }}
                >
                  <Copy size={14} />
                  Duplicate
                </button>
                <button
                  className="icon-button danger"
                  aria-label="Delete field"
                  onClick={() => {
                    setFields(fields.filter((f) => f.id !== field.id));
                    setSelected(fields.find((f) => f.id !== field.id)?.id ?? "");
                    setDirty(true);
                  }}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </>
          )}
        </aside>
      </div>
      {preview && (
        <Modal title="Registration form preview" onClose={() => setPreview(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              toast.info("Preview only — no registration is submitted.");
            }}
          >
            <DynamicFields fields={fields} />
            <button className="btn primary full">Test form validation</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
