import { addDays, differenceInCalendarDays, parseISO } from "date-fns";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import type { Goal, Task } from "./types";

export function dayKey(value: string | Date, timeZone: string) {
  return formatInTimeZone(value, timeZone, "yyyy-MM-dd");
}
export function inputDate(
  value: string | null,
  timeZone: string,
  allDay = false,
) {
  return value
    ? formatInTimeZone(
        value,
        allDay ? "UTC" : timeZone,
        allDay ? "yyyy-MM-dd" : "yyyy-MM-dd'T'HH:mm",
      )
    : "";
}
export function toTimestamp(value: string, timeZone: string, allDay = false) {
  return value
    ? fromZonedTime(value, allDay ? "UTC" : timeZone).toISOString()
    : null;
}
export function taskDayKey(task: Task, value: string, timeZone: string) {
  return dayKey(value, task.allDay ? "UTC" : timeZone);
}
export function displayDate(
  value: string | null,
  timeZone: string,
  withTime = false,
) {
  if (!value) return "Tarih yok";
  return new Intl.DateTimeFormat("tr-TR", {
    timeZone: value.length === 10 ? "UTC" : timeZone,
    day: "numeric",
    month: "short",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(value.length === 10 ? `${value}T00:00:00Z` : value));
}
export function nextDay(value: string) {
  const date = addDays(parseISO(value), 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function goalProgress(
  goal: Goal,
  tasks: Task[],
  goals: Goal[] = [],
  visited = new Set<string>(),
): number {
  if (visited.has(goal.id)) return 0;
  if (goal.status === "completed") return 100;
  if (goal.status === "cancelled") return 0;
  if (goal.type === "completion") return 0;
  if (goal.type === "numeric")
    return Math.round(
      Math.min(
        100,
        Math.max(
          0,
          ((goal.currentValue - goal.startValue) /
            (goal.targetValue - goal.startValue || 1)) *
            100,
        ),
      ),
    );
  const nextVisited = new Set(visited).add(goal.id);
  const children = tasks.filter(
    (t) => t.goalId === goal.id && !t.parentTaskId && t.status !== "cancelled",
  );
  const childGoals = goals.filter(
    (g) => g.parentGoalId === goal.id && g.status !== "cancelled",
  );
  const total = children.length + childGoals.length;
  return total
    ? Math.round(
        (children.filter((t) => t.status === "completed").length * 100 +
          childGoals.reduce(
            (sum, child) =>
              sum + goalProgress(child, tasks, goals, nextVisited),
            0,
          )) /
          total,
      )
    : 0;
}
export function isActive(task: Task) {
  return task.status !== "completed" && task.status !== "cancelled";
}
export function isOverdue(task: Task, timeZone: string, now = new Date()) {
  const deadline = task.endsAt || task.startsAt;
  if (!deadline || !isActive(task)) return false;
  return task.allDay
    ? taskDayKey(task, deadline, timeZone) < dayKey(now, timeZone)
    : new Date(deadline) < now;
}
export function isOnDay(task: Task, date: string, timeZone: string) {
  if (!task.startsAt && !task.endsAt) return false;
  const start = taskDayKey(task, task.startsAt || task.endsAt!, timeZone);
  const end = taskDayKey(task, task.endsAt || task.startsAt!, timeZone);
  return start <= date && end >= date;
}
export function yearStats(timeZone: string, now = new Date()) {
  const today = parseISO(dayKey(now, timeZone));
  const year = today.getFullYear();
  const start = new Date(year, 0, 1),
    end = new Date(year + 1, 0, 1);
  const elapsed = differenceInCalendarDays(today, start),
    total = differenceInCalendarDays(end, start);
  return {
    year,
    percent: Math.round((elapsed / total) * 100),
    remaining: total - elapsed - 1,
  };
}
