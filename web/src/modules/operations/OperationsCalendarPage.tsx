import { useSearchParams } from "@solidjs/router";
import { createEffect, createMemo, createSignal, For, onCleanup, Show } from "solid-js";
import { EntityModal, Field, inputClass } from "../../shared/SpreadsheetGrid";
import { hasPermission, useAuth } from "../../shared/auth-context";
import { useToast } from "../../shared/toast";
import {
  createWorkItem,
  createAllHandsMeeting,
  patchWorkItem,
  useInvalidateWorkItems,
  useOperationsBoardWorkItems,
  useOperationsColumns,
  type WorkItem,
} from "../../shared/useOperations";
import { OperationsLayout } from "./OperationsLayout";
import { OperationsWorkspaceSelector, useOperationsWorkspace } from "./operationsWorkspace";
import { HOUR_H, TimedDayEvent } from "./calendarDayEvents";

type CalView = "month" | "week" | "day";

const HOURS = Array.from({ length: 24 }, (_, i) => i);

const REMIND_MAP: Record<string, number | null> = {
  none: null,
  "10m": 10,
  "30m": 30,
  "1h": 60,
  "1d": 1440,
};

function remindOptFromMinutes(m?: number | null): string {
  if (!m || m <= 0) return "none";
  if (m === 10) return "10m";
  if (m === 30) return "30m";
  if (m === 60) return "1h";
  if (m === 1440) return "1d";
  return "none";
}

function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function startOfWeek(d: Date): Date {
  const x = new Date(d);
  const day = x.getDay();
  x.setDate(x.getDate() - day);
  x.setHours(0, 0, 0, 0);
  return x;
}

function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

function monthMatrix(anchor: Date): Date[][] {
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const start = startOfWeek(first);
  const weeks: Date[][] = [];
  let cursor = start;
  for (let w = 0; w < 6; w++) {
    const row: Date[] = [];
    for (let i = 0; i < 7; i++) {
      row.push(cursor);
      cursor = addDays(cursor, 1);
    }
    weeks.push(row);
  }
  return weeks;
}

function itemOnDate(item: WorkItem, iso: string): boolean {
  const start = item.start_date ?? item.end_date;
  const end = item.end_date ?? item.start_date;
  if (!start) return false;
  const s = start.slice(0, 10);
  const e = (end ?? start).slice(0, 10);
  return s <= iso && iso <= e;
}

