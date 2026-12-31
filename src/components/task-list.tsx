"use client";
import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Circle,
  GripVertical,
  ListTree,
  Plus,
} from "lucide-react";
import Link from "next/link";
import { usePlanner } from "./planner-provider";
import { useEditor } from "./editors";
import { CategoryBadge } from "./shared";
import { Button } from "./ui/button";
import type { Task } from "@/lib/types";
import { priorityLabels, statusLabels } from "@/lib/types";
import { displayDate, isOverdue } from "@/lib/planner";
import { cn } from "@/lib/utils";

export function TaskList({
  items,
  sortable = false,
  compact = false,
  showChildren = false,
}: {
  items: Task[];
  sortable?: boolean;
  compact?: boolean;
  showChildren?: boolean;
}) {
  const { categories, tasks, profile, saveTask, reorderTasks } = usePlanner();
  const { openTask } = useEditor();
  const [busy, setBusy] = useState(false),
    [dragged, setDragged] = useState<string | null>(null);
  const timeZone = profile?.timeZone || "Europe/Istanbul";
  async function move(from: number, to: number) {
    if (busy || from === to || to < 0 || to >= items.length) return;
    const ids = items.map((t) => t.id);
    ids.splice(to, 0, ids.splice(from, 1)[0]);
    setBusy(true);
    await reorderTasks(ids);
    setBusy(false);
  }
  return (
    <div aria-busy={busy} className="divide-y divide-border">
      {items.map((task, index) => (
        <div key={task.id}>
          <div
            className={cn(
              "group flex min-w-0 items-center gap-3 py-3.5",
              busy && "pointer-events-none opacity-60",
            )}
            onDragOver={(e) => {
              if (sortable) e.preventDefault();
            }}
            onDrop={(e) => {
              if (!sortable) return;
              e.preventDefault();
              const from = items.findIndex((t) => t.id === dragged);
              setDragged(null);
              if (from >= 0) void move(from, index);
            }}
          >
            {sortable && (
              <span
                draggable
                onDragStart={(e) => {
                  setDragged(task.id);
                  e.dataTransfer.setData("text/plain", task.id);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onDragEnd={() => setDragged(null)}
                title="Sıralamak için sürükle"
                className="cursor-grab text-muted-foreground active:cursor-grabbing"
              >
                <GripVertical className="size-4" />
              </span>
            )}
            <button
              aria-label={
                task.status === "completed"
                  ? `${task.title}: yeniden aç`
                  : `${task.title}: tamamla`
              }
              disabled={busy || task.status === "cancelled"}
              onClick={async () => {
                setBusy(true);
                await saveTask({
                  ...task,
                  status: task.status === "completed" ? "pending" : "completed",
                });
                setBusy(false);
              }}
              className={cn(
                "flex size-[18px] shrink-0 items-center justify-center rounded-md border transition-colors",
                task.status === "completed"
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-muted-foreground/35 hover:border-primary",
                task.status === "cancelled" && "opacity-40",
              )}
            >
              {task.status === "completed" && <Check className="size-3" />}
            </button>
            <button
              onClick={() => openTask(task)}
              className="min-w-0 flex-1 text-left"
            >
              <span
                className={cn(
                  "block truncate text-[13px] font-medium",
                  task.status === "completed" &&
                    "text-muted-foreground line-through",
                  task.status === "cancelled" && "text-muted-foreground",
                )}
              >
                {task.title}
              </span>
              <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                <CategoryBadge
                  category={categories.find((c) => c.id === task.categoryId)}
                />
                {!compact && (
                  <span className="text-[10px] text-muted-foreground">
                    {statusLabels[task.status]}
                    {task.parentTaskId ? " · Alt görev" : ""}
                    {task.targetValue !== null
                      ? ` · Ara hedef: ${task.targetValue.toLocaleString("tr-TR")}`
                      : ""}
                  </span>
                )}
              </span>
            </button>
            <div className="shrink-0 text-right">
              <span
                className={cn(
                  "block text-[11px]",
                  isOverdue(task, timeZone)
                    ? "text-destructive"
                    : "text-muted-foreground",
                )}
              >
                {displayDate(
                  task.endsAt || task.startsAt,
                  task.allDay ? "UTC" : timeZone,
                  !task.allDay,
                )}
              </span>
              <span
                className={cn(
                  "mt-1 inline-flex items-center gap-1 text-[9px]",
                  task.priority === "high"
                    ? "text-[#c17a45]"
                    : "text-muted-foreground",
                )}
              >
                <Circle className="size-1.5 fill-current" />
                {priorityLabels[task.priority]}
              </span>
            </div>
            {!compact && (
              <>
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="px-1"
                  title="Alt görevleri gör"
                >
                  <Link
                    href={`/tasks/${task.id}`}
                    aria-label={`${task.title}: alt görevleri gör`}
                  >
                    <ListTree className="size-3.5" />
                  </Link>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="hidden px-1 sm:inline-flex"
                  title="Alt görev ekle"
                  aria-label={`${task.title}: alt görev ekle`}
                  onClick={() =>
                    openTask({
                      parentTaskId: task.id,
                      goalId: task.goalId,
                      categoryId: task.categoryId,
                    })
                  }
                >
                  <Plus className="size-3.5" />
                </Button>
              </>
            )}
            {sortable && (
              <div className="flex flex-col">
                <button
                  disabled={index === 0 || busy}
                  title="Yukarı taşı"
                  aria-label={`${task.title}: yukarı taşı`}
                  onClick={() => void move(index, index - 1)}
                  className="p-1 text-muted-foreground disabled:opacity-20"
                >
                  <ArrowUp className="size-3" />
                </button>
                <button
                  disabled={index === items.length - 1 || busy}
                  title="Aşağı taşı"
                  aria-label={`${task.title}: aşağı taşı`}
                  onClick={() => void move(index, index + 1)}
                  className="p-1 text-muted-foreground disabled:opacity-20"
                >
                  <ArrowDown className="size-3" />
                </button>
              </div>
            )}
          </div>
          {showChildren && tasks.some((t) => t.parentTaskId === task.id) && (
            <div className="mb-2 ml-7 border-l pl-4">
              <TaskList
                items={tasks.filter((t) => t.parentTaskId === task.id)}
                sortable
                showChildren
              />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
