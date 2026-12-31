import { describe, expect, it } from "vitest";
import {
  goalProgress,
  inputDate,
  isOnDay,
  isOverdue,
  toTimestamp,
  yearStats,
} from "../src/lib/planner";
import { goalSchema, taskSchema } from "../src/lib/validation";
import type { Goal, Task } from "../src/lib/types";
const goal: Goal = {
  id: "a",
  userId: "user",
  title: "Birikim",
  description: "",
  categoryId: null,
  parentGoalId: null,
  startsOn: null,
  endsOn: null,
  priority: "medium",
  status: "pending",
  type: "numeric",
  startValue: 10000,
  currentValue: 50000,
  targetValue: 100000,
  unit: "TL",
  createdAt: "",
};
const task: Task = {
  id: "t1",
  userId: "user",
  title: "Ara hedef",
  description: "",
  categoryId: null,
  goalId: "a",
  parentTaskId: null,
  startsAt: null,
  endsAt: null,
  allDay: true,
  priority: "medium",
  status: "pending",
  targetValue: 20000,
  position: 0,
  createdAt: "",
};
describe("goal progress", () => {
  it("uses current value and does not sum cumulative milestones", () => {
    expect(
      goalProgress(goal, [
        { ...task, status: "completed" },
        { ...task, id: "t2", targetValue: 50000, status: "completed" },
      ]),
    ).toBe(44);
  });
  it("clamps numeric progress and respects explicit completion", () => {
    expect(goalProgress({ ...goal, currentValue: 200000 }, [])).toBe(100);
    expect(goalProgress({ ...goal, status: "completed" }, [])).toBe(100);
  });
  it("counts direct tasks once, excludes cancellations and includes subgoals", () => {
    const parent = { ...goal, type: "tasks" as const };
    const rows = [
      { ...task, status: "completed" as const },
      { ...task, id: "child", parentTaskId: "t1" },
      { ...task, id: "cancelled", status: "cancelled" as const },
    ];
    expect(goalProgress(parent, rows)).toBe(100);
    expect(
      goalProgress(parent, rows, [
        { ...goal, id: "g2", parentGoalId: "a", currentValue: 10000 },
      ]),
    ).toBe(50);
    expect(goalProgress(parent, [])).toBe(0);
  });
});
describe("dates and validation", () => {
  it("converts wall-clock times using the profile time zone", () => {
    expect(toTimestamp("2027-01-10T09:30", "Europe/Istanbul")).toBe(
      "2027-01-10T06:30:00.000Z",
    );
    expect(inputDate("2027-01-10T06:30:00.000Z", "Europe/Istanbul")).toBe(
      "2027-01-10T09:30",
    );
  });
  it("keeps all-day dates stable across time zones", () => {
    const startsAt = toTimestamp("2027-01-10", "Europe/Istanbul", true);
    expect(startsAt).toBe("2027-01-10T00:00:00.000Z");
    expect(inputDate(startsAt, "America/Los_Angeles", true)).toBe("2027-01-10");
    expect(
      isOnDay({ ...task, startsAt }, "2027-01-10", "America/Los_Angeles"),
    ).toBe(true);
  });
  it("does not mark an all-day task overdue until its date has ended", () => {
    const dated = { ...task, startsAt: "2027-01-10T00:00:00Z" };
    expect(
      isOverdue(dated, "Europe/Istanbul", new Date("2027-01-10T19:00:00Z")),
    ).toBe(false);
    expect(
      isOverdue(dated, "Europe/Istanbul", new Date("2027-01-11T00:00:00Z")),
    ).toBe(true);
  });
  it("handles multi-day and undated tasks", () => {
    expect(
      isOnDay(
        {
          ...task,
          startsAt: "2027-01-01T00:00:00Z",
          endsAt: "2027-01-03T00:00:00Z",
        },
        "2027-01-02",
        "Europe/Istanbul",
      ),
    ).toBe(true);
    expect(isOverdue(task, "Europe/Istanbul")).toBe(false);
  });
  it("calculates leap-year remaining days without a fixed 365-day assumption", () => {
    expect(yearStats("UTC", new Date("2028-01-01T12:00:00Z"))).toEqual({
      year: 2028,
      percent: 0,
      remaining: 365,
    });
  });
  it("rejects invalid numeric targets and backwards dates", () => {
    expect(goalSchema.safeParse({ ...goal, targetValue: 5000 }).success).toBe(
      false,
    );
    expect(
      taskSchema.safeParse({
        ...task,
        startsAt: "2027-02-01T12:00:00Z",
        endsAt: "2027-01-01T12:00:00Z",
      }).success,
    ).toBe(false);
  });
});
