"use client";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import listPlugin from "@fullcalendar/list";
import interactionPlugin from "@fullcalendar/interaction";
import luxonPlugin from "@fullcalendar/luxon3";
import trLocale from "@fullcalendar/core/locales/tr";
import { addDays, format, parseISO } from "date-fns";
import { useState } from "react";
import { Plus } from "lucide-react";
import { usePlanner } from "./planner-provider";
import { useEditor } from "./editors";
import { EmptyState, PageHeader, SectionTitle } from "./shared";
import { TaskList } from "./task-list";
import { Button } from "./ui/button";
import { Select } from "./ui/fields";
import { dayKey, nextDay, toTimestamp } from "@/lib/planner";
import type { EventChangeArg, EventInput } from "@fullcalendar/core";

export default function PlannerCalendar() {
  const { tasks, goals, categories, profile, saveTask } = usePlanner(),
    { openTask, openGoal } = useEditor();
  const [categoryId, setCategoryId] = useState(""),
    [showCompleted, setShowCompleted] = useState(true),
    [saving, setSaving] = useState(false);
  const timeZone = profile?.timeZone || "Europe/Istanbul";
  const filteredTasks = tasks.filter(
    (t) =>
      (!categoryId || t.categoryId === categoryId) &&
      (showCompleted || t.status !== "completed") &&
      t.status !== "cancelled",
  );
  const events: EventInput[] = [
    ...filteredTasks
      .filter((t) => t.startsAt || t.endsAt)
      .map((task) => {
        const color =
          categories.find((c) => c.id === task.categoryId)?.color || "#22765c";
        return {
          id: `task-${task.id}`,
          title: task.title,
          start: task.allDay
            ? dayKey(task.startsAt || task.endsAt!, "UTC")
            : task.startsAt || task.endsAt!,
          end: task.allDay
            ? nextDay(dayKey(task.endsAt || task.startsAt!, "UTC"))
            : task.startsAt && task.endsAt
              ? task.endsAt
              : undefined,
          allDay: task.allDay,
          backgroundColor: color,
          borderColor: color,
          textColor: "#ffffff",
          classNames: task.status === "completed" ? ["event-completed"] : [],
          extendedProps: { kind: "task", recordId: task.id },
          editable: !saving,
        };
      }),
    ...goals
      .filter(
        (g) =>
          (g.startsOn || g.endsOn) &&
          (!categoryId || g.categoryId === categoryId) &&
          (showCompleted || g.status !== "completed") &&
          g.status !== "cancelled",
      )
      .map((goal) => {
        const color =
          categories.find((c) => c.id === goal.categoryId)?.color || "#22765c";
        return {
          id: `goal-${goal.id}`,
          title: `◎ ${goal.title}`,
          start: goal.startsOn || goal.endsOn!,
          end: nextDay(goal.endsOn || goal.startsOn!),
          allDay: true,
          backgroundColor: `${color}20`,
          borderColor: color,
          textColor: color,
          editable: false,
          classNames: [
            "event-goal",
            ...(goal.status === "completed" ? ["event-completed"] : []),
          ],
          extendedProps: { kind: "goal", recordId: goal.id },
        };
      }),
  ];
  async function moveEvent(change: EventChangeArg) {
    const task = tasks.find(
      (t) => t.id === change.event.extendedProps.recordId,
    );
    if (!task) {
      change.revert();
      return;
    }
    setSaving(true);
    const event = change.event;
    const startsAt = event.allDay
      ? toTimestamp(event.startStr.slice(0, 10), timeZone, true)
      : event.start?.toISOString() || null;
    const endsAt = event.allDay
      ? event.endStr
        ? toTimestamp(
            format(
              addDays(parseISO(event.endStr.slice(0, 10)), -1),
              "yyyy-MM-dd",
            ),
            timeZone,
            true,
          )
        : startsAt
      : event.end?.toISOString() || null;
    const ok = await saveTask({
      ...task,
      startsAt,
      endsAt,
      allDay: event.allDay,
    });
    if (!ok) change.revert();
    setSaving(false);
  }
  const undated = filteredTasks.filter((t) => !t.startsAt && !t.endsAt);
  return (
    <>
      <PageHeader
        eyebrow="ZAMANINA ALAN AÇ"
        title="Takvim"
        description="Planlarını bir arada gör. Gününü kendi ritminde düzenle."
        action={
          <Button onClick={() => openTask()}>
            <Plus />
            Yeni görev
          </Button>
        }
      />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Select
            aria-label="Takvim kategori filtresi"
            className="w-auto bg-card"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            <option value="">Tüm kategoriler</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <input
              type="checkbox"
              className="accent-primary"
              checked={showCompleted}
              onChange={(e) => setShowCompleted(e.target.checked)}
            />
            Tamamlananları göster
          </label>
        </div>
        <span role="status" className="text-[10px] text-muted-foreground">
          {saving ? "Değişiklik kaydediliyor…" : timeZone}
        </span>
      </div>
      <div className="overflow-hidden rounded-xl border bg-card p-2 sm:p-5">
        <FullCalendar
          plugins={[
            dayGridPlugin,
            timeGridPlugin,
            listPlugin,
            interactionPlugin,
            luxonPlugin,
          ]}
          locale={trLocale}
          timeZone={timeZone}
          firstDay={profile?.weekStartsOn ?? 1}
          initialView="dayGridMonth"
          headerToolbar={{
            left: "prev,next today",
            center: "title",
            right: "dayGridMonth,timeGridWeek,timeGridDay,listMonth",
          }}
          buttonText={{
            today: "Bugün",
            month: "Ay",
            week: "Hafta",
            day: "Gün",
            list: "Ajanda",
          }}
          events={events}
          height="auto"
          dayMaxEvents={3}
          nowIndicator
          eventInteractive
          selectable
          editable={!saving}
          eventDurationEditable={!saving}
          eventResizableFromStart
          allDayMaintainDuration
          selectMirror
          longPressDelay={350}
          slotMinTime="00:00:00"
          slotMaxTime="24:00:00"
          noEventsContent="Bu aralıkta planlanmış kayıt yok."
          eventTimeFormat={{
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          }}
          dateClick={(info) =>
            openTask({
              startsAt: info.allDay
                ? toTimestamp(info.dateStr, timeZone, true)
                : info.date.toISOString(),
              allDay: info.allDay,
              categoryId: categoryId || null,
            })
          }
          select={(info) => {
            if (
              info.startStr === info.endStr ||
              (info.end.getTime() - info.start.getTime() <= 86400000 &&
                info.allDay)
            )
              return;
            openTask({
              startsAt: info.allDay
                ? toTimestamp(info.startStr.slice(0, 10), timeZone, true)
                : info.start.toISOString(),
              endsAt: info.allDay
                ? toTimestamp(
                    format(
                      addDays(parseISO(info.endStr.slice(0, 10)), -1),
                      "yyyy-MM-dd",
                    ),
                    timeZone,
                    true,
                  )
                : info.end.toISOString(),
              allDay: info.allDay,
              categoryId: categoryId || null,
            });
          }}
          eventClick={(info) => {
            const id = info.event.extendedProps.recordId;
            if (info.event.extendedProps.kind === "goal") {
              const goal = goals.find((g) => g.id === id);
              if (goal) openGoal(goal);
            } else {
              const task = tasks.find((t) => t.id === id);
              if (task) openTask(task);
            }
          }}
          eventChange={(change) => {
            void moveEvent(change);
          }}
          eventDidMount={(info) => {
            info.el.title = info.event.title;
          }}
        />
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
        Boş bir alana tıklayarak görev oluştur. Görevleri sürükleyerek tarihini,
        kenarından çekerek süresini değiştir. ◎ işaretli hedefleri tıklayarak
        düzenle.
      </p>
      <section className="mt-8 rounded-xl border bg-card p-5">
        <SectionTitle
          action={
            <span className="text-xs text-muted-foreground">
              {undated.length} görev
            </span>
          }
        >
          Tarihsiz görevler
        </SectionTitle>
        {undated.length ? (
          <TaskList items={undated} />
        ) : (
          <EmptyState
            title="Tarihsiz görev yok"
            description="Henüz zamanını belirlemediğin görevler burada görünür."
          />
        )}
      </section>
    </>
  );
}