function formatHourLabel(h: number): string {
  const ampm = h < 12 ? "AM" : "PM";
  const hr = h % 12 === 0 ? 12 : h % 12;
  return `${hr} ${ampm}`;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function hourToTime(h: number): string {
  return `${pad2(h)}:00`;
}

function isTimedItem(item: WorkItem): boolean {
  return !item.all_day && !!item.start_time;
}

function escapeIcs(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

function downloadMeetingIcs(meeting: {
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  place: string;
  note: string;
}) {
  const stamp = (time: string) => `${meeting.date.replace(/-/g, "")}T${time.replace(":", "")}00`;
  const uid = `meeting-${Date.now()}@bluearmerp`;
  const content = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Bluearm ERP//Operations Meeting//EN",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTART:${stamp(meeting.startTime)}`,
    `DTEND:${stamp(meeting.endTime)}`,
    `SUMMARY:${escapeIcs(meeting.title)}`,
    `LOCATION:${escapeIcs(meeting.place)}`,
    `DESCRIPTION:${escapeIcs(meeting.note)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([content], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${meeting.title.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "meeting"}.ics`;
  link.click();
  URL.revokeObjectURL(url);
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function OperationsCalendarPage() {
  const [searchParams] = useSearchParams();
  const auth = useAuth();
  const toast = useToast();
  const invalidate = useInvalidateWorkItems();
  const { workspaceId } = useOperationsWorkspace();
  const canCreate = () => hasPermission(auth.me, "operations.work_items_new", "write");
  const canEdit = () => hasPermission(auth.me, "operations.work_items", "write");
  const isTenantOwner = () => Boolean(auth.me?.user.is_tenant_owner);

  const [view, setView] = createSignal<CalView>("month");
  const [cursor, setCursor] = createSignal(new Date());
  const [modalOpen, setModalOpen] = createSignal(false);
  const [editing, setEditing] = createSignal<WorkItem | null>(null);
  const [title, setTitle] = createSignal("");
  const [description, setDescription] = createSignal("");
  const [startDate, setStartDate] = createSignal(toISODate(new Date()));
  const [endDate, setEndDate] = createSignal(toISODate(new Date()));
  const [startTime, setStartTime] = createSignal("");
  const [endTime, setEndTime] = createSignal("");
  const [allDay, setAllDay] = createSignal(true);
  const [columnId, setColumnId] = createSignal<number | null>(null);
  const [saving, setSaving] = createSignal(false);
  const [meetingOpen, setMeetingOpen] = createSignal(false);
  const [meetingTitle, setMeetingTitle] = createSignal("");
  const [meetingDate, setMeetingDate] = createSignal(toISODate(new Date()));
  const [meetingStart, setMeetingStart] = createSignal("09:00");
  const [meetingEnd, setMeetingEnd] = createSignal("10:00");
  const [meetingPlace, setMeetingPlace] = createSignal("");
  const [meetingNote, setMeetingNote] = createSignal("");
  const [meetingSaving, setMeetingSaving] = createSignal(false);
  const [meetingDownloadIcs, setMeetingDownloadIcs] = createSignal(false);
  const [remindOpt, setRemindOpt] = createSignal("none");
  const [nowFraction, setNowFraction] = createSignal(0);
  let dayScrollEl: HTMLDivElement | undefined;

  const items = useOperationsBoardWorkItems(workspaceId);
  const columns = useOperationsColumns(workspaceId);

  const todayISO = () => toISODate(new Date());
  const rows = () => items.data?.rows ?? [];

  createEffect(() => {
    const date = String(searchParams.date ?? "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    const parsed = new Date(`${date}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return;
    setCursor(parsed);
    setView("day");
  });

  createEffect(() => {
    const tick = () => {
      const n = new Date();
      setNowFraction(n.getHours() + n.getMinutes() / 60 + n.getSeconds() / 3600);
    };
    tick();
    const id = window.setInterval(tick, 60_000);
    onCleanup(() => clearInterval(id));
  });

  // Fire due reminders while the calendar page is open (toast + browser notification).
  createEffect(() => {
    const list = rows();
    const check = () => {
      const now = Date.now();
      for (const item of list) {
        if (!item.reminder_at || item.reminder_sent_at) continue;
        const at = Date.parse(item.reminder_at);
        if (Number.isNaN(at) || at > now) continue;
        toast.success(`Reminder: ${item.title}`);
        if (typeof Notification !== "undefined" && Notification.permission === "granted") {
          try {
            new Notification("Bluearm reminder", { body: item.title });
          } catch {
            // ignore
          }
        }
        void patchWorkItem(item.id, { reminder_sent_at: new Date().toISOString() }).then(() => invalidate());
      }
    };
    check();
    const id = window.setInterval(check, 30_000);
    onCleanup(() => clearInterval(id));
  });

  createEffect(() => {
    if (view() !== "day") return;
    const iso = toISODate(cursor());
    queueMicrotask(() => {
      if (!dayScrollEl) return;
      const targetHour = iso === todayISO() ? Math.max(0, new Date().getHours() - 1) : 8;
      dayScrollEl.scrollTop = targetHour * HOUR_H;
    });
  });

  const headerLabel = createMemo(() => {
    const d = cursor();
    if (view() === "month") {
      return d.toLocaleDateString(undefined, { month: "long", year: "numeric" });
    }
    if (view() === "day") {
      return d.toLocaleDateString(undefined, {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      });
    }
    const start = startOfWeek(d);
    const end = addDays(start, 6);
    return `${start.toLocaleDateString(undefined, { month: "short", day: "numeric" })} – ${end.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}`;
  });

  const weeks = createMemo(() => monthMatrix(cursor()));
  const weekDays = createMemo(() => {
    const start = startOfWeek(cursor());
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  });

  const itemsFor = (iso: string) => rows().filter((r) => itemOnDate(r, iso));

  const dayISO = createMemo(() => toISODate(cursor()));
  const dayItems = createMemo(() => itemsFor(dayISO()));
  const dayAllDay = createMemo(() => dayItems().filter((i) => !isTimedItem(i)));
  const dayTimed = createMemo(() => dayItems().filter((i) => isTimedItem(i)));

  const shift = (dir: -1 | 1) => {
    const d = new Date(cursor());
    if (view() === "month") d.setMonth(d.getMonth() + dir);
    else if (view() === "week") d.setDate(d.getDate() + dir * 7);
    else d.setDate(d.getDate() + dir);
    setCursor(d);
  };

  const goToday = () => {
    setCursor(new Date());
    setView("day");
  };

  const openMeeting = () => {
    if (!isTenantOwner()) return;
    setMeetingTitle("");
    setMeetingDate(toISODate(cursor()));
    setMeetingStart("09:00");
    setMeetingEnd("10:00");
    setMeetingPlace("");
    setMeetingNote("");
    setMeetingDownloadIcs(false);
    setMeetingOpen(true);
  };

  const saveMeeting = async () => {
    const wsId = workspaceId();
    const colId = columns.data?.[0]?.id;
    if (!isTenantOwner() || !wsId || !colId) {
      toast.warning("Only the tenant owner can schedule a meeting in a selected workspace.");
      return;
    }
    if (!meetingTitle().trim() || !meetingDate() || !meetingStart() || !meetingEnd() || !meetingPlace().trim()) {
      toast.warning("Title, date, times, and place or video link are required.");
      return;
    }
    if (meetingEnd() <= meetingStart()) {
      toast.warning("End time must be after start time.");
      return;
    }
    const details = {
      title: meetingTitle().trim(),
      date: meetingDate(),
      startTime: meetingStart(),
      endTime: meetingEnd(),
      place: meetingPlace().trim(),
      note: meetingNote().trim(),
    };
    setMeetingSaving(true);
    const res = await createAllHandsMeeting({
      workspace_id: wsId,
      column_id: colId,
      title: details.title,
      date: details.date,
      start_time: details.startTime,
      end_time: details.endTime,
      place: details.place,
      note: details.note || undefined,
    });
    setMeetingSaving(false);
    if (!res.success) {
      toast.warning(res.message ?? "Could not schedule meeting.");
      return;
    }
    if (meetingDownloadIcs()) downloadMeetingIcs(details);
    setMeetingOpen(false);
    setCursor(new Date(`${details.date}T00:00:00`));
    setView("day");
    invalidate();
    toast.success("Meeting scheduled. Every active member was notified and #general was updated.");
  };

  const openCreate = (iso: string, opts?: { hour?: number; allDay?: boolean }) => {
    if (!canCreate()) {
      toast.warning("You do not have permission to create work items.");
      return;
    }
    setEditing(null);
    setTitle("");
    setDescription("");
    setStartDate(iso);
    setEndDate(iso);
    const timed = opts?.hour != null && opts.allDay !== true;
    setAllDay(!timed);
    if (timed && opts?.hour != null) {
      setStartTime(hourToTime(opts.hour));
      setEndTime(hourToTime(Math.min(opts.hour + 1, 23)));
    } else {
      setStartTime("");
      setEndTime("");
    }
    setColumnId(columns.data?.[0]?.id ?? null);
    setRemindOpt("none");
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      void Notification.requestPermission();
    }
    setModalOpen(true);
  };

  const openEdit = (item: WorkItem) => {
    setEditing(item);
    setTitle(item.title);
    setDescription(item.description ?? "");
    setStartDate(item.start_date ?? item.end_date ?? todayISO());
    setEndDate(item.end_date ?? item.start_date ?? todayISO());
    setStartTime(item.start_time ?? "");
    setEndTime(item.end_time ?? "");
    setAllDay(!isTimedItem(item));
    setColumnId(item.column_id);
    setRemindOpt(remindOptFromMinutes(item.reminder_offset_minutes));
    setModalOpen(true);
  };

  const commitTimedDrag = async (item: WorkItem, st: string, et: string) => {
    if (!canEdit()) return;
    const res = await patchWorkItem(item.id, {
      start_time: st,
      end_time: et,
      all_day: false,
      start_date: item.start_date ?? dayISO(),
      end_date: item.end_date ?? item.start_date ?? dayISO(),
      reminder_offset_minutes: item.reminder_offset_minutes ?? null,
    });
    if (!res.success) {
      toast.warning(res.message ?? "Could not update time.");
      return;
    }
    invalidate();
  };

  const save = async () => {
    const wsId = workspaceId();
    const colId = columnId();
    if (!wsId || !colId || !title().trim()) {
      toast.warning("Title and column are required.");
      return;
    }
    if (endDate() && startDate() && endDate() < startDate()) {
      toast.warning("End date cannot be before start date.");
      return;
    }
    if (!allDay() && startTime() && endTime() && endTime() <= startTime()) {
      toast.warning("End time must be after start time.");
      return;
    }
    setSaving(true);
    const ed = editing();
    const timed = !allDay() && !!startTime();
    const remMinutes = REMIND_MAP[remindOpt()] ?? null;
    const body = {
      title: title().trim(),
      description: description().trim() || undefined,
      column_id: colId,
      start_date: startDate() || undefined,
      end_date: endDate() || undefined,
      start_time: timed ? startTime() : "",
      end_time: timed && endTime() ? endTime() : "",
      all_day: !timed,
      // 0 clears reminder on the API (null JSON is ignored by Go pointers).
      reminder_offset_minutes: remMinutes ?? 0,
    };
    const res = ed
      ? await patchWorkItem(ed.id, body)
      : await createWorkItem({ workspace_id: wsId, ...body });
    setSaving(false);
    if (!res.success) {
      toast.warning(res.message ?? "Could not save task.");
      return;
    }
    if (remMinutes) {
      toast.success(
        ed
          ? "Task updated. Reminder will notify while this calendar is open (and via browser notifications if allowed)."
          : "Task created with reminder.",
      );
    } else {
      toast.success(ed ? "Task updated." : "Task created.");
    }
    setModalOpen(false);
    invalidate();
  };

  const DayCell = (props: { date: Date; compact?: boolean }) => {
    const iso = toISODate(props.date);
    const inMonth = props.date.getMonth() === cursor().getMonth();
    const isToday = iso === todayISO();
    const dayItemsList = () => itemsFor(iso);
    return (
      <div
        class={`min-h-[5.5rem] border border-stroke/70 p-1.5 ${inMonth || view() === "week" ? "bg-white" : "bg-slate-50/80"} ${
          isToday ? "ring-2 ring-inset ring-brand-500" : ""
        }`}
      >
        <div class="mb-1 flex items-center justify-between gap-1">
          <button
            type="button"
            class={`rounded px-1 text-xs font-semibold hover:bg-brand-50 ${isToday ? "text-brand-700" : "text-text-secondary"}`}
            title="Open day view"
            onClick={() => {
              setCursor(new Date(props.date));
              setView("day");
            }}
          >
            {props.date.getDate()}
          </button>
          <Show when={canCreate()}>
            <button
              type="button"
              class="rounded px-1 text-xs text-brand-600 hover:bg-brand-50"
              title="Add task"
              onClick={() => openCreate(iso)}
            >
              +
            </button>
          </Show>
        </div>
        <div class={`space-y-0.5 ${props.compact ? "max-h-28 overflow-y-auto" : "max-h-24 overflow-y-auto"}`}>
          <For each={dayItemsList()}>
            {(item) => (
              <button
                type="button"
                class="block w-full truncate rounded px-1.5 py-0.5 text-left text-[11px] font-medium text-white hover:opacity-90"
                style={{ "background-color": "#2563eb" }}
                title={item.title}
                onClick={() => openEdit(item)}
              >
                <Show when={item.start_time && !item.all_day}>
                  <span class="opacity-90">{item.start_time} </span>
                </Show>
                {item.item_kind === "meeting" ? "📅 " : ""}{item.title}
              </button>
            )}
          </For>
        </div>
      </div>
    );
  };

  const viewBtn = (v: CalView, label: string) => (
    <button
      type="button"
      class={`rounded-md px-3 py-1.5 text-sm ${view() === v ? "bg-brand-600 text-white" : "text-text-secondary hover:bg-slate-50"}`}
      onClick={() => setView(v)}
    >
      {label}
    </button>
  );

  return (
    <OperationsLayout>
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <OperationsWorkspaceSelector />
        <div class="flex flex-wrap items-center gap-2">
          <div class="flex rounded-lg border border-stroke bg-white p-0.5">
            {viewBtn("month", "Month")}
            {viewBtn("week", "Week")}
            {viewBtn("day", "Day")}
          </div>
          <button type="button" class="rounded-lg border border-stroke px-3 py-1.5 text-sm hover:bg-slate-50" onClick={() => shift(-1)}>
            ‹
          </button>
          <button
            type="button"
            class={`rounded-lg border px-3 py-1.5 text-sm hover:bg-slate-50 ${
              view() === "day" && dayISO() === todayISO()
                ? "border-brand-500 bg-brand-50 text-brand-700"
                : "border-stroke"
            }`}
            onClick={goToday}
          >
            Today
          </button>
          <button type="button" class="rounded-lg border border-stroke px-3 py-1.5 text-sm hover:bg-slate-50" onClick={() => shift(1)}>
            ›
          </button>
          <span class="min-w-[12rem] text-sm font-semibold text-text-primary">{headerLabel()}</span>
          <Show when={canCreate() && workspaceId()}>
            <button
              type="button"
              class="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
              onClick={() => openCreate(toISODate(cursor()), view() === "day" ? { hour: new Date().getHours() } : { allDay: true })}
            >
              + Task
            </button>
          </Show>
          <Show when={isTenantOwner() && workspaceId()}>
            <button
              type="button"
              class="rounded-lg bg-violet-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-violet-700"
              onClick={openMeeting}
            >
              Set meeting
            </button>
          </Show>
        </div>
      </div>

      <Show when={workspaceId()} fallback={
        <p class="text-sm text-text-secondary">Select a workspace to view the calendar.</p>
      }>
        <Show when={items.isError}>
          <p class="mb-3 text-sm text-red-600">
            {(items.error as Error)?.message ?? "Failed to load work items."}
          </p>
        </Show>

        <div class="overflow-hidden rounded-xl border border-stroke bg-white shadow-sm">
          <Show when={view() !== "day"}>
            <div class="grid grid-cols-7 border-b border-stroke bg-slate-50">
              <For each={WEEKDAYS}>
                {(d) => (
                  <div class="px-2 py-2 text-center text-xs font-semibold uppercase tracking-wide text-text-secondary">
                    {d}
                  </div>
                )}
              </For>
            </div>
          </Show>

          <Show when={view() === "month"}>
            <For each={weeks()}>
              {(week) => (
                <div class="grid grid-cols-7">
                  <For each={week}>{(day) => <DayCell date={day} />}</For>
                </div>
              )}
            </For>
          </Show>

          <Show when={view() === "week"}>
            <div class="grid grid-cols-7">
              <For each={weekDays()}>{(day) => <DayCell date={day} compact />}</For>
            </div>
          </Show>

          <Show when={view() === "day"}>
            <div class="border-b border-stroke bg-slate-50 px-3 py-2">
              <div class="mb-1 text-[11px] font-semibold uppercase tracking-wide text-text-secondary">All day</div>
              <div class="flex min-h-[2rem] flex-wrap gap-1">
                <Show when={dayAllDay().length === 0}>
                  <button
                    type="button"
                    class="rounded border border-dashed border-stroke px-2 py-1 text-xs text-text-secondary hover:bg-white"
                    onClick={() => openCreate(dayISO(), { allDay: true })}
                  >
                    + All-day task
                  </button>
                </Show>
                <For each={dayAllDay()}>
                  {(item) => (
                    <button
                      type="button"
                      class="rounded px-2 py-1 text-xs font-medium text-white hover:opacity-90"
                      style={{ "background-color": "#2563eb" }}
                      onClick={() => openEdit(item)}
                    >
                      {item.item_kind === "meeting" ? "📅 " : ""}{item.title}
                    </button>
                  )}
                </For>
              </div>
            </div>

            <div
              ref={(el) => {
                dayScrollEl = el;
              }}
              class="relative max-h-[min(70vh,720px)] overflow-y-auto"
            >
              <div class="relative" style={{ height: `${24 * HOUR_H}px` }}>
                <For each={HOURS}>
                  {(h) => (
                    <div
                      class="absolute left-0 right-0 flex border-t border-stroke/60"
                      style={{ top: `${h * HOUR_H}px`, height: `${HOUR_H}px` }}
                    >
                      <div class="w-16 shrink-0 pr-2 pt-0.5 text-right text-[11px] text-text-secondary">
                        {formatHourLabel(h)}
                      </div>
                      <button
                        type="button"
                        class="min-h-full flex-1 hover:bg-brand-50/40"
                        title={canCreate() ? `Add task at ${formatHourLabel(h)}` : undefined}
                        onClick={() => openCreate(dayISO(), { hour: h })}
                      />
                    </div>
                  )}
                </For>

                <div class="pointer-events-none absolute bottom-0 left-16 right-0 top-0">
                  <For each={dayTimed()}>
                    {(item) => (
                      <TimedDayEvent
                        item={item}
                        canEdit={canEdit()}
                        gridEl={() => dayScrollEl}
                        onOpen={openEdit}
                        onCommitTimes={commitTimedDrag}
                      />
                    )}
                  </For>

                  <Show when={dayISO() === todayISO()}>
                    <div
                      class="absolute left-0 right-0 z-10 flex items-center"
                      style={{ top: `${nowFraction() * HOUR_H}px` }}
                    >
                      <div class="h-2.5 w-2.5 -ml-1 rounded-full bg-red-500" />
                      <div class="h-0.5 flex-1 bg-red-500" />
                    </div>
                  </Show>
                </div>
              </div>
            </div>
          </Show>
        </div>

        <Show when={!items.isFetching && rows().filter((r) => r.start_date || r.end_date).length === 0}>
          <p class="mt-4 text-sm text-text-secondary">
            No dated tasks yet. Click a day or hour (or + Task) to schedule one — it also appears on the Kanban board.
          </p>
        </Show>
      </Show>

      <EntityModal
        open={modalOpen()}
        title={editing() ? "Edit task" : "New calendar task"}
        onClose={() => setModalOpen(false)}
        onSave={() => (editing() ? (canEdit() ? void save() : setModalOpen(false)) : void save())}
        saving={saving()}
      >
        <Field label="Title">
          <input
            class={inputClass}
            value={title()}
            disabled={!!editing() && !canEdit()}
            onInput={(e) => setTitle(e.currentTarget.value)}
          />
        </Field>
        <Field label="Description">
          <textarea
            class={inputClass}
            rows={3}
            value={description()}
            disabled={!!editing() && !canEdit()}
            onInput={(e) => setDescription(e.currentTarget.value)}
          />
        </Field>
        <Field label="Column">
          <select
            class={inputClass}
            value={columnId() ?? ""}
            disabled={!!editing() && !canEdit()}
            onChange={(e) => setColumnId(Number(e.currentTarget.value) || null)}
          >
            <For each={columns.data ?? []}>
              {(col) => <option value={col.id}>{col.column_name}</option>}
            </For>
          </select>
        </Field>
        <Field label="Start date">
          <input
            type="date"
            class={inputClass}
            value={startDate()}
            disabled={!!editing() && !canEdit()}
            onInput={(e) => setStartDate(e.currentTarget.value)}
          />
        </Field>
        <Field label="End date">
          <input
            type="date"
            class={inputClass}
            value={endDate()}
            disabled={!!editing() && !canEdit()}
            onInput={(e) => setEndDate(e.currentTarget.value)}
          />
        </Field>
        <label class="mb-3 flex items-center gap-2 text-sm text-text-primary">
          <input
            type="checkbox"
            checked={allDay()}
            disabled={!!editing() && !canEdit()}
            onChange={(e) => {
              const checked = e.currentTarget.checked;
              setAllDay(checked);
              if (checked) {
                setStartTime("");
                setEndTime("");
              } else if (!startTime()) {
                const h = new Date().getHours();
                setStartTime(hourToTime(h));
                setEndTime(hourToTime(Math.min(h + 1, 23)));
              }
            }}
          />
          All day
        </label>
        <Show when={!allDay()}>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Start time">
              <input
                type="time"
                class={inputClass}
                value={startTime()}
                disabled={!!editing() && !canEdit()}
                onInput={(e) => setStartTime(e.currentTarget.value)}
              />
            </Field>
            <Field label="End time">
              <input
                type="time"
                class={inputClass}
                value={endTime()}
                disabled={!!editing() && !canEdit()}
                onInput={(e) => setEndTime(e.currentTarget.value)}
              />
            </Field>
          </div>
        </Show>
        <Field label="Reminder">
          <select
            class={inputClass}
            value={remindOpt()}
            disabled={!!editing() && !canEdit()}
            onChange={(e) => setRemindOpt(e.currentTarget.value)}
          >
            <option value="none">None</option>
            <option value="10m">10 minutes before</option>
            <option value="30m">30 minutes before</option>
            <option value="1h">1 hour before</option>
            <option value="1d">1 day before</option>
          </select>
        </Field>
        <p class="mb-2 text-xs text-text-secondary">
          Reminders fire as an in-app toast while Operations Calendar is open. Allow browser notifications for a desktop alert.
        </p>
      </EntityModal>

      <EntityModal
        open={meetingOpen()}
        title="Set all-hands meeting"
        onClose={() => setMeetingOpen(false)}
        onSave={() => void saveMeeting()}
        saving={meetingSaving()}
      >
        <p class="mb-3 rounded-md bg-violet-50 px-3 py-2 text-xs text-violet-800">
          Saving sends an in-app bell to every active member and posts one system message in #general. No email is sent.
        </p>
        <Field label="Title">
          <input class={inputClass} value={meetingTitle()} onInput={(e) => setMeetingTitle(e.currentTarget.value)} />
        </Field>
        <Field label="Date">
          <input type="date" class={inputClass} value={meetingDate()} onInput={(e) => setMeetingDate(e.currentTarget.value)} />
        </Field>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Start time">
            <input type="time" class={inputClass} value={meetingStart()} onInput={(e) => setMeetingStart(e.currentTarget.value)} />
          </Field>
          <Field label="End time">
            <input type="time" class={inputClass} value={meetingEnd()} onInput={(e) => setMeetingEnd(e.currentTarget.value)} />
          </Field>
        </div>
        <Field label="Place or video link">
          <input class={inputClass} value={meetingPlace()} onInput={(e) => setMeetingPlace(e.currentTarget.value)} />
        </Field>
        <Field label="Optional note">
          <textarea class={inputClass} rows={3} value={meetingNote()} onInput={(e) => setMeetingNote(e.currentTarget.value)} />
        </Field>
        <label class="mb-2 flex items-center gap-2 text-sm text-text-primary">
          <input
            type="checkbox"
            checked={meetingDownloadIcs()}
            onChange={(e) => setMeetingDownloadIcs(e.currentTarget.checked)}
          />
          Download .ics after saving
        </label>
      </EntityModal>
    </OperationsLayout>
  );
}
