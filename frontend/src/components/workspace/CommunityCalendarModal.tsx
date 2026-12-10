"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowSquareOut,
  Buildings,
  Calendar,
  CaretLeft,
  CaretRight,
  Clock,
  DownloadSimple,
  MapPin,
  UserCheck,
  X,
} from "@phosphor-icons/react";
import { useApp } from "@/components/providers/AppProvider";
import {
  buildGoogleCalendarUrl,
  CalendarEventInput,
  downloadEventIcs,
} from "@/lib/calendar";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function parseYmd(ymd: string): { year: number; month: number; day: number } | null {
  const m = ymd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return { year: Number(m[1]), month: Number(m[2]) - 1, day: Number(m[3]) };
}

function toYmd(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function CommunityCalendarModal() {
  const { calendarOpen, calendarFocusedEvent } = useApp();
  if (!calendarOpen) return null;
  return (
    <CommunityCalendarDialog
      key={calendarFocusedEvent ? `ev-${calendarFocusedEvent.id}` : "all"}
    />
  );
}

function CommunityCalendarDialog() {
  const {
    charityEvents,
    calendarFocusedEvent,
    closeCalendar,
    setActiveTab,
    notify,
  } = useApp();

  const allEvents = useMemo<CalendarEventInput[]>(() => {
    const byId = new Map<number, CalendarEventInput>();
    for (const ev of charityEvents) {
      byId.set(ev.id, ev);
    }
    if (calendarFocusedEvent && !byId.has(calendarFocusedEvent.id)) {
      byId.set(calendarFocusedEvent.id, calendarFocusedEvent);
    }
    return Array.from(byId.values()).sort((a, b) =>
      a.event_date.localeCompare(b.event_date)
    );
  }, [charityEvents, calendarFocusedEvent]);

  const upcomingEvents = useMemo(() => {
    return allEvents.filter((ev) => {
      const full = charityEvents.find((c) => c.id === ev.id);
      return !full || full.status === "upcoming";
    });
  }, [allEvents, charityEvents]);

  const initialAnchor = useMemo(() => {
    const target = calendarFocusedEvent || upcomingEvents[0] || allEvents[0];
    const parsed = target ? parseYmd(target.event_date) : null;
    if (parsed) return { year: parsed.year, month: parsed.month };
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  }, [calendarFocusedEvent, upcomingEvents, allEvents]);

  const [viewYear, setViewYear] = useState(initialAnchor.year);
  const [viewMonth, setViewMonth] = useState(initialAnchor.month);
  const [selectedDate, setSelectedDate] = useState<string | null>(
    calendarFocusedEvent?.event_date || null
  );
  const [selectedEventId, setSelectedEventId] = useState<number | null>(
    calendarFocusedEvent?.id ?? upcomingEvents[0]?.id ?? allEvents[0]?.id ?? null
  );

  // Close on Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCalendar();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeCalendar]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEventInput[]>();
    for (const ev of allEvents) {
      const list = map.get(ev.event_date) || [];
      list.push(ev);
      map.set(ev.event_date, list);
    }
    return map;
  }, [allEvents]);

  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    // Convert Sunday=0..Saturday=6 to Monday=0..Sunday=6
    const startOffset = (firstOfMonth.getDay() + 6) % 7;

    const cells: Array<{ day: number | null; ymd: string | null }> = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ day: null, ymd: null });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({ day, ymd: toYmd(viewYear, viewMonth, day) });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ day: null, ymd: null });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const today = new Date();
  const todayYmd = toYmd(today.getFullYear(), today.getMonth(), today.getDate());

  const displayedEvents = selectedDate
    ? eventsByDate.get(selectedDate) || []
    : upcomingEvents;

  const selectedEvent =
    allEvents.find((ev) => ev.id === selectedEventId) ||
    displayedEvents[0] ||
    allEvents[0] ||
    null;

  const selectedFullEvent = selectedEvent
    ? charityEvents.find((ev) => ev.id === selectedEvent.id) || null
    : null;

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const jumpToToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDate(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Community Events Calendar"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeCalendar();
      }}
    >
      <div className="surface-card flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500/15 text-teal-400">
              <Calendar className="h-5 w-5" weight="duotone" />
            </div>
            <div>
              <h2 className="heading-6 text-[var(--text-primary)]">
                Community Calendar
              </h2>
              <p className="caption-5 text-[var(--text-secondary)]">
                Browse upcoming events and optionally save them to Google Calendar
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeCalendar}
            aria-label="Close calendar"
            className="surface-elevated rounded-lg p-2 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 gap-6 overflow-y-auto p-5 sm:p-6 lg:grid-cols-12">
          {/* Left: Monthly Grid */}
          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="title-3 text-[var(--text-primary)]">{monthLabel}</h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={jumpToToday}
                  className="surface-elevated button-xsm rounded-lg px-2.5 py-1.5 text-[var(--text-secondary)] transition-colors hover:text-teal-400"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  aria-label="Previous month"
                  className="surface-elevated rounded-lg p-1.5 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                >
                  <CaretLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  aria-label="Next month"
                  className="surface-elevated rounded-lg p-1.5 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                >
                  <CaretRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="caption-5 py-1 text-[var(--text-secondary)]"
                >
                  {day}
                </div>
              ))}

              {calendarCells.map((cell, idx) => {
                if (!cell.day || !cell.ymd) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      className="h-14 rounded-xl bg-[var(--bg-elevated)]/30 sm:h-16"
                    />
                  );
                }

                const dayEvents = eventsByDate.get(cell.ymd) || [];
                const isSelected = selectedDate === cell.ymd;
                const isToday = todayYmd === cell.ymd;

                return (
                  <button
                    key={cell.ymd}
                    type="button"
                    onClick={() => {
                      if (isSelected) {
                        setSelectedDate(null);
                      } else {
                        setSelectedDate(cell.ymd);
                        if (dayEvents[0]) {
                          setSelectedEventId(dayEvents[0].id);
                        }
                      }
                    }}
                    className={`flex h-14 flex-col items-start justify-between rounded-xl border p-1.5 text-left transition-colors sm:h-16 sm:p-2 ${
                      isSelected
                        ? "border-teal-400 bg-teal-500/15"
                        : dayEvents.length > 0
                        ? "border-teal-500/30 bg-[var(--bg-elevated)] hover:border-teal-400/60"
                        : "border-transparent bg-[var(--bg-elevated)]/60 hover:border-[var(--border-subtle)]"
                    }`}
                  >
                    <span
                      className={`caption-4 font-medium ${
                        isToday
                          ? "rounded-md bg-teal-500 px-1.5 py-0.5 text-black"
                          : isSelected
                          ? "text-teal-400"
                          : "text-[var(--text-primary)]"
                      }`}
                    >
                      {cell.day}
                    </span>

                    {dayEvents.length > 0 && (
                      <div className="flex w-full items-center gap-1 overflow-hidden">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-teal-400" />
                        <span className="hidden truncate text-[10px] text-teal-300 sm:inline">
                          {dayEvents[0].title}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Event Details + Upcoming List */}
          <div className="flex flex-col gap-4 lg:col-span-5">
            {selectedEvent ? (
              <div className="surface-elevated rounded-xl border border-teal-500/25 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="caption-4 rounded-md bg-teal-500/15 px-2 py-0.5 text-teal-400">
                    {selectedEvent.cause}
                  </span>
                  <span className="caption-5 text-[var(--text-secondary)]">
                    {selectedEvent.event_type}
                  </span>
                </div>

                <h4 className="title-3 mt-2 text-[var(--text-primary)]">
                  {selectedEvent.title}
                </h4>

                <div className="mt-3 space-y-1.5 text-[var(--text-secondary)]">
                  <p className="caption-4 flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-teal-400" />
                    <span>{selectedEvent.event_date}</span>
                    <Clock className="ml-1 h-3.5 w-3.5 shrink-0 text-teal-400" />
                    <span>{selectedEvent.event_time}</span>
                  </p>
                  <p className="caption-4 flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span>{selectedEvent.location}</span>
                  </p>
                  {selectedEvent.partner_ngo_name && (
                    <p className="caption-4 flex items-center gap-2">
                      <Buildings className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
                      <span>Partner: {selectedEvent.partner_ngo_name}</span>
                    </p>
                  )}
                  {selectedFullEvent && (
                    <p className="caption-4 flex items-center gap-2">
                      <UserCheck className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
                      <span>
                        {selectedFullEvent.participant_count} volunteers joined
                        {selectedFullEvent.is_joined ? " (including you)" : ""}
                      </span>
                    </p>
                  )}
                </div>

                {selectedEvent.description && (
                  <p className="body-6 mt-3 text-[var(--text-secondary)]">
                    {selectedEvent.description}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <a
                    href={buildGoogleCalendarUrl(selectedEvent)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="button-xsm inline-flex items-center gap-1.5 rounded-lg bg-teal-500 px-3 py-2 text-black transition-colors hover:bg-teal-400"
                  >
                    <span>Add to Google Calendar</span>
                    <ArrowSquareOut className="h-3.5 w-3.5" />
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      downloadEventIcs(selectedEvent);
                      notify("Downloaded calendar file (.ics).", "teal");
                    }}
                    className="surface-card button-xsm inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[var(--text-secondary)] transition-colors hover:text-teal-400"
                  >
                    <DownloadSimple className="h-3.5 w-3.5" />
                    <span>Download .ics</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="surface-elevated rounded-xl p-4">
                <p className="body-6 text-[var(--text-secondary)]">
                  Select an event below to view details or add it to Google Calendar.
                </p>
              </div>
            )}

            {/* Upcoming / Filtered Events List */}
            <div className="flex flex-1 flex-col rounded-xl border border-[var(--border-subtle)] p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h4 className="caption-3 uppercase tracking-wider text-[var(--text-secondary)]">
                  {selectedDate
                    ? `Events on ${selectedDate}`
                    : `Upcoming events (${displayedEvents.length})`}
                </h4>
                {selectedDate ? (
                  <button
                    type="button"
                    onClick={() => setSelectedDate(null)}
                    className="caption-4 text-teal-400 hover:underline"
                  >
                    Show all upcoming
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      closeCalendar();
                      setActiveTab("charity");
                    }}
                    className="caption-4 text-teal-400 hover:underline"
                  >
                    All events
                  </button>
                )}
              </div>

              {displayedEvents.length > 0 ? (
                <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                  {displayedEvents.map((ev) => {
                    const active = selectedEvent?.id === ev.id;
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => {
                          setSelectedEventId(ev.id);
                          const parsed = parseYmd(ev.event_date);
                          if (parsed) {
                            setViewYear(parsed.year);
                            setViewMonth(parsed.month);
                          }
                        }}
                        className={`w-full rounded-xl border p-3 text-left transition-colors ${
                          active
                            ? "border-teal-400 bg-teal-500/10"
                            : "border-transparent bg-[var(--bg-elevated)] hover:border-[var(--border-subtle)]"
                        }`}
                      >
                        <p className="caption-3 font-medium text-[var(--text-primary)]">
                          {ev.title}
                        </p>
                        <p className="caption-5 mt-0.5 text-[var(--text-secondary)]">
                          {ev.event_date} · {ev.event_time} · {ev.location}
                        </p>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="body-6 text-[var(--text-secondary)]">
                  No community events scheduled on this date.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
